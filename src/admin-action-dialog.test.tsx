import * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const toasts = vi.hoisted(() => ({
  calls: [] as { message: string; onClick?: () => void }[],
  errors: [] as string[],
}));

vi.mock("sonner", () => {
  const toast = Object.assign(
    (message: string, options?: { action?: { onClick: () => void } }) => {
      toasts.calls.push({ message, onClick: options?.action?.onClick });
      return toasts.calls.length;
    },
    { dismiss: vi.fn(), error: (message: string) => toasts.errors.push(message) },
  );
  return { toast };
});

import { AdminActionDialog } from "./admin-action-dialog";
import { ADMIN_REASON_MAX, ADMIN_RISK_POLICY, type AdminRisk } from "./admin-manifest";

const LOW = { label: "Resend invite", risk: "low" } as const;
const MEDIUM = { label: "Pause booth", risk: "medium" } as const;
const HIGH = { label: "Suspend vendor", risk: "high" } as const;
const SEVERE = { label: "Delete vendor", risk: "severe" } as const;

const ok = () => vi.fn().mockResolvedValue({ success: true });
const touch = (user: ReturnType<typeof userEvent.setup>, target: Element) =>
  user.pointer({ keys: "[TouchA]", target });
const button = (name: string) => screen.getByRole("button", { name });
const confirmButton = (name: string) =>
  within(screen.getByRole("alertdialog")).getByRole("button", { name });

beforeEach(() => {
  toasts.calls.length = 0;
  toasts.errors.length = 0;
});

describe("AdminActionDialog: low risk", () => {
  it("runs at once on touch, with no dialog", async () => {
    const user = userEvent.setup();
    const onAction = ok();
    render(<AdminActionDialog capability={LOW} onAction={onAction} />);
    await touch(user, button("Resend invite"));
    expect(onAction).toHaveBeenCalledExactlyOnceWith({ reason: undefined });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("shows a pending state and ignores a double press", async () => {
    const user = userEvent.setup();
    let finish!: (value: { success: true }) => void;
    const onAction = vi.fn(
      () => new Promise<{ success: true }>((resolve) => (finish = resolve)),
    );
    render(<AdminActionDialog capability={LOW} onAction={onAction} pendingLabel="Sending" />);
    const trigger = button("Resend invite");
    await touch(user, trigger);
    await touch(user, trigger);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveAttribute("aria-disabled", "true");
    expect(trigger).toHaveTextContent("Sending");
    expect(screen.getByRole("status")).toHaveTextContent("Sending");
    finish({ success: true });
    await waitFor(() => expect(trigger).not.toHaveAttribute("aria-disabled", "true"));
    expect(trigger).toHaveTextContent("Resend invite");
  });

  it("announces a returned failure and clears it on the next run", async () => {
    const user = userEvent.setup();
    const onAction = vi
      .fn()
      .mockResolvedValueOnce({ success: false, error: "Vendor not found." })
      .mockResolvedValue({ success: true });
    render(<AdminActionDialog capability={LOW} onAction={onAction} />);
    await touch(user, button("Resend invite"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Vendor not found.");
    await touch(user, button("Resend invite"));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("shows a thrown message, and stays busy on a redirect", async () => {
    const user = userEvent.setup();
    const onAction = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network down"))
      .mockRejectedValue(Object.assign(new Error("redirect"), { digest: "NEXT_REDIRECT;a" }));
    render(<AdminActionDialog capability={LOW} onAction={onAction} />);
    const trigger = button("Resend invite");
    await touch(user, trigger);
    expect(await screen.findByRole("alert")).toHaveTextContent("Network down");
    await touch(user, trigger);
    await touch(user, trigger);
    expect(onAction).toHaveBeenCalledTimes(2);
    expect(trigger).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("offers Undo only after success, and reports a failed undo", async () => {
    const user = userEvent.setup();
    const onUndo = vi.fn().mockResolvedValue({ success: false, error: "Too late to undo." });
    const onAction = vi
      .fn()
      .mockResolvedValueOnce({ success: false, error: "No." })
      .mockResolvedValue({ success: true });
    render(
      <AdminActionDialog
        capability={LOW}
        onAction={onAction}
        undo={{ message: "Invite resent", onUndo }}
      />,
    );
    await touch(user, button("Resend invite"));
    expect(toasts.calls).toHaveLength(0);
    await touch(user, button("Resend invite"));
    await waitFor(() => expect(toasts.calls.map((c) => c.message)).toEqual(["Invite resent"]));
    toasts.calls[0].onClick!();
    expect(onUndo).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(toasts.errors).toEqual(["Too late to undo."]));
  });
});

describe("AdminActionDialog: medium risk", () => {
  it("confirms without asking for a reason", async () => {
    const user = userEvent.setup();
    const onAction = ok();
    render(<AdminActionDialog capability={MEDIUM} onAction={onAction} />);
    await touch(user, button("Pause booth"));
    expect(screen.getByRole("alertdialog", { name: "Pause booth" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(onAction).not.toHaveBeenCalled();
    await touch(user, confirmButton("Pause booth"));
    expect(onAction).toHaveBeenCalledExactlyOnceWith({ reason: undefined });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});

describe("AdminActionDialog: high risk", () => {
  async function open(onAction: React.ComponentProps<typeof AdminActionDialog<"high">>["onAction"]) {
    const user = userEvent.setup();
    render(<AdminActionDialog capability={HIGH} onAction={onAction} />);
    await touch(user, button("Suspend vendor"));
    const field = screen.getByRole("textbox", { name: "Reason" });
    return { user, field };
  }

  it("needs a reason with visible text, and says so in text", async () => {
    const onAction = ok();
    const { user, field } = await open(onAction);
    expect(field).toHaveAttribute("maxlength", String(ADMIN_REASON_MAX));
    expect(field).toHaveAccessibleDescription(/Enter a reason to continue/);
    expect(screen.getByText(`0 / ${ADMIN_REASON_MAX}`)).toBeInTheDocument();
    expect(confirmButton("Suspend vendor")).toBeDisabled();
    await user.type(field, "  \u200B ");
    expect(confirmButton("Suspend vendor")).toBeDisabled();
    await user.type(field, "Chargeback fraud  ");
    expect(screen.queryByText(/Enter a reason to continue/)).toBeNull();
    await touch(user, confirmButton("Suspend vendor"));
    expect(onAction).toHaveBeenCalledExactlyOnceWith({ reason: "\u200B Chargeback fraud" });
  });

  it("stays open with the error and the reason after a returned failure", async () => {
    const onAction = vi.fn().mockResolvedValue({ success: false, error: "Could not record this." });
    const { user, field } = await open(onAction);
    await user.type(field, "Fraud");
    await touch(user, confirmButton("Suspend vendor"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not record this.");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(field).toHaveValue("Fraud");
    expect(confirmButton("Suspend vendor")).toBeEnabled();
  });

  it("clears the reason and error on each open", async () => {
    const onAction = vi.fn().mockResolvedValue({ success: false, error: "Nope." });
    const { user, field } = await open(onAction);
    await user.type(field, "Fraud");
    await touch(user, confirmButton("Suspend vendor"));
    await screen.findByRole("alert");
    await touch(user, button("Cancel"));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await touch(user, button("Suspend vendor"));
    expect(screen.getByRole("textbox", { name: "Reason" })).toHaveValue("");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("locks the field while running and runs once on a double press", async () => {
    let finish!: (value: { success: true }) => void;
    const onAction = vi.fn(
      () => new Promise<{ success: true }>((resolve) => (finish = resolve)),
    );
    const { user, field } = await open(onAction);
    await user.type(field, "Fraud");
    const confirm = confirmButton("Suspend vendor");
    await touch(user, confirm);
    await touch(user, confirm);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(field).toBeDisabled();
    finish({ success: true });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});

describe("AdminActionDialog: severe risk", () => {
  it("needs both the reason and the phrase, styled as destructive", async () => {
    const user = userEvent.setup();
    const onAction = ok();
    render(
      <AdminActionDialog capability={SEVERE} confirmPhrase="Ah Seng" onAction={onAction} />,
    );
    expect(button("Delete vendor")).toHaveAttribute("data-variant", "destructive");
    await touch(user, button("Delete vendor"));
    const confirm = confirmButton("Delete vendor");
    expect(confirm).toHaveClass("bg-destructive");
    const phrase = screen.getByRole("textbox", { name: /Type Ah Seng to confirm/ });
    await user.type(phrase, "ah seng{Enter}");
    expect(confirm).toBeDisabled();
    expect(onAction).not.toHaveBeenCalled();
    await user.type(screen.getByRole("textbox", { name: "Reason" }), "Owner asked");
    await touch(user, confirm);
    expect(onAction).toHaveBeenCalledExactlyOnceWith({ reason: "Owner asked" });
  });

  it.each(["", "   ", undefined])("refuses to run with the phrase %j", async (confirmPhrase) => {
    const user = userEvent.setup();
    const onAction = ok();
    render(
      <AdminActionDialog
        capability={SEVERE}
        confirmPhrase={confirmPhrase as string}
        onAction={onAction}
      />,
    );
    await touch(user, button("Delete vendor"));
    expect(screen.getByRole("alert")).toHaveTextContent(/cannot run/);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete vendor" })).toBeNull();
    expect(onAction).not.toHaveBeenCalled();
  });
});

describe("AdminActionDialog: disabled while open", () => {
  it.each([MEDIUM, HIGH])("blocks confirm and says why ($risk)", async (capability) => {
    const user = userEvent.setup();
    const onAction = ok();
    const view = render(<AdminActionDialog capability={capability} onAction={onAction} />);
    await touch(user, button(capability.label));
    if (capability.risk === "high") await user.type(screen.getByRole("textbox"), "because");
    view.rerender(<AdminActionDialog capability={capability} onAction={onAction} disabled />);
    expect(screen.getByRole("alertdialog")).toHaveTextContent("This action is no longer available.");
    expect(confirmButton(capability.label)).toBeDisabled();
    await touch(user, confirmButton(capability.label));
    expect(onAction).not.toHaveBeenCalled();
  });
});

describe("AdminActionDialog: disabled while closed", () => {
  it.each([MEDIUM, HIGH])("only disables the trigger ($risk)", async (capability) => {
    const user = userEvent.setup();
    const onAction = ok();
    const view = render(<AdminActionDialog capability={capability} onAction={onAction} />);
    view.rerender(<AdminActionDialog capability={capability} onAction={onAction} disabled />);
    expect(button(capability.label)).toBeDisabled();
    await touch(user, button(capability.label));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.queryByText("This action is no longer available.")).toBeNull();
  });
});

describe("AdminActionDialog: trigger accessible name", () => {
  const NAME = "Resend invite to Mei";

  it.each([LOW, MEDIUM])("names the trigger without changing its text ($risk)", (capability) => {
    render(
      <AdminActionDialog
        capability={capability}
        onAction={ok()}
        triggerLabel="Resend invite"
        triggerAriaLabel={NAME}
      />,
    );
    expect(button(NAME)).toHaveTextContent(/^Resend invite$/);
  });

  it.each([LOW, MEDIUM])("sets no aria-label when omitted ($risk)", (capability) => {
    render(<AdminActionDialog capability={capability} onAction={ok()} />);
    expect(button(capability.label)).not.toHaveAttribute("aria-label");
  });

  it("keeps the name while a low-risk action is pending", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn(() => new Promise<void>(() => {}));
    render(
      <AdminActionDialog
        capability={LOW}
        onAction={onAction}
        pendingLabel="Sending"
        triggerAriaLabel={NAME}
      />,
    );
    await touch(user, button(NAME));
    expect(button(NAME)).toHaveTextContent("Sending");
  });
});

describe("AdminActionDialog: risk policy", () => {
  it.each(Object.keys(ADMIN_RISK_POLICY) as AdminRisk[])(
    "takes the gates for %s from ADMIN_RISK_POLICY",
    async (risk) => {
      const user = userEvent.setup();
      const policy = ADMIN_RISK_POLICY[risk];
      const onAction = ok();
      render(
        <AdminActionDialog
          capability={{ label: "Act", risk }}
          confirmPhrase="Phrase"
          onAction={onAction}
        />,
      );
      await touch(user, button("Act"));
      expect(screen.queryByRole("alertdialog") !== null).toBe(policy.confirm);
      expect(screen.queryByRole("textbox", { name: "Reason" }) !== null).toBe(policy.reason);
      expect(screen.queryByRole("textbox", { name: /Type Phrase/ }) !== null).toBe(
        policy.typedPhrase,
      );
      expect(onAction).toHaveBeenCalledTimes(policy.confirm ? 0 : 1);
    },
  );

  // The phrase prop is required by type for "severe" alone.
  it("has severe as the only typed-phrase level", () => {
    const typed = Object.entries(ADMIN_RISK_POLICY).filter(([, p]) => p.typedPhrase);
    expect(typed.map(([risk]) => risk)).toEqual(["severe"]);
  });

  it("requires the phrase by type where the level can be severe", () => {
    const run = ok();
    const check = (risk: AdminRisk) => [
      // @ts-expect-error a severe capability needs confirmPhrase
      <AdminActionDialog key="a" capability={SEVERE} onAction={run} />,
      // @ts-expect-error an unnarrowed level could be severe
      <AdminActionDialog key="b" capability={{ label: "x", risk }} onAction={run} />,
      <AdminActionDialog key="c" capability={HIGH} onAction={run} />,
    ];
    expect(check).toBeTypeOf("function");
  });
});
