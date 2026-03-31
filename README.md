# QuizMaster 9000 — Pokemon Edition

**Battle your way to knowledge.** Upload any document, and fight through 100 AI-generated questions across 10 rounds — all wrapped in an authentic Gen 1-2 GameBoy Pokemon aesthetic with chiptune sounds.

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind-3-38BDF8?style=flat&logo=tailwindcss&logoColor=white)

---

## What It Does

QuizMaster 9000 takes any document you throw at it — a PDF textbook chapter, a DOCX of lecture notes, or just raw pasted text — and uses OpenAI to generate 100 quiz questions split across 10 rounds. The whole thing is styled like a classic Pokemon game: pixel art dialog boxes, battle-style answer menus, typewriter text, and procedurally-generated chiptune sound effects that mimic the original GameBoy sound chip.

### Key Features

- **Document upload** — supports PDF, DOCX, and plain text
- **AI question generation** — 100 questions across 22 different question types, powered by OpenAI
- **Pokemon battle UI** — pixel art sprites, scanlines, dialog boxes, stepped animations — the full retro experience
- **Chiptune sounds** — all generated via Web Audio API using square and triangle oscillators (no audio files needed)
- **Mute toggle** — global mute/unmute button on every page
- **XP and ranking** — earn XP for correct answers and get ranked from Rookie up to Legendary
- **Session persistence** — quit halfway through a quiz and pick up right where you left off
- **Round-by-round review** — every round shows your answers, the correct answers, and explanations

---

## Project Structure

```
learning_platform/
├── backend/                  # Python FastAPI server
│   ├── main.py               # App entry point + CORS config
│   ├── database.py           # SQLite + SQLAlchemy setup
│   ├── models.py             # Database models
│   ├── requirements.txt      # Python dependencies
│   ├── .env                  # Your secrets (never committed)
│   ├── .env.example          # Template for required env variables
│   ├── routers/
│   │   ├── upload.py         # Document upload endpoints
│   │   ├── generate.py       # Question generation endpoints
│   │   └── quiz.py           # Quiz session and answer endpoints
│   ├── services/             # Business logic (AI generation, etc.)
│   └── utils/                # Shared utilities
│
└── frontend/                 # React + Vite app
    ├── index.html
    ├── vite.config.js        # Port 5173, strictPort
    ├── tailwind.config.js    # Pokemon color palette + pixel fonts
    ├── src/
    │   ├── App.jsx           # Router + global mute state
    │   ├── index.css         # Full GameBoy CSS design system
    │   ├── pages/
    │   │   ├── HomePage.jsx        # Title screen + upload
    │   │   ├── GeneratingPage.jsx  # Pokedex-style loading screen
    │   │   ├── QuizPage.jsx        # Battle UI + questions
    │   │   └── ResultsPage.jsx     # Victory screen + ranks
    │   ├── components/
    │   │   └── PixelCharacters.jsx # CSS pixel art sprites + background
    │   ├── utils/
    │   │   └── soundEngine.js      # Web Audio API chiptune engine
    │   └── api/
    │       └── client.js           # Axios API client
    └── public/
```

---

## Getting Started

### Prerequisites

| Tool | Minimum Version |
|------|----------------|
| Python | 3.10+ |
| Node.js | 18+ |
| npm | 9+ |
| OpenAI API Key | required |

---

### 1. Clone the repository

```bash
git clone https://github.com/your-username/learning_platform.git
cd learning_platform
```

---

### 2. Set up the backend

```bash
cd backend
```

Create and activate a virtual environment:

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Set up environment variables:

```bash
cp .env.example .env
```

Open `.env` and add your OpenAI API key:

```env
OPENAI_API_KEY=sk-your-real-openai-api-key-here
OPENAI_MODEL=gpt-4o-mini
```

Start the server:

```bash
uvicorn main:app --reload --port 8000
```

The API will be at `http://localhost:8000` and Swagger docs at `http://localhost:8000/docs`.

---

### 3. Set up the frontend

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

The app will be running at **http://localhost:5173**.

---

## How to Play

1. Open `http://localhost:5173` in your browser
2. Upload a document (PDF, DOCX, or TXT) or paste text directly
3. Hit **Start Quiz Battle** — the AI generates 100 questions (takes 1-3 minutes)
4. Fight through 10 rounds of 10 questions each
5. After each round, review your answers with full explanations
6. At the end, see your final rank based on accuracy

### Ranks

| Accuracy | Rank |
|----------|------|
| 90%+ | Legendary |
| 75%+ | Master |
| 60%+ | Expert |
| 45%+ | Trainer |
| Below 45% | Rookie |

---

## Sound Controls

There is a speaker icon in the bottom-right corner of every page. Click it to toggle sounds on or off.

All sounds are generated in real-time using the Web Audio API — nothing is downloaded. The sound engine uses square wave and triangle wave oscillators to replicate the original DMG-01 GameBoy sound chip.

---

## Tech Stack

### Backend

| Library | Purpose |
|---------|---------|
| FastAPI | REST API framework |
| SQLAlchemy | ORM with SQLite |
| OpenAI SDK | AI-powered question generation |
| PyMuPDF | PDF text extraction |
| python-docx | DOCX text extraction |
| uvicorn | ASGI server |

### Frontend

| Library | Purpose |
|---------|---------|
| React 18 | UI framework |
| Vite 5 | Dev server and bundler |
| React Router v6 | Client-side routing |
| Tailwind CSS v3 | Utility-first styling |
| Web Audio API | Chiptune sound engine |
| Axios | HTTP client |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/upload/file` | Upload a document file |
| POST | `/api/upload/text` | Upload raw text |
| POST | `/api/generate/{doc_id}` | Start question generation |
| GET | `/api/generate/status/{session_id}` | Poll generation status |
| GET | `/api/quiz/sessions` | List all sessions |
| GET | `/api/quiz/session/{session_id}` | Get session info |
| GET | `/api/quiz/{session_id}/round/{n}` | Get round questions |
| POST | `/api/quiz/{session_id}/round/{n}/submit` | Submit round answers |
| GET | `/api/quiz/{session_id}/round/{n}/results` | Get round results |
| GET | `/api/quiz/{session_id}/summary` | Get final session summary |

---

## Configuration

### Changing the AI model

Edit `backend/.env`:

```env
OPENAI_MODEL=gpt-4o          # More capable, slower, costs more
OPENAI_MODEL=gpt-4o-mini     # Default — fast and cheap
```

### Changing ports

| Service | Default Port | Where to change it |
|---------|-------------|-------------------|
| Backend | 8000 | `uvicorn main:app --port <port>` |
| Frontend | 5173 | `frontend/vite.config.js` |

If you change the frontend port, also update the CORS origin in `backend/main.py`.

---

## Development Notes

- The SQLite database file (`learning_platform.db`) is created automatically the first time you start the backend. No manual setup needed.
- Sessions are saved to the database, so you can close the browser and come back later to finish a quiz.
- The frontend expects the backend at `http://localhost:8000`. This is configured in `frontend/src/api/client.js`.
- You need both the backend and frontend running at the same time — use two terminal windows.
- The `.env` file contains your API key and is excluded from git. Never commit it. The `.env.example` file shows what variables are needed.

---

## License

MIT
