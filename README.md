# 🤖 MockMate — Full-Stack AI Interview & Career Readiness Platform

<p align="center">
  <img src="frontend/public/globe.svg" alt="MockMate Logo" width="80" height="80" />
</p>

<p align="center">
  <strong>Master your next technical & behavioral interview with personalized AI feedback, live coding rounds, and real-time resume analysis.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.3-black?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-0.109-009688?style=for-the-badge&logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python" alt="Python" />
  <img src="https://img.shields.io/badge/TailwindCSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css" alt="TailwindCSS" />
  <img src="https://img.shields.io/badge/OpenAI-GPT--4o-412991?style=for-the-badge&logo=openai" alt="OpenAI" />
</p>

---

## ✨ Features

### 🎙️ 1. AI-Powered Mock Interviews
- Tailored question generation adapted to your **target job role**, **difficulty level**, and **uploaded resume**.
- Covers both **System Design / Technical** and **Behavioral** rounds.
- Real-time response recording and transcript evaluation.

### 📊 2. In-Depth STAR Feedback & Scoring
- Instant evaluation using the **STAR Method** (Situation, Task, Action, Result).
- Granular breakdown of **Technical Depth**, **Communication**, and **Strengths & Weaknesses**.
- AI-generated **ideal answer models** for every question.

### 💻 3. Interactive Coding Round (Monaco Editor)
- Built-in multi-language code editor powered by **Monaco Editor** (VS Code in your browser).
- Algorithmic and Data Structures (DSA) problems tailored to your target company profile.
- Live test case execution and runtime evaluation via **Judge0 API**.

### 📄 4. AI Resume Analyzer & RAG
- Upload PDF resumes parsed instantly using **PyPDF**.
- Evaluates ATS compatibility, extracted skills, and experience match.
- Directly influences mock interview question relevance.

### 📈 5. Candidate Analytics & Progress Tracking
- Visual performance analytics and scoring trends powered by **Recharts**.
- Identification of **Weak Areas** with targeted practice recommendations.
- Searchable session history with score archiving.

---

## 🏗️ Architecture & Tech Stack

```
MockMate/
├── backend/                  # FastAPI Application
│   ├── app/
│   │   ├── api/              # API Routers (auth, interview, code, resume, etc.)
│   │   ├── core/             # Security (JWT, bcrypt hashing)
│   │   ├── db/               # SQLAlchemy engine & SQLite/Postgres configuration
│   │   ├── models.py         # SQLAlchemy Database Models
│   │   ├── schemas/          # Pydantic Schemas & DTOs
│   │   └── services/         # OpenAI & PDF parsing services
│   └── requirements.txt      # Python dependencies
│
├── frontend/                 # Next.js 16 Application
│   ├── src/
│   │   ├── app/              # App Router pages (dashboard, interview, coding-round, etc.)
│   │   ├── components/       # Reusable UI components & AppShell
│   │   └── lib/              # API clients & utilities
│   └── package.json          # Node dependencies
│
└── start-mockmate.bat        # One-click Windows starter script
```

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, Monaco Editor |
| **Backend** | FastAPI, Uvicorn, SQLAlchemy, Alembic, Pydantic v2 |
| **Database** | SQLite (Default for local development) / PostgreSQL (Production ready) |
| **AI & LLM** | OpenAI API (GPT-4o) for question generation & scoring |
| **Code Execution** | Judge0 API |
| **Auth** | JWT (JSON Web Tokens) with Passlib & Bcrypt |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18 or higher (v20+ recommended)
- **Python** 3.11 or higher
- An **OpenAI API Key** (for question generation and scoring)

---

### Quick Start (Windows)

Simply run the included starter script from the project root:

```cmd
start-mockmate.bat
```

This will automatically launch both the FastAPI backend and Next.js frontend in separate terminal windows and open the app in your default browser.

---

### Manual Setup

#### 1. Clone the Repository
```bash
git clone https://github.com/Havana-M/mockmate.git
cd mockmate
```

#### 2. Backend Setup
```bash
cd backend

# Create and activate a virtual environment
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# macOS/Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create your .env file
# (Create a file named .env inside the backend/ folder with the following content)
```

**`backend/.env` configuration:**
```env
OPENAI_API_KEY=your_openai_api_key_here
JUDGE0_URL=https://ce.judge0.com
SECRET_KEY=your_custom_jwt_secret_key_here
```

Start the backend server:
```bash
python -m uvicorn app.main:app --reload --port 8000
```
- Backend will be available at: **`http://localhost:8000`**
- Interactive API Swagger Docs: **`http://localhost:8000/docs`**

#### 3. Frontend Setup
In a new terminal window:
```bash
cd frontend

# Install dependencies
npm install

# Start the Next.js development server
npm run dev
```
- Frontend will be available at: **`http://localhost:3000`**

---

## 🔑 Environment Variables Reference

| Variable | Location | Required | Description |
| :--- | :--- | :--- | :--- |
| `OPENAI_API_KEY` | `backend/.env` | Yes | OpenAI API Key used for question generation and answer evaluation |
| `JUDGE0_URL` | `backend/.env` | No | Judge0 instance endpoint (defaults to `https://ce.judge0.com`) |
| `SECRET_KEY` | `backend/.env` | No | JWT secret key used for signing session tokens |
| `DATABASE_URL` | `backend/.env` | No | Database connection string (defaults to local SQLite `mockmate.db`) |
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | No | Backend API base URL (defaults to `http://localhost:8000`) |

---

## 🛡️ Security

- Real `.env` files, credentials, local SQLite databases (`*.db`), and build artifacts are strictly ignored and never committed to version control.
- Passwords are securely hashed using `bcrypt` before storage.
- All protected API routes require valid Bearer JWT tokens.

---

## 📝 License

This project is licensed under the [MIT License](LICENSE).
