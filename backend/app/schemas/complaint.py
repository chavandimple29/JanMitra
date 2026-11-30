from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


class LanguageCode(str, Enum):
    en = "en"
    hi = "hi"
    gu = "gu"


class ComplaintCategory(str, Enum):
    GARBAGE_COLLECTION = "Garbage Collection"
    PUBLIC_SANITATION = "Public Sanitation"
    DRAINAGE = "Drainage"
    WATERLOGGING = "Waterlogging"
    STREET_CLEANING = "Street Cleaning"
    OTHER_CIVIC_ISSUES = "Other Civic Issues"


class ComplaintPriority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class ComplaintStatus(str, Enum):
    COMPLAINT_SUBMITTED = "Complaint Submitted"
    UNDER_REVIEW = "Under Review"
    ASSIGNED_TO_DEPARTMENT = "Assigned to Department"
    WORK_IN_PROGRESS = "Work in Progress"
    RESOLVED = "Resolved"
    CLOSED = "Closed"
    REJECTED = "Rejected"


DEPARTMENTS = [
    "Sanitation & Waste Management",
    "Drainage & Storm Water",
    "Public Health & Hygiene",
    "Road & Street Maintenance",
    "General Civic Maintenance",
]


class AIClassificationOutput(BaseModel):
    """Strict schema validated against Gemini or deterministic fallback."""

    title: str = Field(..., min_length=4, max_length=160)
    summary: str = Field(..., min_length=10, max_length=500)
    category: ComplaintCategory
    priority: ComplaintPriority
    priority_score: int = Field(default=50, ge=1, le=100)
    priority_reason: str = Field(
        default="Standard civic maintenance assessment.",
        min_length=5,
        max_length=300,
    )
    extracted_location: Optional[str] = Field(default=None, max_length=200)

    @field_validator("title", "summary", "priority_reason", mode="before")
    @classmethod
    def strip_text(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Expected text string")
        cleaned = " ".join(value.strip().split())
        if not cleaned:
            raise ValueError("Field cannot be empty")
        return cleaned

    @field_validator("extracted_location", mode="before")
    @classmethod
    def clean_extracted_location(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(str(value).strip().split())
        return cleaned or None


class ClassificationEnvelope(BaseModel):
    result: AIClassificationOutput
    source: str = Field(..., pattern="^(gemini|fallback)$")
    fallback_reason: Optional[str] = None


class ComplaintCreate(BaseModel):
    description: str = Field(
        ...,
        min_length=8,
        max_length=2500,
        description="Original complaint transcript or text entered by the citizen.",
    )
    language: LanguageCode = Field(default=LanguageCode.en)
    location: str = Field(
        ...,
        min_length=2,
        max_length=200,
        description="Area, ward, street, or landmark for the civic issue.",
    )
    application_text: Optional[str] = Field(default=None, max_length=8000)
    applicant_name: Optional[str] = Field(default=None, max_length=120)

    @field_validator("description", "location", mode="before")
    @classmethod
    def normalize_whitespace(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Must be a string")
        cleaned = " ".join(value.strip().split())
        return cleaned

    @field_validator("application_text", "applicant_name", mode="before")
    @classmethod
    def clean_optional_application_fields(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = str(value).strip()
        return cleaned or None


class ComplaintAnalyzeRequest(BaseModel):
    description: str = Field(..., min_length=8, max_length=2500)
    language: LanguageCode = Field(default=LanguageCode.en)
    location: Optional[str] = Field(default="", max_length=200)

    @field_validator("description", "location", mode="before")
    @classmethod
    def normalize_whitespace(cls, value: Optional[str]) -> str:
        if value is None:
            return ""
        return " ".join(str(value).strip().split())


class DuplicateMatchItem(BaseModel):
    complaint_number: str
    title: str
    category: str
    priority: str
    status: str
    location: str
    similarity_score: float = Field(..., ge=0.0, le=1.0)
    match_reason: str
    created_at: datetime


class DuplicateCheckResponse(BaseModel):
    has_potential_duplicate: bool
    method: str = "similarity-heuristic"
    matches: List[DuplicateMatchItem] = []


class ComplaintAnalyzeResponse(BaseModel):
    title: str
    summary: str
    category: str
    priority: str
    priority_score: int
    priority_reason: str
    extracted_location: Optional[str] = None
    suggested_department: str
    classification_source: str
    fallback_notice: Optional[str] = None
    duplicate_check: DuplicateCheckResponse


class StatusHistoryItem(BaseModel):
    id: int
    old_status: Optional[str] = None
    new_status: str
    note: Optional[str] = None
    changed_at: datetime

    model_config = {"from_attributes": True}


class ComplaintPublicSummary(BaseModel):
    """Public-safe complaint view without exposing citizen PII."""

    id: int
    complaint_number: str
    original_text: str
    language: str
    title: str
    summary: str
    category: str
    priority: str
    priority_score: int = 50
    priority_reason: Optional[str] = None
    location: str
    status: str
    assigned_department: Optional[str] = None
    is_demo: bool = False
    classification_source: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ComplaintDetailResponse(ComplaintPublicSummary):
    status_history: List[StatusHistoryItem] = []
    fallback_notice: Optional[str] = None


class AdminComplaintDetailResponse(ComplaintDetailResponse):
    """Admin-only complaint detail including the formal application text."""

    application_text: Optional[str] = None


class ComplaintListResponse(BaseModel):
    items: List[ComplaintPublicSummary]
    total: int
    stats: Dict[str, int]


class StatusUpdateRequest(BaseModel):
    status: ComplaintStatus
    priority: Optional[ComplaintPriority] = None
    assigned_department: Optional[str] = Field(default=None, max_length=100)
    note: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("note", "assigned_department", mode="before")
    @classmethod
    def clean_optional_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(str(value).strip().split())
        return cleaned or None


class AdminStatsResponse(BaseModel):
    total: int
    submitted: int
    pending: int
    under_review: int = 0
    assigned: int = 0
    in_progress: int
    resolved: int
    closed: int = 0
    rejected: int
    critical_priority: int
    resolution_rate: float = 0.0
    by_category: Dict[str, int]
    by_language: Dict[str, int]
    by_priority: Dict[str, int]
    by_status: Dict[str, int] = {}


class HotspotAreaItem(BaseModel):
    area: str
    total_complaints: int
    pending_complaints: int
    resolved_complaints: int
    critical_complaints: int
    top_category: str
    hotspot_level: str  # "High Volume", "Elevated", "Normal"


class TrendPoint(BaseModel):
    date: str
    total: int
    resolved: int


class HotspotAnalyticsResponse(BaseModel):
    total_complaints: int
    pending_complaints: int
    resolved_complaints: int
    critical_complaints: int
    resolution_rate: float
    top_areas: List[HotspotAreaItem]
    by_category: Dict[str, int]
    by_priority: Dict[str, int]
    by_status: Dict[str, int]
    trends_over_time: List[TrendPoint]


class ApplicationLanguage(str, Enum):
    en_in = "en-IN"
    hi_in = "hi-IN"
    gu_in = "gu-IN"


class ApplicationGenerateRequest(BaseModel):
    transcript: str = Field(..., min_length=8, max_length=2500)
    language: ApplicationLanguage = Field(default=ApplicationLanguage.en_in)
    area: Optional[str] = Field(default="", max_length=200)
    applicant_name: Optional[str] = Field(default="", max_length=120)

    @field_validator("transcript", "area", "applicant_name", mode="before")
    @classmethod
    def trim_and_collapse(cls, value: Optional[str]) -> str:
        if value is None:
            return ""
        if not isinstance(value, str):
            raise ValueError("Must be a string")
        return " ".join(value.strip().split())

    @field_validator("language", mode="before")
    @classmethod
    def normalize_language_tag(cls, value: Optional[str]) -> str:
        if value is None:
            return ApplicationLanguage.en_in.value
        raw = str(value).strip()
        mapping = {
            "en": "en-IN",
            "en-IN": "en-IN",
            "hi": "hi-IN",
            "hi-IN": "hi-IN",
            "gu": "gu-IN",
            "gu-IN": "gu-IN",
        }
        if raw in mapping:
            return mapping[raw]
        raise ValueError("language must be one of: hi-IN, gu-IN, en-IN")


class ApplicationParts(BaseModel):
    to: str = Field(..., min_length=5, max_length=400)
    subject: str = Field(..., min_length=5, max_length=300)
    salutation: str = Field(..., min_length=3, max_length=120)
    body: str = Field(..., min_length=40, max_length=5000)
    closing: str = Field(..., min_length=5, max_length=300)


class ApplicationGenerateResponse(BaseModel):
    title: str = Field(..., min_length=4, max_length=160)
    summary: str = Field(..., min_length=10, max_length=600)
    category: str
    priority: str
    ai_mode: str = Field(..., pattern="^(gemini|fallback)$")
    missing_fields: List[str] = Field(default_factory=list)
    application: ApplicationParts
    application_text: str = Field(..., min_length=50, max_length=8000)
