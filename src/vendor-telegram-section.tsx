"use client";

import * as React from "react";
import { Send } from "lucide-react";

import { ConfirmDialog } from "./confirm-dialog";
import { isRedirectError } from "./redirect-error";
import { Section } from "./section";
import { StatusBadge } from "./status-badge";
import { isTelegramLink } from "./telegram-link";
import { useAsyncAction } from "./use-async-action";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Spinner } from "./ui/spinner";

interface TelegramLink {
  deepLink: string;
  qrSvgMarkup: string;
}

/** A minted link with the lifetime it was minted under. */
interface ConnectCode extends TelegramLink {
  minutes: number;
  expiresAt: number;
}

interface VendorTelegramSectionCommon {
  /** Replaces the default card shell; receives the card's whole content. */
  sectionWrapper?: (content: React.ReactNode) => React.ReactNode;
  onError?: (error: unknown) => void;
  /** Replaces the disconnect dialog's sentence about what stops. */
  disconnectConsequence?: string;
  /** Replaces the default sentence under the title; `""` shows none. */
  description?: string;
  /** Re-reads the connection, for example with `router.refresh()`. */
  onCheckConnection?: () => void | Promise<void>;
  /** A transition's pending state, when `onCheckConnection` returns at once. */
  checking?: boolean;
  /** The app's own alert settings, shown in the same card above the connection row. */
  children?: React.ReactNode;
  /** The app's own buttons beside Disconnect; shown only while connected. */
  actions?: React.ReactNode;
  /** A short line at the left of the footer, e.g. the last alert; shown only while connected. */
  note?: React.ReactNode;
}

export type VendorTelegramSectionProps = VendorTelegramSectionCommon &
  (
    | { connected: true; onDisconnect: () => Promise<void> }
    | {
        connected: false;
        /** Mints a fresh connect token on demand, never on page load. */
        onConnect: () => Promise<TelegramLink>;
        /** How long a minted link stays valid, counted from when it arrives. Default 30. */
        linkLifetimeMinutes?: number;
      }
    | { connected: "unknown" }
  );

const CONNECTED_STATUS = {
  connected: {
    label: "Connected",
    className: "border-success/40 bg-success/12 text-foreground",
  },
};

// Plain destructive text falls under 4.5:1 in some kit themes, so it leans toward the foreground.
const DISCONNECT_CLASS = [
  "border-destructive/50 bg-transparent dark:border-destructive/50 dark:bg-transparent",
  "text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_30%)]",
  "hover:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_30%)]",
  "hover:bg-destructive/5 dark:hover:bg-destructive/5",
  "active:bg-destructive/10 dark:active:bg-destructive/10",
  "focus-visible:border-destructive focus-visible:ring-destructive/30",
].join(" ");

function PendingSpinner() {
  return <Spinner role={undefined} aria-label={undefined} aria-hidden="true" />;
}

function DisconnectAction({
  onDisconnect,
  report,
  consequence = "Customers stop getting order updates on Telegram. You can connect again later.",
}: {
  onDisconnect: () => Promise<void>;
  report: (error: unknown) => void;
  consequence?: string;
}) {
  return (
    <ConfirmDialog
      variant="destructive"
      title="Disconnect Telegram?"
      description="This removes the Telegram connection for your shop."
      consequence={consequence}
      confirmLabel="Disconnect"
      pendingLabel="Disconnecting…"
      onConfirm={async () => {
        try {
          await onDisconnect();
        } catch (err) {
          report(err);
          throw err;
        }
      }}
      trigger={
        <Button type="button" variant="outline" className={DISCONNECT_CLASS}>
          Disconnect
        </Button>
      }
    />
  );
}

function PendingButton({
  pending,
  pendingLabel,
  label,
  ...props
}: {
  pending: boolean;
  pendingLabel: string;
  label: string;
  variant?: "default" | "outline" | "secondary";
  className?: string;
  onClick: () => void;
}) {
  return (
    <Button type="button" disabled={pending} aria-busy={pending} {...props}>
      {pending ? <PendingSpinner /> : null}
      {pending ? pendingLabel : label}
    </Button>
  );
}

function ConnectSteps({ code, canCheck }: { code: ConnectCode; canCheck: boolean }) {
  return (
    <>
      {/* Literal white on purpose: a QR code needs a light quiet zone to scan, including in dark mode. */}
      <div className="shrink-0 rounded-lg border bg-white p-2">
        {/* An <img> never executes script or handlers inside SVG, unlike injected markup. */}
        <img
          src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(code.qrSvgMarkup)}`}
          alt="Telegram connect QR code"
          className="aspect-square size-36"
        />
      </div>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>Scan the code with your phone, or open Telegram on this device.</li>
        <li>Press Start in Telegram.</li>
        <li>
          {canCheck
            ? "Come back here and check the connection."
            : "Come back and reload this page to see the connection."}
        </li>
      </ol>
    </>
  );
}

type Connection = ReturnType<typeof useTelegramConnection>;

function ConnectActions({
  code,
  state,
  canCheck,
}: {
  code: ConnectCode;
  state: Connection;
  canCheck: boolean;
}) {
  const checkButton = canCheck ? (
    <PendingButton
      variant={state.expired ? "secondary" : "outline"}
      pending={state.checking}
      pendingLabel="Checking…"
      label="Check connection"
      onClick={state.check}
    />
  ) : null;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
      {state.expired ? (
        <PendingButton
          data-renew=""
          pending={state.renewing}
          pendingLabel="Getting a new code…"
          label="Get a new code"
          onClick={state.renew}
        />
      ) : (
        <Button asChild>
          <a href={code.deepLink} target="_blank" rel="noreferrer">
            Open Telegram
          </a>
        </Button>
      )}
      {checkButton}
    </div>
  );
}

function dialogDescription({ minutes }: ConnectCode, expired: boolean) {
  if (expired) return "Get a new code to connect.";
  return `This code works once, for ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}

// An expired code must not be offered for Start again.
function notConnectedText(expired: boolean) {
  return expired
    ? "Not connected yet. Get a new code to try again."
    : "Not connected yet. Press Start in Telegram, then check again.";
}

function ConnectDialog({
  state,
  canCheck,
  onCloseFocus,
}: {
  state: Connection;
  canCheck: boolean;
  onCloseFocus: () => void;
}) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const { code, expired, renewing } = state;

  // Expiry and renewal remove or disable the focused control, which would drop focus to the page.
  React.useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const active = document.activeElement;
    const renew = expired && !renewing ? content.querySelector<HTMLElement>("[data-renew]") : null;
    if (active === document.body) (renew ?? content).focus();
    else if (active === content) renew?.focus();
  }, [code, expired, renewing]);

  return (
    <Dialog
      open={state.open}
      onOpenChange={(next) => {
        if (!next) state.close();
      }}
    >
      {code ? (
        <DialogContent
          ref={contentRef}
          data-telegram-dialog=""
          className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden"
          // Vendors switch apps midway, and toasts sit outside the dialog.
          onInteractOutside={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            contentRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onCloseFocus();
          }}
        >
          <DialogHeader className="px-6 sm:text-center">
            <DialogTitle>Connect Telegram</DialogTitle>
            <DialogDescription>
              {dialogDescription(code, expired)}
            </DialogDescription>
          </DialogHeader>
          {/* Only this scrolls, so the title and X stay put; the padding leaves room for focus rings. */}
          <div className="relative -mx-6 -mt-1 -mb-6 flex min-h-0 flex-col gap-4 overflow-y-auto px-6 pt-1 pb-6">
            {/* Mounted before its text so screen readers announce it. */}
            <p role="status" className="text-center text-sm font-medium empty:sr-only">
              {expired ? "This code has expired." : null}
            </p>
            {expired ? null : (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <ConnectSteps code={code} canCheck={canCheck} />
              </div>
            )}
            {state.renewFailed ? (
              <p role="alert" className="text-center text-sm text-destructive">
                Could not get a new code. Try again.
              </p>
            ) : null}
            <ConnectActions code={code} state={state} canCheck={canCheck} />
            {canCheck ? (
              <p role="status" className="text-center text-sm text-muted-foreground empty:sr-only">
                {state.notConnected ? notConnectedText(expired) : null}
              </p>
            ) : null}
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}

function useTelegramConnection(props: VendorTelegramSectionProps) {
  const [code, setCode] = React.useState<ConnectCode | null>(null);
  const [open, setOpen] = React.useState(false);
  const [expired, setExpired] = React.useState(false);
  const [checked, setChecked] = React.useState(false);
  const [renewFailed, setRenewFailed] = React.useState(false);
  // Bumped whenever the dialog is dismissed, so late results are dropped.
  const session = React.useRef(0);
  const checkInFlight = React.useRef(false);
  // A check already running at close began before Start may have been pressed.
  const closeCheckOwed = React.useRef(false);
  // "unknown" carries no `onConnect`, but an open dialog can still need a new code.
  const mintRef = React.useRef<{ run: () => Promise<TelegramLink>; minutes: number } | null>(null);

  // A connection makes the link spent. "unknown" keeps it for a retry.
  if (props.connected === true && (open || checked || renewFailed)) {
    setOpen(false);
    setChecked(false);
    setRenewFailed(false);
  }

  React.useEffect(() => {
    if (props.connected !== true) return;
    session.current += 1;
    closeCheckOwed.current = false;
  }, [props.connected]);
  React.useEffect(
    () => () => {
      session.current += 1;
    },
    [],
  );

  const report = (err: unknown) => {
    if (!isRedirectError(err)) props.onError?.(err);
  };

  const mint = async () => {
    if (props.connected === false) {
      mintRef.current = { run: props.onConnect, minutes: props.linkLifetimeMinutes ?? 30 };
    }
    if (!mintRef.current) return;
    const { run, minutes } = mintRef.current;
    const started = session.current;
    try {
      const minted = await run();
      if (!isTelegramLink(minted.deepLink)) {
        throw new Error("Unexpected Telegram link");
      }
      if (started !== session.current) return;
      setCode({ ...minted, minutes, expiresAt: Date.now() + minutes * 60_000 });
      setOpen(true);
      setExpired(false);
      setChecked(false);
      setRenewFailed(false);
    } catch (err) {
      if (started !== session.current) return;
      throw err;
    }
  };
  const connectAction = useAsyncAction(mint);
  const renewAction = useAsyncAction(async () => {
    const started = session.current;
    setRenewFailed(false);
    try {
      await mint();
    } catch (err) {
      if (started === session.current && !isRedirectError(err)) setRenewFailed(true);
      throw err;
    }
  });

  const checkAction = useAsyncAction(async (silent: boolean) => {
    const started = session.current;
    if (!silent) setChecked(false);
    try {
      await props.onCheckConnection?.();
      if (!silent && started === session.current) setChecked(true);
    } catch (err) {
      if (!silent && started === session.current) throw err;
    } finally {
      checkInFlight.current = false;
    }
  });
  const checking = checkAction.pending || Boolean(props.checking);
  const runCheck = (silent: boolean) => {
    if (!props.onCheckConnection || checkInFlight.current || props.checking) return;
    checkInFlight.current = true;
    closeCheckOwed.current = false;
    void checkAction.run(silent).catch(report);
  };

  React.useEffect(() => {
    if (closeCheckOwed.current && !checking) runCheck(true);
  });

  React.useEffect(() => {
    if (!open || !code) return;
    const timer = setTimeout(() => setExpired(true), code.expiresAt - Date.now());
    return () => clearTimeout(timer);
  }, [open, code]);

  // Background tabs throttle or suspend timers, so the clock is read again on return.
  React.useEffect(() => {
    if (!open || !code) return;
    const onReturn = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() >= code.expiresAt) setExpired(true);
      runCheck(false);
    };
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  });

  return {
    code,
    open,
    expired,
    renewFailed,
    report,
    connecting: connectAction.pending,
    connect: () => void connectAction.run().catch(report),
    renewing: renewAction.pending,
    renew: () => void renewAction.run().catch(report),
    close: () => {
      session.current += 1;
      setOpen(false);
      setChecked(false);
      setRenewFailed(false);
      // Start may have been pressed just before closing.
      closeCheckOwed.current = true;
      runCheck(true);
    },
    checking,
    check: () => runCheck(false),
    notConnected: props.connected === false && checked && !checking,
  };
}

// The Connect button and the dialog both unmount once connected, which would drop focus to the page.
function useCardFocus(connected: boolean | "unknown", open: boolean) {
  const cardRef = React.useRef<HTMLDivElement>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const dialogOpened = React.useRef(false);

  React.useEffect(() => {
    if (open) dialogOpened.current = true;
  }, [open]);

  React.useEffect(() => {
    if (connected !== true || !dialogOpened.current) return;
    dialogOpened.current = false;
    // The vendor may have moved on to a field elsewhere on the page.
    const active = document.activeElement;
    const ours =
      active === document.body ||
      cardRef.current?.contains(active) ||
      active?.closest("[data-telegram-dialog]");
    if (ours) headingRef.current?.focus();
  }, [connected]);

  const restoreFocus = () => {
    const connect =
      connected === true
        ? null
        : cardRef.current?.querySelector<HTMLElement>("[data-connect]");
    (connect ?? headingRef.current)?.focus();
  };

  return { cardRef, headingRef, restoreFocus };
}

function connectionButtons(
  props: VendorTelegramSectionProps,
  state: Connection,
): React.ReactNode {
  if (props.connected === true) {
    return (
      <>
        {props.actions}
        <DisconnectAction
          onDisconnect={props.onDisconnect}
          report={state.report}
          consequence={props.disconnectConsequence}
        />
      </>
    );
  }
  if (props.connected === "unknown") {
    return props.onCheckConnection ? (
      <PendingButton
        variant="outline"
        pending={state.checking}
        pendingLabel="Checking…"
        label="Check again"
        onClick={state.check}
      />
    ) : null;
  }
  return (
    <PendingButton
      data-connect=""
      pending={state.connecting}
      pendingLabel="Connecting…"
      label="Connect Telegram"
      onClick={state.connect}
    />
  );
}

function footerText({ connected, note }: VendorTelegramSectionProps): React.ReactNode {
  if (connected === "unknown") {
    return <p className="text-sm">Could not check whether Telegram is connected.</p>;
  }
  if (connected && note) {
    return <div className="min-w-0 text-sm text-muted-foreground">{note}</div>;
  }
  return null;
}

/**
 * The vendor's standing Telegram alerts connection, as one card. Not the
 * customer-facing, single-use `CustomerTelegramConnect`.
 */
export function VendorTelegramSection(props: VendorTelegramSectionProps) {
  const state = useTelegramConnection(props);
  const { cardRef, headingRef, restoreFocus } = useCardFocus(props.connected, state.open);

  return (
    <Section
      icon={<Send className="size-5" aria-hidden="true" />}
      eyebrow="Just for you"
      title="Telegram alerts"
      headingRef={headingRef}
      headerAside={
        props.connected === true ? (
          <StatusBadge status="connected" config={CONNECTED_STATUS} />
        ) : null
      }
      description={
        props.description ?? "Get a Telegram message whenever there's new activity for your shop."
      }
      wrapper={props.sectionWrapper}
    >
      <div ref={cardRef} className="flex flex-col gap-4">
        {props.children}
        {/* Sized by the card, not the viewport: the card can be narrow on a wide screen. */}
        <div className="@container border-t pt-4">
          <div className="flex flex-wrap items-center gap-3">
            {footerText(props)}
            {/* Equal shares on a narrow card; a label too long for its share takes its own line. */}
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2 empty:hidden @max-[22rem]:w-full @max-[22rem]:[&>*]:flex-1">
              {connectionButtons(props, state)}
            </div>
          </div>
        </div>
        <ConnectDialog
          state={state}
          canCheck={Boolean(props.onCheckConnection)}
          onCloseFocus={restoreFocus}
        />
      </div>
    </Section>
  );
}
