import json
import os
import tempfile
from unittest.mock import MagicMock, patch

_TEST_DB_FD, _TEST_DB_PATH = tempfile.mkstemp(suffix=".db")
os.close(_TEST_DB_FD)
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_PATH}"
os.environ["SEED_DEMO_DATA"] = "false"

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402

from app.core.config import Settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db.session import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import User  # noqa: E402
from app.schemas.complaint import LanguageCode  # noqa: E402
from app.services.ai_classifier import classify_complaint  # noqa: E402


@pytest.fixture()
def client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    engine = create_engine(f"sqlite:///{db_path}", connect_args={"check_same_thread": False})
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSession()
    db.add(
        User(
            name="Test Admin",
            email="admin@janmitra.local",
            password_hash=hash_password("JanMitra@Admin2026"),
            role="admin",
        )
    )
    db.commit()
    db.close()

    def override_get_db():
        session = TestingSession()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_health_endpoint(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"


def test_submit_and_track_multilingual_complaints(client: TestClient):
    hi_payload = {
        "description": "गांधी नगर वार्ड 5 में कचरा पेटी भर गई है और सड़क पर कूड़ा फैल रहा है।",
        "language": "hi",
        "location": "Gandhi Nagar Ward 5",
    }
    res = client.post("/api/complaints", json=hi_payload)
    assert res.status_code == 201
    created = res.json()
    assert created["complaint_number"].startswith("JM-")
    assert created["language"] == "hi"
    assert created["category"] == "Garbage Collection"
    assert created["status"] == "Complaint Submitted"
    assert created["priority_score"] >= 1
    assert created["priority_reason"]
    assert created["assigned_department"] == "Sanitation & Waste Management"
    assert len(created["status_history"]) == 1

    gu_payload = {
        "description": "નવરંગપુરા શાળાની સામે ગટર ઉભરાઈ રહી છે અને પાણી ભરાઈ ગયું છે.",
        "language": "gu",
        "location": "Navrangpura School Road",
    }
    res_gu = client.post("/api/complaints", json=gu_payload)
    assert res_gu.status_code == 201
    gu_created = res_gu.json()
    assert gu_created["language"] == "gu"
    assert gu_created["priority"] == "Critical"
    assert gu_created["priority_score"] >= 85

    track_res = client.get(f"/api/complaints/{created['complaint_number']}")
    assert track_res.status_code == 200
    assert track_res.json()["original_text"] == hi_payload["description"]

    missing_res = client.get("/api/complaints/JM-9999-00000")
    assert missing_res.status_code == 404


def test_analyze_preview_and_duplicate_detection(client: TestClient):
    # First complaint
    first = client.post(
        "/api/complaints",
        json={
            "description": "Overflowing garbage bin near Gandhi Nagar Main Market for three days.",
            "language": "en",
            "location": "Gandhi Nagar Main Market",
        },
    )
    assert first.status_code == 201
    first_num = first.json()["complaint_number"]

    # Analyze preview of similar complaint should flag duplicate
    preview = client.post(
        "/api/complaints/analyze-preview",
        json={
            "description": "Garbage bin is overflowing near Gandhi Nagar Main Market since 3 days.",
            "language": "en",
            "location": "",
        },
    )
    assert preview.status_code == 200
    body = preview.json()
    assert body["category"] == "Garbage Collection"
    assert body["extracted_location"] is not None
    assert body["duplicate_check"]["has_potential_duplicate"] is True
    matched_ids = [m["complaint_number"] for m in body["duplicate_check"]["matches"]]
    assert first_num in matched_ids


def test_admin_auth_filter_priority_override_and_analytics(client: TestClient):
    assert client.get("/api/admin/complaints").status_code == 401
    assert client.get("/api/admin/stats").status_code == 401
    assert client.get("/api/admin/analytics").status_code == 401

    created = client.post(
        "/api/complaints",
        json={
            "description": "Blocked street drain causing severe waterlogging near bus stand.",
            "language": "en",
            "location": "Central Bus Stand, Sector 2",
        },
    ).json()

    login = client.post(
        "/api/admin/login",
        json={"email": "admin@janmitra.local", "password": "JanMitra@Admin2026"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    filtered = client.get(
        f"/api/admin/complaints?q={created['complaint_number']}&language=en",
        headers=headers,
    )
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1

    # Update status, priority override, and department
    patch = client.patch(
        f"/api/admin/complaints/{created['id']}/status",
        headers=headers,
        json={
            "status": "Work in Progress",
            "priority": "Critical",
            "assigned_department": "Drainage & Storm Water",
            "note": "Drainage team dispatched.",
        },
    )
    assert patch.status_code == 200
    updated = patch.json()
    assert updated["status"] == "Work in Progress"
    assert updated["priority"] == "Critical"
    assert updated["assigned_department"] == "Drainage & Storm Water"
    assert len(updated["status_history"]) == 2
    assert "Drainage team dispatched." in updated["status_history"][1]["note"]

    stats = client.get("/api/admin/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json()["in_progress"] == 1
    assert stats.json()["critical_priority"] == 1

    # Public hotspot analytics
    hotspots = client.get("/api/analytics/hotspots")
    assert hotspots.status_code == 200
    hs_body = hotspots.json()
    assert hs_body["total_complaints"] == 1
    assert len(hs_body["top_areas"]) == 1
    assert hs_body["top_areas"][0]["area"] == "Central Bus Stand"


def test_deterministic_fallback_without_gemini_key():
    settings = Settings(GEMINI_API_KEY="", DATABASE_URL="sqlite:///./unused.db")
    envelope = classify_complaint(
        description="Overflowing garbage dustbin near hospital gate for 4 days",
        language=LanguageCode.en,
        location="District Hospital Gate",
        settings=settings,
    )
    assert envelope.source == "fallback"
    assert envelope.result.category.value == "Garbage Collection"
    assert envelope.result.priority.value == "Critical"
    assert envelope.result.priority_score >= 85


def test_gemini_valid_response_and_invalid_json_fallback():
    settings = Settings(GEMINI_API_KEY="fake-key-for-mock-test", DATABASE_URL="sqlite:///./unused.db")

    mock_response = MagicMock()
    mock_response.raise_for_status.return_value = None
    mock_response.json.return_value = {
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps(
                                {
                                    "title": "Blocked Storm Drain Near Market",
                                    "summary": "Citizen reports a clogged drain causing foul water overflow.",
                                    "category": "Drainage",
                                    "priority": "High",
                                    "priority_score": 78,
                                    "priority_reason": "Clogged storm drain causes overflow in public market.",
                                    "extracted_location": "Main Market",
                                }
                            )
                        }
                    ]
                }
            }
        ]
    }

    with patch("app.services.ai_classifier.httpx.Client") as mock_client_cls:
        mock_client_cls.return_value.__enter__.return_value.post.return_value = mock_response
        envelope = classify_complaint(
            description="Drain blocked near market",
            language=LanguageCode.en,
            location="Main Market",
            settings=settings,
        )
        assert envelope.source == "gemini"
        assert envelope.result.category.value == "Drainage"
        assert envelope.result.priority.value == "High"
        assert envelope.result.priority_score == 78

    bad_response = MagicMock()
    bad_response.raise_for_status.return_value = None
    bad_response.json.return_value = {
        "candidates": [
            {
                "content": {
                    "parts": [{"text": json.dumps({"title": "X", "summary": "Y", "category": "Invalid", "priority": "High"})}]
                }
            }
        ]
    }

    with patch("app.services.ai_classifier.httpx.Client") as mock_client_cls:
        mock_client_cls.return_value.__enter__.return_value.post.return_value = bad_response
        fallback_env = classify_complaint(
            description="Garbage bin overflowing on street",
            language=LanguageCode.en,
            location="Ward 4",
            settings=settings,
        )
        assert fallback_env.source == "fallback"
        assert fallback_env.result.category.value == "Garbage Collection"


def test_hackathon_demo_mode_load_and_clear(client: TestClient):
    # Submit a real citizen complaint first
    real_res = client.post(
        "/api/complaints",
        json={
            "description": "Real citizen report: Broken drain cover near Central Market.",
            "language": "en",
            "location": "Central Market",
        },
    )
    assert real_res.status_code == 201
    real_num = real_res.json()["complaint_number"]

    login = client.post(
        "/api/admin/login",
        json={"email": "admin@janmitra.local", "password": "JanMitra@Admin2026"},
    )
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Load demo complaints
    load_res = client.post("/api/admin/demo/load", headers=headers)
    assert load_res.status_code == 200
    assert load_res.json()["inserted"] == 5
    assert load_res.json()["demo_complaint_count"] == 5
    assert load_res.json()["real_complaint_count"] == 1

    # Idempotent reload inserts 0
    reload_res = client.post("/api/admin/demo/load", headers=headers)
    assert reload_res.status_code == 200
    assert reload_res.json()["inserted"] == 0

    # Clear demo complaints preserves real citizen complaint
    clear_res = client.delete("/api/admin/demo/clear", headers=headers)
    assert clear_res.status_code == 200
    assert clear_res.json()["deleted"] == 5
    assert clear_res.json()["real_complaint_count"] == 1

    track_real = client.get(f"/api/complaints/{real_num}")
    assert track_real.status_code == 200
