"""Authentication, roles, profile and per-user data scoping."""
from __future__ import annotations

import io

from fastapi.testclient import TestClient

from app.core.config import get_settings
from tests.helpers import register, upload_text


def test_first_user_is_admin_and_roles_cannot_be_self_assigned(client):
    first = client.post(
        "/api/auth/register",
        json={"email": "founder@example.com", "full_name": "Founder", "password": "StrongPassword123!"},
    )
    assert first.status_code == 201 and first.json()["user"]["role"] == "admin"
    second = client.post(
        "/api/auth/register",
        json={"email": "eve@example.com", "full_name": "Eve", "password": "StrongPassword123!", "role": "admin"},
    )
    assert second.status_code == 201 and second.json()["user"]["role"] == "analyst"


def test_password_policy_enforced(client):
    res = client.post("/api/auth/register", json={"email": "weak@example.com", "full_name": "Weak", "password": "alllowercase1"})
    assert res.status_code == 422


def test_cookie_session_login_me_logout(client: TestClient):
    register(client, "cookie@example.com", "Cookie Monster")
    client.cookies.clear()
    res = client.post("/api/auth/login", json={"email": "cookie@example.com", "password": "StrongPassword123!"})
    assert res.status_code == 200
    set_cookie = res.headers.get("set-cookie", "")
    assert "lawloop_session=" in set_cookie and "HttpOnly" in set_cookie and "samesite=lax" in set_cookie.lower()
    me = client.get("/api/auth/me")  # authenticated by cookie only
    assert me.status_code == 200 and me.json()["email"] == "cookie@example.com"
    assert client.post("/api/auth/logout").status_code == 204
    client.cookies.clear()
    assert client.get("/api/auth/me").status_code == 401


def test_wrong_password_rejected(client):
    register(client, "pw@example.com")
    res = client.post("/api/auth/login", json={"email": "pw@example.com", "password": "WrongPassword123"})
    assert res.status_code == 401


def test_profile_update_and_preferences(client):
    headers = register(client, "profile@example.com", "Jordan Avery Smith")
    res = client.patch(
        "/api/auth/me",
        headers=headers,
        json={"display_name": "Jordan", "preferences": {"theme": "dark", "timezone": "Europe/London", "evil": "x"}},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["display_name"] == "Jordan"
    assert body["preferences"] == {"theme": "dark", "timezone": "Europe/London"}


def test_change_password(client):
    headers = register(client, "change@example.com")
    bad = client.post("/api/auth/change-password", headers=headers, json={"current_password": "nope", "new_password": "NewStrongPass456"})
    assert bad.status_code == 400
    ok = client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": "StrongPassword123!", "new_password": "NewStrongPass456"},
    )
    assert ok.status_code == 204
    assert client.post("/api/auth/login", json={"email": "change@example.com", "password": "NewStrongPass456"}).status_code == 200


def test_registration_can_be_disabled_after_first_user(client, monkeypatch):
    register(client, "boss@example.com")
    monkeypatch.setattr(get_settings(), "allow_registration", False)
    res = client.post("/api/auth/register", json={"email": "late@example.com", "full_name": "Late", "password": "StrongPassword123!"})
    assert res.status_code == 403
    assert client.get("/api/auth/config").json()["registration_enabled"] is False


def test_analytics_and_audit_are_scoped_per_user(client):
    admin = register(client, "admin@example.com")
    alice = register(client, "alice2@example.com")
    bob = register(client, "bob2@example.com")
    upload_text(client, alice, "a.txt", "4.1 Fees. The Client pays monthly fees of USD 1,000.")

    assert client.get("/api/analytics/overview", headers=alice).json()["counts"]["total_documents"] == 1
    assert client.get("/api/analytics/overview", headers=bob).json()["counts"]["total_documents"] == 0
    assert client.get("/api/analytics/overview", headers=admin).json()["scope"] == "workspace"

    bob_logs = client.get("/api/audit-logs", headers=bob).json()["items"]
    assert bob_logs and all(l["action"] != "document_uploaded" for l in bob_logs)
    admin_actions = {l["action"] for l in client.get("/api/audit-logs", headers=admin).json()["items"]}
    assert "document_uploaded" in admin_actions
    assert client.get("/api/documents", headers=bob).json() == []


def test_only_reviewers_can_decide_reviews_and_only_admins_edit_prompts(client):
    register(client, "first-admin@example.com")
    analyst = register(client, "analyst@example.com")
    res = client.post("/api/reviews/does-not-matter/decision", headers=analyst, json={"decision": "approved"})
    assert res.status_code == 403
    res = client.post(
        "/api/prompts/P03/versions",
        headers=analyst,
        json={"version": "9.9.9", "role": "x" * 6, "context": "x" * 6, "task": "x" * 6, "output_format": "x" * 6},
    )
    assert res.status_code == 403


def test_library_rename_filter_content_search_and_download(client):
    headers = register(client, "library@example.com")
    doc = upload_text(client, headers, "notes.md", "# Renewal\n\nThe agreement renews automatically for twelve months.")
    csv_doc = upload_text(client, headers, "fees.csv", "service,fee\nhosting,100\nsupport,50\n")
    assert csv_doc["status"] == "processed" and csv_doc["mime_type"] == "text/csv"

    renamed = client.patch(f"/api/documents/{doc['id']}", headers=headers, json={"title": "Renewal memo"})
    assert renamed.json()["title"] == "Renewal memo"
    assert [d["id"] for d in client.get("/api/documents?type=csv", headers=headers).json()] == [csv_doc["id"]]
    assert client.get("/api/documents?q=automatically", headers=headers).json() == []
    hits = client.get("/api/documents?q=automatically&content=true", headers=headers).json()
    assert [d["id"] for d in hits] == [doc["id"]]
    file_res = client.get(f"/api/documents/{doc['id']}/file", headers=headers)
    assert file_res.status_code == 200 and file_res.headers["content-type"].startswith("text/markdown")
    assert b"renews automatically" in file_res.content


def _make_docx() -> bytes:
    """Minimal but valid WordprocessingML package: heading, paragraph, page break, table."""
    import zipfile

    w = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
    document = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document {w}><w:body>
<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Confidentiality</w:t></w:r></w:p>
<w:p><w:r><w:t>7.1 Confidential Information. The Receiving Party shall protect Confidential Information.</w:t></w:r></w:p>
<w:p><w:r><w:br w:type="page"/><w:t>8.1 Term. This agreement lasts for the term below.</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Term</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Five years</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
</w:body></w:document>"""
    content_types = """<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>"""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("word/document.xml", document)
    return buf.getvalue()


def test_docx_upload_extracts_text_and_word_pages(client):
    headers = register(client, "docx@example.com")
    res = client.post(
        "/api/documents/upload",
        headers=headers,
        files={"file": ("nda.docx", _make_docx(), "application/octet-stream")},
    )
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["status"] == "processed"
    pages = client.get(f"/api/documents/{body['id']}/pages", headers=headers).json()
    text = " ".join(p["extracted_text"] for p in pages)
    assert "Receiving Party shall protect" in text and "Term | Five years" in text
    assert len(pages) == 2 and "8.1 Term" in pages[1]["extracted_text"]
    detail = client.get(f"/api/documents/{body['id']}", headers=headers).json()
    assert detail["doc_metadata"]["page_model"] == "word_page_breaks"
