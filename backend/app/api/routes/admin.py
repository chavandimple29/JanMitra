from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, selectinload

from app.core.config import Settings, get_settings
from app.core.security import create_access_token, get_current_admin, verify_password
from app.db.init_db import clear_hackathon_demo_data, load_hackathon_demo_data
from app.db.session import get_db
from app.models.complaint import Complaint
from app.models.user import User
from app.schemas.auth import AdminLoginRequest, AdminUserResponse, TokenResponse
from app.schemas.complaint import (
    AdminComplaintDetailResponse,
    AdminStatsResponse,
    ComplaintDetailResponse,
    HotspotAnalyticsResponse,
    StatusUpdateRequest,
)
from app.services.analytics_service import compute_hotspot_analytics
from app.services.complaint_service import (
    compute_admin_stats,
    list_admin_complaints,
    update_complaint_status,
)

router = APIRouter(prefix="/admin", tags=["Admin Console"])


@router.post("/login", response_model=TokenResponse, summary="Authenticate admin")
def admin_login(
    payload: AdminLoginRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    user = (
        db.query(User)
        .filter(User.email == payload.email.lower().strip(), User.role == "admin")
        .first()
    )
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin email or password.",
        )

    token = create_access_token(
        subject=user.email,
        role=user.role,
        name=user.name,
        settings=settings,
    )
    return TokenResponse(
        access_token=token,
        admin=AdminUserResponse.model_validate(user),
    )


@router.get("/me", response_model=AdminUserResponse, summary="Verify current admin session")
def admin_me(current_admin: User = Depends(get_current_admin)):
    return AdminUserResponse.model_validate(current_admin)


@router.get("/stats", response_model=AdminStatsResponse, summary="Get admin dashboard KPIs")
def admin_stats(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return compute_admin_stats(db)


@router.get(
    "/analytics",
    response_model=HotspotAnalyticsResponse,
    summary="Get admin intelligence & hotspot analytics (Admin only)",
)
def admin_analytics(
    category: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return compute_hotspot_analytics(
        db=db,
        category=category,
        status_filter=status_filter,
        date_from=date_from,
        date_to=date_to,
    )


@router.get(
    "/complaints",
    summary="List, search, and filter all complaints (Admin only)",
)
def admin_list_complaints(
    q: Optional[str] = Query(default=None, description="Search by complaint ID, title, or location"),
    category: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    language: Optional[str] = Query(default=None),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    items, total = list_admin_complaints(
        db=db,
        q=q,
        category=category,
        priority=priority,
        status_filter=status_filter,
        language=language,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
    )
    serialized: List[AdminComplaintDetailResponse] = [
        AdminComplaintDetailResponse.model_validate(item) for item in items
    ]
    return {"items": serialized, "total": total}


@router.get(
    "/complaints/{complaint_id}",
    response_model=AdminComplaintDetailResponse,
    summary="Get complete complaint details and status history (Admin only)",
)
def admin_get_complaint(
    complaint_id: int,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    complaint = (
        db.query(Complaint)
        .options(selectinload(Complaint.status_history))
        .filter(Complaint.id == complaint_id)
        .first()
    )
    if complaint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint #{complaint_id} not found.",
        )
    return AdminComplaintDetailResponse.model_validate(complaint)


@router.patch(
    "/complaints/{complaint_id}/status",
    response_model=AdminComplaintDetailResponse,
    summary="Update complaint status, priority, department, and add remarks (Admin only)",
)
def admin_update_status(
    complaint_id: int,
    payload: StatusUpdateRequest,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    complaint = (
        db.query(Complaint)
        .options(selectinload(Complaint.status_history))
        .filter(Complaint.id == complaint_id)
        .first()
    )
    if complaint is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint #{complaint_id} not found.",
        )
    updated = update_complaint_status(
        db=db,
        complaint=complaint,
        payload=payload,
        admin_email=current_admin.email,
    )
    return ComplaintDetailResponse.model_validate(updated)


@router.get(
    "/demo/status",
    summary="Get Hackathon Demo Mode counts (Admin only)",
)
def admin_demo_status(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    demo_count = db.query(Complaint).filter(Complaint.is_demo.is_(True)).count()
    real_count = db.query(Complaint).filter(Complaint.is_demo.is_(False)).count()
    return {
        "demo_complaint_count": demo_count,
        "real_complaint_count": real_count,
    }


@router.post(
    "/demo/load",
    summary="Load labeled Hackathon Demo complaints without affecting real data (Admin only)",
)
def admin_demo_load(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    inserted = load_hackathon_demo_data(db)
    demo_count = db.query(Complaint).filter(Complaint.is_demo.is_(True)).count()
    real_count = db.query(Complaint).filter(Complaint.is_demo.is_(False)).count()
    return {
        "inserted": inserted,
        "demo_complaint_count": demo_count,
        "real_complaint_count": real_count,
    }


@router.delete(
    "/demo/clear",
    summary="Clear only Hackathon Demo complaints; preserves real citizen complaints (Admin only)",
)
def admin_demo_clear(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    deleted = clear_hackathon_demo_data(db)
    real_count = db.query(Complaint).filter(Complaint.is_demo.is_(False)).count()
    return {
        "deleted": deleted,
        "demo_complaint_count": 0,
        "real_complaint_count": real_count,
    }
