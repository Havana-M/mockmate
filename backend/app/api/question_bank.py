import json
import os
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from openai import APIConnectionError, APITimeoutError, OpenAI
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
    target_count: int = Field(default=10, ge=1, le=10)


class CompleteQuestionRequest(BaseModel):
    completed: bool


def _client() -> OpenAI:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not configured on the backend.")
    return OpenAI(api_key=key, timeout=45.0, max_retries=0)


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
    """Generate and persist one batch of up to 10 relevant interview questions.

    Every question includes a concise correct answer and explanation. Existing questions
    are used to reject duplicates without asking the model for another batch in this request.
    """

    clean_role = payload.role_title.strip()
    clean_topic = payload.topic.strip()
    requested_diff = (payload.difficulty or "Medium").strip().title()

    existing_rows = (
        db.query(QuestionBankItem.id, QuestionBankItem.question_text)
        .filter(
            func.lower(QuestionBankItem.role_title) == clean_role.lower(),
            func.lower(QuestionBankItem.topic) == clean_topic.lower(),
        )
        .order_by(QuestionBankItem.id.desc())
        .all()
    )

    client = _client()
    existing_text = {" ".join((item.question_text or "").strip().lower().split()) for item in existing_rows}
    target_to_create = payload.target_count
    created = 0
    created_ids = []

    if requested_diff in {"Easy", "Medium", "Hard"}:
        diff_instruction = f"- All questions MUST strictly be {requested_diff} difficulty level."
    else:
        diff_instruction = "- Naturally balance difficulty across Easy, Medium, and Hard."

    prompt = f"""
Create exactly {target_to_create} distinct, high-quality technical interview questions for this role and topic.

ROLE: {clean_role}
TOPIC: {clean_topic}
DIFFICULTY: {requested_diff}

Requirements:
- Questions must be genuinely relevant and insightful for the role and topic.
{diff_instruction}
- Include conceptual, practical, scenario-based, and problem-solving questions.
- Do not repeat or paraphrase any of these recent existing questions: {json.dumps([item.question_text for item in existing_rows[:40]])}
- Every question MUST include:
    1. "correct_answer": A direct and accurate answer in 2-4 sentences.
    2. "explanation": A clear explanation in 2-3 sentences with practical context or caveats.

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
                {"role": "system", "content": "You are an expert technical interview question-bank author. Return concise, accurate questions and answers."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.5,
            max_tokens=3500,
            response_format={"type": "json_object"},
        )
        raw = response.choices[0].message.content or "{}"
        data = json.loads(raw)
    except APITimeoutError as exc:
        raise HTTPException(status_code=504, detail="Question generation timed out. Please try loading this batch again.") from exc
    except APIConnectionError as exc:
        raise HTTPException(status_code=502, detail="Could not connect to the question-generation service. Please try again.") from exc
    except (json.JSONDecodeError, KeyError, TypeError, IndexError) as exc:
        raise HTTPException(status_code=502, detail="The question-generation service returned an invalid response. Please try again.") from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Question generation failed. Please try again.") from exc

    raw_questions = data.get("questions", []) if isinstance(data, dict) else []
    for item in raw_questions:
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
        db.flush()
        created_ids.append(question.id)
        existing_text.add(norm)
        created += 1
        if created >= target_to_create:
            break

    if not created:
        db.rollback()
        raise HTTPException(status_code=502, detail="No new questions were generated. Please try again.")

    db.commit()

    total = len(existing_rows) + created
    created_questions = db.query(QuestionBankItem).filter(QuestionBankItem.id.in_(created_ids)).order_by(QuestionBankItem.id.asc()).all()

    return {
        "created": created,
        "total": total,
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
            for item in created_questions
        ],
        "message": f"Added {created} new questions ({total} total for this role and topic).",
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
