import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session
from app.groups.models import Expense, Group, GroupMembership
from app.groups.schemas import (
    ExpenseCreate,
    ExpenseOut,
    ExpenseUpdate,
    GroupCreate,
    GroupDetailOut,
    GroupMemberOut,
    GroupOut,
    JoinGroupIn,
)
from app.users.deps import get_current_user
from app.users.models import User

router = APIRouter(prefix="/groups", tags=["groups"])


async def _get_member_group(
    session: AsyncSession, group_id: uuid.UUID, user_id: uuid.UUID
) -> Group:
    group = await session.scalar(
        select(Group)
        .join(GroupMembership)
        .where(
            Group.id == group_id,
            GroupMembership.user_id == user_id,
        )
    )
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")
    return group


@router.post("", status_code=status.HTTP_201_CREATED, response_model=GroupOut)
async def create_group(
    body: GroupCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Group:
    group = Group(name=body.name, owner_id=user.id)
    session.add(group)
    await session.flush()
    session.add(GroupMembership(group_id=group.id, user_id=user.id))
    await session.commit()
    return group


@router.get("", response_model=list[GroupOut])
async def list_groups(
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Group]:
    groups = await session.scalars(
        select(Group)
        .join(GroupMembership)
        .where(GroupMembership.user_id == user.id)
        .order_by(Group.name)
    )
    return list(groups)


@router.post("/join", response_model=GroupOut)
async def join_group(
    body: JoinGroupIn,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Group:
    group = await session.scalar(
        select(Group).where(Group.invite_code == body.invite_code)
    )
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")

    membership_key = (group.id, user.id)
    if await session.get(GroupMembership, membership_key) is not None:
        return group

    session.add(GroupMembership(group_id=group.id, user_id=user.id))
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        if await session.get(GroupMembership, membership_key) is None:
            raise HTTPException(status.HTTP_409_CONFLICT, "Unable to join group")
    return group


@router.get("/{group_id}", response_model=GroupDetailOut)
async def get_group(
    group_id: uuid.UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> GroupDetailOut:
    group = await _get_member_group(session, group_id, user.id)
    members = (
        await session.execute(
            select(User, GroupMembership.joined_at)
            .join(GroupMembership, GroupMembership.user_id == User.id)
            .where(GroupMembership.group_id == group.id)
            .order_by(User.username)
        )
    ).all()
    return GroupDetailOut(
        id=group.id,
        name=group.name,
        invite_code=group.invite_code,
        members=[
            GroupMemberOut(id=member.id, username=member.username, joined_at=joined_at)
            for member, joined_at in members
        ],
    )


@router.get("/{group_id}/expenses", response_model=list[ExpenseOut])
async def list_expenses(
    group_id: uuid.UUID,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> list[Expense]:
    group = await _get_member_group(session, group_id, user.id)
    expenses = await session.scalars(
        select(Expense)
        .where(Expense.group_id == group.id)
        .order_by(Expense.paid_at.desc(), Expense.id.desc())
    )
    return list(expenses)


@router.post(
    "/{group_id}/expenses",
    status_code=status.HTTP_201_CREATED,
    response_model=ExpenseOut,
)
async def create_expense(
    group_id: uuid.UUID,
    body: ExpenseCreate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Expense:
    group = await _get_member_group(session, group_id, user.id)
    expense = Expense(
        group_id=group.id,
        name=body.name,
        amount=body.amount,
        paid_by_user_id=user.id,
    )
    session.add(expense)
    await session.commit()
    await session.refresh(expense)
    return expense


@router.patch(
    "/{group_id}/expenses/{expense_id}",
    response_model=ExpenseOut,
)
async def update_expense(
    group_id: uuid.UUID,
    expense_id: int,
    body: ExpenseUpdate,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Expense:
    group = await _get_member_group(session, group_id, user.id)
    expense = await session.scalar(
        select(Expense).where(
            Expense.id == expense_id,
            Expense.group_id == group.id,
        )
    )
    if expense is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Expense not found")

    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(expense, field, value)
    await session.commit()
    await session.refresh(expense)
    return expense


@router.delete(
    "/{group_id}/expenses/{expense_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_expense(
    group_id: uuid.UUID,
    expense_id: int,
    session: AsyncSession = Depends(get_session),
    user: User = Depends(get_current_user),
) -> Response:
    group = await _get_member_group(session, group_id, user.id)
    expense = await session.scalar(
        select(Expense).where(
            Expense.id == expense_id,
            Expense.group_id == group.id,
        )
    )
    if expense is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Expense not found")

    await session.delete(expense)
    await session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
