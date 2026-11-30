from datetime import datetime, timedelta, timezone
import logging

from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine
from app.models.complaint import Complaint, ComplaintStatusHistory
from app.models.user import User

logger = logging.getLogger(__name__)


def _ensure_schema_upgrades() -> None:
    """Safely add JanMitra 2.0 columns if an existing DB volume is mounted."""
    inspector = inspect(engine)
    if not inspector.has_table("complaints"):
        return

    existing_cols = {col["name"] for col in inspector.get_columns("complaints")}
    dialect = engine.dialect.name

    with engine.begin() as conn:
        if "priority_score" not in existing_cols:
            conn.execute(
                text("ALTER TABLE complaints ADD COLUMN priority_score INTEGER NOT NULL DEFAULT 50")
            )
        if "priority_reason" not in existing_cols:
            conn.execute(text("ALTER TABLE complaints ADD COLUMN priority_reason TEXT"))
        if "assigned_department" not in existing_cols:
            conn.execute(
                text("ALTER TABLE complaints ADD COLUMN assigned_department VARCHAR(100)")
            )
        if "is_demo" not in existing_cols:
            conn.execute(
                text("ALTER TABLE complaints ADD COLUMN is_demo BOOLEAN NOT NULL DEFAULT FALSE")
            )
        if "application_text" not in existing_cols:
            conn.execute(
                text("ALTER TABLE complaints ADD COLUMN application_text TEXT")
            )

        if dialect == "postgresql":
            conn.execute(
                text("ALTER TABLE complaints ALTER COLUMN status TYPE VARCHAR(32)")
            )
            conn.execute(
                text(
                    "ALTER TABLE complaint_status_history ALTER COLUMN old_status TYPE VARCHAR(32)"
                )
            )
            conn.execute(
                text(
                    "ALTER TABLE complaint_status_history ALTER COLUMN new_status TYPE VARCHAR(32)"
                )
            )
            conn.execute(
                text("ALTER TABLE complaints DROP CONSTRAINT IF EXISTS ck_complaints_status")
            )
            conn.execute(
                text(
                    "ALTER TABLE complaints ADD CONSTRAINT ck_complaints_status CHECK ("
                    "status IN ("
                    "'Complaint Submitted', 'Under Review', 'Assigned to Department', "
                    "'Work in Progress', 'Resolved', 'Closed', 'Rejected', "
                    "'Submitted', 'Pending', 'In Progress'"
                    "))"
                )
            )


def ensure_admin_user(db: Session, settings: Settings) -> User:
    """Create or sync the configured prototype admin account safely."""
    admin_email = settings.ADMIN_EMAIL.lower().strip()
    admin = db.query(User).filter(User.email == admin_email).first()
    if admin is None:
        admin = User(
            name=settings.ADMIN_NAME,
            email=admin_email,
            password_hash=hash_password(settings.ADMIN_PASSWORD),
            role="admin",
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        logger.info("Initialized prototype admin account for %s", admin_email)
    return admin


DEMO_SEED_RECORDS = [
    {
        "complaint_number": "JM-2026-0001",
        "language": "hi",
        "original_text": (
            "गांधी नगर वार्ड 12 के मुख्य बाजार के पास पिछले तीन दिनों से कूड़ा नहीं उठाया गया है, "
            "डस्टबिन भरकर सड़क पर फैल गया है और बहुत बदबू आ रही है।"
        ),
        "title": "Overflowing Garbage Bin — Gandhi Nagar Ward 12",
        "summary": (
            "Demo seed record: Citizen reports uncollected garbage for 3 days near "
            "Gandhi Nagar Ward 12 main market causing foul smell on the street."
        ),
        "category": "Garbage Collection",
        "priority": "High",
        "priority_score": 76,
        "priority_reason": "High urgency detected from multi-day accumulation and foul smell near a public market.",
        "location": "Gandhi Nagar, Ward 12 Main Market",
        "status": "Work in Progress",
        "assigned_department": "Sanitation & Waste Management",
        "classification_source": "fallback",
        "hours_ago": 18,
        "history": [
            ("Complaint Submitted", None, "Complaint registered via JanMitra demo seed."),
            ("Under Review", "Complaint Submitted", "Reviewed by municipal triage desk."),
            ("Assigned to Department", "Under Review", "Assigned to Sanitation & Waste Management (Ward 12)."),
            ("Work in Progress", "Assigned to Department", "Collection vehicle dispatched for clearance."),
        ],
    },
    {
        "complaint_number": "JM-2026-0002",
        "language": "gu",
        "original_text": (
            "નવરંગપુરા શાળાની સામે ગટર ઉભરાઈ રહી છે અને રસ્તા પર ગંદુ પાણી ભરાઈ ગયું છે, "
            "બાળકોને આવવા જવામાં ખૂબ મુશ્કેલી પડે છે."
        ),
        "title": "Overflowing Drain Near School — Navrangpura",
        "summary": (
            "Demo seed record: Overflowing gutter and stagnant dirty water outside "
            "a school in Navrangpura posing safety and hygiene risks for children."
        ),
        "category": "Drainage",
        "priority": "Critical",
        "priority_score": 92,
        "priority_reason": "Critical urgency detected due to school proximity and hazard to children.",
        "location": "Navrangpura School Road, Sector 4",
        "status": "Assigned to Department",
        "assigned_department": "Drainage & Storm Water",
        "classification_source": "fallback",
        "hours_ago": 7,
        "history": [
            ("Complaint Submitted", None, "Complaint registered via JanMitra demo seed."),
            ("Under Review", "Complaint Submitted", "Flagged as Critical due to school proximity."),
            ("Assigned to Department", "Under Review", "Escalated to Drainage & Storm Water emergency team."),
        ],
    },
    {
        "complaint_number": "JM-2026-0003",
        "language": "en",
        "original_text": (
            "Heavy waterlogging near Civil Hospital gate after morning rain. "
            "Patients and ambulances are struggling to enter the compound."
        ),
        "title": "Severe Waterlogging at Civil Hospital Gate",
        "summary": (
            "Demo seed record: Rainwater accumulation blocking ambulance and patient "
            "access at Civil Hospital main entrance."
        ),
        "category": "Waterlogging",
        "priority": "Critical",
        "priority_score": 95,
        "priority_reason": "Critical urgency detected due to hospital entrance blockage affecting emergency access.",
        "location": "Civil Hospital Main Gate, Station Road",
        "status": "Resolved",
        "assigned_department": "Drainage & Storm Water",
        "classification_source": "fallback",
        "hours_ago": 36,
        "history": [
            ("Complaint Submitted", None, "Complaint registered via JanMitra demo seed."),
            ("Assigned to Department", "Complaint Submitted", "Emergency dewatering pump team assigned."),
            ("Work in Progress", "Assigned to Department", "Pump team deployed at main gate."),
            ("Resolved", "Work in Progress", "Drain cleared and water pumped out; access restored."),
        ],
    },
    {
        "complaint_number": "JM-2026-0004",
        "language": "en",
        "original_text": (
            "Public dustbin near Gandhi Nagar bus stop is broken and waste is spilling onto the footpath."
        ),
        "title": "Broken Dustbin & Spilled Waste — Gandhi Nagar",
        "summary": (
            "Demo seed record: Damaged public bin causing roadside littering near Gandhi Nagar bus stop."
        ),
        "category": "Garbage Collection",
        "priority": "Medium",
        "priority_score": 52,
        "priority_reason": "Medium priority assigned as standard civic maintenance issue.",
        "location": "Gandhi Nagar, Bus Stop",
        "status": "Under Review",
        "assigned_department": "Sanitation & Waste Management",
        "classification_source": "fallback",
        "hours_ago": 26,
        "history": [
            ("Complaint Submitted", None, "Complaint registered via JanMitra demo seed."),
            ("Under Review", "Complaint Submitted", "Queued for Ward 12 bin replacement check."),
        ],
    },
    {
        "complaint_number": "JM-2026-0005",
        "language": "hi",
        "original_text": (
            "गांधी नगर मुख्य मार्ग पर सड़क किनारे गंदगी और मच्छरों का प्रकोप बहुत बढ़ गया है।"
        ),
        "title": "Sanitation & Mosquito Issue — Gandhi Nagar",
        "summary": (
            "Demo seed record: Unhygienic roadside waste and mosquito breeding reported in Gandhi Nagar."
        ),
        "category": "Public Sanitation",
        "priority": "High",
        "priority_score": 74,
        "priority_reason": "High urgency detected due to sanitation and mosquito health risk.",
        "location": "Gandhi Nagar, Main Road",
        "status": "Complaint Submitted",
        "assigned_department": "Public Health & Hygiene",
        "classification_source": "fallback",
        "hours_ago": 4,
        "history": [
            ("Complaint Submitted", None, "Complaint registered via JanMitra demo seed."),
        ],
    },
]


def _insert_demo_records(db: Session) -> int:
    """Idempotently insert missing demo records tagged with is_demo=True."""
    now = datetime.now(timezone.utc)
    inserted = 0
    for item in DEMO_SEED_RECORDS:
        existing = (
            db.query(Complaint.id)
            .filter(Complaint.complaint_number == item["complaint_number"])
            .first()
        )
        if existing is not None:
            continue

        created_at = now - timedelta(hours=item["hours_ago"])
        complaint = Complaint(
            complaint_number=item["complaint_number"],
            original_text=item["original_text"],
            language=item["language"],
            title=item["title"],
            summary=item["summary"],
            category=item["category"],
            priority=item["priority"],
            priority_score=item["priority_score"],
            priority_reason=item["priority_reason"],
            location=item["location"],
            status=item["status"],
            assigned_department=item["assigned_department"],
            classification_source=item["classification_source"],
            is_demo=True,
            created_at=created_at,
            updated_at=now - timedelta(hours=max(1, item["hours_ago"] - 2)),
        )
        db.add(complaint)
        db.flush()

        for idx, (new_status, old_status, note) in enumerate(item["history"]):
            db.add(
                ComplaintStatusHistory(
                    complaint_id=complaint.id,
                    old_status=old_status,
                    new_status=new_status,
                    note=note,
                    changed_at=created_at + timedelta(hours=idx * 2),
                )
            )
        inserted += 1

    if inserted > 0:
        db.commit()
    return inserted


def seed_demo_complaints_if_empty(db: Session) -> None:
    """
    Insert clearly labeled demonstration complaints only when the database
    is completely empty and SEED_DEMO_DATA=true. Never overwrites existing data.
    """
    existing_count = db.query(Complaint).count()
    if existing_count > 0:
        return

    inserted = _insert_demo_records(db)
    logger.info("Seeded %d demonstration complaints.", inserted)


def load_hackathon_demo_data(db: Session) -> int:
    """Load demo records on demand for Hackathon Demo Mode without touching real records."""
    return _insert_demo_records(db)


def clear_hackathon_demo_data(db: Session) -> int:
    """Delete only records tagged with is_demo=True; never deletes real citizen complaints."""
    demo_rows = db.query(Complaint).filter(Complaint.is_demo.is_(True)).all()
    count = len(demo_rows)
    for row in demo_rows:
        db.delete(row)
    db.commit()
    return count


def init_db(settings: Settings) -> None:
    """Initialize database tables, apply safe schema upgrades, admin user, and optional demo seed data."""
    Base.metadata.create_all(bind=engine)
    _ensure_schema_upgrades()
    db = SessionLocal()
    try:
        ensure_admin_user(db, settings)
        if settings.SEED_DEMO_DATA:
            seed_demo_complaints_if_empty(db)
    finally:
        db.close()
