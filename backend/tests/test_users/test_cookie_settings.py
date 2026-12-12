import uuid
from unittest.mock import AsyncMock, Mock

import httpx2
import pytest
import pytest_asyncio
from fastapi import FastAPI
from pydantic import ValidationError

from app.config import SETTINGS, Settings
from app.db import get_session
from app.users import router
from app.users.models import User
from app.users.security import hash_password


@pytest_asyncio.fixture
async def client_and_session():
    app = FastAPI()
    app.include_router(router.router)
    session = AsyncMock()
    session.add = Mock()

    async def override_get_session():
        yield session

    app.dependency_overrides[get_session] = override_get_session
    transport = httpx2.ASGITransport(app=app)
    async with httpx2.AsyncClient(
        transport=transport, base_url="http://test"
    ) as client:
        yield client, session


@pytest.fixture
def cross_site_cookies(monkeypatch):
    # the router reads the shared SETTINGS object at request time
    monkeypatch.setattr(SETTINGS, "cookie_samesite", "none")
    monkeypatch.setattr(SETTINGS, "cookie_secure", True)


def test_cookie_samesite_defaults_to_lax():
    # Given no cookie configuration in the environment
    settings = Settings(_env_file=None)

    # Then the refresh cookie stays same-site only
    assert settings.cookie_samesite == "lax"
    assert settings.cookie_secure is False


def test_samesite_none_requires_secure(monkeypatch):
    # Given SameSite=None without Secure, which browsers silently reject
    monkeypatch.setenv("COOKIE_SAMESITE", "none")
    monkeypatch.setenv("COOKIE_SECURE", "false")

    # Then the app refuses to start with that configuration
    with pytest.raises(ValidationError, match="COOKIE_SECURE=true"):
        Settings(_env_file=None)


def test_samesite_none_with_secure_is_accepted(monkeypatch):
    # Given the cross-site production configuration
    monkeypatch.setenv("COOKIE_SAMESITE", "none")
    monkeypatch.setenv("COOKIE_SECURE", "true")

    # Then it loads
    settings = Settings(_env_file=None)
    assert settings.cookie_samesite == "none"
    assert settings.cookie_secure is True


def test_unknown_samesite_value_is_rejected(monkeypatch):
    monkeypatch.setenv("COOKIE_SAMESITE", "sometimes")

    with pytest.raises(ValidationError):
        Settings(_env_file=None)


@pytest.mark.asyncio
async def test_login_sets_cross_site_refresh_cookie(
    client_and_session, cross_site_cookies
):
    # Given an active user and cross-site cookie settings
    client, session = client_and_session
    session.scalar.return_value = User(
        id=uuid.uuid4(),
        username="alice",
        password_hash=hash_password("password"),
        is_active=True,
    )

    # When the user logs in
    response = await client.post(
        "/auth/login", json={"username": "alice", "password": "password"}
    )

    # Then the refresh cookie can be sent cross-site, over HTTPS only
    assert response.status_code == 200
    cookie = response.headers["set-cookie"].lower()
    assert "samesite=none" in cookie
    assert "secure" in cookie
    assert "httponly" in cookie


@pytest.mark.asyncio
async def test_logout_clears_cookie_with_matching_attributes(
    client_and_session, cross_site_cookies
):
    # Given cross-site cookie settings
    client, _ = client_and_session

    # When the user logs out
    response = await client.post("/auth/logout")

    # Then the deletion carries the same attributes, so browsers accept it
    assert response.status_code == 204
    cookie = response.headers["set-cookie"].lower()
    assert "max-age=0" in cookie
    assert "samesite=none" in cookie
    assert "secure" in cookie
