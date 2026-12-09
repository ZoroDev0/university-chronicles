from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import (
    clear_session_cookie,
    create_access_token,
    get_current_user,
    hash_password,
    set_session_cookie,
    validate_password_strength,
    verify_password,
)
from app.models.entities import User
from app.schemas.domain import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    UserResponse,
)
from app.services.audit_service import record_audit_event

router = APIRouter(prefix="/api/auth", tags=["auth"])

ALLOWED_PREFERENCE_KEYS = {
    "theme": {"light", "dark", "system"},
    "greeting": {"time_of_day", "simple", "off"},
    "timezone": None,  # free-form IANA name, validated loosely
    "sidebar_collapsed": {True, False},
    "density": {"comfortable", "compact"},
    "show_retrieval_details": {True, False},
}


def _sanitize_preferences(current: dict, incoming: dict) -> dict:
    merged = dict(current or {})
    for key, value in incoming.items():
        if key not in ALLOWED_PREFERENCE_KEYS:
            continue
        allowed = ALLOWED_PREFERENCE_KEYS[key]
        if allowed is None:
            if isinstance(value, str) and 0 < len(value) <= 64 and "/" in value or value in ("UTC", ""):
                merged[key] = value
            continue
        if value in allowed:
            merged[key] = value
    return merged


@router.get("/config")
def auth_config(db: Session = Depends(get_db)) -> dict:
    """Public: tells the login screen whether self-registration is open and whether setup is pending."""
    settings = get_settings()
    user_count = db.execute(select(func.count(User.id))).scalar() or 0
    return {
        "registration_enabled": settings.allow_registration or user_count == 0,
        "needs_first_user": user_count == 0,
    }


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    settings = get_settings()
    user_count = db.execute(select(func.count(User.id))).scalar() or 0
    if not settings.allow_registration and user_count > 0:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Self-registration is disabled on this workspace. Ask an administrator for an account.",
        )
    try:
        validate_password_strength(payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    email_norm = payload.email.lower().strip()
    existing = db.execute(select(User).where(User.email == email_norm)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists.")

    # Roles are never self-selected. The very first account administers the workspace.
    role = "admin" if user_count == 0 else "analyst"
    user = User(
        email=email_norm,
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role=role,
        preferences={},
    )
    db.add(user)
    db.flush()
    record_audit_event(
        db,
        action="user_registered",
        entity_type="user",
        entity_id=user.id,
        user_id=user.id,
        details={"role": user.role, "first_user": user_count == 0},
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=user.id, role=user.role)
    set_session_cookie(response, token)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    email_norm = payload.email.lower().strip()
    user = db.execute(select(User).where(User.email == email_norm)).scalar_one_or_none()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account is deactivated.")

    record_audit_event(db, action="user_logged_in", entity_type="user", entity_id=user.id, user_id=user.id)
    db.commit()

    token = create_access_token(subject=user.id, role=user.role)
    set_session_cookie(response, token)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def logout() -> Response:
    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    clear_session_cookie(response)
    return response


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.patch("/me", response_model=UserResponse)
def update_me(
    payload: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> UserResponse:
    changed = []
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
        changed.append("full_name")
    if payload.display_name is not None:
        current_user.display_name = payload.display_name.strip() or None
        changed.append("display_name")
    if payload.avatar_url is not None or "avatar_url" in payload.model_fields_set:
        current_user.avatar_url = payload.avatar_url
        changed.append("avatar_url")
    if payload.email is not None:
        email_norm = payload.email.lower().strip()
        if email_norm != current_user.email:
            clash = db.execute(select(User).where(User.email == email_norm)).scalar_one_or_none()
            if clash:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="That email is already in use.")
            current_user.email = email_norm
            changed.append("email")
    if payload.preferences is not None:
        current_user.preferences = _sanitize_preferences(current_user.preferences, payload.preferences)
        changed.append("preferences")

    record_audit_event(
        db,
        action="profile_updated",
        entity_type="user",
        entity_id=current_user.id,
        user_id=current_user.id,
        details={"fields": changed},
    )
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    try:
        validate_password_strength(payload.new_password)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    current_user.hashed_password = hash_password(payload.new_password)
    record_audit_event(db, action="password_changed", entity_type="user", entity_id=current_user.id, user_id=current_user.id)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
