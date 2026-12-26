from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, List

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from ..models import Feedback, InterviewSession, User

router = APIRouter(prefix="/api/progress", tags=["Progress"])


@router.get("/summary")
def progress_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sessions: List[Any] = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.created_at.asc())
        .all()
    )
    completed_sessions = [s for s in sessions if s.status == "completed"]
    completed_session_ids = [s.id for s in completed_sessions]
    feedbacks: List[Any] = (
        db.query(Feedback)
        .filter(Feedback.session_id.in_(completed_session_ids))
        .all()
        if completed_session_ids
        else []
    )
    scores = [float(s.overall_score) for s in completed_sessions if s.overall_score is not None]
    average_score = round(sum(scores) / len(scores), 2) if scores else None

    question_count = 0
    if completed_session_ids:
        question_count = (
            db.query(func.count(func.distinct(Feedback.question_id)))
            .filter(
                Feedback.session_id.in_(completed_session_ids),
                Feedback.question_id.isnot(None),
            )
            .scalar()
            or 0
        )

    # Aggregate the three dimensions from real feedback records.
    skill_totals = defaultdict(list)
    for item in feedbacks:
        skill_totals["Technical"].append(float(getattr(item, "technical_score", 0) or 0))
        skill_totals["Communication"].append(float(getattr(item, "communication_score", 0) or 0))
        skill_totals["STAR"].append(float(getattr(item, "star_score", 0) or 0))

    skill_progress = [
        {"name": name, "score": round(sum(values) / len(values), 2)}
        for name, values in skill_totals.items()
        if values
    ]

    # Weekly completed-session scores for the most recent four calendar weeks.
    now = datetime.now(timezone.utc)
    weekly_scores = []
    for week_index in range(3, -1, -1):
        start = now - timedelta(days=(week_index + 1) * 7)
        end = now - timedelta(days=week_index * 7)
        values = [
            float(session.overall_score)
            for session in completed_sessions
            if getattr(session, "created_at", None)
            and (
                session.created_at.replace(tzinfo=timezone.utc)
                if session.created_at.tzinfo is None
                else session.created_at.astimezone(timezone.utc)
            ) >= start
            and (
                session.created_at.replace(tzinfo=timezone.utc)
                if session.created_at.tzinfo is None
                else session.created_at.astimezone(timezone.utc)
            ) < end
            and session.overall_score is not None
        ]
        weekly_scores.append({
            "label": start.strftime("%d %b"),
            "score": round(sum(values) / len(values), 2) if values else None,
        })

    def utc_completed_at(session: Any):
        value = getattr(session, "completed_at", None) or getattr(session, "created_at", None)
        if value is None:
            return None
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)

    performance_trend = [
        {
            "date": completed_at.strftime("%Y-%m-%d"),
            "label": completed_at.strftime("%d %b"),
            "score": float(session.overall_score),
            "session_id": session.id,
            "_sort": completed_at,
        }
        for session in completed_sessions
        if (completed_at := utc_completed_at(session)) is not None
        and session.overall_score is not None
    ]
    performance_trend.sort(key=lambda item: (item["_sort"], item["session_id"]))
    for item in performance_trend:
        item.pop("_sort")

    # Category breakdown for the 4 categories
    category_counts = defaultdict(int)
    category_scores = defaultdict(list)
    for s in completed_sessions:
        cat = s.track_type or "technical"
        category_counts[cat] += 1
        if s.overall_score is not None and s.overall_score > 0:
            category_scores[cat].append(float(s.overall_score))

    category_stats = [
        {
            "category": cat,
            "name": {
                "technical": "Technical Interview",
                "project_based": "Project-Based Interview",
                "hr": "HR Interview",
                "resume_cross_question": "Resume Cross-Questioning",
            }.get(cat, cat.replace("_", " ").title()),
            "completed": category_counts[cat],
            "average_score": round(sum(category_scores[cat]) / len(category_scores[cat]), 1) if category_scores[cat] else None,
        }
        for cat in ["technical", "project_based", "hr", "resume_cross_question"]
    ]

    recent_activity = [
        {
            "session_id": session.id,
            "title": session.role_title,
            "category": session.track_type,
            "track_type": session.track_type,
            "difficulty": session.difficulty,
            "selected_project": getattr(session, "selected_project", None),
            "date": session.created_at.isoformat() if getattr(session, "created_at", None) else None,
            "score": session.overall_score,
            "status": session.status,
        }
        for session in reversed(sessions[-10:])
    ]

    # Streak is based on distinct UTC calendar days with completed interviews.
    active_days = {
        (
            s.created_at.replace(tzinfo=timezone.utc)
            if s.created_at.tzinfo is None
            else s.created_at.astimezone(timezone.utc)
        ).date()
        for s in completed_sessions
        if getattr(s, "created_at", None)
    }
    streak = 0
    cursor = now.date()
    while cursor in active_days:
        streak += 1
        cursor -= timedelta(days=1)

    return {
        "overall_score": average_score,
        "interviews": len(completed_sessions),
        "questions": question_count,
        "practice_streak": streak,
        "weekly_scores": weekly_scores,
        "performance_trend": performance_trend,
        "skill_progress": skill_progress,
        "category_stats": category_stats,
        "recent_activity": recent_activity,
    }


@router.get("/weak-areas")
def weak_areas(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sessions = db.query(InterviewSession.id).filter(InterviewSession.user_id == current_user.id).all()
    session_ids = [row[0] for row in sessions]
    if not session_ids:
        return {"areas": []}

    feedbacks: List[Any] = db.query(Feedback).filter(Feedback.session_id.in_(session_ids)).all()
    if not feedbacks:
        return {"areas": []}

    dimensions = {
        "Technical": [float(getattr(item, "technical_score", 0) or 0) for item in feedbacks],
        "Communication": [float(getattr(item, "communication_score", 0) or 0) for item in feedbacks],
        "STAR": [float(getattr(item, "star_score", 0) or 0) for item in feedbacks],
    }

    areas = []
    for name, values in dimensions.items():
        score = round(sum(values) / len(values), 2) if values else 0
        if score < 75:
            areas.append({
                "name": name,
                "score": score,
                "status": "Needs Attention",
            })

    return {"areas": sorted(areas, key=lambda item: item["score"])}
