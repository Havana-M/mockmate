import os
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.db.database import engine, Base
from app.api.auth import router as auth_router
from app.api.code import router as code_router
from app.api.explore import router as explore_router
from app.api.feedback import router as feedback_router
from app.api.interview import router as interview_router
from app.api.progress import router as progress_router
from app.api.question_bank import router as question_bank_router
from app.api.resume import router as resume_router
from app.api.snippets import router as snippets_router


# ============================================================
# DATABASE
# ============================================================

# Automatically create all database tables on server startup
Base.metadata.create_all(bind=engine)

def _ensure_database_columns():
    from sqlalchemy import inspect, text
    with engine.connect() as conn:
        try:
            session_columns = {column["name"] for column in inspect(engine).get_columns("interview_sessions")}
            if "question_limit" not in session_columns:
                conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN question_limit INTEGER NOT NULL DEFAULT 10"))

            feedback_columns = {column["name"] for column in inspect(engine).get_columns("feedbacks")}
            if "relevance_score" not in feedback_columns:
                conn.execute(text("ALTER TABLE feedbacks ADD COLUMN relevance_score FLOAT"))
            conn.commit()

            # interview_sessions
            res = conn.execute(text("PRAGMA table_info(interview_sessions)")).fetchall()
            if res:
                cols = {row[1] for row in res}
                if "selected_project" not in cols:
                    conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN selected_project VARCHAR(255)"))
                if "final_report" not in cols:
                    conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN final_report JSON"))

            # questions
            q_res = conn.execute(text("PRAGMA table_info(questions)")).fetchall()
            if q_res:
                q_cols = {row[1] for row in q_res}
                if "model_answer" not in q_cols:
                    conn.execute(text("ALTER TABLE questions ADD COLUMN model_answer TEXT"))
                if "explanation" not in q_cols:
                    conn.execute(text("ALTER TABLE questions ADD COLUMN explanation TEXT"))

            # question_bank_items
            qb_res = conn.execute(text("PRAGMA table_info(question_bank_items)")).fetchall()
            if qb_res:
                qb_cols = {row[1] for row in qb_res}
                if "correct_answer" not in qb_cols:
                    conn.execute(text("ALTER TABLE question_bank_items ADD COLUMN correct_answer TEXT"))
                if "explanation" not in qb_cols:
                    conn.execute(text("ALTER TABLE question_bank_items ADD COLUMN explanation TEXT"))
                conn.execute(text("UPDATE question_bank_items SET correct_answer = answer_explanation WHERE (correct_answer IS NULL OR correct_answer = '') AND answer_explanation IS NOT NULL"))
                conn.execute(text("UPDATE question_bank_items SET explanation = answer_explanation WHERE (explanation IS NULL OR explanation = '') AND answer_explanation IS NOT NULL"))

            conn.commit()
        except Exception as exc:
            print("DB Schema Migration Warning:", exc)

_ensure_database_columns()


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="MockMate AI Engine",
    description="Fullstack AI Mock Interview & Career Readiness Backend API",
    version="1.0.0",
)


# ============================================================
# CORS
# ============================================================

origins = [
    # Local development
    "http://localhost:3000",
    "http://127.0.0.1:3000",

    # Vercel production deployments
    "https://mockmate-git-main-havana-ms-projects.vercel.app",
    "https://mockmate-weld.vercel.app",
]

env_frontend = os.getenv("FRONTEND_URL", "").strip()
if env_frontend and env_frontend not in origins:
    origins.append(env_frontend)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins if origins else ["*"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# API ROUTERS
# ============================================================

app.include_router(auth_router)
app.include_router(resume_router)
app.include_router(interview_router)
app.include_router(code_router)
app.include_router(feedback_router)
app.include_router(snippets_router)
app.include_router(explore_router)
app.include_router(question_bank_router)
app.include_router(progress_router)



# ============================================================
# ROOT ENDPOINT
# ============================================================

@app.get("/")
def read_root():
    return {
        "message": "Welcome to MockMate AI API Engine",
        "docs": "/docs",
    }


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "MockMate AI Engine",
        "version": "1.0.0",
    }