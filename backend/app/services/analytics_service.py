from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from app.models.complaint import Complaint
from app.schemas.complaint import HotspotAnalyticsResponse, HotspotAreaItem, TrendPoint

RESOLVED_STATUSES = {"Resolved", "Closed"}
PENDING_STATUSES = {
    "Complaint Submitted",
    "Under Review",
    "Assigned to Department",
    "Work in Progress",
    "Submitted",
    "Pending",
    "In Progress",
}


def _normalize_area(location: str) -> str:
    """Normalize location strings into clean area labels without inventing coordinates."""
    cleaned = " ".join((location or "").strip().split())
    if not cleaned:
        return "Unspecified Area"
    # Group by primary comma-separated area if present, else full cleaned string
    primary = cleaned.split(",")[0].strip()
    return primary if len(primary) >= 3 else cleaned


def compute_hotspot_analytics(
    db: Session,
    category: Optional[str] = None,
    status_filter: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
) -> HotspotAnalyticsResponse:
    """Compute real database-backed civic hotspot intelligence and trends."""
    query = db.query(Complaint)

    if category:
        query = query.filter(Complaint.category == category)
    if status_filter:
        query = query.filter(Complaint.status == status_filter)
    if date_from:
        if date_from.tzinfo is None:
            date_from = date_from.replace(tzinfo=timezone.utc)
        query = query.filter(Complaint.created_at >= date_from)
    if date_to:
        if date_to.tzinfo is None:
            date_to = date_to.replace(tzinfo=timezone.utc)
        query = query.filter(Complaint.created_at <= date_to)

    rows: List[Complaint] = query.order_by(Complaint.created_at.asc()).all()

    total_complaints = len(rows)
    resolved_complaints = sum(1 for r in rows if r.status in RESOLVED_STATUSES)
    pending_complaints = sum(1 for r in rows if r.status in PENDING_STATUSES)
    critical_complaints = sum(1 for r in rows if r.priority == "Critical")
    resolution_rate = (
        round((resolved_complaints / total_complaints) * 100.0, 1)
        if total_complaints > 0
        else 0.0
    )

    by_category: Dict[str, int] = dict(Counter(r.category for r in rows))
    by_priority: Dict[str, int] = dict(Counter(r.priority for r in rows))
    by_status: Dict[str, int] = dict(Counter(r.status for r in rows))

    # Area grouping
    area_groups: Dict[str, List[Complaint]] = defaultdict(list)
    for r in rows:
        area_groups[_normalize_area(r.location)].append(r)

    avg_per_area = (total_complaints / len(area_groups)) if area_groups else 0.0

    top_areas: List[HotspotAreaItem] = []
    for area_name, group in area_groups.items():
        count = len(group)
        area_pending = sum(1 for r in group if r.status in PENDING_STATUSES)
        area_resolved = sum(1 for r in group if r.status in RESOLVED_STATUSES)
        area_critical = sum(1 for r in group if r.priority == "Critical")
        top_cat = Counter(r.category for r in group).most_common(1)[0][0]

        if count >= max(3, avg_per_area * 1.5) or area_critical >= 2:
            hotspot_level = "High Volume"
        elif count >= max(2, avg_per_area):
            hotspot_level = "Elevated"
        else:
            hotspot_level = "Normal"

        top_areas.append(
            HotspotAreaItem(
                area=area_name,
                total_complaints=count,
                pending_complaints=area_pending,
                resolved_complaints=area_resolved,
                critical_complaints=area_critical,
                top_category=top_cat,
                hotspot_level=hotspot_level,
            )
        )

    top_areas.sort(key=lambda a: (a.total_complaints, a.critical_complaints), reverse=True)

    # Trends over time (grouped by YYYY-MM-DD)
    date_buckets: Dict[str, Dict[str, int]] = defaultdict(lambda: {"total": 0, "resolved": 0})
    for r in rows:
        day_key = r.created_at.astimezone(timezone.utc).strftime("%Y-%m-%d")
        date_buckets[day_key]["total"] += 1
        if r.status in RESOLVED_STATUSES:
            date_buckets[day_key]["resolved"] += 1

    trends_over_time = [
        TrendPoint(date=day, total=counts["total"], resolved=counts["resolved"])
        for day, counts in sorted(date_buckets.items())
    ]

    return HotspotAnalyticsResponse(
        total_complaints=total_complaints,
        pending_complaints=pending_complaints,
        resolved_complaints=resolved_complaints,
        critical_complaints=critical_complaints,
        resolution_rate=resolution_rate,
        top_areas=top_areas[:12],
        by_category=by_category,
        by_priority=by_priority,
        by_status=by_status,
        trends_over_time=trends_over_time,
    )
