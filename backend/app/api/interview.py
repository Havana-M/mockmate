import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from openai import APIConnectionError, APIStatusError, APITimeoutError, AuthenticationError, RateLimitError
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from ..models import Feedback, InterviewSession, Question, Resume, User
from app.services.ai_service import (
    AdaptiveQuestionGenerationError,
    extract_resume_info,
    evaluate_single_answer,
    generate_final_report,
    generate_adaptive_interview_step,
)

router = APIRouter(prefix="/api/interview", tags=["Mock Interview"])
logger = logging.getLogger(__name__)


def _adaptive_generation_http_error(exc: Exception, phase: str) -> HTTPException:
    logger.error(
        "Adaptive interview generation failed during %s",
        phase,
        exc_info=(type(exc), exc, exc.__traceback__),
    )

    if isinstance(exc, APITimeoutError):
        return HTTPException(status_code=504, detail="OpenAI timed out while preparing the interview question. Please try again.")
    if isinstance(exc, APIConnectionError):
        return HTTPException(status_code=502, detail="The interview service could not connect to OpenAI. Please try again.")
    if isinstance(exc, AuthenticationError):
        return HTTPException(status_code=503, detail="OpenAI rejected the configured API key. Check the backend OPENAI_API_KEY setting.")
    if isinstance(exc, RateLimitError):
        return HTTPException(status_code=429, detail="OpenAI is rate-limiting requests or the configured quota is exhausted. Please try again later.")
    if isinstance(exc, APIStatusError):
        return HTTPException(status_code=502, detail=f"OpenAI rejected the interview request (HTTP {exc.status_code}). Check backend model access and configuration.")
    if isinstance(exc, ValueError) and "OPENAI_API_KEY" in str(exc):
        return HTTPException(status_code=503, detail="OPENAI_API_KEY is not configured for the backend service.")
    if isinstance(exc, AdaptiveQuestionGenerationError):
        return HTTPException(status_code=502, detail="OpenAI returned an unusable interview question. Please retry the request.")
    return HTTPException(status_code=503, detail="The adaptive interviewer could not generate a question. Check backend logs and try again.")


class CreateSessionRequest(BaseModel):
    category: str = Field(default="technical")  # technical, project_based, hr, resume_cross_question
    difficulty: str = Field(default="Medium")    # Easy, Medium, Hard
    role_title: Optional[str] = None
    selected_project: Optional[str] = None
    resume_id: Optional[int] = None
    question_limit: int = Field(default=10, ge=5, le=15)


class EvaluateQuestionRequest(BaseModel):
    question_id: int
    answer: str


@router.get("/resume-summary")
def get_resume_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get the logged-in user's active resume summary including extracted projects and skills.
    If no resume exists, returns has_resume: False so UI can prompt user to upload.
    """
    resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.id.desc())
        .first()
    )

    if not resume:
        return {
            "has_resume": False,
            "message": "No resume found. Please upload your resume in My Resume before starting an interview.",
            "projects": [],
            "skills": {"languages": [], "frameworks": [], "databases": [], "tools": []},
            "summary": "",
            "detected_roles": [],
        }

    parsed_text = str(resume.parsed_text or "").strip()
    if not parsed_text:
        return {
            "has_resume": False,
            "message": "Resume text is empty. Please re-upload your resume in My Resume.",
            "projects": [],
            "skills": {"languages": [], "frameworks": [], "databases": [], "tools": []},
            "summary": "",
            "detected_roles": [],
        }

    # Extract or use cached skills/projects
    extracted = extract_resume_info(parsed_text)

    # Persist extracted skills if not present
    if not resume.skills and extracted.get("skills"):
        resume.skills = extracted
        try:
            db.commit()
        except Exception:
            db.rollback()

    return {
        "has_resume": True,
        "resume_id": resume.id,
        "file_name": resume.file_name,
        "created_at": resume.created_at.isoformat() if resume.created_at else None,
        "projects": extracted.get("projects", []),
        "skills": extracted.get("skills", {}),
        "summary": extracted.get("summary", ""),
        "detected_roles": extracted.get("detected_roles", []),
    }


@router.post("/generate")
def generate_session(
    payload: CreateSessionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Generate an adaptive interview session with one opening question for one of the 4 categories:
    - technical: questions based on skills, frameworks, databases, and tools
    - project_based: questions based on the user-selected project from resume
    - hr: self-introduction, strengths, weaknesses, teamwork, career goals, job motivation
    - resume_cross_question: deep follow-up questions probing claims, achievements, and skills
    """
    category = payload.category.strip().lower()
    if category not in ["technical", "project_based", "hr", "resume_cross_question"]:
        category = "technical"

    difficulty = payload.difficulty.strip().title()
    if difficulty not in ["Easy", "Medium", "Hard"]:
        difficulty = "Medium"

    # Fetch user resume
    resume = None
    if payload.resume_id:
        resume = (
            db.query(Resume)
            .filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id)
            .first()
        )

    if not resume:
        resume = (
            db.query(Resume)
            .filter(Resume.user_id == current_user.id)
            .order_by(Resume.id.desc())
            .first()
        )

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No resume found. Please upload your resume in My Resume before starting an interview.",
        )

    resume_text = str(resume.parsed_text or "").strip()
    if not resume_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your uploaded resume contains no readable text. Please upload a valid PDF resume in My Resume.",
        )

    # Determine display title
    raw_role = (payload.role_title or "").strip()
    if category == "technical":
        session_title = raw_role if raw_role else "Technical Interview"
    elif category == "project_based":
        project_name = (payload.selected_project or "").strip()
        session_title = f"Project: {project_name}" if project_name else (raw_role or "Project-Based Interview")
    elif category == "hr":
        session_title = raw_role if raw_role else "HR & Behavioral Interview"
    else:  # resume_cross_question
        session_title = raw_role if raw_role else "Resume Cross-Questioning"

    session = InterviewSession(
        user_id=current_user.id,
        role_title=session_title,
        track_type=category,
        difficulty=difficulty,
        question_limit=payload.question_limit,
        selected_project=payload.selected_project.strip() if payload.selected_project else None,
        overall_score=0.0,
        status="in_progress",
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    try:
        step = generate_adaptive_interview_step(
            category=category,
            current_difficulty=difficulty,
            resume_context=resume_text,
            selected_project=payload.selected_project,
            role_title=session_title,
            history=[],
            question_limit=session.question_limit,
        )
        generated = step.get("question")
    except Exception as exc:
        db.delete(session)
        db.commit()
        raise _adaptive_generation_http_error(exc, f"opening question for user {current_user.id}") from exc

    if not step.get("should_continue") or not generated:
        db.delete(session)
        db.commit()
        error = AdaptiveQuestionGenerationError("Opening question response did not contain a question.")
        raise _adaptive_generation_http_error(error, f"opening question for user {current_user.id}") from error

    question = Question(
        session_id=session.id,
        question_text=generated.get("text", ""),
        question_type=generated.get("category", category),
        difficulty=generated.get("difficulty", difficulty),
        ideal_answer=generated.get("expected_answer_hints", ""),
        model_answer=generated.get("model_answer", ""),
        explanation=generated.get("explanation", ""),
    )
    db.add(question)

    db.commit()

    return {
        "session_id": session.id,
        "role_title": session.role_title,
        "category": session.track_type,
        "difficulty": session.difficulty,
        "selected_project": session.selected_project,
        "questions_count": 1,
        "question_limit": session.question_limit,
        "message": f"Your adaptive {category.replace('_', ' ').title()} interview is ready.",
    }


@router.get("/sessions")
def get_user_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve all interview sessions for the current authenticated user."""
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.desc())
        .all()
    )

    return {
        "sessions": [
            {
                "session_id": s.id,
                "role_title": s.role_title,
                "track_type": s.track_type,
                "category": s.track_type,
                "difficulty": s.difficulty,
                "selected_project": getattr(s, "selected_project", None),
                "status": s.status,
                "overall_score": s.overall_score,
                "created_at": s.created_at.isoformat() if getattr(s, "created_at", None) else None,
                "questions_count": len(s.questions) if s.questions else 0,
            }
            for s in sessions
        ]
    }


@router.get("/{session_id}")
def get_session_details(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get full details of a session including questions and previously recorded feedbacks."""
    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")

    questions = (
        db.query(Question)
        .filter(Question.session_id == session_id)
        .order_by(Question.id.asc())
        .all()
    )

    feedbacks = (
        db.query(Feedback)
        .filter(Feedback.session_id == session_id)
        .all()
    )

    feedbacks_by_qid = {}
    for fb in feedbacks:
        if fb.question_id is not None:
            feedbacks_by_qid[fb.question_id] = {
                "id": fb.id,
                "question_id": fb.question_id,
                "user_transcript": fb.user_transcript,
                "technical_score": fb.technical_score,
                "relevance_score": getattr(fb, "relevance_score", None),
                "communication_score": fb.communication_score,
                "star_score": fb.star_score,
                "overall_score": round((fb.technical_score + (fb.relevance_score if fb.relevance_score is not None else fb.technical_score) + fb.communication_score) / (3 if fb.relevance_score is not None else 2)) if fb.technical_score is not None and fb.communication_score is not None else fb.technical_score,
                "strengths": fb.strengths or [],
                "weaknesses": fb.weaknesses or [],
                "improved_answer": fb.improved_answer,
                "created_at": fb.created_at.isoformat() if fb.created_at else None,
            }

    return {
        "id": session.id,
        "session_id": session.id,
        "role_title": session.role_title,
        "track_type": session.track_type,
        "category": session.track_type,
        "difficulty": session.difficulty,
        "question_limit": session.question_limit,
        "selected_project": getattr(session, "selected_project", None),
        "status": session.status,
        "overall_score": session.overall_score,
        "final_report": getattr(session, "final_report", None),
        "created_at": session.created_at.isoformat() if getattr(session, "created_at", None) else None,
        "questions": [
            {
                "id": q.id,
                "text": q.question_text,
                "type": q.question_type,
                "difficulty": q.difficulty,
                "ideal_answer": q.ideal_answer,
                "model_answer": getattr(q, "model_answer", None) or q.ideal_answer,
                "explanation": getattr(q, "explanation", None) or "Key evaluation principles and interviewer expectations.",
            }
            for q in questions
        ],
        "feedbacks": feedbacks_by_qid,
    }


@router.post("/{session_id}/evaluate-question")
def evaluate_question_answer(
    session_id: int,
    payload: EvaluateQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Evaluate a candidate's answer to a single question in real time:
    Provides scores, feedback, strengths, weaknesses, model answer, and explanation.
    """
    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")

    question = (
        db.query(Question)
        .filter(Question.id == payload.question_id, Question.session_id == session.id)
        .first()
    )
    if not question:
        raise HTTPException(status_code=404, detail="Question not found in this session")

    clean_answer = payload.answer.strip()
    if not clean_answer:
        raise HTTPException(status_code=400, detail="Answer text cannot be empty.")

    # Evaluate answer
    eval_result = evaluate_single_answer(
        question_text=question.question_text,
        question_type=question.question_type,
        difficulty=question.difficulty,
        model_answer=getattr(question, "model_answer", None) or question.ideal_answer or "",
        candidate_answer=clean_answer,
        category=session.track_type,
    )

    # Upsert feedback
    feedback = (
        db.query(Feedback)
        .filter(
            Feedback.session_id == session.id,
            Feedback.question_id == question.id,
        )
        .first()
    )

    if not feedback:
        feedback = Feedback(
            session_id=session.id,
            question_id=question.id,
        )
        db.add(feedback)

    feedback.user_transcript = clean_answer
    feedback.technical_score = eval_result["technical_score"]
    feedback.relevance_score = eval_result["relevance_score"]
    feedback.communication_score = eval_result["communication_score"]
    feedback.star_score = eval_result["star_score"]
    feedback.strengths = eval_result["strengths"]
    feedback.weaknesses = eval_result["weaknesses"]
    feedback.improved_answer = eval_result["improved_answer"]

    db.commit()
    db.refresh(feedback)

    # Update session running average score
    all_feedbacks = db.query(Feedback).filter(Feedback.session_id == session.id).all()
    if all_feedbacks:
        scores = [fb.technical_score for fb in all_feedbacks if fb.technical_score is not None]
        if scores:
            session.overall_score = round(sum(scores) / len(scores), 1)
            db.commit()

    return {
        "question_id": question.id,
        "evaluation": eval_result,
        "model_answer": getattr(question, "model_answer", None) or question.ideal_answer,
        "explanation": getattr(question, "explanation", None) or "Key evaluation principles and interviewer expectations.",
    }


@router.post("/{session_id}/next-question")
def get_next_adaptive_question(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Use the latest evaluated answer to decide whether to continue and generate one follow-up."""
    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    if session.status != "in_progress":
        raise HTTPException(status_code=400, detail="This interview session is no longer active.")

    questions = (
        db.query(Question)
        .filter(Question.session_id == session.id)
        .order_by(Question.id.asc())
        .all()
    )
    if not questions:
        raise HTTPException(status_code=400, detail="No questions found for this interview session.")

    feedbacks = (
        db.query(Feedback)
        .filter(Feedback.session_id == session.id)
        .all()
    )
    feedback_by_question = {feedback.question_id: feedback for feedback in feedbacks}
    latest = questions[-1]
    latest_feedback = feedback_by_question.get(latest.id)

    if latest_feedback is None or not latest_feedback.user_transcript:
        raise HTTPException(status_code=400, detail="Submit an answer to the current question before continuing.")

    resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.id.desc())
        .first()
    )
    history = []
    for question in questions:
        feedback = feedback_by_question.get(question.id)
        history.append({
            "text": question.question_text,
            "difficulty": question.difficulty,
            "answer": feedback.user_transcript if feedback else "",
            "evaluation": {
                "technical_score": feedback.technical_score,
                "relevance_score": feedback.relevance_score,
                "communication_score": feedback.communication_score,
                "star_score": feedback.star_score,
                "overall_score": round((feedback.technical_score + (feedback.relevance_score if feedback.relevance_score is not None else feedback.technical_score) + feedback.communication_score) / (3 if feedback.relevance_score is not None else 2)) if feedback else 0,
                "strengths": feedback.strengths or [] if feedback else [],
                "weaknesses": feedback.weaknesses or [] if feedback else [],
            } if feedback else {},
        })

    try:
        step = generate_adaptive_interview_step(
            category=session.track_type,
            current_difficulty=latest.difficulty,
            resume_context=str(resume.parsed_text or "") if resume else "",
            selected_project=session.selected_project,
            role_title=session.role_title,
            history=history,
            question_limit=session.question_limit,
        )
    except Exception as exc:
        raise _adaptive_generation_http_error(exc, f"follow-up question for session {session.id}") from exc

    if not step.get("should_continue"):
        session.status = "ready_to_finish"
        db.commit()
        return {
            "should_continue": False,
            "reason": step.get("reason", "The interview is complete."),
            "question_count": len(questions),
            "question_limit": session.question_limit,
        }

    item = step.get("question")
    if not item:
        raise HTTPException(status_code=503, detail="The adaptive interviewer did not return a question.")

    question = Question(
        session_id=session.id,
        question_text=item["text"],
        question_type=item.get("category", session.track_type),
        difficulty=item.get("difficulty", latest.difficulty),
        ideal_answer=item.get("expected_answer_hints", ""),
        model_answer=item.get("model_answer", ""),
        explanation=item.get("explanation", ""),
    )
    db.add(question)
    db.commit()
    db.refresh(question)

    return {
        "should_continue": True,
        "question_count": len(questions) + 1,
        "question_limit": session.question_limit,
        "question": {
            "id": question.id,
            "text": question.question_text,
            "type": question.question_type,
            "difficulty": question.difficulty,
            "ideal_answer": question.ideal_answer,
            "model_answer": question.model_answer,
            "explanation": question.explanation,
        },
    }


@router.post("/{session_id}/finish")
def finish_interview_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Finish an interview session, generate a comprehensive final report with overall scores,
    strengths, weaknesses, and improvement suggestions, and mark session as completed in database.
    """
    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    if session.status != "ready_to_finish":
        raise HTTPException(status_code=400, detail="The adaptive interviewer has not ended this session yet.")

    questions = (
        db.query(Question)
        .filter(Question.session_id == session.id)
        .order_by(Question.id.asc())
        .all()
    )
    feedbacks = (
        db.query(Feedback)
        .filter(Feedback.session_id == session.id)
        .all()
    )

    # Build evaluated question list for synthesis
    feedback_map = {fb.question_id: fb for fb in feedbacks}
    evaluated_list = []
    for q in questions:
        fb = feedback_map.get(q.id)
        if fb and fb.user_transcript:
            relevance = fb.relevance_score if fb.relevance_score is not None else (fb.technical_score or 0)
            overall = round(((fb.technical_score or 0) + relevance + (fb.communication_score or 0)) / (3 if fb.relevance_score is not None else 2))
            evaluated_list.append({
                "question_id": q.id,
                "text": q.question_text,
                "overall_score": overall,
                "technical_score": fb.technical_score or 0,
                "relevance_score": relevance,
                "communication_score": fb.communication_score or 0,
                "star_score": fb.star_score or 0,
                "strengths": fb.strengths or [],
                "weaknesses": fb.weaknesses or [],
                "improved_answer": fb.improved_answer or "",
            })

    report = generate_final_report(
        session_title=session.role_title,
        category=session.track_type,
        difficulty=session.difficulty,
        evaluated_questions=evaluated_list,
    )

    session.status = "completed"
    session.overall_score = report["overall_score"]
    session.final_report = report
    session.completed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(session)

    return {
        "session_id": session.id,
        "status": session.status,
        "overall_score": session.overall_score,
        "report": report,
    }


@router.get("/{session_id}/report")
def get_session_report(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get full final report for a session including per-question answers, model answers, and explanations.
    """
    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id,
            InterviewSession.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    if session.status != "completed":
        raise HTTPException(status_code=400, detail="The final report is available after the adaptive interview ends.")

    questions = (
        db.query(Question)
        .filter(Question.session_id == session.id)
        .order_by(Question.id.asc())
        .all()
    )
    feedbacks = (
        db.query(Feedback)
        .filter(Feedback.session_id == session.id)
        .all()
    )
    feedback_map = {fb.question_id: fb for fb in feedbacks}

    # If final_report not generated yet but feedbacks exist, generate and persist now
    report = getattr(session, "final_report", None)
    if not report and feedbacks:
        evaluated_list = []
        for q in questions:
            fb = feedback_map.get(q.id)
            if fb and fb.user_transcript:
                relevance = fb.relevance_score if fb.relevance_score is not None else (fb.technical_score or 0)
                overall = round(((fb.technical_score or 0) + relevance + (fb.communication_score or 0)) / (3 if fb.relevance_score is not None else 2))
                evaluated_list.append({
                    "question_id": q.id,
                    "text": q.question_text,
                    "overall_score": overall,
                    "technical_score": fb.technical_score or 0,
                    "relevance_score": relevance,
                    "communication_score": fb.communication_score or 0,
                    "star_score": fb.star_score or 0,
                    "strengths": fb.strengths or [],
                    "weaknesses": fb.weaknesses or [],
                    "improved_answer": fb.improved_answer or "",
                })
        report = generate_final_report(
            session_title=session.role_title,
            category=session.track_type,
            difficulty=session.difficulty,
            evaluated_questions=evaluated_list,
        )
        session.final_report = report
        if evaluated_list:
            session.overall_score = report["overall_score"]
            session.status = "completed"
            session.completed_at = datetime.now(timezone.utc)
        db.commit()

    questions_data = []
    for q in questions:
        fb = feedback_map.get(q.id)
        questions_data.append({
            "id": q.id,
            "text": q.question_text,
            "category": q.question_type,
            "difficulty": q.difficulty,
            "model_answer": getattr(q, "model_answer", None) or q.ideal_answer or "",
            "explanation": getattr(q, "explanation", None) or "Key evaluation principles and interviewer expectations.",
            "candidate_answer": fb.user_transcript if fb else None,
            "feedback": {
                "technical_score": fb.technical_score if fb else None,
                "relevance_score": fb.relevance_score if fb else None,
                "communication_score": fb.communication_score if fb else None,
                "star_score": fb.star_score if fb else None,
                "overall_score": round(((fb.technical_score or 0) + (fb.relevance_score if fb.relevance_score is not None else (fb.technical_score or 0)) + (fb.communication_score or 0)) / (3 if fb.relevance_score is not None else 2)) if fb else None,
                "strengths": fb.strengths if fb else [],
                "weaknesses": fb.weaknesses if fb else [],
                "improved_answer": fb.improved_answer if fb else "",
            } if fb else None,
        })

    return {
        "session_id": session.id,
        "role_title": session.role_title,
        "track_type": session.track_type,
        "category": session.track_type,
        "difficulty": session.difficulty,
        "selected_project": getattr(session, "selected_project", None),
        "status": session.status,
        "overall_score": session.overall_score,
        "created_at": session.created_at.isoformat() if session.created_at else None,
        "report": report,
        "questions": questions_data,
    }
