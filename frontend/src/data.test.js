import { describe, expect, it } from "vitest";

import {
  formatMoney,
  payerName,
  spendByGroup,
  spendByMember,
  spendOverTime,
  sumAmounts,
} from "./data";

const me = { id: "u1", username: "demo" };
const group = {
  name: "Trip",
  members: [
    { id: "u1", username: "demo" },
    { id: "u2", username: "ola" },
    { id: "u3", username: "kuba" },
  ],
  expenses: [
    { id: 1, amount: "10.50", paid_by_user_id: "u1", paid_at: "2026-12-01" },
    { id: 2, amount: "20.00", paid_by_user_id: "u2", paid_at: "2026-12-01" },
    { id: 3, amount: "5.25", paid_by_user_id: "u1", paid_at: "2026-12-04" },
  ],
};

describe("money helpers", () => {
  it("sums decimal strings from the API", () => {
    expect(sumAmounts(group.expenses)).toBeCloseTo(35.75);
  });

  it("formats euros", () => {
    expect(formatMoney("1234.5")).toBe("€1,234.50");
  });
});

describe("payerName", () => {
  it("names the current user 'You' and others by username", () => {
    expect(payerName(group, "u1", me)).toBe("You");
    expect(payerName(group, "u2", me)).toBe("ola");
  });

  it("handles payers who left the group", () => {
    expect(payerName(group, "gone", me)).toBe("a former member");
  });
});

describe("spendByMember", () => {
  it("totals per member, includes members who paid nothing, largest first", () => {
    expect(spendByMember(group, me)).toEqual([
      { name: "ola", amount: 20 },
      { name: "You", amount: 15.75 },
      { name: "kuba", amount: 0 },
    ]);
  });
});

describe("spendByGroup", () => {
  it("skips groups with no spending and sorts by total", () => {
    const groups = [
      { name: "Empty", expenses: [] },
      { name: "Small", expenses: [{ amount: "5" }] },
      { name: "Big", expenses: [{ amount: "50" }] },
    ];
    expect(spendByGroup(groups).map((g) => g.name)).toEqual(["Big", "Small"]);
  });
});

describe("spendOverTime", () => {
  it("returns nothing for no expenses", () => {
    expect(spendOverTime([])).toEqual([]);
  });

  it("buckets by day and fills empty days with zero", () => {
    expect(spendOverTime(group.expenses)).toEqual([
      { label: "1 Dec", amount: 30.5 },
      { label: "2 Dec", amount: 0 },
      { label: "3 Dec", amount: 0 },
      { label: "4 Dec", amount: 5.25 },
    ]);
  });

  it("switches to months for long spans", () => {
    const expenses = [
      { amount: "10", paid_at: "2026-01-15" },
      { amount: "5", paid_at: "2026-03-02" },
      { amount: "1", paid_at: "2026-03-30" },
    ];
    expect(spendOverTime(expenses)).toEqual([
      { label: "Jan 26", amount: 10 },
      { label: "Feb 26", amount: 0 },
      { label: "Mar 26", amount: 6 },
    ]);
  });
});
