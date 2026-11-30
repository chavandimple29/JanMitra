from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.rate_limit import enforce_generate_rate_limit
from app.db.session import get_db
from app.schemas.complaint import (
    ApplicationGenerateRequest,
    ApplicationGenerateResponse,
    ComplaintAnalyzeRequest,
    ComplaintAnalyzeResponse,
    ComplaintCreate,
    ComplaintDetailResponse,
    ComplaintListResponse,
    ComplaintPublicSummary,
    DuplicateCheckResponse,
)
from app.services.application_generator import generate_complaint_application
from app.services.complaint_service import (
    analyze_complaint_preview,
    create_complaint_record,
    get_complaint_by_number,
    get_public_complaints_and_stats,
)
from app.services.duplicate_detector import find_potential_duplicates

router = APIRouter(prefix="/complaints", tags=["Citizen Complaints"])


@router.post(
    "/analyze-preview",
    response_model=ComplaintAnalyzeResponse,
    summary="Analyze voice/text complaint before submission (category, urgency, location, duplicates)",
)
def analyze_preview(
    payload: ComplaintAnalyzeRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    if len(payload.description) < 8:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide at least 8 characters to analyze the civic issue.",
        )
    return analyze_complaint_preview(db=db, payload=payload, settings=settings)


@router.post(
    "/generate",
    response_model=ApplicationGenerateResponse,
    dependencies=[Depends(enforce_generate_rate_limit)],
    summary="Generate a formal civic complaint application in Hindi, Gujarati, or English (stateless)",
)
def generate_application(
    payload: ApplicationGenerateRequest,
    settings: Settings = Depends(get_settings),
):
    if len(payload.transcript) < 8:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide at least 8 characters describing the civic issue.",
        )
    return generate_complaint_application(payload=payload, settings=settings)


@router.post(
    "/check-duplicate",
    response_model=DuplicateCheckResponse,
    summary="Check for potential duplicate civic complaints",
)
def check_duplicate(
    payload: ComplaintAnalyzeRequest,
    db: Session = Depends(get_db),
):
    return find_potential_duplicates(
        db=db,
        description=payload.description,
        location=payload.location or "",
    )


@router.post(
    "",
    response_model=ComplaintDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a new civic complaint (voice transcript or text)",
)
def submit_complaint(
    payload: ComplaintCreate,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    if len(payload.description) < 8:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide at least 8 characters describing the civic issue.",
        )
    if len(payload.location) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide a valid area, ward, or landmark.",
        )
    return create_complaint_record(db=db, payload=payload, settings=settings)


@router.get(
    "",
    response_model=ComplaintListResponse,
    summary="List recent public civic complaints and dashboard totals",
)
def list_public_complaints(
    limit: int = Query(default=12, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
):
    items, total, stats = get_public_complaints_and_stats(
        db=db,
        limit=limit,
        offset=offset,
        status_filter=status_filter,
    )
    return ComplaintListResponse(
        items=[ComplaintPublicSummary.model_validate(item) for item in items],
        total=total,
        stats=stats,
    )


@router.get(
    "/{complaint_number}",
    response_model=ComplaintDetailResponse,
    summary="Track a complaint by its unique complaint number",
)
def track_complaint(
    complaint_number: str,
    db: Session = Depends(get_db),
):
    complaint = get_complaint_by_number(db=db, complaint_number=complaint_number)
    if complaint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No complaint found with reference ID '{complaint_number.strip()}'.",
        )
    response = ComplaintDetailResponse.model_validate(complaint)
    if complaint.classification_source == "fallback":
        response.fallback_notice = (
            "Classified using JanMitra deterministic multilingual rules (Gemini API key unavailable or bypassed)."
        )
    return response
