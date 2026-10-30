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
    role_title: str = Field(min_length=1)
    topic: str = Field(min_length=1)
    difficulty: Optional[str] = Field(default="Medium")
    target_count: Optional[int] = Field(default=50, ge=1)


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
                "correct_answer": item.correct_answer or item.answer_explanation or "",
                "explanation": item.explanation or item.answer_explanation or "",
                "answer_explanation": item.answer_explanation or item.explanation or "",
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
    """Generate and persist a minimum of 50 relevant interview questions using OpenAI.

    Every question includes a correct answer and a clear explanation.
    Duplicates are avoided by comparing against existing questions.
    """

    clean_role = payload.role_title.strip()
    clean_topic = payload.topic.strip()
    requested_diff = (payload.difficulty or "Medium").strip().title()

    existing = (
        db.query(QuestionBankItem)
        .filter(
            func.lower(QuestionBankItem.role_title) == clean_role.lower(),
            func.lower(QuestionBankItem.topic) == clean_topic.lower(),
        )
        .all()
    )

    client = _client()
    existing_text = {" ".join(item.question_text.strip().lower().split()) for item in existing}
    
    # Generate at least 50 questions
    target_to_create = max(50, payload.target_count or 50)
    created = 0
    attempts = 0

    if requested_diff in {"Easy", "Medium", "Hard"}:
        diff_instruction = f"- All questions MUST strictly be {requested_diff} difficulty level."
    else:
        diff_instruction = "- Naturally balance difficulty across Easy, Medium, and Hard."

    while created < target_to_create and attempts < 7:
        attempts += 1
        remaining = target_to_create - created
        batch_size = min(remaining, 25)
        ask_count = max(batch_size, 5)

        prompt = f"""
Create {ask_count} distinct, high-quality technical interview questions for this role and topic.

ROLE: {clean_role}
TOPIC: {clean_topic}
DIFFICULTY: {requested_diff}

Requirements:
- Questions must be genuinely relevant and insightful for the role and topic.
{diff_instruction}
- Include conceptual, practical, scenario-based, and problem-solving questions.
- Every question MUST be unique and not repeat or paraphrase existing questions.
- Every question MUST include:
  1. "correct_answer": A direct, accurate, and comprehensive correct answer.
  2. "explanation": A clear and detailed explanation that breaks down why the answer is correct, how it functions in real-world scenarios, and important caveats or best practices.

Return ONLY a valid JSON object matching this schema:
{{
  "questions": [
    {{
      "question": "The interview question text",
      "question_type": "conceptual|practical|coding|system_design",
      "difficulty": "{requested_diff if requested_diff in {'Easy', 'Medium', 'Hard'} else 'Easy|Medium|Hard'}",
      "correct_answer": "Accurate, complete answer",
      "explanation": "Clear in-depth explanation and reasoning"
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
            if not text:
                continue
            norm = " ".join(text.lower().split())
            if norm in existing_text:
                continue

            if requested_diff in {"Easy", "Medium", "Hard"}:
                difficulty = requested_diff
            else:
                difficulty = str(item.get("difficulty", "Medium")).strip().title()
                if difficulty not in {"Easy", "Medium", "Hard"}:
                    difficulty = "Medium"

            correct_answer = str(item.get("correct_answer", "") or item.get("answer", "")).strip()
            explanation = str(item.get("explanation", "") or item.get("answer_explanation", "")).strip()
            if not correct_answer and explanation:
                correct_answer = explanation
            if not explanation and correct_answer:
                explanation = correct_answer

            combined_explanation = (
                f"Answer: {correct_answer}\n\nExplanation: {explanation}"
                if (correct_answer and explanation and correct_answer != explanation)
                else (correct_answer or explanation)
            )

            question = QuestionBankItem(
                role_title=clean_role,
                topic=clean_topic,
                question_text=text,
                question_type=str(item.get("question_type", "conceptual")),
                difficulty=difficulty,
                correct_answer=correct_answer,
                explanation=explanation,
                answer_explanation=combined_explanation,
            )
            db.add(question)
            existing_text.add(norm)
            created += 1
            if created >= target_to_create:
                break

        db.commit()

    total = (
        db.query(QuestionBankItem)
        .filter(
            func.lower(QuestionBankItem.role_title) == clean_role.lower(),
            func.lower(QuestionBankItem.topic) == clean_topic.lower(),
        )
        .count()
    )

    if created < target_to_create and total < 50:
        raise HTTPException(
            status_code=502,
            detail=f"Generated {created} questions; could not reach minimum 50. Please try again.",
        )

    return {
        "created": created,
        "total": total,
        "message": f"Question bank generated and saved ({created} new questions added, {total} total).",
    }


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
