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


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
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