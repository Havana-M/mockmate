from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from ..models import InterviewSession, Question, Resume, User
from app.services.ai_service import generate_interview_questions

router = APIRouter(prefix="/api/interview", tags=["Mock Interview"])


class CreateSessionRequest(BaseModel):
    role_title: str = Field(min_length=2, max_length=255)
    difficulty: str = Field(default="Medium")
    resume_id: Optional[int] = None


@router.post("/generate")
def generate_session(
    payload: CreateSessionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume = None
    if payload.resume_id:
        resume = (
            db.query(Resume)
            .filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id)
            .first()
        )

    if not resume:
        # Automatically use latest uploaded resume if present
        resume = (
            db.query(Resume)
            .filter(Resume.user_id == current_user.id)
            .order_by(Resume.id.desc())
            .first()
        )

    resume_text = str(getattr(resume, "parsed_text", "") or "") if resume else ""

    session = InterviewSession(
        user_id=current_user.id,
        role_title=payload.role_title.strip(),
        track_type="technical",
        difficulty=payload.difficulty.strip().title(),
        status="in_progress",
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    generated = generate_interview_questions(
        role_title=payload.role_title,
        resume_context=resume_text,
        difficulty=payload.difficulty,
    )

    for item in generated:
        q = Question(
            session_id=session.id,
            question_text=item.get("text", ""),
            question_type=item.get("category", "conceptual"),
            difficulty=item.get("difficulty", payload.difficulty),
            ideal_answer=item.get("expected_answer_hints", ""),
        )
        db.add(q)

    db.commit()
    return {"session_id": session.id, "message": "Interview session generated."}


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
                "difficulty": s.difficulty,
                "status": s.status,
                "overall_score": s.overall_score,
                "created_at": s.created_at.isoformat() if getattr(s, "created_at", None) else None,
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

    return {
        "id": session.id,
        "role_title": session.role_title,
        "difficulty": session.difficulty,
        "status": session.status,
        "overall_score": session.overall_score,
        "created_at": session.created_at.isoformat() if getattr(session, "created_at", None) else None,
        "questions": [
            {
                "id": q.id,
                "question_text": q.question_text,
                "question_type": q.question_type,
                "difficulty": q.difficulty,
                "ideal_answer": q.ideal_answer,
            }
            for q in questions
        ],
    }
