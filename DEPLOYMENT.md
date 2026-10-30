# 🚀 MockMate Deployment Guide (Vercel + Render / Railway)

This guide walks you through deploying MockMate with:
- **Backend (FastAPI)**: Hosted on **Render** (or **Railway**)
- **Frontend (Next.js 16)**: Hosted on **Vercel**

---

## 📋 Prerequisites
1. Push your latest code changes to your GitHub repository:
   ```bash
   git add .
   git commit -m "Upgrade Mock Interviews & prepare deployment"
   git push origin main
   ```
2. Your **OpenAI API Key** (`sk-...`).

---

## Part 1: Deploy Backend on Render (Free & Fast)

### Option A: Automatic Blueprint Deploy (1-Click)
1. Go to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** > **Blueprint**.
3. Connect your GitHub repository: `Havana-M/mockmate`.
4. Render will read [`render.yaml`](./render.yaml) automatically.
5. In the environment variables configuration, enter your **`OPENAI_API_KEY`**.
6. Click **Apply**.
7. Once deployed, note down your backend URL:
   `https://mockmate-backend.onrender.com`

---

### Option B: Manual Web Service Setup on Render
1. Go to [Render Dashboard](https://dashboard.render.com) > **New +** > **Web Service**.
2. Select your repository `Havana-M/mockmate`.
3. Configure the settings:
   - **Name**: `mockmate-backend`
   - **Region**: Any (e.g. `Oregon (US West)` or `Frankfurt`)
   - **Root Directory**: `backend`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. In **Environment Variables**, add:
   | Key | Value | Notes |
   | :--- | :--- | :--- |
   | `OPENAI_API_KEY` | `sk-...` | Your actual OpenAI API key |
   | `JUDGE0_URL` | `https://ce.judge0.com` | Judge0 compiler endpoint |
   | `SECRET_KEY` | *(generate a random string)* | Used for JWT authentication tokens |
5. Click **Create Web Service**.
6. Copy your live backend service URL (e.g. `https://mockmate-backend.onrender.com`).

---

## Part 2: Deploy Frontend on Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New...** > **Project**.
2. Import your GitHub repository: `Havana-M/mockmate`.
3. In **Project Configuration**:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: Click *Edit* and select **`frontend`**.
4. In **Environment Variables**, add:
   | Key | Value | Description |
   | :--- | :--- | :--- |
   | `NEXT_PUBLIC_API_URL` | `https://your-backend.onrender.com` | Your live Render backend URL from Part 1 |
5. Click **Deploy**.
6. Vercel will build and deploy your Next.js frontend in under a minute!
   Your live application URL will look like:
   `https://mockmate.vercel.app`

---

## Part 3: Verify Fullstack Communication

1. Open your live Vercel frontend URL.
2. Sign up or log in.
3. Upload a resume in **My Resume**.
4. Start a **Technical**, **Project-Based**, **HR**, or **Resume Cross-Questioning** interview in **Mock Interviews**.
5. Complete answers and verify scores and the **Progress** page.

---

## 🛠️ Alternative: Railway Deploy (Backend)
If you prefer Railway instead of Render:
1. Go to [Railway.app](https://railway.app) > **New Project** > **Deploy from GitHub repo**.
2. Select `Havana-M/mockmate`.
3. Go to **Settings** > set **Root Directory** to `/backend`.
4. In **Variables**, add:
   - `OPENAI_API_KEY`: `your_openai_api_key`
   - `JUDGE0_URL`: `https://ce.judge0.com`
   - `SECRET_KEY`: `your_random_secret_key`
5. Click **Generate Domain** in **Settings** > **Networking**.
6. Use that URL as `NEXT_PUBLIC_API_URL` on Vercel.
