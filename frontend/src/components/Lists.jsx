import { Link } from "react-router-dom";
import {
  ChevronRight,
  CircleAlert,
  Pencil,
  Receipt,
  Trash2,
  Users,
} from "lucide-react";

import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatMoney, sumAmounts } from "@/data";

export function PageHeader({ eyebrow, title, description, children }) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 truncate text-3xl font-bold tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
      )}
    </header>
  );
}

export function StatCard({ title, value, icon: Icon, accent }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <span className="grid size-9 place-items-center rounded-lg bg-accent text-primary">
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent>
        <p
          className={`text-3xl font-bold tabular-nums ${accent ? "text-primary" : ""}`}
        >
          {value ?? <Skeleton className="h-9 w-28" />}
        </p>
      </CardContent>
    </Card>
  );
}

export function ExpenseRow({ expense, subtitle, to, onEdit, onDelete }) {
  const body = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
        <Receipt className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {expense.name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {subtitle}
        </span>
      </span>
      <span className="text-right">
        <span className="block text-sm font-semibold tabular-nums">
          {formatMoney(expense.amount)}
        </span>
        <span className="block text-xs text-muted-foreground">
          {formatDate(expense.paid_at)}
        </span>
      </span>
    </>
  );

  return (
    <li className="flex items-center gap-2 border-t py-3 first:border-t-0">
      {to ? (
        <Link
          to={to}
          className="group flex min-w-0 flex-1 items-center gap-3 hover:[&_.font-medium]:text-primary"
        >
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
      )}
      {onEdit && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Edit ${expense.name}`}
          onClick={onEdit}
        >
          <Pencil />
        </Button>
      )}
      {onDelete && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Delete ${expense.name}`}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      )}
    </li>
  );
}

export function GroupRow({ group }) {
  const members = group.members.length;
  return (
    <li className="border-t first:border-t-0">
      <Link
        to={`/dashboard/groups/${group.id}`}
        className="group flex items-center gap-3 py-3"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
          <Users className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium group-hover:text-primary">
            {group.name}
          </span>
          <span className="block text-xs text-muted-foreground">
            {members} {members === 1 ? "member" : "members"}
          </span>
        </span>
        <span className="text-sm font-semibold tabular-nums">
          {formatMoney(sumAmounts(group.expenses))}
        </span>
        <ChevronRight className="size-4 text-muted-foreground" />
      </Link>
    </li>
  );
}

export function EmptyState({ icon: Icon = Receipt, title, children }) {
  return (
    <Empty className="py-8">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {children && <EmptyDescription>{children}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  );
}

export function ListSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-4 py-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorAlert({ error, onRetry }) {
  if (!error) return null;
  const message = typeof error === "string" ? error : error.message;
  return (
    <Alert variant="destructive" className="mb-6">
      <CircleAlert />
      <AlertDescription>{message}</AlertDescription>
      {onRetry && (
        <AlertAction>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </AlertAction>
      )}
    </Alert>
  );
}
