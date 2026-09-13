import json
import os
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from openai import OpenAI
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from ..models import QuestionBankItem, QuestionBankProgress, User

router = APIRouter(prefix="/api/question-bank", tags=["Question Bank"])


class GenerateQuestionBankRequest(BaseModel):
    role_title: str = Field(min_length=2)
    topic: str = Field(min_length=2)
    target_count: int = Field(default=50, ge=50, le=100)


class CompleteQuestionRequest(BaseModel):
    completed: bool


def _client() -> OpenAI:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured on the backend.")
    return OpenAI(api_key=key)


@router.get("/catalog")
def question_bank_catalog(db: Session = Depends(get_db)):
    rows = (
        db.query(
            QuestionBankItem.role_title,
            QuestionBankItem.topic,
            func.count(QuestionBankItem.id),
        )
        .group_by(QuestionBankItem.role_title, QuestionBankItem.topic)
        .order_by(QuestionBankItem.role_title, QuestionBankItem.topic)
        .all()
    )

    return {
        "catalog": [
            {"role_title": role, "topic": topic, "count": count}
            for role, topic, count in rows
        ]
    }


@router.get("")
def list_questions(
    role_title: Optional[str] = None,
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(QuestionBankItem)

    if role_title:
        query = query.filter(QuestionBankItem.role_title == role_title)
    if topic:
        query = query.filter(QuestionBankItem.topic == topic)
    if difficulty and difficulty != "All":
        query = query.filter(QuestionBankItem.difficulty == difficulty)
    if search:
        value = f"%{search.strip()}%"
        query = query.filter(
            QuestionBankItem.question_text.ilike(value)
            | QuestionBankItem.topic.ilike(value)
            | QuestionBankItem.role_title.ilike(value)
        )

    questions = query.order_by(QuestionBankItem.id.asc()).all()

    return {
        "questions": [
            {
                "id": item.id,
                "role_title": item.role_title,
                "topic": item.topic,
                "question": item.question_text,
                "question_type": item.question_type,
                "difficulty": item.difficulty,
                "answer_explanation": item.answer_explanation,
            }
            for item in questions
        ]
    }


@router.post("/generate")
def generate_question_bank(
    payload: GenerateQuestionBankRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate and persist a role/topic question bank using OpenAI.

    The UI contains no question content. Questions are generated once and stored
    in the database so subsequent requests read real persisted records.
    """

    existing = (
        db.query(QuestionBankItem)
        .filter(
            QuestionBankItem.role_title == payload.role_title.strip(),
            QuestionBankItem.topic == payload.topic.strip(),
        )
        .all()
    )

    if len(existing) >= payload.target_count:
        return {"created": 0, "total": len(existing), "message": "Question bank already has enough questions."}

    client = _client()
    existing_text = {item.question_text.strip().lower() for item in existing}
    created = 0
    attempts = 0

    while len(existing) + created < payload.target_count and attempts < 5:
        attempts += 1
        remaining = payload.target_count - len(existing) - created
        batch_size = min(remaining, 25)

        prompt = f"""
Create {batch_size} distinct technical interview questions for this role and topic.

ROLE: {payload.role_title.strip()}
TOPIC: {payload.topic.strip()}

Requirements:
- Questions must be genuinely relevant to the role and topic.
- Mix Easy, Medium, and Hard naturally.
- Include conceptual, practical, debugging, and coding questions where appropriate.
- Do not repeat or paraphrase another question.
- Do not include answers in the question text.
- Return concise answer/explanation guidance separately.

Return ONLY JSON:
{{
  "questions": [
    {{
      "question": "...",
      "question_type": "conceptual|practical|coding|system_design",
      "difficulty": "Easy|Medium|Hard",
      "answer_explanation": "..."
    }}
  ]
}}
"""

        try:
            response: Any = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are an expert technical interview question-bank author."},
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
                response_format={"type": "json_object"},
            )
            raw = response.choices[0].message.content or "{}"
            data = json.loads(raw)
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Question generation failed: {exc}")

        for item in data.get("questions", []):
            if not isinstance(item, dict):
                continue
            text = str(item.get("question", "")).strip()
            if not text or text.lower() in existing_text:
                continue
            difficulty = str(item.get("difficulty", "Medium")).title()
            if difficulty not in {"Easy", "Medium", "Hard"}:
                difficulty = "Medium"
            question = QuestionBankItem(
                role_title=payload.role_title.strip(),
                topic=payload.topic.strip(),
                question_text=text,
                question_type=str(item.get("question_type", "conceptual")),
                difficulty=difficulty,
                answer_explanation=str(item.get("answer_explanation", "")).strip(),
            )
            db.add(question)
            existing_text.add(text.lower())
            created += 1
            if len(existing) + created >= payload.target_count:
                break

        db.commit()

    total = (
        db.query(QuestionBankItem)
        .filter(
            QuestionBankItem.role_title == payload.role_title.strip(),
            QuestionBankItem.topic == payload.topic.strip(),
        )
        .count()
    )

    if total < payload.target_count:
        raise HTTPException(
            status_code=502,
            detail=f"Generated {total} unique questions; could not reach {payload.target_count}. Run generation again to fill the remaining questions.",
        )

    return {"created": created, "total": total, "message": "Question bank generated and saved."}


@router.post("/{question_id}/complete")
def set_question_completion(
    question_id: int,
    payload: CompleteQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    question = db.query(QuestionBankItem).filter(QuestionBankItem.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    record = (
        db.query(QuestionBankProgress)
        .filter(
            QuestionBankProgress.user_id == current_user.id,
            QuestionBankProgress.question_id == question_id,
        )
        .first()
    )

    if payload.completed and not record:
        db.add(QuestionBankProgress(user_id=current_user.id, question_id=question_id))
    elif not payload.completed and record:
        db.delete(record)

    db.commit()
    return {"completed": payload.completed}


@router.get("/completed")
def completed_questions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows = (
        db.query(QuestionBankProgress.question_id)
        .filter(QuestionBankProgress.user_id == current_user.id)
        .all()
    )
    return {"question_ids": [row[0] for row in rows]}
