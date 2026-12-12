import { useCallback, useEffect, useState } from "react";

import * as api from "@/api";

const money = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
});
const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

export function formatMoney(value) {
  return money.format(Number(value) || 0);
}

/** "2026-12-12" -> "12 Dec" (parsed as a local date, not UTC midnight) */
export function formatDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return shortDate.format(new Date(y, m - 1, d));
}

export function sumAmounts(expenses) {
  return expenses.reduce((total, e) => total + Number(e.amount), 0);
}

/** Look up a payer's username in the group's member list. */
export function payerName(group, userId, me) {
  if (me && userId === me.id) return "You";
  return (
    group.members.find((m) => m.id === userId)?.username ?? "a former member"
  );
}

/** Every group the user belongs to, with members and expenses filled in. */
export async function loadGroupsWithDetails() {
  const groups = await api.listGroups();
  return Promise.all(groups.map((g) => loadGroup(g.id)));
}

export async function loadGroup(groupId) {
  const [group, expenses] = await Promise.all([
    api.getGroup(groupId),
    api.listExpenses(groupId),
  ]);
  return { ...group, expenses };
}

/** Run an async loader on mount (and on reload()); keeps the last data while reloading. */
export function useLoader(loader) {
  const [version, setVersion] = useState(0);
  // `settled` records which (loader, version) the current data/error belongs to
  const [state, setState] = useState({
    data: undefined,
    error: null,
    settled: null,
  });

  useEffect(() => {
    let cancelled = false;
    const settled = { loader, version };
    loader()
      .then((data) => !cancelled && setState({ data, error: null, settled }))
      .catch(
        (error) => !cancelled && setState((s) => ({ ...s, error, settled })),
      );
    return () => {
      cancelled = true;
    };
  }, [loader, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const loading =
    state.settled?.loader !== loader || state.settled?.version !== version;
  return { data: state.data, error: state.error, loading, reload };
}

// --- chart data ---

const byAmountDesc = (a, b) => b.amount - a.amount;

/** Amount paid by each member (members who paid nothing included), largest first. */
export function spendByMember(group, me) {
  const totals = new Map(group.members.map((m) => [m.id, 0]));
  for (const e of group.expenses) {
    totals.set(
      e.paid_by_user_id,
      (totals.get(e.paid_by_user_id) ?? 0) + Number(e.amount),
    );
  }
  return [...totals]
    .map(([id, amount]) => ({ name: payerName(group, id, me), amount }))
    .sort(byAmountDesc);
}

/** Total spent per group, largest first. */
export function spendByGroup(groups) {
  return groups
    .map((g) => ({ name: g.name, amount: sumAmounts(g.expenses) }))
    .filter((g) => g.amount > 0)
    .sort(byAmountDesc);
}

const DAY_MS = 86_400_000;
const MAX_DAILY_SPAN = 45;
const monthLabel = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "2-digit",
});

function parseDay(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Spending over time with empty periods filled in, so gaps read as gaps:
 * per day for spans up to ~6 weeks, per month beyond that.
 */
export function spendOverTime(expenses) {
  if (expenses.length === 0) return [];
  const days = expenses.map((e) => parseDay(e.paid_at));
  const first = new Date(Math.min(...days));
  const last = new Date(Math.max(...days));
  const daily = (last - first) / DAY_MS <= MAX_DAILY_SPAN;

  const keyOf = (date) =>
    daily ? date.toDateString() : `${date.getFullYear()}-${date.getMonth()}`;
  const buckets = new Map();
  for (
    let d = daily
      ? new Date(first)
      : new Date(first.getFullYear(), first.getMonth(), 1);
    d <= last;
    d = daily
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
      : new Date(d.getFullYear(), d.getMonth() + 1, 1)
  ) {
    buckets.set(keyOf(d), {
      label: daily ? shortDate.format(d) : monthLabel.format(d),
      amount: 0,
    });
  }
  expenses.forEach((e, i) => {
    buckets.get(keyOf(days[i])).amount += Number(e.amount);
  });
  return [...buckets.values()];
}
