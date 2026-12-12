import { useState } from "react";

import * as api from "@/api";
import { ErrorAlert } from "@/components/Lists";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMoney } from "@/data";

/** Wraps an async action with busy + error state; errors stay in the dialog. */
function useSubmit(action) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return { error, busy, onSubmit };
}

/** A dialog that is open while mounted; closing it calls onClose. */
function FormDialog({
  title,
  description,
  onClose,
  onSubmit,
  error,
  busy,
  submitLabel,
  children,
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={onSubmit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && (
              <DialogDescription>{description}</DialogDescription>
            )}
          </DialogHeader>
          {children}
          {error && <ErrorAlert error={error} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ id, label, children }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function CreateGroupDialog({ onClose, onCreated }) {
  const [name, setName] = useState("");
  const submit = useSubmit(async () =>
    onCreated(await api.createGroup(name.trim())),
  );

  return (
    <FormDialog
      title="Create group"
      description="You can invite friends once the group exists."
      onClose={onClose}
      submitLabel="Create group"
      {...submit}
    >
      <Field id="group-name" label="Group name">
        <Input
          id="group-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Kraków Trip"
          maxLength={100}
          autoFocus
          required
        />
      </Field>
    </FormDialog>
  );
}

export function JoinGroupDialog({ onClose, onJoined }) {
  const [code, setCode] = useState("");
  const submit = useSubmit(async () =>
    onJoined(await api.joinGroup(code.trim())),
  );

  return (
    <FormDialog
      title="Join a group"
      description="Paste the invite code a group member shared with you."
      onClose={onClose}
      submitLabel="Join group"
      {...submit}
    >
      <Field id="invite-code" label="Invite code">
        <Input
          id="invite-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={64}
          autoFocus
          required
        />
      </Field>
    </FormDialog>
  );
}

/**
 * Add or edit an expense. Pass `expense` to edit; pass `groups` (and no
 * `groupId`) to let the user pick which group a new expense goes to.
 */
export function ExpenseDialog({ groupId, groups, expense, onClose, onSaved }) {
  const editing = Boolean(expense);
  const [name, setName] = useState(expense?.name ?? "");
  const [amount, setAmount] = useState(
    expense ? String(Number(expense.amount)) : "",
  );
  const [targetGroup, setTargetGroup] = useState(
    groupId ?? groups?.[0]?.id ?? "",
  );

  const submit = useSubmit(async () => {
    const body = { name: name.trim(), amount: Number(amount).toFixed(2) };
    onSaved(
      editing
        ? await api.updateExpense(expense.group_id, expense.id, body)
        : await api.createExpense(targetGroup, body),
    );
  });

  return (
    <FormDialog
      title={editing ? "Edit expense" : "Add expense"}
      description={editing ? undefined : "It's recorded as paid by you, today."}
      onClose={onClose}
      submitLabel={editing ? "Save changes" : "Add expense"}
      {...submit}
    >
      {!editing && !groupId && (
        <Field id="expense-group" label="Group">
          <Select value={targetGroup} onValueChange={setTargetGroup}>
            <SelectTrigger id="expense-group" className="w-full">
              <SelectValue placeholder="Pick a group" />
            </SelectTrigger>
            <SelectContent>
              {groups.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Field id="expense-name" label="What was it?">
        <Input
          id="expense-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Dinner"
          maxLength={200}
          autoFocus
          required
        />
      </Field>
      <Field id="expense-amount" label="Amount (€)">
        <Input
          id="expense-amount"
          type="number"
          inputMode="decimal"
          min="0.01"
          max="9999999999.99"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
        />
      </Field>
    </FormDialog>
  );
}

export function DeleteExpenseDialog({ expense, onClose, onConfirm }) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
          <AlertDialogDescription>
            “{expense.name}” ({formatMoney(expense.amount)}) will be removed for
            everyone in the group. This can't be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
