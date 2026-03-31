from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
from models import Document
from services.document_parser import parse_document

router = APIRouter(prefix="/api", tags=["upload"])

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB hard limit


class TextInputRequest(BaseModel):
    text: str
    title: str = "Pasted Text"


class DocumentResponse(BaseModel):
    document_id: int
    filename: str
    char_count: int


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    allowed_types = {
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
        "text/plain",
    }
    content_type = file.content_type or ""
    filename = file.filename or "unknown"
    suffix = filename.lower().split(".")[-1]

    # Validate by extension too since content_type can lie
    if suffix not in ("pdf", "docx", "doc", "txt") and content_type not in allowed_types:
        raise HTTPException(
            status_code=415,
            detail="Unsupported file type. Upload a PDF, DOCX, or TXT file.",
        )

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Maximum size is 10 MB.")

    try:
        text = parse_document(filename, file_bytes)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    document = Document(
        filename=filename,
        content_text=text,
        char_count=len(text),
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    return DocumentResponse(
        document_id=document.id,
        filename=document.filename,
        char_count=document.char_count,
    )


@router.post("/upload/text", response_model=DocumentResponse)
async def upload_text(
    body: TextInputRequest,
    db: Session = Depends(get_db),
):
    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Text input cannot be empty.")
    if len(text) < 200:
        raise HTTPException(
            status_code=422,
            detail="Text is too short (minimum 200 characters). Please provide more content.",
        )

    MAX_TEXT = 80_000
    if len(text) > MAX_TEXT:
        text = text[:MAX_TEXT]

    document = Document(
        filename=body.title,
        content_text=text,
        char_count=len(text),
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    return DocumentResponse(
        document_id=document.id,
        filename=document.filename,
        char_count=document.char_count,
    )
