from dotenv import load_dotenv
load_dotenv()  # Must be first — loads .env before any other import reads env vars

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from routers import upload, generate, quiz

app = FastAPI(title="Learning Platform API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # Vite default dev port
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(upload.router)
app.include_router(generate.router)
app.include_router(quiz.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
