import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Copy,
  Plus,
  Receipt,
  SearchX,
  Users,
  Wallet,
} from "lucide-react";

import * as api from "@/api";
import { useAuth } from "@/auth";
import { RankedBarChart, TimelineChart } from "@/components/Charts";
import {
  EmptyState,
  ErrorAlert,
  ExpenseRow,
  ListSkeleton,
  PageHeader,
  StatCard,
} from "@/components/Lists";
import { DeleteExpenseDialog, ExpenseDialog } from "@/components/Modals";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  formatMoney,
  loadGroup,
  payerName,
  spendByMember,
  spendOverTime,
  sumAmounts,
  useLoader,
} from "@/data";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function GroupPage() {
  const { groupId } = useParams();
  const { user } = useAuth();
  const loader = useCallback(() => loadGroup(groupId), [groupId]);
  const { data: group, error, reload } = useLoader(loader);

  const [editing, setEditing] = useState(null); // null | "new" | expense
  const [deleting, setDeleting] = useState(null); // expense
  const [actionError, setActionError] = useState("");
  const [copied, setCopied] = useState(false);

  const backLink = (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2 mb-4 text-muted-foreground"
      asChild
    >
      <Link to="/dashboard/groups">
        <ArrowLeft /> All groups
      </Link>
    </Button>
  );

  if (!group) {
    // 404: no such group or not a member; 422: the id in the URL isn't a UUID
    if (error?.status === 404 || error?.status === 422) {
      return (
        <>
          {backLink}
          <Card>
            <CardContent>
              <EmptyState icon={SearchX} title="Group not found">
                It doesn't exist, or you're not a member of it.
              </EmptyState>
            </CardContent>
          </Card>
        </>
      );
    }
    return (
      <>
        {backLink}
        <ErrorAlert error={error} onRetry={reload} />
        {!error && <ListSkeleton rows={4} />}
      </>
    );
  }

  const { expenses, members } = group;
  const hasExpenses = expenses.length > 0;

  async function confirmDelete() {
    const expense = deleting;
    setDeleting(null);
    setActionError("");
    try {
      await api.deleteExpense(group.id, expense.id);
      reload();
    } catch (err) {
      setActionError(err.message);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(group.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError(
        "Couldn't copy automatically. Select the code and copy it by hand.",
      );
    }
  }

  return (
    <>
      {backLink}
      <PageHeader
        eyebrow="Group"
        title={group.name}
        description={`${plural(members.length, "member")} · ${plural(expenses.length, "expense")}`}
      >
        <Button size="lg" onClick={() => setEditing("new")}>
          <Plus /> Add expense
        </Button>
      </PageHeader>

      <ErrorAlert error={error} onRetry={reload} />
      <ErrorAlert error={actionError} />

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total spent"
          icon={Receipt}
          value={formatMoney(sumAmounts(expenses))}
        />
        <StatCard
          title="Paid by you"
          icon={Wallet}
          accent
          value={formatMoney(
            sumAmounts(expenses.filter((e) => e.paid_by_user_id === user.id)),
          )}
        />
        <StatCard title="Members" icon={Users} value={members.length} />
      </section>

      {hasExpenses && (
        <section className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Paid by member</CardTitle>
              <CardDescription>
                How much each person has put in so far
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RankedBarChart data={spendByMember(group, user)} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Spending over time</CardTitle>
              <CardDescription>
                Total of the expenses added each period
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TimelineChart data={spendOverTime(expenses)} />
            </CardContent>
          </Card>
        </section>
      )}

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Expenses</CardTitle>
            <CardDescription>Everything paid in this group</CardDescription>
          </CardHeader>
          <CardContent>
            {hasExpenses ? (
              <ul>
                {expenses.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    expense={expense}
                    subtitle={`Paid by ${payerName(group, expense.paid_by_user_id, user)}`}
                    onEdit={() => setEditing(expense)}
                    onDelete={() => setDeleting(expense)}
                  />
                ))}
              </ul>
            ) : (
              <EmptyState title="No expenses yet">
                Add the first one, and charts of who paid what will appear here.
              </EmptyState>
            )}
          </CardContent>
        </Card>

        <Card className="content-start">
          <CardHeader>
            <CardTitle>Invite friends</CardTitle>
            <CardDescription>
              Share this code so others can join
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <div className="flex gap-2">
              <Input
                readOnly
                value={group.invite_code}
                aria-label="Invite code"
                className="font-mono text-xs"
                onFocus={(e) => e.target.select()}
              />
              <Button
                variant="outline"
                size="icon"
                aria-label="Copy invite code"
                onClick={copyInvite}
              >
                {copied ? <Check className="text-primary" /> : <Copy />}
              </Button>
            </div>

            <Separator />

            <div>
              <h3 className="mb-3 text-sm font-semibold">Members</h3>
              <ul className="grid gap-3">
                {members.map((member) => (
                  <li key={member.id} className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback className="bg-accent font-semibold text-primary">
                        {member.username.slice(0, 1).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {member.username}
                        {member.id === user.id && (
                          <span className="text-muted-foreground"> (you)</span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Joined{" "}
                        {new Date(member.joined_at).toLocaleDateString(
                          "en-GB",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          },
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </section>

      {editing && (
        <ExpenseDialog
          groupId={group.id}
          expense={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      {deleting && (
        <DeleteExpenseDialog
          expense={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}
