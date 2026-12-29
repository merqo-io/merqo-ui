"use client";

import * as React from "react";
import { toast } from "sonner";

import { ADMIN_REASON_MAX, ADMIN_RISK_POLICY, type AdminRisk } from "./admin-manifest";
import { ConfirmDialog } from "./confirm-dialog";
import type { ActionResult } from "./kit-api/action-result";
import { cn } from "./lib/utils";
import { LiveRegion } from "./live-region";
import { isRedirectError } from "./redirect-error";
import { Alert, AlertDescription } from "./ui/alert";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { undoToast } from "./undo-toast";

// The runner counts a reason of only spaces and invisible characters as none,
// so the button must not invite one it will reject.
const INVISIBLE_ONLY = /^[\s\p{Default_Ignorable_Code_Point}]*$/u;
const GENERIC_ERROR = "Could not complete that action. Try again.";
const NO_PHRASE =
  "This action has no confirmation phrase set, so it cannot run. Report this to a developer.";

export interface AdminActionUndo {
  /** Past tense, using the action's own verb ("Invite resent"). */
  message: string;
  onUndo: () => Promise<ActionResult | void> | ActionResult | void;
  /** Defaults to "Undo". */
  label?: string;
}

// Only "severe" asks for a typed phrase in ADMIN_RISK_POLICY, and the policy's
// values are not literal types, so the level is named here. A level the
// compiler cannot narrow might be severe, so it needs the phrase too.
type AdminPhraseProps<R extends AdminRisk> = "severe" extends R
  ? {
      /** What staff type to confirm, e.g. the vendor's name. */
      confirmPhrase: string;
    }
  : { confirmPhrase?: never };

export type AdminActionDialogProps<R extends AdminRisk = AdminRisk> = {
  /** A manifest capability: its label names the action, its risk picks the gates. */
  capability: { label: string; risk: R };
  /**
   * Runs the action; `reason` is set for levels that require one. A returned
   * `{ success: false }` or a thrown error is a failure.
   */
  onAction: (input: { reason?: string }) => Promise<ActionResult | void>;
  /** Trigger text. Defaults to the capability label. */
  triggerLabel?: string;
  triggerVariant?: React.ComponentProps<typeof Button>["variant"];
  /**
   * The trigger's accessible name, for when its visible text alone does not say
   * what it acts on ("Remove Mei from the team"). It should contain the visible
   * text, so voice control still finds the button (WCAG 2.5.3).
   */
  triggerAriaLabel?: string;
  /** Dialog title. Defaults to the capability label. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** What is permanently lost, shown in the dialog. */
  consequence?: React.ReactNode;
  /** Confirm button text. Defaults to the capability label. */
  confirmLabel?: string;
  cancelLabel?: string;
  /** Button text while the action runs. */
  pendingLabel?: string;
  /** Low risk only: offers Undo in a toast after success. Needs a sonner `Toaster`. */
  undo?: AdminActionUndo;
  /** Shown when a failure carries no message. */
  errorMessage?: string;
  disabled?: boolean;
  /** Applied to the trigger. */
  className?: string;
} & AdminPhraseProps<R>;

type RunProps = Pick<AdminActionDialogProps, "onAction" | "errorMessage"> & {
  reason?: string;
};

async function runAction({ onAction, reason, errorMessage = GENERIC_ERROR }: RunProps) {
  const result = await onAction({ reason });
  if (result && !result.success) throw new Error(result.error || errorMessage);
}

function failureText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

async function runUndo(undo: AdminActionUndo, fallback: string) {
  try {
    const result = await undo.onUndo();
    if (result && !result.success) toast.error(result.error || fallback);
  } catch (error) {
    if (!isRedirectError(error)) toast.error(failureText(error, fallback));
  }
}

function ImmediateAction({
  capability,
  onAction,
  triggerLabel,
  triggerAriaLabel,
  triggerVariant = "outline",
  pendingLabel = "Working...",
  undo,
  errorMessage = GENERIC_ERROR,
  disabled,
  className,
}: AdminActionDialogProps) {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // A ref, not state: a second press can land before the pending render.
  const inFlight = React.useRef(false);

  async function run() {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      await runAction({ onAction, errorMessage });
      if (undo) {
        undoToast({
          message: undo.message,
          undoLabel: undo.label,
          onUndo: () => void runUndo(undo, errorMessage),
        });
      }
    } catch (err) {
      // A redirect means the page is leaving, so the button stays busy.
      if (isRedirectError(err)) return;
      setError(failureText(err, errorMessage));
    }
    inFlight.current = false;
    setPending(false);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {/* aria-disabled, not disabled, so keyboard focus stays on the button. */}
      <Button
        type="button"
        variant={triggerVariant}
        disabled={disabled}
        aria-disabled={pending || undefined}
        aria-label={triggerAriaLabel}
        className={cn("aria-disabled:opacity-50", className)}
        onClick={() => void run()}
      >
        {pending ? pendingLabel : (triggerLabel ?? capability.label)}
      </Button>
      <LiveRegion message={pending ? pendingLabel : ""} />
      {error && (
        <Alert variant="destructive" className="px-3 py-2">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

function ReasonField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const id = React.useId();
  const hintId = `${id}-hint`;
  const missing = INVISIBLE_ONLY.test(value);
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium">
        Reason
      </label>
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        maxLength={ADMIN_REASON_MAX}
        showCount
        aria-required="true"
        aria-describedby={missing ? hintId : undefined}
      />
      {missing && (
        <p id={hintId} className="text-muted-foreground text-sm">
          Enter a reason to continue.
        </p>
      )}
    </div>
  );
}

function dialogDescription(custom: React.ReactNode, needsReason: boolean): React.ReactNode {
  if (custom) return custom;
  return needsReason
    ? "Your reason is saved with this action in the activity log."
    : "This is recorded in the activity log.";
}

function dialogBody(
  unusable: boolean,
  reasonField: React.ReactNode,
  { disabled, pending }: { disabled?: boolean; pending: boolean },
): React.ReactNode {
  // A kit may disable the trigger while the action itself is running.
  const unavailable = disabled && !pending;
  if (!unusable) {
    if (!unavailable) return reasonField || null;
    return (
      <>
        {reasonField}
        <p role="status" className="text-sm font-medium text-destructive">
          This action is no longer available.
        </p>
      </>
    );
  }
  return (
    <Alert variant="destructive" className="px-3 py-2">
      <AlertDescription>{NO_PHRASE}</AlertDescription>
    </Alert>
  );
}

function confirmBlocked(disabled: boolean | undefined, needsReason: boolean, reason: string) {
  return disabled || (needsReason && INVISIBLE_ONLY.test(reason));
}

function ConfirmedAction({
  capability,
  confirmPhrase,
  onAction,
  triggerLabel,
  triggerAriaLabel,
  triggerVariant,
  title,
  description,
  consequence,
  confirmLabel,
  cancelLabel,
  pendingLabel = "Working...",
  errorMessage,
  disabled,
  className,
}: AdminActionDialogProps) {
  const policy = ADMIN_RISK_POLICY[capability.risk];
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [pending, setPending] = React.useState(false);

  // ConfirmDialog ignores a blank phrase, which would drop the gate.
  const unusable = policy.typedPhrase && !confirmPhrase?.trim();
  const needsReason = policy.reason && !unusable;

  function onOpenChange(next: boolean) {
    if (next) setReason("");
    setOpen(next);
  }

  async function confirm() {
    setPending(true);
    try {
      await runAction({
        onAction,
        errorMessage,
        reason: policy.reason ? reason.trim() : undefined,
      });
    } catch (error) {
      if (!isRedirectError(error)) setPending(false);
      throw error;
    }
    setPending(false);
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        <Button
          type="button"
          variant={triggerVariant ?? (policy.typedPhrase ? "destructive" : "outline")}
          disabled={disabled}
          className={className}
          aria-label={triggerAriaLabel}
        >
          {triggerLabel ?? capability.label}
        </Button>
      }
      title={title ?? capability.label}
      description={dialogDescription(description, policy.reason)}
      consequence={consequence}
      body={dialogBody(
        unusable,
        needsReason && <ReasonField value={reason} onChange={setReason} disabled={pending} />,
        { disabled, pending },
      )}
      confirmPhrase={policy.typedPhrase && !unusable ? confirmPhrase : undefined}
      confirmLabel={confirmLabel ?? capability.label}
      cancelLabel={cancelLabel}
      pendingLabel={pendingLabel}
      variant={policy.typedPhrase ? "destructive" : "default"}
      errorMessage={errorMessage}
      hideConfirm={unusable}
      confirmDisabled={confirmBlocked(disabled, needsReason, reason)}
      // A short phone screen with the keyboard up must still reach the buttons.
      contentClassName="max-h-[calc(100dvh-2rem)] overflow-y-auto"
      onConfirm={confirm}
    />
  );
}

/**
 * The button for one staff action. The capability's risk picks the gates from
 * `ADMIN_RISK_POLICY`: run at once, confirm, confirm with a reason, or confirm
 * with a reason and a typed phrase.
 */
export function AdminActionDialog<R extends AdminRisk>(
  props: AdminActionDialogProps<R>,
): React.ReactElement {
  // The conditional phrase prop cannot be widened generically.
  const widened = props as unknown as AdminActionDialogProps;
  return ADMIN_RISK_POLICY[widened.capability.risk].confirm ? (
    <ConfirmedAction {...widened} />
  ) : (
    <ImmediateAction {...widened} />
  );
}
