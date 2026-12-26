import json
import os
import re
import subprocess
import sys
import tempfile
import time
import random
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
load_dotenv()

from fastapi import APIRouter, Depends, HTTPException, Request, status
from openai import OpenAI
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.api.auth import get_current_user
from app.core.security import decode_access_token
from app.db.database import get_db
from ..models import CodeSnippet, DSAQuestion, Resume, User, UserCodingPreference
from .dsa_library import (
    DEFAULT_TOPICS,
    DIFFICULTY_GUIDELINES,
    CURATED_QUESTIONS,
    seed_default_questions,
)

router = APIRouter(prefix="/api/code", tags=["Coding Assessment Engine"])


class SavePreferencesRequest(BaseModel):
    difficulty: str = Field(default="Medium")
    topics: List[str] = Field(default_factory=list)


class GenerateDSAQuestionRequest(BaseModel):
    difficulty: Optional[str] = None
    topic: Optional[str] = None
    topics: Optional[List[str]] = None  # multi-topic support
    language: Optional[str] = None  # preferred language hint
    force_new: bool = False


class RunCodeRequest(BaseModel):
    code: str = Field(min_length=1)
    language: str = Field(default="python")
    stdin: Optional[str] = ""
    expected_output: Optional[str] = None
    question_id: Optional[int] = None


class SubmitDSARequest(BaseModel):
    question_id: Optional[int] = None
    code: str = Field(min_length=1)
    language: str = Field(default="python")
    title: Optional[str] = None
    topic: Optional[str] = "DSA"
    difficulty: Optional[str] = "Medium"
    save_to_snippets: bool = True


def _client() -> Optional[OpenAI]:
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        return None
    return OpenAI(api_key=key)


def get_optional_user(request: Request, db: Session = Depends(get_db)) -> Optional[User]:
    """Helper to authenticate logged in user if Bearer token is provided, without throwing 401."""
    auth = request.headers.get("Authorization")
    if not auth or not auth.startswith("Bearer "):
        return None
    token = auth.split(" ")[1]
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        return None
    try:
        user_id = int(payload["sub"])
        return db.query(User).filter(User.id == user_id).first()
    except Exception:
        return None


def _compare_outputs(actual: str, expected: str) -> bool:
    """Robust output comparator for DSA test-cases."""
    if actual == expected:
        return True

    # 1. Clean line-by-line whitespace
    a_lines = [l.strip() for l in actual.strip().splitlines() if l.strip()]
    e_lines = [l.strip() for l in expected.strip().splitlines() if l.strip()]
    if a_lines == e_lines:
        return True

    a_clean = "\n".join(a_lines)
    e_clean = "\n".join(e_lines)
    if a_clean == e_clean:
        return True

    # 2. Case insensitive compare (for booleans 'true' vs 'True')
    if a_clean.lower() == e_clean.lower():
        return True

    # 3. Spacing normalization inside arrays / space-separated numbers
    a_norm = re.sub(r'\s+', ' ', re.sub(r'\s*,\s*', ',', a_clean))
    e_norm = re.sub(r'\s+', ' ', re.sub(r'\s*,\s*', ',', e_clean))
    if a_norm == e_norm:
        return True

    # 4. JSON parse compare (for lists / dicts / numbers)
    try:
        if json.loads(a_clean) == json.loads(e_clean):
            return True
    except Exception:
        pass

    return False


# ============================================================
# TOPICS & PREFERENCES ENDPOINTS
# ============================================================

@router.get("/topics")
def get_available_topics():
    """Return all 14 standard coding topics."""
    return {"topics": DEFAULT_TOPICS}


@router.get("/preferences")
def get_user_preferences(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    pref: Any = (
        db.query(UserCodingPreference)
        .filter(UserCodingPreference.user_id == current_user.id)
        .first()
    )
    if not pref:
        return {
            "difficulty": "Medium",
            "topics": ["Arrays", "Strings", "Dynamic Programming"],
            "available_topics": DEFAULT_TOPICS,
        }

    return {
        "difficulty": pref.difficulty,
        "topics": pref.topics or ["Arrays", "Strings"],
        "available_topics": DEFAULT_TOPICS,
    }


@router.post("/preferences")
def save_user_preferences(
    payload: SavePreferencesRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    difficulty = payload.difficulty.strip().title()
    if difficulty not in {"Easy", "Medium", "Hard"}:
        difficulty = "Medium"

    topics = [t.strip() for t in payload.topics if t.strip()]
    if not topics:
        topics = ["Arrays", "Strings"]

    pref: Any = (
        db.query(UserCodingPreference)
        .filter(UserCodingPreference.user_id == current_user.id)
        .first()
    )

    if pref:
        setattr(pref, "difficulty", difficulty)
        setattr(pref, "topics", topics)
    else:
        pref = UserCodingPreference(
            user_id=current_user.id,
            difficulty=difficulty,
            topics=topics,
        )
        db.add(pref)

    db.commit()
    db.refresh(pref)

    return {
        "message": "Preferences saved successfully",
        "difficulty": pref.difficulty,
        "topics": pref.topics,
    }


# ============================================================
# DYNAMIC AI DSA GENERATION ENGINE
# ============================================================

def _generate_dynamic_fallback(topic: str, difficulty: str) -> Dict[str, Any]:
    """Find a curated fallback matching topic and difficulty or create an algorithmic challenge."""
    # First check curated questions for a matching topic & difficulty
    for q in CURATED_QUESTIONS:
        if q["topic"].lower() == topic.lower() and q["difficulty"].lower() == difficulty.lower():
            return dict(q)

    # Secondary check: matching topic
    for q in CURATED_QUESTIONS:
        if q["topic"].lower() == topic.lower():
            return dict(q)

    seed_num = random.randint(100, 999)
    title = f"{topic} {difficulty} Challenge #{seed_num}"
    return {
        "title": title,
        "difficulty": difficulty,
        "topic": topic,
        "description": f"Given an input sequence representing data for {topic}, write an efficient solution algorithm adhering to {difficulty} difficulty constraints.\n\nInput format: Space-separated values on single line.\nOutput format: Single result value.",
        "input_format": "Line 1: Space-separated input items",
        "output_format": "Line 1: Processed result",
        "sample_input": "1 2 3 4 5",
        "sample_output": "15",
        "explanation": f"Sum of elements in the sample input sequence is 15.",
        "constraints": "1 <= N <= 10^5, -10^9 <= value <= 10^9",
        "starter_code": {
            "python": f"# {title} ({difficulty})\nimport sys\n\ndef solve(data):\n    # Write optimal solution for {topic}\n    return sum(data)\n\nif __name__ == '__main__':\n    raw = sys.stdin.read().strip()\n    if raw:\n        data = list(map(int, raw.split()))\n        print(solve(data))\n",
            "javascript": f"// {title} ({difficulty})\nfunction solve(data) {{\n    return data.reduce((a, b) => a + b, 0);\n}}\n",
            "cpp": f"// {title} ({difficulty})\n#include <iostream>\nusing namespace std;\nint main() {{\n    return 0;\n}}\n",
            "java": f"// {title} ({difficulty})\nimport java.util.*;\npublic class Main {{\n    public static void main(String[] args) {{\n        Scanner sc = new Scanner(System.in);\n    }}\n}}\n",
        },
        "solution_code": "def solve(data):\n    return sum(data)",
        "test_cases": [
            {"input": "1 2 3 4 5", "expected": "15"},
            {"input": "10 20 30", "expected": "60"},
            {"input": "0", "expected": "0"}
        ]
    }


@router.post("/generate-dsa")
def generate_dsa_question(
    payload: GenerateDSAQuestionRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    current_user = get_optional_user(request, db)

    # 1. Determine target difficulty and topic
    difficulty = payload.difficulty
    topic = payload.topic
    topics_list = payload.topics or []

    if not difficulty or not topic:
        if current_user:
            pref: Any = (
                db.query(UserCodingPreference)
                .filter(UserCodingPreference.user_id == current_user.id)
                .first()
            )
            if pref:
                difficulty = difficulty or pref.difficulty
                if not topic:
                    pref_topics = getattr(pref, "topics", None) or []
                    if topics_list:
                        topic = random.choice(topics_list)
                    elif pref_topics:
                        topic = random.choice(pref_topics)

    if topics_list and not payload.topic:
        topic = random.choice(topics_list)

    difficulty = (difficulty or "Medium").strip().title()
    if difficulty not in {"Easy", "Medium", "Hard"}:
        difficulty = "Medium"

    topic = (topic or "Arrays").strip().title()
    # Normalize topic title against DEFAULT_TOPICS
    for dt in DEFAULT_TOPICS:
        if dt.lower() == topic.lower():
            topic = dt
            break

    preferred_language = (payload.language or "python").lower()

    # 2. Fetch candidate resume context if user is logged in
    resume_context = ""
    if current_user:
        latest_resume: Any = (
            db.query(Resume)
            .filter(Resume.user_id == current_user.id)
            .order_by(Resume.id.desc())
            .first()
        )
        if latest_resume:
            skills = getattr(latest_resume, "skills", None)
            text_snippet = (getattr(latest_resume, "parsed_text", "") or "")[:300]
            resume_context = f"\nCANDIDATE CONTEXT (adapt subtle context if relevant):\nSkills: {skills}\n"

    # 3. Retrieve Strict Difficulty Guideline
    diff_guideline = DIFFICULTY_GUIDELINES.get(
        difficulty,
        DIFFICULTY_GUIDELINES["Medium"]
    )

    # 4. Generate dynamically via OpenAI gpt-4o-mini
    client = _client()
    q_data = None

    if client:
        seed_id = random.randint(1000, 999999)
        prompt = f"""You are a Lead Technical Interviewer and LeetCode Problem Author.
Create a brand-new, unique LeetCode-style problem.
Variation Seed: {seed_id}

TARGET TOPIC: {topic}
TARGET DIFFICULTY: {difficulty}
PREFERRED LANGUAGE: {preferred_language}
{resume_context}

DIFFICULTY RULES (FOLLOW STRICTLY - DO NOT DEVIATE):
{diff_guideline}

CRITICAL EXECUTION REQUIREMENTS:
1. Provide a clear, realistic problem statement, formatted examples, and technical constraints.
2. Provide starter_code for python, javascript, cpp, and java.
3. CRITICAL FOR PYTHON STARTER CODE: The python starter code MUST include a solution function AND standard driver code reading input from sys.stdin and printing the result. This ensures it executes directly with standard input/output test cases.
   Example pattern:
   ```python
   import sys

   def solve(...):
       # TODO: Implement solution
       pass

   if __name__ == '__main__':
       # parse sys.stdin.read() and print(result)
   ```
4. The test_cases array MUST contain 3 to 5 realistic, accurate test cases with matching 'input' and 'expected' strings.
5. All input and output formats must be 100% deterministic so automated string/line comparison passes.

Return ONLY valid JSON matching this schema:
{{
  "title": "Problem Title",
  "difficulty": "{difficulty}",
  "topic": "{topic}",
  "description": "Clear problem statement detailing background, requirements, and logic.",
  "input_format": "Exact specification of stdin format",
  "output_format": "Exact specification of stdout format",
  "sample_input": "Exact sample input string",
  "sample_output": "Exact sample output string",
  "explanation": "Clear step-by-step walkthrough of sample input/output",
  "constraints": "Realistic LeetCode constraints (e.g. 1 <= n <= 10^4)",
  "starter_code": {{
     "python": "import sys\\n\\ndef solve(...):\\n    pass\\n\\nif __name__ == '__main__':\\n    # driver\\n",
     "javascript": "// JS starter\\n",
     "cpp": "// C++ starter\\n",
     "java": "// Java starter\\n"
  }},
  "solution_code": "Working Python solution that reads stdin and prints result",
  "test_cases": [
     {{"input": "sample input 1", "expected": "sample output 1"}},
     {{"input": "sample input 2", "expected": "sample output 2"}},
     {{"input": "sample input 3", "expected": "sample output 3"}}
  ]
}}
"""
        try:
            res: Any = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": "You are a senior algorithmic interview designer strictly adhering to LeetCode standards and exact difficulty levels."
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
                response_format={"type": "json_object"},
            )
            raw = res.choices[0].message.content or "{}"
            q_data = json.loads(raw)
        except Exception as exc:
            print(f"AI DSA Generation error: {exc}")
            q_data = None

    if not q_data or not isinstance(q_data, dict) or "title" not in q_data:
        q_data = _generate_dynamic_fallback(topic, difficulty)

    # Enforce strictly the requested difficulty and topic
    q_data["difficulty"] = difficulty
    q_data["topic"] = topic

    # 5. Persist to Database
    dsa_q = DSAQuestion(
        title=str(q_data.get("title", f"{topic} Challenge")),
        difficulty=str(q_data.get("difficulty", difficulty)),
        topic=str(q_data.get("topic", topic)),
        description=str(q_data.get("description", "")),
        input_format=str(q_data.get("input_format", "")),
        output_format=str(q_data.get("output_format", "")),
        sample_input=str(q_data.get("sample_input", "")),
        sample_output=str(q_data.get("sample_output", "")),
        explanation=str(q_data.get("explanation", "")),
        constraints=str(q_data.get("constraints", "")),
        starter_code=q_data.get("starter_code", {}),
        solution_code=str(q_data.get("solution_code", "")),
        test_cases=q_data.get("test_cases", []),
    )
    db.add(dsa_q)
    db.commit()
    db.refresh(dsa_q)

    return {
        "id": dsa_q.id,
        "title": dsa_q.title,
        "difficulty": dsa_q.difficulty,
        "topic": dsa_q.topic,
        "description": dsa_q.description,
        "input_format": dsa_q.input_format,
        "output_format": dsa_q.output_format,
        "sample_input": dsa_q.sample_input,
        "sample_output": dsa_q.sample_output,
        "explanation": dsa_q.explanation,
        "constraints": dsa_q.constraints,
        "starter_code": dsa_q.starter_code or {},
        "solution_code": dsa_q.solution_code,
        "test_cases": dsa_q.test_cases or [],
    }


@router.get("/dsa-questions")
def list_dsa_questions(
    topic: Optional[str] = None,
    difficulty: Optional[str] = None,
    search: Optional[str] = None,
    request: Request = None,
    db: Session = Depends(get_db),
):
    """List questions with filters, search, statistics, and solved status."""
    # Seed standard curated questions on first access if needed
    seed_default_questions(db)

    # Optional user auth check for solved questions
    current_user = get_optional_user(request, db) if request else None
    solved_q_ids = set()
    if current_user:
        submissions = (
            db.query(CodeSubmission.question_id)
            .filter(
                CodeSubmission.execution_status == "passed",
                CodeSubmission.question_id.isnot(None),
            )
            .all()
        )
        solved_q_ids = {s[0] for s in submissions if s[0]}

    # Build filtered query
    query = db.query(DSAQuestion)
    if topic and topic != "All":
        query = query.filter(DSAQuestion.topic == topic)
    if difficulty and difficulty != "All":
        query = query.filter(DSAQuestion.difficulty == difficulty)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                DSAQuestion.title.ilike(term),
                DSAQuestion.description.ilike(term),
                DSAQuestion.topic.ilike(term),
            )
        )

    all_questions = query.order_by(DSAQuestion.id.desc()).all()

    # Calculate overall stats across entire database
    all_db_questions = db.query(DSAQuestion.id, DSAQuestion.difficulty).all()
    total_count = len(all_db_questions)
    easy_count = sum(1 for q in all_db_questions if q[1] == "Easy")
    medium_count = sum(1 for q in all_db_questions if q[1] == "Medium")
    hard_count = sum(1 for q in all_db_questions if q[1] == "Hard")

    return {
        "questions": [
            {
                "id": q.id,
                "title": q.title,
                "difficulty": q.difficulty,
                "topic": q.topic,
                "description": q.description,
                "sample_input": q.sample_input,
                "sample_output": q.sample_output,
                "constraints": q.constraints,
                "test_cases_count": len(q.test_cases) if q.test_cases else 0,
                "is_solved": q.id in solved_q_ids,
            }
            for q in all_questions
        ],
        "stats": {
            "total": total_count,
            "easy": easy_count,
            "medium": medium_count,
            "hard": hard_count,
            "solved": len(solved_q_ids),
        },
        "topics": DEFAULT_TOPICS,
    }


@router.get("/dsa-questions/{question_id}")
def get_dsa_question(
    question_id: int,
    db: Session = Depends(get_db),
):
    """Retrieve full details of a single DSA problem."""
    q = db.query(DSAQuestion).filter(DSAQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")

    return {
        "id": q.id,
        "title": q.title,
        "difficulty": q.difficulty,
        "topic": q.topic,
        "description": q.description,
        "input_format": q.input_format,
        "output_format": q.output_format,
        "sample_input": q.sample_input,
        "sample_output": q.sample_output,
        "explanation": q.explanation,
        "constraints": q.constraints,
        "starter_code": q.starter_code or {},
        "solution_code": q.solution_code,
        "test_cases": q.test_cases or [],
        "created_at": q.created_at.isoformat() if q.created_at else None,
    }


# ============================================================
# CODE EXECUTION AND EVALUATION
# ============================================================

def _execute_python_code(code: str, stdin_data: str = "") -> Dict[str, Any]:
    """Execute Python code in a temporary subprocess with a timeout."""
    with tempfile.NamedTemporaryFile(suffix=".py", mode="w", delete=False) as temp:
        temp.write(code)
        temp_path = temp.name

    start_time = time.perf_counter()
    try:
        process = subprocess.run(
            [sys.executable, temp_path],
            input=stdin_data,
            capture_output=True,
            text=True,
            timeout=5,
        )
        runtime_ms = round((time.perf_counter() - start_time) * 1000, 1)
        return {
            "status": "success" if process.returncode == 0 else "error",
            "output": process.stdout if process.returncode == 0 else (process.stderr or process.stdout or "Execution error"),
            "exit_code": process.returncode,
            "runtime_ms": runtime_ms,
        }
    except subprocess.TimeoutExpired:
        return {
            "status": "error",
            "output": "Time Limit Exceeded: Execution timed out (5s limit exceeded).",
            "exit_code": -1,
            "runtime_ms": 5000.0,
        }
    except Exception as exc:
        return {
            "status": "error",
            "output": f"Execution failed: {str(exc)}",
            "exit_code": -1,
            "runtime_ms": 0.0,
        }
    finally:
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass


def _execute_javascript_code(code: str, stdin_data: str = "") -> Dict[str, Any]:
    suffix = ".mjs"
    with tempfile.NamedTemporaryFile(suffix=suffix, mode="w", delete=False) as temp:
        temp.write(code)
        temp_path = temp.name

    start_time = time.perf_counter()
    try:
        process = subprocess.run(
            ["node", temp_path],
            input=stdin_data,
            capture_output=True,
            text=True,
            timeout=5,
        )
        runtime_ms = round((time.perf_counter() - start_time) * 1000, 1)
        return {
            "status": "success" if process.returncode == 0 else "error",
            "output": process.stdout if process.returncode == 0 else (process.stderr or process.stdout or "Execution error"),
            "exit_code": process.returncode,
            "runtime_ms": runtime_ms,
        }
    except FileNotFoundError:
        return {
            "status": "error",
            "output": "Node.js was not found on the server.",
            "exit_code": -1,
            "runtime_ms": 0.0,
        }
    except subprocess.TimeoutExpired:
        return {
            "status": "error",
            "output": "Time Limit Exceeded: Execution timed out (5s limit exceeded).",
            "exit_code": -1,
            "runtime_ms": 5000.0,
        }
    finally:
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass


@router.post("/run")
def run_code(
    payload: RunCodeRequest,
    db: Session = Depends(get_db),
):
    """Run code against custom stdin or a specific test-case with LeetCode-style metrics."""
    lang = payload.language.lower()

    # Determine stdin and expected output
    stdin_data = payload.stdin or ""
    expected = (payload.expected_output or "").strip()

    if lang == "python":
        res = _execute_python_code(payload.code, stdin_data)
        actual = (res.get("output") or "").strip()

        passed = None
        if payload.expected_output is not None and expected != "":
            passed = _compare_outputs(actual, expected) if res.get("status") == "success" else False

        return {
            "status": res["status"],
            "output": res["output"],
            "actual": actual,
            "expected": expected,
            "passed": passed,
            "runtime_ms": res.get("runtime_ms", 0.0),
            "exit_code": res["exit_code"],
        }

    # For JavaScript local execution:
    if lang == "javascript":
        res = _execute_javascript_code(payload.code, stdin_data)
        actual = (res.get("output") or "").strip()
        passed = None
        if payload.expected_output is not None and expected != "":
            passed = _compare_outputs(actual, expected) if res.get("status") == "success" else False
        return {
            "status": res["status"],
            "output": res["output"],
            "actual": actual,
            "expected": expected,
            "passed": passed,
            "runtime_ms": res.get("runtime_ms", 0.0),
            "exit_code": res["exit_code"],
        }

    lang_label = payload.language.upper()
    return {
        "status": "info",
        "output": f"{lang_label} execution requires a local compiler on your machine.\n\nYour code is saved. Select Python to execute interactively and evaluate test cases.",
        "actual": "",
        "expected": expected,
        "passed": None,
        "runtime_ms": 0.0,
        "exit_code": 0,
    }


@router.post("/submit-dsa")
def submit_dsa_solution(
    payload: SubmitDSARequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """Evaluate candidate solution against all test-cases and generate OpenAI code review."""
    current_user = get_optional_user(request, db)

    question: Any = None
    if payload.question_id:
        question = db.query(DSAQuestion).filter(DSAQuestion.id == payload.question_id).first()

    # 1. Run execution against sample input
    sample_input = str(question.sample_input) if question and getattr(question, "sample_input", None) else ""
    lang = payload.language.lower()

    if lang == "python":
        run_res = _execute_python_code(payload.code, sample_input)
    elif lang == "javascript":
        run_res = _execute_javascript_code(payload.code, sample_input)
    else:
        run_res = {"status": "error", "output": f"{payload.language.upper()} execution requires a compiler available on the server. Please select Python or JavaScript.", "exit_code": -1, "runtime_ms": 0.0}

    passed = run_res["status"] == "success"

    # 2. Run against all hidden and visible test cases
    test_results: List[Dict[str, Any]] = []
    all_tests_passed = True
    total_runtime_ms = run_res.get("runtime_ms", 0.0)

    if question and getattr(question, "test_cases", None) and lang in {"python", "javascript"}:
        test_cases = question.test_cases or []
        for tc in test_cases:
            tc_input = str(tc.get("input", ""))
            expected = str(tc.get("expected", "")).strip()

            tc_res = (
                _execute_python_code(payload.code, tc_input)
                if lang == "python"
                else _execute_javascript_code(payload.code, tc_input)
            )
            actual = (tc_res.get("output") or "").strip()
            tc_passed = tc_res["status"] == "success" and _compare_outputs(actual, expected)

            if not tc_passed:
                all_tests_passed = False

            total_runtime_ms += tc_res.get("runtime_ms", 0.0)
            test_results.append({
                "input": tc_input,
                "expected": expected,
                "actual": actual,
                "passed": tc_passed,
                "runtime_ms": tc_res.get("runtime_ms", 0.0),
            })

    overall_passed = passed and (all_tests_passed if test_results else passed)

    # 3. Generate rich AI feedback via OpenAI gpt-4o-mini
    ai_feedback = ""
    client = _client()
    if client:
        q_title = question.title if question else (payload.title or "DSA Problem")
        q_desc = question.description if question else "No description available."
        q_topic = question.topic if question else (payload.topic or "DSA")
        q_diff = question.difficulty if question else (payload.difficulty or "Medium")
        q_constraints = question.constraints if question else ""

        test_summary = ""
        if test_results:
            passed_count = sum(1 for t in test_results if t["passed"])
            test_summary = f"Test Cases: {passed_count}/{len(test_results)} passed.\n"
            for i, t in enumerate(test_results, 1):
                status_icon = "✅ PASS" if t["passed"] else "❌ FAIL"
                test_summary += f"  Test {i}: {status_icon} | Expected: '{str(t['expected'])[:40]}' | Got: '{str(t['actual'])[:40]}' ({t.get('runtime_ms', 0)}ms)\n"

        eval_prompt = f"""You are a Lead Software Engineer and Technical Interviewer conducting a thorough code review.

Problem: {q_title}
Topic: {q_topic} | Difficulty: {q_diff}
Description: {q_desc[:600]}
Constraints: {q_constraints}

Candidate's Code ({payload.language}):
```
{payload.code[:2500]}
```

Execution Status: {'ACCEPTED (All Tests Passed)' if overall_passed else 'FAILED (Some Tests Failed)'}
{test_summary}

Provide a structured, insightful LeetCode-style code review:
1. **Verdict & Correctness**: Clear assessment. Did it pass all edge cases?
2. **Time Complexity**: Exact Big-O time complexity (e.g. O(N), O(N log N)). Explain why.
3. **Space Complexity**: Exact Big-O space complexity (e.g. O(1), O(N)). Explain why.
4. **Code Quality**: Naming, modularity, readability, and idiomatic practices.
5. **Optimizations & Alternative Approaches**: Concrete recommendations to make it faster, cleaner, or more optimal.
6. **Interview Takeaway**: A quick senior interviewer summary tip.

Keep it direct, professional, and formatted in clear sections."""

        try:
            ai_res: Any = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are a senior software engineer conducting a technical interview code review."},
                    {"role": "user", "content": eval_prompt},
                ],
                temperature=0.3,
                max_tokens=950,
            )
            ai_feedback = ai_res.choices[0].message.content or ""
        except Exception as exc:
            print(f"AI feedback generation error: {exc}")
            ai_feedback = (
                f"Execution: {'✅ ACCEPTED' if overall_passed else '❌ FAILED'}\n"
                f"{test_summary}\n"
                "AI analysis unavailable. Please check your OpenAI API key."
            )
    else:
        ai_feedback = (
            f"Execution: {'✅ ACCEPTED' if overall_passed else '❌ FAILED'}\n"
            f"{'' if not test_results else f'Test Cases: {sum(1 for t in test_results if t["passed"])}/{len(test_results)} passed.'}\n"
            "Configure OPENAI_API_KEY in backend/.env to enable automated AI code reviews."
        )

    # DSA submissions use DSAQuestion records; CodeSubmission is for
    # interview questions and cannot safely reference those IDs.

    # 4. Save as reusable code snippet in DB
    snippet_id: Optional[int] = None
    if payload.save_to_snippets and current_user:
        title = payload.title or (question.title if question else "DSA Solution")
        topic = payload.topic or (question.topic if question else "DSA")
        diff = payload.difficulty or (question.difficulty if question else "Medium")

        snippet: Any = CodeSnippet(
            user_id=current_user.id,
            title=f"{title} ({diff})",
            language=payload.language.title(),
            tags=["DSA", topic, diff],
            code=payload.code,
            favorite=1 if overall_passed else 0,
        )
        db.add(snippet)
        db.commit()
        db.refresh(snippet)
        snippet_id = int(snippet.id)
    else:
        db.commit()

    passed_count = sum(1 for t in test_results if t["passed"]) if test_results else (1 if overall_passed else 0)
    total_count = len(test_results) if test_results else 1

    return {
        "status": "passed" if overall_passed else "failed",
        "output": run_res["output"],
        "ai_feedback": ai_feedback,
        "test_results": test_results,
        "passed_count": passed_count,
        "total_count": total_count,
        "runtime_ms": round(total_runtime_ms, 1),
        "saved_snippet_id": snippet_id,
        "message": "Solution accepted and saved to your Code Snippets!" if overall_passed and snippet_id else "Solution evaluated.",
    }
