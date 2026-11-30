"""
Live verification script for JanMitra Docker stack.
Run after: docker compose up --build
"""
import httpx

BASE = "http://localhost:8000"

# 1. Health
h = httpx.get(f"{BASE}/api/health", timeout=5)
assert h.status_code == 200, h.text
print("HEALTH:", h.json())

# 2. Frontend
fe = httpx.get("http://localhost:3000/", timeout=5)
assert fe.status_code == 200
title_ok = "<title>JanMitra" in fe.text and "2.0" not in fe.text
print("FRONTEND :3000 OK, title has no '2.0':", title_ok)

# 3. Admin login
login = httpx.post(
    f"{BASE}/api/admin/login",
    json={"email": "admin@janmitra.local", "password": "JanMitra@Admin2026"},
    timeout=5,
)
assert login.status_code == 200, login.text
token = login.json()["access_token"]
print("ADMIN LOGIN OK")

# 4. Per-language: generate, submit, track (privacy), admin detail
cases = [
    ("hi-IN", "hi", "गांधी नगर वार्ड 12 में तीन दिन से कचरा नहीं उठाया गया है।", "Gandhi Nagar Ward 12", "रमेश"),
    ("gu-IN", "gu", "નવરંગપુરા શાળાની સામે ગટર ઉભરાઈ રહી છે અને પાણી ભરાઈ ગયું છે.", "Navrangpura School Road", "મીના"),
    ("en-IN", "en", "Severe waterlogging near Civil Hospital Gate blocking ambulances.", "Civil Hospital Gate", "Asha"),
]

for gen_lang, sub_lang, text, area, name in cases:
    g = httpx.post(
        f"{BASE}/api/complaints/generate",
        json={"transcript": text, "language": gen_lang, "area": area, "applicant_name": name},
        timeout=10,
    )
    assert g.status_code == 200, f"generate failed for {gen_lang}: {g.text}"
    gd = g.json()
    assert gd["ai_mode"] in ("gemini", "fallback")
    assert len(gd["application_text"]) > 80
    edited = gd["application_text"] + "\n[Verified Edited]"

    s = httpx.post(
        f"{BASE}/api/complaints",
        json={"description": text, "language": sub_lang, "location": area, "application_text": edited, "applicant_name": name},
        timeout=10,
    )
    assert s.status_code == 201, f"submit failed for {sub_lang}: {s.text}"
    sd = s.json()
    cid = sd["id"]
    cnum = sd["complaint_number"]
    assert "application_text" not in sd, "application_text leaked in submit response!"
    assert "applicant_name" not in sd, "applicant_name leaked in submit response!"

    tr = httpx.get(f"{BASE}/api/complaints/{cnum}", timeout=5)
    assert tr.status_code == 200
    td = tr.json()
    assert "application_text" not in td, "application_text leaked in public track!"
    assert "applicant_name" not in td, "applicant_name leaked in public track!"

    adm = httpx.get(
        f"{BASE}/api/admin/complaints/{cid}",
        headers={"Authorization": f"Bearer {token}"},
        timeout=5,
    )
    assert adm.status_code == 200
    ad = adm.json()
    assert ad["application_text"] == edited, "application_text missing in admin detail!"

    mode = gd["ai_mode"]
    print(f"  {gen_lang}: {cnum}  ai_mode={mode}  privacy=OK  admin_detail=OK")

print("\nALL CHECKS PASSED")
