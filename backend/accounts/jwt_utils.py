from datetime import datetime, timedelta, timezone
from typing import Any, Optional
import jwt
from django.conf import settings
from django.contrib.auth import get_user_model


JWT_SECRET = getattr(settings, "SECRET_KEY", "fallback-secret-key")
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_DAYS = 7


def generate_jwt_token(user) -> str:
    """
    Generates a secure JWT token containing user, organization, and role details.
    """
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "user_id": user.id,
        "username": user.username,
        "email": user.email,
        "is_org_admin": user.is_org_admin,
        "is_staff": user.is_staff,
        "is_superuser": user.is_superuser,
        "organization_id": user.organization_id if user.organization else None,
        "org_type": user.organization.org_type if user.organization else None,
        "role_id": user.role_id if user.role else None,
        "iat": now,
        "exp": now + timedelta(days=JWT_EXPIRATION_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_jwt_token(token: str) -> Optional[dict[str, Any]]:
    """
    Decodes and validates a JWT token. Returns payload dict or None.
    """
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except (jwt.ExpiredSignatureError, jwt.InvalidTokenError):
        return None


def get_user_from_jwt(token: str):
    """
    Resolves the User instance from a valid JWT token.
    """
    payload = decode_jwt_token(token)
    if not payload:
        return None
    user_id = payload.get("user_id")
    if not user_id:
        return None
    UserModel = get_user_model()
    try:
        return UserModel.objects.select_related("organization", "role").get(id=user_id, is_active=True)
    except UserModel.DoesNotExist:
        return None
