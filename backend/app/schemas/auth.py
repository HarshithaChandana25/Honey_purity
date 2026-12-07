"""Pydantic schemas for user registration, login, and profile responses."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegisterRequest(BaseModel):
    """Payload for registering a new user account."""

    full_name: str = Field(..., min_length=2, max_length=120, examples=["Aarav Sharma"])
    email: EmailStr = Field(..., examples=["aarav@honeylens.local"])
    password: str = Field(..., min_length=8, max_length=128, examples=["StrongPass123!"])
    organization: str | None = Field(
        default=None, max_length=150, examples=["Apiary Quality Lab"]
    )


class UserLoginRequest(BaseModel):
    """Payload for authenticating an existing user."""

    email: EmailStr = Field(..., examples=["aarav@honeylens.local"])
    password: str = Field(..., min_length=1, max_length=128, examples=["StrongPass123!"])


class UserResponse(BaseModel):
    """Public representation of a user account."""

    id: int
    full_name: str
    email: EmailStr
    organization: str | None
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    """JWT authentication response returned on register/login."""

    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse
