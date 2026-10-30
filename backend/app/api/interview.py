from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from ..models import Feedback, InterviewSession, Question, Resume, User
from app.services.ai_service import (
    extract_resume_info,
    generate_category_questions,
    generate_interview_questions,
    evaluate_single_answer,
    generate_final_report,
)

router = APIRouter(prefix="/api/interview", tags=["Mock Interview"])


class CreateSessionRequest(BaseModel):
    category: str = Field(default="technical")  # technical, project_based, hr, resume_cross_question
    difficulty: str = Field(default="Medium")    # Easy, Medium, Hard
    role_title: Optional[str] = None
    selected_project: Optional[str] = None
    resume_id: Optional[int] = None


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
    Generate an interview session with EXACTLY 10 questions for one of the 4 categories:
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
        selected_project=payload.selected_project.strip() if payload.selected_project else None,
        overall_score=0.0,
        status="in_progress",
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    # Generate EXACTLY 10 questions
    generated = generate_category_questions(
        category=category,
        difficulty=difficulty,
        resume_context=resume_text,
        selected_project=payload.selected_project,
        role_title=session_title,
    )

    if not generated:
        db.delete(session)
        db.commit()
        raise HTTPException(
            status_code=500,
            detail="Failed to generate interview questions. Please verify your OpenAI API key and try again.",
        )

    for item in generated:
        q = Question(
            session_id=session.id,
            question_text=item.get("text", ""),
            question_type=item.get("category", category),
            difficulty=item.get("difficulty", difficulty),
            ideal_answer=item.get("expected_answer_hints", ""),
            model_answer=item.get("model_answer", ""),
            explanation=item.get("explanation", ""),
        )
        db.add(q)

    db.commit()

    return {
        "session_id": session.id,
        "role_title": session.role_title,
        "category": session.track_type,
        "difficulty": session.difficulty,
        "selected_project": session.selected_project,
        "questions_count": len(generated),
        "message": f"Generated {len(generated)} questions for your {category.replace('_', ' ').title()} interview.",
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
                "communication_score": fb.communication_score,
                "star_score": fb.star_score,
                "overall_score": round((fb.technical_score + fb.communication_score) / 2) if fb.technical_score and fb.communication_score else fb.technical_score,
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
            overall = round(((fb.technical_score or 0) + (fb.communication_score or 0)) / 2)
            evaluated_list.append({
                "question_id": q.id,
                "text": q.question_text,
                "overall_score": overall,
                "technical_score": fb.technical_score or 0,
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
                overall = round(((fb.technical_score or 0) + (fb.communication_score or 0)) / 2)
                evaluated_list.append({
                    "question_id": q.id,
                    "text": q.question_text,
                    "overall_score": overall,
                    "technical_score": fb.technical_score or 0,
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
                "communication_score": fb.communication_score if fb else None,
                "star_score": fb.star_score if fb else None,
                "overall_score": round(((fb.technical_score or 0) + (fb.communication_score or 0)) / 2) if fb else None,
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
