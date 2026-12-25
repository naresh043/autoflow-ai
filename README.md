# AutoFlow AI

Gmail automation platform that reads incoming inbox messages, summarizes them with AI, auto-schedules interview invitations to Google Calendar with reminders, and extracts action items into a To-Do / Google Tasks list.

## Project Structure

- `server/` — Node.js + Express 5 backend (REST API, Google OAuth 2.0, Gmail/Calendar/Tasks services, Gemini AI analyzer with smart rule-based fallback, encrypted token storage, background sync worker).
- `client/` — React 18 + Vite + Tailwind CSS frontend using the AutoFlow AI Velvet Aubergine & Burnished Rose-Bronze Stitch design system, responsive across mobile, tablet, and laptop viewports.
- `docs/` — Project architecture and implementation specification.

## Quick Start

### 1. Configure Environment Variables

Copy `server/.env.example` values into `server/.env` (never commit `.env` or `client_secret_*.json`):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
SESSION_SECRET=replace_with_a_long_random_secret_string
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
GEMINI_API_KEY=your_gemini_api_key_here
```

> Without Google or Gemini keys set, AutoFlow AI automatically runs in **Sandbox Demo Mode** with a built-in rule-based summarizer, interview scheduler, and task extractor so you can test the entire workflow immediately.

### 2. Run the Backend

```powershell
cd server
npm install
npm run dev
```

Runs on `http://localhost:5000`.

### 3. Run the Frontend

```powershell
cd client
npm install
npm run dev
```

Runs on `http://localhost:5173` (proxies `/api` to `http://localhost:5000`).

## Google OAuth Scopes

- `openid`, `email`, `profile`
- `https://www.googleapis.com/auth/gmail.readonly`
- `https://www.googleapis.com/auth/gmail.modify`
- `https://www.googleapis.com/auth/gmail.compose`
- `https://www.googleapis.com/auth/calendar.events`
- `https://www.googleapis.com/auth/tasks`
