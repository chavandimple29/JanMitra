from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.complaint import HotspotAnalyticsResponse
from app.services.analytics_service import compute_hotspot_analytics

router = APIRouter(prefix="/analytics", tags=["Civic Hotspot Intelligence"])


@router.get(
    "/hotspots",
    response_model=HotspotAnalyticsResponse,
    summary="Get area-based civic hotspot intelligence and complaint trends",
)
def get_hotspot_analytics(
    category: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    db: Session = Depends(get_db),
):
    return compute_hotspot_analytics(
        db=db,
        category=category,
        status_filter=status_filter,
        date_from=date_from,
        date_to=date_to,
    )
