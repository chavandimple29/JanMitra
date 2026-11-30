from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
import re
from typing import List, Optional, Set

from sqlalchemy.orm import Session

from app.models.complaint import Complaint
from app.schemas.complaint import DuplicateCheckResponse, DuplicateMatchItem

STOPWORDS = {
    "the", "and", "for", "with", "near", "from", "that", "this", "have", "has",
    "are", "was", "were", "been", "being", "not", "very", "here", "there",
    "ward", "road", "street", "area", "main", "gate", "market", "sector",
    "है", "हैं", "में", "के", "की", "को", "से", "पर", "और", "नहीं", "रहा", "रही",
    "છે", "માં", "ના", "ની", "ને", "થી", "પર", "અને", "નથી", "રહ્યું", "રહી",
}


def _tokenize(text: str) -> Set[str]:
    if not text:
        return set()
    tokens = re.findall(r"[\w\u0900-\u097F\u0A80-\u0AFF]{2,}", text.lower())
    return {t for t in tokens if t not in STOPWORDS}


def _jaccard(a: Set[str], b: Set[str]) -> float:
    if not a or not b:
        return 0.0
    inter = len(a & b)
    union = len(a | b)
    return inter / union if union else 0.0


def find_potential_duplicates(
    db: Session,
    description: str,
    location: str = "",
    category: Optional[str] = None,
    limit: int = 3,
) -> DuplicateCheckResponse:
    """
    Compare an incoming complaint against recent active complaints using a
    transparent similarity heuristic (location overlap, category match, and
    text/keyword similarity). Never auto-deletes or auto-rejects complaints.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    candidates: List[Complaint] = (
        db.query(Complaint)
        .filter(
            Complaint.created_at >= cutoff,
            Complaint.status.notin_(["Closed", "Rejected"]),
        )
        .order_by(Complaint.created_at.desc())
        .limit(150)
        .all()
    )

    desc_tokens = _tokenize(description)
    loc_tokens = _tokenize(location)
    desc_lower = description.lower().strip()
    loc_lower = location.lower().strip()

    scored: List[DuplicateMatchItem] = []

    for item in candidates:
        reasons = []

        # 1. Location similarity (0.0 - 1.0)
        item_loc_tokens = _tokenize(item.location)
        loc_jaccard = _jaccard(loc_tokens, item_loc_tokens)
        loc_seq = (
            SequenceMatcher(None, loc_lower, item.location.lower().strip()).ratio()
            if loc_lower
            else 0.0
        )
        loc_score = max(loc_jaccard, loc_seq if loc_lower and item.location else 0.0)
        if loc_score >= 0.35:
            reasons.append("similar location/area")

        # 2. Category match (0.0 or 1.0)
        cat_match = 1.0 if (category and item.category == category) else 0.0
        if cat_match == 1.0:
            reasons.append(f"same category ({item.category})")

        # 3. Text similarity across original_text + summary + title
        combined_existing = f"{item.original_text} {item.title} {item.summary}"
        existing_tokens = _tokenize(combined_existing)
        token_sim = _jaccard(desc_tokens, existing_tokens)
        seq_sim = SequenceMatcher(None, desc_lower[:300], item.original_text.lower()[:300]).ratio()
        text_score = max(token_sim, seq_sim)
        if text_score >= 0.28:
            reasons.append("overlapping issue description")

        # Weighted score
        if loc_lower:
            overall = (0.40 * loc_score) + (0.35 * text_score) + (0.25 * cat_match)
        else:
            overall = (0.60 * text_score) + (0.40 * cat_match)

        # Require meaningful similarity: either strong location+category or strong text+category
        is_match = (overall >= 0.44 and (loc_score >= 0.30 or text_score >= 0.25)) or (
            cat_match == 1.0 and loc_score >= 0.55 and text_score >= 0.15
        )
        if is_match:
            scored.append(
                DuplicateMatchItem(
                    complaint_number=item.complaint_number,
                    title=item.title,
                    category=item.category,
                    priority=item.priority,
                    status=item.status,
                    location=item.location,
                    similarity_score=round(min(0.99, overall), 2),
                    match_reason=(
                        "Matched on " + ", ".join(reasons)
                        if reasons
                        else "Similar civic issue reported recently"
                    ),
                    created_at=item.created_at,
                )
            )

    scored.sort(key=lambda m: m.similarity_score, reverse=True)
    top_matches = scored[:limit]

    return DuplicateCheckResponse(
        has_potential_duplicate=len(top_matches) > 0,
        method="similarity-heuristic",
        matches=top_matches,
    )
