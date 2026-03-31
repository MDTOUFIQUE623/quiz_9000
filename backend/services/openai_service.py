import json
import os
import re
from openai import AsyncOpenAI
from utils.prompt import SYSTEM_PROMPT, USER_PROMPT_TEMPLATE

_client = None

def get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY is not set. Add it to backend/.env")
        _client = AsyncOpenAI(api_key=api_key)
    return _client

MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

QUESTIONS_PER_BATCH = 25
MIN_QUESTIONS_PER_BATCH = 15  # Accept partial batches gracefully
NUM_BATCHES = 4  # 4 × 25 = 100 questions total


async def generate_batch(document_text: str, batch_number: int) -> list[dict]:
    """Call OpenAI for one batch of 25 questions. Returns list of raw question dicts."""
    user_prompt = USER_PROMPT_TEMPLATE.format(
        document_text=document_text,
        batch_number=batch_number,
    )

    response = await get_client().chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.85,
        max_tokens=12000,  # Generous limit — 25 detailed questions need ~8-10k tokens
        response_format={"type": "json_object"},
    )

    raw_content = response.choices[0].message.content.strip()

    # Strip any accidental markdown wrapping even with json_object mode
    raw_content = re.sub(r"^```json\s*", "", raw_content)
    raw_content = re.sub(r"\s*```$", "", raw_content)

    data = json.loads(raw_content)

    if "questions" not in data or not isinstance(data["questions"], list):
        raise ValueError(f"Batch {batch_number}: OpenAI returned unexpected format.")

    questions = data["questions"]

    if len(questions) < MIN_QUESTIONS_PER_BATCH:
        raise ValueError(
            f"Batch {batch_number}: Only got {len(questions)} questions (minimum {MIN_QUESTIONS_PER_BATCH}). "
            "Try with a shorter or more content-rich document."
        )

    return questions[:QUESTIONS_PER_BATCH]


async def generate_all_questions(document_text: str) -> list[dict]:
    """
    Sequentially generates 4 batches of 25 questions.
    Sequential (not parallel) to avoid OpenAI rate limits and keep costs predictable.
    Returns flat list of 100 question dicts.
    """
    all_questions = []
    for batch_num in range(1, NUM_BATCHES + 1):
        batch = await generate_batch(document_text, batch_num)
        all_questions.extend(batch)
    return all_questions


VALID_QUESTION_TYPES = {
    "factual_recall", "conceptual_understanding", "application_practical",
    "case_based_scenario", "analytical_reasoning", "comparative_analysis",
    "cause_and_effect", "procedural_sequential", "tricky_trap", "silly_trivial",
    "expert_ultra_advanced", "negation_based", "best_practice", "reverse_reasoning",
    "edge_case_exception", "synthesis", "hypothetical_what_if", "error_detection",
    "definitional_precision", "numerical_quantitative", "contextual_inference",
    "analogy_based",
}

VALID_DIFFICULTIES = {"easy", "medium", "hard", "expert"}


def validate_question(q: dict, index: int) -> dict:
    """Validate and normalize a single question dict. Raises ValueError on bad data."""
    required = ["question_text", "options", "correct_answer", "explanation", "question_type", "difficulty"]
    for field in required:
        if field not in q:
            raise ValueError(f"Question {index}: missing field '{field}'")

    if not isinstance(q["options"], dict) or len(q["options"]) < 3:
        raise ValueError(f"Question {index}: 'options' must be a dict with at least 3 entries")

    if q["correct_answer"] not in q["options"]:
        raise ValueError(
            f"Question {index}: correct_answer '{q['correct_answer']}' not in options {list(q['options'].keys())}"
        )

    if q["question_type"] not in VALID_QUESTION_TYPES:
        # Don't hard-fail on unknown types — just normalize to closest or use a fallback
        q["question_type"] = "conceptual_understanding"

    if q["difficulty"] not in VALID_DIFFICULTIES:
        q["difficulty"] = "medium"

    return q
