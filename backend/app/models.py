from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    Float,
    JSON
)
from sqlalchemy.orm import relationship

from app.db.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=utc_now)

    resumes = relationship(
        "Resume",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    sessions = relationship(
        "InterviewSession",
        back_populates="user",
        cascade="all, delete-orphan"
    )


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    file_name = Column(String(255), nullable=False)
    parsed_text = Column(Text, nullable=False)
    skills = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utc_now)

    user = relationship(
        "User",
        back_populates="resumes"
    )


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    role_title = Column(String(255), nullable=False)
    track_type = Column(String(50), nullable=False)
    difficulty = Column(String(50), nullable=False)
    question_limit = Column(Integer, nullable=False, default=10)
    overall_score = Column(Float, default=0.0)
    status = Column(String(50), default="in_progress")
    selected_project = Column(String(255), nullable=True)
    final_report = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utc_now)
    completed_at = Column(DateTime, nullable=True)

    user = relationship(
        "User",
        back_populates="sessions"
    )

    questions = relationship(
        "Question",
        back_populates="session",
        cascade="all, delete-orphan"
    )

    feedbacks = relationship(
        "Feedback",
        back_populates="session",
        cascade="all, delete-orphan"
    )


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(
        Integer,
        ForeignKey("interview_sessions.id"),
        nullable=False
    )
    question_text = Column(Text, nullable=False)
    question_type = Column(String(50), default="voice")
    difficulty = Column(String(50), default="Medium")
    ideal_answer = Column(Text, nullable=True)
    model_answer = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)

    session = relationship(
        "InterviewSession",
        back_populates="questions"
    )

    code_submissions = relationship(
        "CodeSubmission",
        back_populates="question",
        cascade="all, delete-orphan"
    )


class CodeSubmission(Base):
    __tablename__ = "code_submissions"

    id = Column(Integer, primary_key=True, index=True)

    question_id = Column(
        Integer,
        ForeignKey("questions.id"),
        nullable=True
    )

    source_code = Column(
        Text,
        nullable=False
    )

    language = Column(
        String(50),
        default="python"
    )

    execution_status = Column(
        String(50),
        default="passed"
    )

    ai_feedback = Column(
        Text,
        nullable=True
    )

    created_at = Column(
        DateTime,
        default=utc_now
    )

    question = relationship(
        "Question",
        back_populates="code_submissions"
    )


class CodeSnippet(Base):
    __tablename__ = "code_snippets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    language = Column(String(50), nullable=False, default="Python")
    tags = Column(JSON, nullable=True)
    code = Column(Text, nullable=False)
    favorite = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)


class Feedback(Base):
    __tablename__ = "feedbacks"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(
        Integer,
        ForeignKey("interview_sessions.id"),
        nullable=False
    )

    question_id = Column(
        Integer,
        ForeignKey("questions.id"),
        nullable=True
    )

    user_transcript = Column(
        Text,
        nullable=True
    )

    technical_score = Column(
        Float,
        default=0.0
    )

    relevance_score = Column(
        Float,
        nullable=True
    )

    communication_score = Column(
        Float,
        default=0.0
    )

    star_score = Column(
        Float,
        default=0.0
    )

    strengths = Column(
        JSON,
        nullable=True
    )

    weaknesses = Column(
        JSON,
        nullable=True
    )

    improved_answer = Column(
        Text,
        nullable=True
    )

    created_at = Column(
        DateTime,
        default=utc_now
    )

    session = relationship(
        "InterviewSession",
        back_populates="feedbacks"
    )


class QuestionBankItem(Base):
    __tablename__ = "question_bank_items"

    id = Column(Integer, primary_key=True, index=True)
    role_title = Column(String(255), nullable=False, index=True)
    topic = Column(String(255), nullable=False, index=True)
    question_text = Column(Text, nullable=False)
    question_type = Column(String(50), default="conceptual")
    difficulty = Column(String(50), default="Medium")
    correct_answer = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)
    answer_explanation = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utc_now)


class QuestionBankProgress(Base):
    __tablename__ = "question_bank_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("question_bank_items.id"), nullable=False, index=True)
    completed_at = Column(DateTime, default=utc_now)


class UserCodingPreference(Base):
    __tablename__ = "user_coding_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True, index=True)
    difficulty = Column(String(50), nullable=False, default="Medium")
    topics = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)


class DSAQuestion(Base):
    __tablename__ = "dsa_questions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    difficulty = Column(String(50), nullable=False, index=True, default="Medium")
    topic = Column(String(100), nullable=False, index=True, default="Arrays")
    description = Column(Text, nullable=False)
    input_format = Column(Text, nullable=True)
    output_format = Column(Text, nullable=True)
    sample_input = Column(Text, nullable=True)
    sample_output = Column(Text, nullable=True)
    explanation = Column(Text, nullable=True)
    constraints = Column(Text, nullable=True)
    starter_code = Column(JSON, nullable=True)
    solution_code = Column(Text, nullable=True)
    test_cases = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utc_now)
