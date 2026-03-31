from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import QuizSession, Question, UserAnswer
from services.quiz_service import (
    get_round_questions,
    calculate_xp,
    get_round_results,
    get_session_summary,
    TOTAL_ROUNDS,
)

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


# ── Start / session info ──────────────────────────────────────────────────────

class SessionInfoResponse(BaseModel):
    session_id: int
    status: str
    total_rounds: int
    total_questions: int
    current_round: int
    total_xp: int


@router.get("/session/{session_id}", response_model=SessionInfoResponse)
def get_session_info(session_id: int, db: Session = Depends(get_db)):
    session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    if session.status not in ("ready", "in_progress", "completed"):
        raise HTTPException(status_code=409, detail=f"Session is not ready yet (status: {session.status}).")

    return SessionInfoResponse(
        session_id=session.id,
        status=session.status,
        total_rounds=session.total_rounds,
        total_questions=session.total_questions,
        current_round=session.current_round,
        total_xp=session.total_xp,
    )


# ── Get questions for a round ─────────────────────────────────────────────────

class QuestionOut(BaseModel):
    question_id: int
    order_in_round: int
    question_text: str
    options: dict
    question_type: str
    difficulty: str


class RoundQuestionsResponse(BaseModel):
    session_id: int
    round_number: int
    total_rounds: int
    questions: list[QuestionOut]


@router.get("/session/{session_id}/round/{round_number}", response_model=RoundQuestionsResponse)
def get_round(session_id: int, round_number: int, db: Session = Depends(get_db)):
    session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    if session.status not in ("ready", "in_progress"):
        raise HTTPException(status_code=409, detail=f"Session status is '{session.status}'.")
    if round_number < 1 or round_number > session.total_rounds:
        raise HTTPException(status_code=400, detail=f"Round must be between 1 and {session.total_rounds}.")

    # Mark session as in_progress on first round fetch
    if session.status == "ready":
        session.status = "in_progress"
        db.commit()

    questions = get_round_questions(db, session_id, round_number)
    if not questions:
        raise HTTPException(status_code=404, detail="No questions found for this round.")

    return RoundQuestionsResponse(
        session_id=session_id,
        round_number=round_number,
        total_rounds=session.total_rounds,
        questions=[
            QuestionOut(
                question_id=q.id,
                order_in_round=q.order_in_round,
                question_text=q.question_text,
                options=q.options,
                question_type=q.question_type,
                difficulty=q.difficulty,
            )
            for q in questions
        ],
    )


# ── Submit answers for a round ────────────────────────────────────────────────

class AnswerSubmission(BaseModel):
    question_id: int
    selected_answer: str


class RoundSubmission(BaseModel):
    answers: list[AnswerSubmission]


class RoundResultsResponse(BaseModel):
    round_number: int
    questions: list[dict]
    correct_count: int
    total_questions: int
    round_xp: int
    accuracy_percent: float
    session_xp_total: int
    is_last_round: bool


@router.post("/session/{session_id}/round/{round_number}/submit", response_model=RoundResultsResponse)
def submit_round(
    session_id: int,
    round_number: int,
    body: RoundSubmission,
    db: Session = Depends(get_db),
):
    session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    if session.status != "in_progress":
        raise HTTPException(status_code=409, detail="Session is not in progress.")

    round_questions = get_round_questions(db, session_id, round_number)
    if not round_questions:
        raise HTTPException(status_code=404, detail="Round not found.")

    question_map = {q.id: q for q in round_questions}

    # Check for duplicate submissions
    existing = (
        db.query(UserAnswer)
        .filter(
            UserAnswer.session_id == session_id,
            UserAnswer.question_id.in_(list(question_map.keys())),
        )
        .count()
    )
    if existing > 0:
        raise HTTPException(status_code=409, detail="This round has already been submitted.")

    for submission in body.answers:
        q = question_map.get(submission.question_id)
        if not q:
            raise HTTPException(
                status_code=400,
                detail=f"Question {submission.question_id} does not belong to this round.",
            )
        if submission.selected_answer not in q.options:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid answer '{submission.selected_answer}' for question {q.id}.",
            )

        is_correct = submission.selected_answer == q.correct_answer
        xp = calculate_xp(q.difficulty, is_correct)

        db.add(UserAnswer(
            session_id=session_id,
            question_id=q.id,
            selected_answer=submission.selected_answer,
            is_correct=is_correct,
            xp_earned=xp,
        ))
        session.total_xp += xp

    # Advance current_round
    if round_number >= session.current_round:
        session.current_round = round_number + 1

    # Mark completed if last round
    is_last = round_number >= session.total_rounds
    if is_last:
        session.status = "completed"
        session.completed_at = datetime.utcnow()

    db.commit()

    results = get_round_results(db, session_id, round_number)
    return RoundResultsResponse(
        **results,
        session_xp_total=session.total_xp,
        is_last_round=is_last,
    )


# ── Review a completed round (for sub-page navigation) ───────────────────────

@router.get("/session/{session_id}/round/{round_number}/results")
def get_round_results_endpoint(session_id: int, round_number: int, db: Session = Depends(get_db)):
    session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    # Only allow reviewing rounds that have been submitted
    answered_rounds = (
        db.query(UserAnswer.question_id)
        .join(Question, Question.id == UserAnswer.question_id)
        .filter(Question.session_id == session_id, Question.round_number == round_number)
        .count()
    )
    if answered_rounds == 0:
        raise HTTPException(status_code=404, detail="This round has not been completed yet.")

    results = get_round_results(db, session_id, round_number)
    return results


# ── List recent sessions (for homepage resume) ────────────────────────────────

@router.get("/sessions")
def list_sessions(db: Session = Depends(get_db)):
    from models import Document
    sessions = (
        db.query(QuizSession)
        .filter(QuizSession.status.in_(["in_progress", "ready", "completed"]))
        .order_by(QuizSession.created_at.desc())
        .limit(5)
        .all()
    )
    result = []
    for s in sessions:
        doc = db.query(Document).filter(Document.id == s.document_id).first()
        result.append({
            "session_id": s.id,
            "document_name": doc.filename if doc else "Unknown",
            "status": s.status,
            "current_round": s.current_round,
            "total_rounds": s.total_rounds,
            "total_xp": s.total_xp,
            "created_at": s.created_at.isoformat(),
        })
    return result


# ── Final summary ─────────────────────────────────────────────────────────────

@router.get("/session/{session_id}/summary")
def get_summary(session_id: int, db: Session = Depends(get_db)):
    session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    return get_session_summary(db, session_id)
