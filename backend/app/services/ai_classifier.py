import json
import logging
import re
from typing import Dict, List, Optional, Tuple

import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.complaint import (
    AIClassificationOutput,
    ClassificationEnvelope,
    ComplaintCategory,
    ComplaintPriority,
    LanguageCode,
)

logger = logging.getLogger(__name__)

CATEGORY_DEPARTMENT_MAP: Dict[ComplaintCategory, str] = {
    ComplaintCategory.GARBAGE_COLLECTION: "Sanitation & Waste Management",
    ComplaintCategory.PUBLIC_SANITATION: "Public Health & Hygiene",
    ComplaintCategory.DRAINAGE: "Drainage & Storm Water",
    ComplaintCategory.WATERLOGGING: "Drainage & Storm Water",
    ComplaintCategory.STREET_CLEANING: "Road & Street Maintenance",
    ComplaintCategory.OTHER_CIVIC_ISSUES: "General Civic Maintenance",
}


def suggest_department_for_category(category_name: str) -> str:
    """Return the default municipal department for a complaint category."""
    for cat, dept in CATEGORY_DEPARTMENT_MAP.items():
        if cat.value == category_name:
            return dept
    return "General Civic Maintenance"


# Deterministic keyword rules covering English, Hindi (Devanagari + transliterated),
# and Gujarati (Gujarati script + transliterated).
CATEGORY_KEYWORDS: List[Tuple[ComplaintCategory, List[str]]] = [
    (
        ComplaintCategory.WATERLOGGING,
        [
            "waterlogging",
            "water logging",
            "water-logging",
            "flood",
            "flooded",
            "flooding",
            "stagnant water",
            "rainwater",
            "rain water",
            "submerged",
            "puddle",
            "जलभराव",
            "पानी भर",
            "पानी जमा",
            "बारिश का पानी",
            "डूब",
            "પાણી ભરા",
            "જળભરાવ",
            "વરસાદી પાણી",
            "પાણી ભરાઈ",
            "pani bhar",
            "paani bhar",
            "jalbharav",
        ],
    ),
    (
        ComplaintCategory.DRAINAGE,
        [
            "drain",
            "drainage",
            "gutter",
            "sewer",
            "sewage",
            "manhole",
            "choked",
            "clogged",
            "blocked pipe",
            "नाली",
            "नाला",
            "गटर",
            "सीवर",
            "मैनहोल",
            "जाम है",
            "ગટર",
            "નાળું",
            "નાળી",
            "મેનહોલ",
            "ગટર ઉભરા",
            "gatar",
            "naali",
            "nala",
        ],
    ),
    (
        ComplaintCategory.GARBAGE_COLLECTION,
        [
            "garbage",
            "trash",
            "waste",
            "dustbin",
            "bin",
            "dump",
            "dumping",
            "rubbish",
            "collection",
            "garbage van",
            "garbage truck",
            "कचरा",
            "कूड़ा",
            "कूड़ेदान",
            "डस्टबिन",
            "कचरा गाड़ी",
            "कचरा पेटी",
            "કચરો",
            "કચરાપેટી",
            "ડસ્ટબિન",
            "કચરા ગાડી",
            "કચરાનો ઢગલો",
            "kachra",
            "kachro",
            "kuda",
        ],
    ),
    (
        ComplaintCategory.PUBLIC_SANITATION,
        [
            "sanitation",
            "toilet",
            "urinal",
            "washroom",
            "public toilet",
            "stink",
            "smell",
            "foul",
            "filth",
            "dirty",
            "unhygienic",
            "mosquito",
            "mosquitoes",
            "dead animal",
            "गंदगी",
            "बदबू",
            "शौचालय",
            "मच्छर",
            "दुर्गंध",
            "अस्वच्छ",
            "ગંદકી",
            "દુર્ગંધ",
            "શૌચાલય",
            "મચ્છર",
            "ગંદું",
            "gandagi",
            "gandki",
            "badbu",
        ],
    ),
    (
        ComplaintCategory.STREET_CLEANING,
        [
            "street cleaning",
            "sweep",
            "sweeping",
            "sweeper",
            "broom",
            "road dust",
            "litter",
            "debris",
            "सफाई",
            "झाड़ू",
            "सड़क साफ",
            "सफाई कर्मचारी",
            "રાસ્તાની સફાઈ",
            "સફાઈ",
            "ઝાડુ",
            "રસ્તો ગંદો",
            "safai",
            "jhadu",
        ],
    ),
]

CRITICAL_KEYWORDS = [
    "hospital",
    "school",
    "clinic",
    "open manhole",
    "uncovered manhole",
    "accident",
    "collapse",
    "emergency",
    "epidemic",
    "dengue",
    "malaria",
    "cholera",
    "electrocution",
    "deep water",
    "children",
    "अस्पताल",
    "स्कूल",
    "बच्चों",
    "आपातकालीन",
    "खुला मैनहोल",
    "डेंगू",
    "मलेरिया",
    "हादसा",
    "હોસ્પિટલ",
    "શાળા",
    "ખુલ્લી ગટર",
    "બાળકો",
    "અકસ્માત",
    "તાત્કાલિક",
]

HIGH_KEYWORDS = [
    "overflow",
    "overflowing",
    "blocked",
    "choked",
    "stagnant",
    "foul smell",
    "unbearable",
    "for days",
    "one week",
    "two weeks",
    "not collected",
    "urgent",
    "उभर",
    "ओवरफ्लो",
    "कई दिनों",
    "एक हफ्ते",
    "बहुत बदबू",
    "जाम",
    "ભરાઈ",
    "ઉભરાય",
    "ઘણા દિવસો",
    "ખૂબ દુર્ગંધ",
    "બંધ",
]

LOW_KEYWORDS = [
    "minor",
    "small",
    "request",
    "suggestion",
    "trimming",
    "leaves",
    "थोड़ा",
    "सुझाव",
    "નજીવું",
    "સૂચન",
]

CATEGORY_TITLES: Dict[ComplaintCategory, str] = {
    ComplaintCategory.GARBAGE_COLLECTION: "Garbage Collection & Bin Issue",
    ComplaintCategory.PUBLIC_SANITATION: "Public Sanitation & Hygiene Concern",
    ComplaintCategory.DRAINAGE: "Blocked or Overflowing Drainage",
    ComplaintCategory.WATERLOGGING: "Waterlogging & Stagnant Water Report",
    ComplaintCategory.STREET_CLEANING: "Street Cleaning Request",
    ComplaintCategory.OTHER_CIVIC_ISSUES: "Civic Maintenance Issue",
}

LANGUAGE_LABELS: Dict[LanguageCode, str] = {
    LanguageCode.en: "English",
    LanguageCode.hi: "Hindi",
    LanguageCode.gu: "Gujarati",
}

LOCATION_PATTERNS = [
    re.compile(
        r"(?:near|at|in|outside|opp\.?|opposite|behind|beside)\s+([A-Za-z0-9\s,/-]{3,45}?)(?=\s+(?:for|since|has|is|are|was|with|after|and|because)\b|[.,;!?]|$)",
        re.IGNORECASE,
    ),
    re.compile(r"\b(ward\s*(?:no\.?\s*)?\d+[A-Za-z0-9\s,-]{0,25})", re.IGNORECASE),
    re.compile(r"\b(sector\s*\d+[A-Za-z0-9\s,-]{0,25})", re.IGNORECASE),
    re.compile(r"([\u0900-\u097F0-9\s]{3,35}(?:वार्ड\s*\d+|बाजार|रोड|अस्पताल|स्कूल|नगर|मोहल्ला))"),
    re.compile(r"([\u0A80-\u0AFF0-9\s]{3,35}(?:વોર્ડ\s*\d+|બજાર|રોડ|હોસ્પિટલ|શાળા|નગર|સોસાયટી))"),
]


def extract_location_hint(description: str) -> Optional[str]:
    """Extract a best-effort area/ward/landmark hint from complaint text."""
    for pattern in LOCATION_PATTERNS:
        match = pattern.search(description)
        if match:
            candidate = " ".join(match.group(1).strip(" ,.-").split())
            if 3 <= len(candidate) <= 80:
                return candidate
    return None


def deterministic_classify(
    description: str,
    language: LanguageCode,
    location: str,
) -> AIClassificationOutput:
    """Deterministic multilingual keyword classification when Gemini is unavailable."""
    lowered = description.lower()

    matched_category = ComplaintCategory.OTHER_CIVIC_ISSUES
    best_score = 0
    for category, keywords in CATEGORY_KEYWORDS:
        score = sum(1 for kw in keywords if kw in lowered)
        if score > best_score:
            best_score = score
            matched_category = category

    critical_hits = [kw for kw in CRITICAL_KEYWORDS if kw in lowered]
    high_hits = [kw for kw in HIGH_KEYWORDS if kw in lowered]
    low_hits = [kw for kw in LOW_KEYWORDS if kw in lowered]

    if critical_hits:
        priority = ComplaintPriority.CRITICAL
        priority_score = min(98, 86 + len(critical_hits) * 4)
        priority_reason = (
            f"Critical urgency detected due to sensitive/hazard indicator(s): "
            f"{', '.join(critical_hits[:3])}."
        )
    elif high_hits:
        priority = ComplaintPriority.HIGH
        priority_score = min(84, 68 + len(high_hits) * 4)
        priority_reason = (
            f"High urgency detected from severity/duration indicator(s): "
            f"{', '.join(high_hits[:3])}."
        )
    elif low_hits:
        priority = ComplaintPriority.LOW
        priority_score = 25
        priority_reason = (
            f"Low urgency assigned based on minor/routine indicator(s): "
            f"{', '.join(low_hits[:2])}."
        )
    else:
        priority = ComplaintPriority.MEDIUM
        priority_score = 50
        priority_reason = "Medium priority assigned as standard civic maintenance issue."

    # Boost waterlogging/open-drain issues to at least High
    if (
        matched_category in (ComplaintCategory.WATERLOGGING, ComplaintCategory.DRAINAGE)
        and priority == ComplaintPriority.MEDIUM
    ):
        priority = ComplaintPriority.HIGH
        priority_score = 72
        priority_reason = (
            f"Elevated to High priority because {matched_category.value.lower()} "
            "can quickly impact public mobility and hygiene."
        )

    extracted_loc = extract_location_hint(description)
    effective_loc = location.strip() if location and location.strip() else (extracted_loc or "Reported Area")

    title = f"{CATEGORY_TITLES[matched_category]} — {effective_loc[:48]}".strip()
    if len(title) > 160:
        title = title[:157] + "..."

    snippet = description[:190].strip()
    if len(description) > 190:
        snippet += "..."

    lang_label = LANGUAGE_LABELS.get(language, "Citizen")
    summary = (
        f"{lang_label} voice/text complaint from {effective_loc} classified as "
        f"{matched_category.value} ({priority.value} priority): \"{snippet}\""
    )
    if len(summary) > 500:
        summary = summary[:497] + "..."

    return AIClassificationOutput(
        title=title,
        summary=summary,
        category=matched_category,
        priority=priority,
        priority_score=priority_score,
        priority_reason=priority_reason,
        extracted_location=extracted_loc,
    )


def _extract_gemini_json(raw_payload: dict) -> dict:
    """Extract and parse JSON text from a Gemini generateContent response."""
    candidates = raw_payload.get("candidates") or []
    if not candidates:
        raise ValueError("Gemini returned no candidates")
    parts = candidates[0].get("content", {}).get("parts", [])
    if not parts or "text" not in parts[0]:
        raise ValueError("Gemini candidate contained no text part")
    raw_text = parts[0]["text"].strip()
    if raw_text.startswith("```"):
        raw_text = raw_text.strip("`")
        if raw_text.lower().startswith("json"):
            raw_text = raw_text[4:].strip()
    return json.loads(raw_text)


FALLBACK_GEMINI_MODEL = "gemini-2.5-flash"


def _is_invalid_model_error(response: httpx.Response) -> bool:
    """Return True if Gemini returned a model not-found or invalid-model HTTP error."""
    if response.status_code == 404:
        return True
    if response.status_code == 400:
        body_lower = (response.text or "").lower()
        return any(
            token in body_lower
            for token in ("not found", "invalid model", "model is not", "models/")
        )
    return False


def call_gemini_json(
    body: dict,
    settings: Settings,
    timeout_seconds: Optional[float] = None,
) -> dict:
    """
    Call Gemini generateContent with the configured model, retrying once with
    gemini-2.5-flash if the primary model returns a not-found or invalid-model error.
    """
    timeout = timeout_seconds if timeout_seconds is not None else settings.AI_TIMEOUT_SECONDS
    primary_model = (settings.GEMINI_MODEL or "gemini-3.7-flash").strip()
    models_to_try = [primary_model]
    if primary_model != FALLBACK_GEMINI_MODEL:
        models_to_try.append(FALLBACK_GEMINI_MODEL)

    headers = {"x-goog-api-key": settings.GEMINI_API_KEY.strip()}
    with httpx.Client(timeout=timeout) as client:
        for idx, model_name in enumerate(models_to_try):
            endpoint = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{model_name}:generateContent"
            )
            response = client.post(endpoint, headers=headers, json=body)
            if (
                idx == 0
                and len(models_to_try) > 1
                and _is_invalid_model_error(response)
            ):
                logger.warning(
                    "Gemini model '%s' unavailable (HTTP %s); retrying once with '%s'.",
                    model_name,
                    response.status_code,
                    FALLBACK_GEMINI_MODEL,
                )
                continue
            response.raise_for_status()
            return _extract_gemini_json(response.json())

    raise ValueError("Gemini request failed after model fallback")


def classify_complaint(
    description: str,
    language: LanguageCode,
    location: str,
    settings: Settings,
) -> ClassificationEnvelope:
    """
    Classify a civic complaint using Gemini if configured, with strict JSON
    validation and deterministic fallback when Gemini is unavailable or fails.
    """
    if not settings.has_gemini_key:
        result = deterministic_classify(description, language, location)
        return ClassificationEnvelope(
            result=result,
            source="fallback",
            fallback_reason="GEMINI_API_KEY is not configured; deterministic rule engine used.",
        )

    allowed_categories = [c.value for c in ComplaintCategory]
    allowed_priorities = [p.value for p in ComplaintPriority]
    lang_name = LANGUAGE_LABELS.get(language, "English")

    prompt = (
        "You are a municipal civic complaint triage assistant for JanMitra in India.\n"
        f"The citizen submitted a complaint in {lang_name} ({language.value}).\n"
        f"Reported Location/Area: {location or 'Not yet specified'}\n"
        f"Original Citizen Text: {description}\n\n"
        "Instructions:\n"
        "1. Understand the complaint in its original language (Hindi, Gujarati, or English).\n"
        "2. Generate a concise English title (max 12 words) capturing the core civic issue and area.\n"
        "3. Generate a clear 1-2 sentence English summary for municipal staff, preserving key details.\n"
        f"4. Choose exactly one category from: {allowed_categories}.\n"
        f"5. Determine urgency priority from: {allowed_priorities} and an integer priority_score (1-100). Use Critical (85-100) only for acute health/safety hazards (e.g., near hospitals/schools, open manholes, severe flooding, disease risk).\n"
        "6. Provide a brief 1-sentence priority_reason explaining why this priority was assigned.\n"
        "7. Extract any location/ward/landmark mentioned in the text into extracted_location (or empty string if none).\n"
        "8. Return ONLY valid JSON matching the requested schema."
    )

    body = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.1,
            "responseMimeType": "application/json",
            "responseSchema": {
                "type": "OBJECT",
                "properties": {
                    "title": {"type": "STRING"},
                    "summary": {"type": "STRING"},
                    "category": {"type": "STRING", "enum": allowed_categories},
                    "priority": {"type": "STRING", "enum": allowed_priorities},
                    "priority_score": {"type": "INTEGER"},
                    "priority_reason": {"type": "STRING"},
                    "extracted_location": {"type": "STRING"},
                },
                "required": [
                    "title",
                    "summary",
                    "category",
                    "priority",
                    "priority_score",
                    "priority_reason",
                ],
            },
        },
    }

    try:
        parsed = call_gemini_json(body=body, settings=settings)
        validated = AIClassificationOutput.model_validate(parsed)
        return ClassificationEnvelope(result=validated, source="gemini")
    except (httpx.HTTPError, ValueError, KeyError, json.JSONDecodeError, ValidationError) as exc:
        logger.warning(
            "Gemini classification failed (%s), falling back to deterministic rules.",
            type(exc).__name__,
        )
        fallback_result = deterministic_classify(description, language, location)
        return ClassificationEnvelope(
            result=fallback_result,
            source="fallback",
            fallback_reason="Gemini API request or schema validation failed; deterministic rule engine used.",
        )
