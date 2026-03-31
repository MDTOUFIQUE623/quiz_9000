from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db, SessionLocal
from models import Document, QuizSession
from services.openai_service import generate_all_questions, validate_question
from services.quiz_service import assign_questions_to_rounds

router = APIRouter(prefix="/api", tags=["generate"])


class GenerateRequest(BaseModel):
    document_id: int


class GenerateResponse(BaseModel):
    session_id: int
    status: str
    message: str


class StatusResponse(BaseModel):
    session_id: int
    status: str
    total_questions: int
    error: str | None


@router.post("/generate", response_model=GenerateResponse)
async def start_generation(
    body: GenerateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    document = db.query(Document).filter(Document.id == body.document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    session = QuizSession(
        document_id=document.id,
        status="generating",
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    background_tasks.add_task(
        run_generation,
        session_id=session.id,
        document_text=document.content_text,
    )

    return GenerateResponse(
        session_id=session.id,
        status="generating",
        message="Question generation started. Poll /api/status/{session_id} for progress.",
    )


async def run_generation(session_id: int, document_text: str):
    """Background task: generates all questions and writes them to DB."""
    db = SessionLocal()
    try:
        session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
        if not session:
            return

        raw_questions = await generate_all_questions(document_text)

        validated = []
        for i, q in enumerate(raw_questions):
            try:
                validated.append(validate_question(q, i))
            except ValueError:
                # Skip malformed questions rather than failing the whole session
                continue

        if len(validated) < 50:
            session.status = "error"
            session.generation_error = (
                f"Only {len(validated)} valid questions generated. Expected at least 50."
            )
            db.commit()
            return

        # If we got fewer than 100 (but >= 50), pad rounds to what we have
        if len(validated) < 100:
            # Trim to nearest multiple of 10
            usable = (len(validated) // 10) * 10
            validated = validated[:usable]

        db_questions = assign_questions_to_rounds(validated, session_id)
        db.add_all(db_questions)

        session.status = "ready"
        session.total_questions = len(db_questions)
        session.total_rounds = len(db_questions) // 10
        db.commit()

    except Exception as e:
        try:
            session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
            if session:
                session.status = "error"
                session.generation_error = str(e)
                db.commit()
        except Exception:
            pass
    finally:
        db.close()


@router.get("/status/{session_id}", response_model=StatusResponse)
def get_status(session_id: int, db: Session = Depends(get_db)):
    session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    return StatusResponse(
        session_id=session.id,
        status=session.status,
        total_questions=session.total_questions,
        error=session.generation_error,
    )
