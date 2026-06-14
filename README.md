# AI Mock Interview Platform (MVP)

Production-style MVP for a technical mock interview app using:

- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express
- AI: LangChain + Gemini 1.5 Flash
- Auth: Email/Password + Google Sign-up

## Features Implemented

- Mandatory camera + microphone access before and during interview
- Auto-terminate when camera/mic is disabled
- Auto-terminate when candidate switches browser tab
- Domain input + resume upload (PDF) + job description upload (PDF/TXT)
- AI interviewer asks one question at a time
- Cross-questioning + dynamic difficulty adaptation
- Browser speech-to-text (Web Speech API)
- Full transcript storage
- Detailed feedback report generation:
  - Technical score (out of 10)
  - Communication score
  - Confidence score
  - Vocabulary analysis
  - Filler word analysis
  - Strong topics
  - Weak topics
  - 3 urgent improvement topics
- PDF export of questions, answers, and report
- Clean modern UI
- Landing page with account creation and existing account login

## Folder Structure

```text
InterviewAI/
  backend/
    src/
      index.js
      routes/auth.js
      routes/interview.js
      services/aiService.js
      services/reportService.js
      utils/pdfGenerator.js
    .env.example
    package.json
  frontend/
    src/
      api.js
      App.jsx
      index.css
      main.jsx
      components/
        SetupForm.jsx
        AuthPage.jsx
        InterviewRoom.jsx
        ReportView.jsx
    .env.example
    index.html
    package.json
    postcss.config.js
    tailwind.config.js
    vite.config.js
```

## Prerequisites

- Node.js 18+
- Gemini API key

## Environment Setup

### Backend

1. Go to backend folder
2. Copy env file
3. Add Gemini key

```bash
cd backend
cp .env.example .env
```

Set in `.env`:

- `GEMINI_API_KEY=your_real_key`
- `GOOGLE_CLIENT_ID=your_google_oauth_client_id`
- `JWT_SECRET=replace_with_strong_secret`
- Optional: `PORT`, `FRONTEND_URL`

### Frontend

```bash
cd frontend
cp .env.example .env
```

Set in `.env`:

- `VITE_API_BASE_URL=http://localhost:4000/api`
- `VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id`

## Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

## Run Project

Open two terminals.

### Terminal 1 (Backend)

```bash
cd backend
npm run dev
```

### Terminal 2 (Frontend)

```bash
cd frontend
npm run dev
```

Open browser URL shown by Vite (usually `http://localhost:5173`).

## API Endpoints

- `POST /api/interview/upload` - upload PDF/TXT, extract text
- `POST /api/auth/signup` - create account with email/password
- `POST /api/auth/login` - login existing user
- `POST /api/auth/google` - signup/login using Google credential token
- `POST /api/interview/session` - start interview session
- `POST /api/interview/answer` - submit answer, get next question/report
- `POST /api/interview/terminate` - force terminate interview
- `GET /api/interview/report/:sessionId` - get report JSON
- `GET /api/interview/report/:sessionId/pdf` - download report PDF

## Notes

- Current MVP uses in-memory session storage; use Redis/DB in production.
- Browser speech recognition support varies by browser (best in Chromium-based browsers).
- Current auth is in-memory for MVP; use DB + refresh-token strategy in production.
