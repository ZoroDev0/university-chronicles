"""LawLoop administrative command line.

Usage (from apps/api with the virtual environment active):

    python -m app.cli create-admin --email you@example.com --name "Your Name"
    python -m app.cli reset-password --email you@example.com
    python -m app.cli set-role --email someone@example.com --role reviewer
    python -m app.cli check

Passwords are always read interactively (hidden input) or from the
LAWLOOP_ADMIN_PASSWORD environment variable for non-interactive provisioning.
They are never accepted as command-line arguments, so they do not end up in
shell history.
"""
from __future__ import annotations

import argparse
import getpass
import os
import sys

from sqlalchemy import func, select

from app.core.config import get_settings
from app.core.database import SessionLocal, init_db
from app.core.security import hash_password, validate_password_strength
from app.models.entities import User
from app.services.audit_service import record_audit_event


def _read_password() -> str:
    env_pw = os.environ.get("LAWLOOP_ADMIN_PASSWORD")
    if env_pw:
        validate_password_strength(env_pw)
        return env_pw
    while True:
        pw = getpass.getpass("New password: ")
        try:
            validate_password_strength(pw)
        except ValueError as exc:
            print(f"  {exc}")
            continue
        if pw != getpass.getpass("Confirm password: "):
            print("  Passwords do not match. Try again.")
            continue
        return pw


def cmd_create_admin(args: argparse.Namespace) -> int:
    email = args.email.lower().strip()
    with SessionLocal() as db:
        existing = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if existing:
            print(f"An account for {email} already exists (role: {existing.role}). Use set-role or reset-password.")
            return 1
        password = _read_password()
        user = User(email=email, full_name=args.name.strip(), hashed_password=hash_password(password), role="admin", preferences={})
        db.add(user)
        db.flush()
        record_audit_event(db, action="admin_created_via_cli", entity_type="user", entity_id=user.id, user_id=user.id)
        db.commit()
    print(f"Administrator {email} created. Sign in at the web app's /login page.")
    return 0


def cmd_reset_password(args: argparse.Namespace) -> int:
    email = args.email.lower().strip()
    with SessionLocal() as db:
        user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if not user:
            print(f"No account found for {email}.")
            return 1
        user.hashed_password = hash_password(_read_password())
        record_audit_event(db, action="password_reset_via_cli", entity_type="user", entity_id=user.id, user_id=user.id)
        db.commit()
    print(f"Password updated for {email}.")
    return 0


def cmd_set_role(args: argparse.Namespace) -> int:
    email = args.email.lower().strip()
    with SessionLocal() as db:
        user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
        if not user:
            print(f"No account found for {email}.")
            return 1
        user.role = args.role
        record_audit_event(db, action="role_changed_via_cli", entity_type="user", entity_id=user.id, details={"role": args.role})
        db.commit()
    print(f"{email} is now '{args.role}'.")
    return 0


def cmd_check(_: argparse.Namespace) -> int:
    settings = get_settings()
    for warning in settings.validate_for_startup():
        print(f"WARNING: {warning}")
    db_kind = settings.normalized_database_url.split(":", 1)[0]
    print(f"Environment:      {settings.app_env}")
    print(f"Database driver:  {db_kind}")
    print(f"Storage path:     {settings.storage_dir}")
    print(f"Gemini key set:   {'yes' if settings.gemini_key_present else 'NO'}")
    print(f"Live AI calls:    {'enabled' if settings.ai_calls_enabled else 'DISABLED (AI_CALLS_ENABLED=false)'}")
    print(f"Gemini model:     {settings.gemini_model}")
    with SessionLocal() as db:
        print(f"User accounts:    {db.execute(select(func.count(User.id))).scalar() or 0}")
    return 0


def cmd_ai_smoke(args: argparse.Namespace) -> int:
    """Send exactly ONE small Gemini request to prove the key and model work. Never runs implicitly."""
    from ai.gemini.client import GeminiClient, GeminiGenerationError, GeminiNotConfiguredError

    if not args.yes:
        print("This sends one real request to the Gemini API (a few dozen tokens).")
        print("Re-run with --yes to confirm:  python -m app.cli ai-smoke --yes")
        return 1
    try:
        result = GeminiClient().generate_text(
            system_instruction="Reply with exactly the word: ready",
            history=[],
            prompt="Connection check.",
            temperature=0.0,
        )
    except (GeminiNotConfiguredError, GeminiGenerationError) as exc:
        message = getattr(exc, "user_message", None) or str(exc)
        print(f"FAILED: {message}")
        return 2
    print(f"OK: model={result.model_name} latency={result.latency_ms:.0f} ms "
          f"tokens in/out={result.prompt_tokens}/{result.completion_tokens} reply={result.text[:40]!r}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli", description="LawLoop administration")
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("create-admin", help="Create an administrator account")
    p.add_argument("--email", required=True)
    p.add_argument("--name", required=True)
    p.set_defaults(func=cmd_create_admin)

    p = sub.add_parser("reset-password", help="Reset a user's password")
    p.add_argument("--email", required=True)
    p.set_defaults(func=cmd_reset_password)

    p = sub.add_parser("set-role", help="Change a user's role")
    p.add_argument("--email", required=True)
    p.add_argument("--role", required=True, choices=["analyst", "reviewer", "admin"])
    p.set_defaults(func=cmd_set_role)

    p = sub.add_parser("check", help="Validate configuration and database connectivity")
    p.set_defaults(func=cmd_check)

    p = sub.add_parser("ai-smoke", help="Send ONE real Gemini request to verify the key (requires --yes)")
    p.add_argument("--yes", action="store_true", help="Confirm that a live request may be sent")
    p.set_defaults(func=cmd_ai_smoke)

    args = parser.parse_args(argv)
    init_db()
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
