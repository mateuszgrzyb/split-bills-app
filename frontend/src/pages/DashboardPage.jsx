import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChartColumn,
  Plus,
  Receipt,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

import { useAuth } from "@/auth";
import { RankedBarChart } from "@/components/Charts";
import {
  EmptyState,
  ErrorAlert,
  ExpenseRow,
  GroupRow,
  ListSkeleton,
  PageHeader,
  StatCard,
} from "@/components/Lists";
import {
  CreateGroupDialog,
  ExpenseDialog,
  JoinGroupDialog,
} from "@/components/Modals";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatMoney,
  loadGroupsWithDetails,
  payerName,
  spendByGroup,
  sumAmounts,
  useLoader,
} from "@/data";

const RECENT_LIMIT = 6;
const GROUPS_LIMIT = 5;

function greeting(date) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: groups, error, reload } = useLoader(loadGroupsWithDetails);
  const [dialog, setDialog] = useState(null); // "expense" | "create" | "join"
  const now = new Date();

  const allExpenses = (groups ?? [])
    .flatMap((g) => g.expenses.map((e) => ({ ...e, group: g })))
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at) || b.id - a.id);
  const byGroup = groups ? spendByGroup(groups) : [];
  const hasGroups = groups?.length > 0;
  const openGroup = (g) => navigate(`/dashboard/groups/${g.id}`);

  return (
    <>
      <PageHeader
        eyebrow={now.toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        title={`${greeting(now)}, ${user.username} 👋`}
        description="Here's what's happening with your shared expenses."
      >
        <Button
          size="lg"
          disabled={!groups}
          onClick={() => setDialog(hasGroups ? "expense" : "create")}
        >
          <Plus />{" "}
          {groups && !hasGroups ? "Create your first group" : "Add expense"}
        </Button>
      </PageHeader>

      <ErrorAlert error={error} onRetry={reload} />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total group spending"
          icon={Receipt}
          value={groups && formatMoney(sumAmounts(allExpenses))}
        />
        <StatCard
          title="Paid by you"
          icon={Wallet}
          accent
          value={
            groups &&
            formatMoney(
              sumAmounts(
                allExpenses.filter((e) => e.paid_by_user_id === user.id),
              ),
            )
          }
        />
        <StatCard title="Your groups" icon={Users} value={groups?.length} />
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Recent expenses</CardTitle>
            <CardDescription>
              Latest spending across all your groups
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!groups ? (
              <ListSkeleton />
            ) : allExpenses.length === 0 ? (
              <EmptyState title="No expenses yet">
                {hasGroups
                  ? "Add the first one and it will show up here."
                  : "Create or join a group to start tracking expenses."}
              </EmptyState>
            ) : (
              <ul>
                {allExpenses.slice(0, RECENT_LIMIT).map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    to={`/dashboard/groups/${expense.group.id}`}
                    subtitle={`${expense.group.name} · Paid by ${payerName(expense.group, expense.paid_by_user_id, user)}`}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Your groups</CardTitle>
              <CardDescription>Shared spaces</CardDescription>
              {groups?.length > GROUPS_LIMIT && (
                <CardAction>
                  <Button variant="link" size="sm" asChild>
                    <Link to="/dashboard/groups">See all</Link>
                  </Button>
                </CardAction>
              )}
            </CardHeader>
            <CardContent className="grid gap-3">
              {!groups ? (
                <ListSkeleton rows={2} />
              ) : (
                hasGroups && (
                  <ul>
                    {groups.slice(0, GROUPS_LIMIT).map((group) => (
                      <GroupRow key={group.id} group={group} />
                    ))}
                  </ul>
                )
              )}
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Button
                  variant="outline"
                  className="border-dashed"
                  onClick={() => setDialog("create")}
                >
                  <Plus /> New group
                </Button>
                <Button
                  variant="outline"
                  className="border-dashed"
                  onClick={() => setDialog("join")}
                >
                  <UserPlus /> Join with code
                </Button>
              </div>
            </CardContent>
          </Card>

          {byGroup.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ChartColumn className="size-4 text-muted-foreground" />{" "}
                  Spending by group
                </CardTitle>
                <CardDescription>
                  Total of all expenses in each group
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RankedBarChart data={byGroup} />
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {dialog === "expense" && (
        <ExpenseDialog
          groups={groups}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            reload();
          }}
        />
      )}
      {dialog === "create" && (
        <CreateGroupDialog
          onClose={() => setDialog(null)}
          onCreated={openGroup}
        />
      )}
      {dialog === "join" && (
        <JoinGroupDialog onClose={() => setDialog(null)} onJoined={openGroup} />
      )}
    </>
  );
}
