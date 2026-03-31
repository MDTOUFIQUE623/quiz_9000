import io
from pathlib import Path


MAX_CHARS = 80_000  # ~20k tokens, safe for gpt-4o-mini 128k context


def parse_pdf(file_bytes: bytes) -> str:
    import fitz  # pymupdf
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    text_parts = []
    for page in doc:
        text_parts.append(page.get_text())
    doc.close()
    return "\n".join(text_parts).strip()


def parse_docx(file_bytes: bytes) -> str:
    from docx import Document
    doc = Document(io.BytesIO(file_bytes))
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n".join(paragraphs).strip()


def parse_txt(file_bytes: bytes) -> str:
    # Try UTF-8 first, fall back to latin-1
    try:
        return file_bytes.decode("utf-8").strip()
    except UnicodeDecodeError:
        return file_bytes.decode("latin-1").strip()


def parse_document(filename: str, file_bytes: bytes) -> str:
    suffix = Path(filename).suffix.lower()

    if suffix == ".pdf":
        text = parse_pdf(file_bytes)
    elif suffix in (".docx", ".doc"):
        text = parse_docx(file_bytes)
    elif suffix == ".txt":
        text = parse_txt(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {suffix}. Use PDF, DOCX, or TXT.")

    if not text:
        raise ValueError("The document appears to be empty or unreadable.")

    if len(text) > MAX_CHARS:
        text = text[:MAX_CHARS]
        # Try to cut at a sentence boundary to avoid partial sentences
        last_period = text.rfind(". ")
        if last_period > MAX_CHARS * 0.9:
            text = text[: last_period + 1]

    return text
