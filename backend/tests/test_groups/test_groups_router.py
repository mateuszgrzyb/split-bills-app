import uuid
from decimal import Decimal

import pytest

from app.groups.models import Expense
from app.users.models import User
from app.users.security import create_access_token


async def _create_user(session, username: str) -> User:
    user = User(username=username, password_hash="unused")
    session.add(user)
    await session.commit()
    return user


def _headers(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


@pytest.mark.asyncio
async def test_group_creation_and_invite_join(api_client):
    client, session = api_client
    owner = await _create_user(session, "owner")
    member = await _create_user(session, "member")
    outsider = await _create_user(session, "outsider")

    created = await client.post(
        "/groups",
        json={"name": "  Weekend trip  "},
        headers=_headers(owner),
    )

    assert created.status_code == 201
    group = created.json()
    assert group["name"] == "Weekend trip"
    assert uuid.UUID(group["id"])
    assert group["invite_code"] != group["id"]
    assert len(group["invite_code"]) >= 32

    joined = await client.post(
        "/groups/join",
        json={"invite_code": group["invite_code"]},
        headers=_headers(member),
    )
    assert joined.status_code == 200
    assert joined.json()["id"] == group["id"]

    duplicate_join = await client.post(
        "/groups/join",
        json={"invite_code": group["invite_code"]},
        headers=_headers(member),
    )
    assert duplicate_join.status_code == 200

    details = await client.get(f"/groups/{group['id']}", headers=_headers(member))
    assert details.status_code == 200
    assert {user["username"] for user in details.json()["members"]} == {
        "owner",
        "member",
    }

    groups = await client.get("/groups", headers=_headers(member))
    assert [item["id"] for item in groups.json()] == [group["id"]]

    denied = await client.get(f"/groups/{group['id']}", headers=_headers(outsider))
    assert denied.status_code == 404


@pytest.mark.asyncio
async def test_group_members_can_manage_decimal_expenses(api_client):
    client, session = api_client
    owner = await _create_user(session, "expense-owner")
    member = await _create_user(session, "expense-member")
    outsider = await _create_user(session, "expense-outsider")
    created_group = await client.post(
        "/groups",
        json={"name": "Trip"},
        headers=_headers(owner),
    )
    group = created_group.json()
    await client.post(
        "/groups/join",
        json={"invite_code": group["invite_code"]},
        headers=_headers(member),
    )

    created = await client.post(
        f"/groups/{group['id']}/expenses",
        json={"name": "Train", "amount": "12.30"},
        headers=_headers(owner),
    )
    assert created.status_code == 201
    expense = created.json()
    assert Decimal(str(expense["amount"])) == Decimal("12.30")
    persisted = await session.get(Expense, expense["id"])
    assert persisted is not None
    assert persisted.amount == Decimal("12.30")

    updated = await client.patch(
        f"/groups/{group['id']}/expenses/{expense['id']}",
        json={"name": "Tickets", "amount": "0.10"},
        headers=_headers(member),
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Tickets"
    assert Decimal(str(updated.json()["amount"])) == Decimal("0.10")
    assert updated.json()["paid_by_user_id"] == str(owner.id)

    denied = await client.post(
        f"/groups/{group['id']}/expenses",
        json={"name": "Outside", "amount": "1.00"},
        headers=_headers(outsider),
    )
    assert denied.status_code == 404

    deleted = await client.delete(
        f"/groups/{group['id']}/expenses/{expense['id']}",
        headers=_headers(member),
    )
    assert deleted.status_code == 204
    remaining = await client.get(
        f"/groups/{group['id']}/expenses",
        headers=_headers(owner),
    )
    assert remaining.status_code == 200
    assert remaining.json() == []


@pytest.mark.asyncio
@pytest.mark.parametrize("amount", ["0", "-1.00", "1.234", "10000000000.00"])
async def test_expense_amount_must_fit_positive_two_decimal_precision(
    api_client, amount
):
    client, session = api_client
    owner = await _create_user(session, f"invalid-amount-{amount}")
    group = await client.post(
        "/groups",
        json={"name": "Trip"},
        headers=_headers(owner),
    )

    response = await client.post(
        f"/groups/{group.json()['id']}/expenses",
        json={"name": "Invalid", "amount": amount},
        headers=_headers(owner),
    )

    assert response.status_code == 422
