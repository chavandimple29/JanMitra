from datetime import datetime, timezone
import secrets
from typing import Dict, Optional, Tuple

from sqlalchemy import func, or_
from sqlalchemy.orm import Session, selectinload

from app.core.config import Settings
from app.models.complaint import Complaint, ComplaintStatusHistory
from app.schemas.complaint import (
    AdminStatsResponse,
    ComplaintAnalyzeRequest,
    ComplaintAnalyzeResponse,
    ComplaintCreate,
    ComplaintDetailResponse,
    ComplaintStatus,
    StatusUpdateRequest,
)
from app.services.ai_classifier import classify_complaint, suggest_department_for_category
from app.services.duplicate_detector import find_potential_duplicates

RESOLVED_STATUS_SET = ("Resolved", "Closed")
PENDING_STATUS_SET = (
    "Complaint Submitted",
    "Under Review",
    "Assigned to Department",
    "Work in Progress",
    "Submitted",
    "Pending",
    "In Progress",
)


def generate_unique_complaint_number(db: Session) -> str:
    """Generate a human-friendly unique complaint reference like JM-2026-84192."""
    year = datetime.now(timezone.utc).year
    for _ in range(10):
        suffix = f"{secrets.randbelow(90000) + 10000}"
        candidate = f"JM-{year}-{suffix}"
        exists = (
            db.query(Complaint.id)
            .filter(Complaint.complaint_number == candidate)
            .first()
        )
        if not exists:
            return candidate
    return f"JM-{year}-{secrets.token_hex(4).upper()}"


def analyze_complaint_preview(
    db: Session,
    payload: ComplaintAnalyzeRequest,
    settings: Settings,
) -> ComplaintAnalyzeResponse:
    """
    Analyze a voice/text complaint before submission: classify category & urgency,
    extract location hints, suggest department, and check for potential duplicates.
    """
    envelope = classify_complaint(
        description=payload.description,
        language=payload.language,
        location=payload.location or "",
        settings=settings,
    )
    effective_location = (payload.location or "").strip() or (
        envelope.result.extracted_location or ""
    )
    duplicate_check = find_potential_duplicates(
        db=db,
        description=payload.description,
        location=effective_location,
        category=envelope.result.category.value,
    )
    suggested_dept = suggest_department_for_category(envelope.result.category.value)

    return ComplaintAnalyzeResponse(
        title=envelope.result.title,
        summary=envelope.result.summary,
        category=envelope.result.category.value,
        priority=envelope.result.priority.value,
        priority_score=envelope.result.priority_score,
        priority_reason=envelope.result.priority_reason,
        extracted_location=envelope.result.extracted_location,
        suggested_department=suggested_dept,
        classification_source=envelope.source,
        fallback_notice=(
            envelope.fallback_reason if envelope.source == "fallback" else None
        ),
        duplicate_check=duplicate_check,
    )


def create_complaint_record(
    db: Session,
    payload: ComplaintCreate,
    settings: Settings,
) -> ComplaintDetailResponse:
    """Classify and persist a new civic complaint with initial status history."""
    envelope = classify_complaint(
        description=payload.description,
        language=payload.language,
        location=payload.location,
        settings=settings,
    )

    complaint_number = generate_unique_complaint_number(db)
    now = datetime.now(timezone.utc)
    suggested_dept = suggest_department_for_category(envelope.result.category.value)

    complaint = Complaint(
        complaint_number=complaint_number,
        original_text=payload.description,
        language=payload.language.value,
        title=envelope.result.title,
        summary=envelope.result.summary,
        category=envelope.result.category.value,
        priority=envelope.result.priority.value,
        priority_score=envelope.result.priority_score,
        priority_reason=envelope.result.priority_reason,
        location=payload.location,
        status=ComplaintStatus.COMPLAINT_SUBMITTED.value,
        assigned_department=suggested_dept,
        application_text=payload.application_text,
        classification_source=envelope.source,
        created_at=now,
        updated_at=now,
    )
    db.add(complaint)
    db.flush()

    initial_note = (
        f"Complaint registered and analyzed using Gemini AI. Routed suggestion: {suggested_dept}."
        if envelope.source == "gemini"
        else f"Complaint registered and analyzed using deterministic rule-based classifier (fallback mode). Routed suggestion: {suggested_dept}."
    )
    history_entry = ComplaintStatusHistory(
        complaint_id=complaint.id,
        old_status=None,
        new_status=ComplaintStatus.COMPLAINT_SUBMITTED.value,
        note=initial_note,
        changed_at=now,
    )
    db.add(history_entry)
    db.commit()
    db.refresh(complaint)

    response = ComplaintDetailResponse.model_validate(complaint)
    if envelope.source == "fallback":
        response.fallback_notice = (
            envelope.fallback_reason
            or "Deterministic rule-based classification was used because Gemini AI was unavailable."
        )
    return response


def get_public_complaints_and_stats(
    db: Session,
    limit: int = 12,
    offset: int = 0,
    status_filter: Optional[str] = None,
) -> Tuple[list[Complaint], int, Dict[str, int]]:
    """Fetch public complaint summaries and aggregate citizen dashboard counts."""
    query = db.query(Complaint)
    if status_filter:
        query = query.filter(Complaint.status == status_filter)

    total_filtered = query.count()
    items = (
        query.order_by(Complaint.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    total_all = db.query(Complaint).count()
    resolved_count = (
        db.query(Complaint)
        .filter(Complaint.status.in_(RESOLVED_STATUS_SET))
        .count()
    )
    pending_count = (
        db.query(Complaint)
        .filter(Complaint.status.in_(PENDING_STATUS_SET))
        .count()
    )

    stats = {
        "total": total_all,
        "pending": pending_count,
        "resolved": resolved_count,
    }
    return items, total_filtered, stats


def get_complaint_by_number(db: Session, complaint_number: str) -> Optional[Complaint]:
    """Look up a complaint with full status history by its public complaint number."""
    normalized = complaint_number.strip().upper()
    return (
        db.query(Complaint)
        .options(selectinload(Complaint.status_history))
        .filter(func.upper(Complaint.complaint_number) == normalized)
        .first()
    )


def list_admin_complaints(
    db: Session,
    q: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    status_filter: Optional[str] = None,
    language: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
    limit: int = 50,
    offset: int = 0,
) -> Tuple[list[Complaint], int]:
    """Search and filter complaints for the admin console."""
    query = db.query(Complaint).options(selectinload(Complaint.status_history))

    if q:
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Complaint.complaint_number.ilike(pattern),
                Complaint.title.ilike(pattern),
                Complaint.location.ilike(pattern),
                Complaint.original_text.ilike(pattern),
            )
        )
    if category:
        query = query.filter(Complaint.category == category)
    if priority:
        query = query.filter(Complaint.priority == priority)
    if status_filter:
        query = query.filter(Complaint.status == status_filter)
    if language:
        query = query.filter(Complaint.language == language)
    if date_from:
        if date_from.tzinfo is None:
            date_from = date_from.replace(tzinfo=timezone.utc)
        query = query.filter(Complaint.created_at >= date_from)
    if date_to:
        if date_to.tzinfo is None:
            date_to = date_to.replace(tzinfo=timezone.utc)
        query = query.filter(Complaint.created_at <= date_to)

    total = query.count()
    items = (
        query.order_by(Complaint.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return items, total


def update_complaint_status(
    db: Session,
    complaint: Complaint,
    payload: StatusUpdateRequest,
    admin_email: str,
) -> Complaint:
    """Update complaint status, optional priority/department, and append audit history."""
    old_status = complaint.status
    new_status = payload.status.value
    now = datetime.now(timezone.utc)

    changes = []
    if old_status != new_status:
        changes.append(f"Status: {old_status} → {new_status}")
    complaint.status = new_status

    if payload.priority and payload.priority.value != complaint.priority:
        old_priority = complaint.priority
        complaint.priority = payload.priority.value
        score_map = {"Low": 25, "Medium": 50, "High": 75, "Critical": 92}
        complaint.priority_score = score_map.get(complaint.priority, 50)
        complaint.priority_reason = (
            f"Manually updated from {old_priority} to {complaint.priority} by administrator ({admin_email})."
        )
        changes.append(f"Priority: {old_priority} → {complaint.priority}")

    if payload.assigned_department is not None and payload.assigned_department != complaint.assigned_department:
        complaint.assigned_department = payload.assigned_department
        changes.append(f"Department: {payload.assigned_department}")

    complaint.updated_at = now

    base_note = payload.note or ("; ".join(changes) if changes else f"Updated to {new_status}.")
    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        old_status=old_status,
        new_status=new_status,
        note=f"{base_note} (Updated by {admin_email})",
        changed_at=now,
    )
    db.add(history)
    db.commit()
    db.refresh(complaint)
    return complaint


def compute_admin_stats(db: Session) -> AdminStatsResponse:
    """Compute overview KPIs and breakdowns for the admin dashboard."""
    total = db.query(Complaint).count()
    submitted = (
        db.query(Complaint)
        .filter(Complaint.status.in_(("Complaint Submitted", "Submitted")))
        .count()
    )
    under_review = (
        db.query(Complaint)
        .filter(Complaint.status.in_(("Under Review", "Pending")))
        .count()
    )
    assigned = (
        db.query(Complaint)
        .filter(Complaint.status == "Assigned to Department")
        .count()
    )
    in_progress = (
        db.query(Complaint)
        .filter(Complaint.status.in_(("Work in Progress", "In Progress")))
        .count()
    )
    resolved = (
        db.query(Complaint)
        .filter(Complaint.status == "Resolved")
        .count()
    )
    closed = (
        db.query(Complaint)
        .filter(Complaint.status == "Closed")
        .count()
    )
    rejected = db.query(Complaint).filter(Complaint.status == "Rejected").count()
    critical_priority = db.query(Complaint).filter(Complaint.priority == "Critical").count()

    pending_total = submitted + under_review + assigned + in_progress
    resolved_total = resolved + closed
    resolution_rate = round((resolved_total / total) * 100.0, 1) if total > 0 else 0.0

    category_rows = (
        db.query(Complaint.category, func.count(Complaint.id))
        .group_by(Complaint.category)
        .all()
    )
    language_rows = (
        db.query(Complaint.language, func.count(Complaint.id))
        .group_by(Complaint.language)
        .all()
    )
    priority_rows = (
        db.query(Complaint.priority, func.count(Complaint.id))
        .group_by(Complaint.priority)
        .all()
    )
    status_rows = (
        db.query(Complaint.status, func.count(Complaint.id))
        .group_by(Complaint.status)
        .all()
    )

    return AdminStatsResponse(
        total=total,
        submitted=submitted,
        pending=pending_total,
        under_review=under_review,
        assigned=assigned,
        in_progress=in_progress,
        resolved=resolved_total,
        closed=closed,
        rejected=rejected,
        critical_priority=critical_priority,
        resolution_rate=resolution_rate,
        by_category={row[0]: row[1] for row in category_rows},
        by_language={row[0]: row[1] for row in language_rows},
        by_priority={row[0]: row[1] for row in priority_rows},
        by_status={row[0]: row[1] for row in status_rows},
    )
