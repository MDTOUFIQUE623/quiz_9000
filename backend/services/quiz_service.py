import random
from sqlalchemy.orm import Session
from models import Question, QuizSession, UserAnswer


QUESTIONS_PER_ROUND = 10
TOTAL_ROUNDS = 10
XP_CORRECT = 10
XP_BONUS_HARD = 5    # Extra XP for hard questions
XP_BONUS_EXPERT = 10  # Extra XP for expert questions


def assign_questions_to_rounds(questions: list[dict], session_id: int) -> list[Question]:
    """
    Takes 100 raw question dicts, shuffles them, and assigns to 10 rounds of 10.
    Each round gets a mix of difficulties (we shuffle the full list so distribution
    is random, not grouped by difficulty).
    """
    shuffled = questions[:]
    random.shuffle(shuffled)

    db_questions = []
    for round_num in range(1, TOTAL_ROUNDS + 1):
        start = (round_num - 1) * QUESTIONS_PER_ROUND
        end = start + QUESTIONS_PER_ROUND
        round_questions = shuffled[start:end]

        for order, q in enumerate(round_questions, start=1):
            db_q = Question(
                session_id=session_id,
                round_number=round_num,
                order_in_round=order,
                question_text=q["question_text"],
                options=q["options"],
                correct_answer=q["correct_answer"],
                explanation=q["explanation"],
                question_type=q["question_type"],
                difficulty=q["difficulty"],
            )
            db_questions.append(db_q)

    return db_questions


def get_round_questions(db: Session, session_id: int, round_number: int) -> list[Question]:
    return (
        db.query(Question)
        .filter(
            Question.session_id == session_id,
            Question.round_number == round_number,
        )
        .order_by(Question.order_in_round)
        .all()
    )


def calculate_xp(difficulty: str, is_correct: bool) -> int:
    if not is_correct:
        return 0
    base = XP_CORRECT
    if difficulty == "hard":
        base += XP_BONUS_HARD
    elif difficulty == "expert":
        base += XP_BONUS_EXPERT
    return base


def get_round_results(db: Session, session_id: int, round_number: int) -> dict:
    questions = get_round_questions(db, session_id, round_number)
    question_ids = [q.id for q in questions]

    answers = (
        db.query(UserAnswer)
        .filter(
            UserAnswer.session_id == session_id,
            UserAnswer.question_id.in_(question_ids),
        )
        .all()
    )

    answer_map = {a.question_id: a for a in answers}

    results = []
    round_xp = 0
    correct_count = 0

    for q in questions:
        answer = answer_map.get(q.id)
        xp = answer.xp_earned if answer else 0
        correct = answer.is_correct if answer else False
        round_xp += xp
        if correct:
            correct_count += 1

        results.append({
            "question_id": q.id,
            "question_text": q.question_text,
            "options": q.options,
            "correct_answer": q.correct_answer,
            "selected_answer": answer.selected_answer if answer else None,
            "is_correct": correct,
            "explanation": q.explanation,
            "question_type": q.question_type,
            "difficulty": q.difficulty,
            "xp_earned": xp,
        })

    return {
        "round_number": round_number,
        "questions": results,
        "correct_count": correct_count,
        "total_questions": len(questions),
        "round_xp": round_xp,
        "accuracy_percent": round(correct_count / len(questions) * 100) if questions else 0,
    }


def get_session_summary(db: Session, session_id: int) -> dict:
    session = db.query(QuizSession).filter(QuizSession.id == session_id).first()
    total_answers = db.query(UserAnswer).filter(UserAnswer.session_id == session_id).count()
    correct_answers = (
        db.query(UserAnswer)
        .filter(UserAnswer.session_id == session_id, UserAnswer.is_correct == True)
        .count()
    )
    total_xp = (
        db.query(UserAnswer)
        .filter(UserAnswer.session_id == session_id)
        .with_entities(UserAnswer.xp_earned)
        .all()
    )
    xp_sum = sum(row[0] for row in total_xp)

    return {
        "session_id": session_id,
        "total_answered": total_answers,
        "total_correct": correct_answers,
        "total_xp": xp_sum,
        "accuracy_percent": round(correct_answers / total_answers * 100) if total_answers else 0,
        "status": session.status if session else "unknown",
    }
