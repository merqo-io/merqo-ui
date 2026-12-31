import * as React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VendorTelegramSection } from "./vendor-telegram-section";

async function confirmDisconnect() {
  const dialog = await screen.findByRole("alertdialog");
  fireEvent.click(within(dialog).getByRole("button", { name: /^disconnect$/i }));
}

describe("VendorTelegramSection", () => {
  beforeEach(() => vi.clearAllMocks());

  it("disconnected: shows a Connect Telegram action, no QR/link before it's clicked", () => {
    const onConnect = vi.fn();
    render(
      <VendorTelegramSection connected={false} onConnect={onConnect} />,
    );
    expect(
      screen.getByRole("button", { name: /connect telegram/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(onConnect).not.toHaveBeenCalled();
  });

  it("disconnected: clicking Connect Telegram mints a token and renders the deep link + QR", async () => {
    const onConnect = vi.fn().mockResolvedValue({
      deepLink: "https://t.me/MerqoNotifyBot?start=abc123",
      qrSvgMarkup: "<svg data-testid='qr' />",
    });
    render(
      <VendorTelegramSection connected={false} onConnect={onConnect} />,
    );

    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));

    await waitFor(() => {
      expect(onConnect).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByAltText(/telegram connect qr/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open Telegram" }),
    ).toHaveAttribute("href", "https://t.me/MerqoNotifyBot?start=abc123");
  });

  it("disconnected: surfaces a connect failure via onError without rendering a link", async () => {
    const onError = vi.fn();
    const onConnect = vi.fn().mockRejectedValue(new Error("mint failed"));
    render(
      <VendorTelegramSection
        connected={false}
        onConnect={onConnect}
        onError={onError}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));

    await waitFor(() => {
      expect(onError).toHaveBeenCalled();
    });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("connected: shows a connected status and a disconnect action", async () => {
    const onDisconnect = vi.fn().mockResolvedValue(undefined);
    render(
      <VendorTelegramSection connected={true} onDisconnect={onDisconnect} />,
    );

    expect(screen.getByText(/connected/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /connect telegram/i }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
    await confirmDisconnect();

    await waitFor(() => {
      expect(onDisconnect).toHaveBeenCalledTimes(1);
    });
  });

  it("connected: a touch tap on Disconnect asks first and does not disconnect", async () => {
    const user = userEvent.setup();
    const onDisconnect = vi.fn().mockResolvedValue(undefined);
    render(<VendorTelegramSection connected={true} onDisconnect={onDisconnect} />);

    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: /disconnect/i }),
    });

    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      /customers stop getting order updates on telegram/i,
    );
    expect(onDisconnect).not.toHaveBeenCalled();
  });

  it("connected: confirming in the dialog disconnects exactly once", async () => {
    const user = userEvent.setup();
    const onDisconnect = vi.fn().mockResolvedValue(undefined);
    render(<VendorTelegramSection connected={true} onDisconnect={onDisconnect} />);

    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: /disconnect/i }),
    });
    const dialog = await screen.findByRole("alertdialog");
    await user.pointer({
      keys: "[TouchA]",
      target: within(dialog).getByRole("button", { name: /^disconnect$/i }),
    });

    await waitFor(() => expect(onDisconnect).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
  });

  it("connected: cancelling the dialog does not disconnect", async () => {
    const user = userEvent.setup();
    const onDisconnect = vi.fn().mockResolvedValue(undefined);
    render(<VendorTelegramSection connected={true} onDisconnect={onDisconnect} />);

    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: /disconnect/i }),
    });
    const dialog = await screen.findByRole("alertdialog");
    await user.pointer({
      keys: "[TouchA]",
      target: within(dialog).getByRole("button", { name: /cancel/i }),
    });

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(onDisconnect).not.toHaveBeenCalled();
  });

  it("connected: a failed disconnect keeps the dialog open", async () => {
    const onDisconnect = vi.fn().mockRejectedValue(new Error("boom"));
    render(<VendorTelegramSection connected={true} onDisconnect={onDisconnect} />);

    fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
    await confirmDisconnect();

    await waitFor(() => expect(onDisconnect).toHaveBeenCalled());
    expect(await screen.findByText("boom")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("connected: the dialog says customers stop getting order updates by default", async () => {
    render(<VendorTelegramSection connected={true} onDisconnect={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
    expect(await screen.findByRole("alertdialog")).toHaveTextContent(
      "Customers stop getting order updates on Telegram. You can connect again later.",
    );
  });

  it("connected: disconnectConsequence replaces that sentence", async () => {
    render(
      <VendorTelegramSection
        connected={true}
        onDisconnect={vi.fn()}
        disconnectConsequence="You stop getting low stock alerts."
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("You stop getting low stock alerts.");
    expect(dialog).not.toHaveTextContent("order updates");
  });

  it("does not call onError when connect or disconnect ends in a Next.js redirect", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/dashboard;307;",
    });
    const onError = vi.fn();
    const onConnect = vi.fn().mockRejectedValue(redirect);
    const onDisconnect = vi.fn().mockRejectedValue(redirect);
    const { unmount } = render(
      <VendorTelegramSection connected={false} onConnect={onConnect} onError={onError} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));
    await waitFor(() => expect(onConnect).toHaveBeenCalled());
    unmount();

    render(
      <VendorTelegramSection connected={true} onDisconnect={onDisconnect} onError={onError} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
    await confirmDisconnect();
    await waitFor(() => expect(onDisconnect).toHaveBeenCalled());

    await new Promise((r) => setTimeout(r, 20));
    expect(onError).not.toHaveBeenCalled();
  });

  it("connected: surfaces a disconnect failure via onError", async () => {
    const onError = vi.fn();
    const onDisconnect = vi.fn().mockRejectedValue(new Error("boom"));
    render(
      <VendorTelegramSection
        connected={true}
        onDisconnect={onDisconnect}
        onError={onError}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
    await confirmDisconnect();

    await waitFor(() => {
      expect(onError).toHaveBeenCalled();
    });
  });

  it("renders hostile QR markup only as an img data URI, never as DOM nodes", async () => {
    const markup =
      "<svg onload=\"alert(1)\"><script>alert(2)</script><rect/></svg>";
    const onConnect = vi.fn().mockResolvedValue({
      deepLink: "https://t.me/MerqoNotifyBot?start=abc",
      qrSvgMarkup: markup,
    });
    const { container } = render(
      <VendorTelegramSection connected={false} onConnect={onConnect} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));

    const img = await screen.findByAltText(/telegram connect qr/i);
    expect(img.getAttribute("src")).toBe(
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`,
    );
    expect(img).toHaveClass("size-36", "aspect-square");
    expect(img.parentElement).toHaveClass("bg-white");
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("rect")).toBeNull();
    expect(container.querySelector("[onload]")).toBeNull();
  });

  it.each([
    "javascript:alert(1)",
    "http://t.me/bot?start=x",
    "https://evil.com/t.me",
    "https://t.me.evil.com/bot",
    "https://t.me@evil.com/bot",
    "https://user:pass@t.me/bot",
    "https://t.me:8443/bot",
    "tg://resolve?domain=MerqoNotifyBot",
    "not a url",
  ])("rejects deep link %s and reports an error", async (deepLink) => {
    const onError = vi.fn();
    const onConnect = vi
      .fn()
      .mockResolvedValue({ deepLink, qrSvgMarkup: "<svg/>" });
    render(
      <VendorTelegramSection
        connected={false}
        onConnect={onConnect}
        onError={onError}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByAltText(/telegram connect qr/i)).toBeNull();
    expect(
      screen.getByRole("button", { name: /connect telegram/i }),
    ).toBeInTheDocument();
  });

  it("accepts an https://t.me deep link when connect is tapped", async () => {
    const deepLink = "https://t.me/bot?start=x";
    const onConnect = vi
      .fn()
      .mockResolvedValue({ deepLink, qrSvgMarkup: "<svg/>" });
    render(<VendorTelegramSection connected={false} onConnect={onConnect} />);
    await userEvent.setup().pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: /connect telegram/i }),
    });
    expect(await screen.findByRole("link")).toHaveAttribute("href", deepLink);
  });
});

describe("VendorTelegramSection reduced motion", () => {
  it("spins the connect icon only when motion is allowed", async () => {
    const onConnect = vi.fn(() => new Promise<never>(() => {}));
    render(<VendorTelegramSection connected={false} onConnect={onConnect} />);
    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));
    const button = await screen.findByRole("button", { name: /connecting/i });
    const tokens = button.querySelector("svg")!.getAttribute("class")!.split(" ");
    expect(tokens).toContain("motion-safe:animate-spin");
    expect(tokens).not.toContain("animate-spin");
    expect(document.querySelector('[role="status"]')).toBeNull();
  });
});

describe("VendorTelegramSection header", () => {
  it("matches the other profile cards: icon, eyebrow, title and description", () => {
    render(<VendorTelegramSection connected={false} onConnect={vi.fn()} />);
    const header = screen.getByRole("heading", { name: "Telegram alerts" }).closest("header")!;
    expect(header.querySelector("svg")).toHaveClass("lucide-send", "size-5");
    expect(header.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(within(header).getByText("Just for you")).toBeInTheDocument();
    expect(within(header).getByText(/get a telegram message whenever/i)).toBeInTheDocument();
    expect(within(header).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("VendorTelegramSection connection row", () => {
  const follows = (first: HTMLElement, second: HTMLElement) =>
    Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
  const test = <button type="button">Send a test message</button>;

  it.each([
    ["connected", "Disconnect", { connected: true, onDisconnect: vi.fn() }],
    ["not connected", "Connect Telegram", { connected: false, onConnect: vi.fn() }],
    ["unknown", "Check again", { connected: "unknown", onCheckConnection: vi.fn() }],
  ] as const)("%s: comes after the kit's own settings", (_, name, props) => {
    render(
      <VendorTelegramSection {...props}>
        <button type="button">Own setting</button>
      </VendorTelegramSection>,
    );
    const own = screen.getByRole("button", { name: "Own setting" });
    expect(follows(own, screen.getByRole("button", { name }))).toBe(true);
  });

  it("connected: shows the status, then the kit's actions before Disconnect", async () => {
    const onTest = vi.fn();
    render(
      <VendorTelegramSection
        connected={true}
        onDisconnect={vi.fn()}
        actions={<button type="button" onClick={onTest}>Send a test message</button>}
      />,
    );
    const action = screen.getByRole("button", { name: "Send a test message" });
    expect(follows(screen.getByText("Connected"), action)).toBe(true);
    expect(follows(action, screen.getByRole("button", { name: "Disconnect" }))).toBe(true);
    await userEvent.setup().pointer({ keys: "[TouchA]", target: action });
    expect(onTest).toHaveBeenCalledTimes(1);
  });

  it("hides the kit's actions unless connected", () => {
    const { rerender } = render(
      <VendorTelegramSection connected={false} onConnect={vi.fn()} actions={test} />,
    );
    expect(screen.queryByRole("button", { name: "Send a test message" })).toBeNull();
    expect(screen.queryByText("Connected")).toBeNull();
    rerender(<VendorTelegramSection connected="unknown" actions={test} />);
    expect(screen.queryByRole("button", { name: "Send a test message" })).toBeNull();
  });
});

describe("VendorTelegramSection connection states", () => {
  const link = {
    deepLink: "https://t.me/MerqoNotifyBot?start=abc123",
    qrSvgMarkup: "<svg />",
  };
  const NOT_YET = /not connected yet\. press start/i;

  async function makeLink() {
    fireEvent.click(screen.getByRole("button", { name: /connect telegram/i }));
    return screen.findByRole("link", { name: "Open Telegram" });
  }

  it("link made: opens Telegram safely from a dialog, with no check without a callback", async () => {
    render(
      <VendorTelegramSection connected={false} onConnect={vi.fn().mockResolvedValue(link)} />,
    );
    const open = await makeLink();
    expect(open).toHaveAttribute("target", "_blank");
    expect(open).toHaveAttribute("rel", "noreferrer");
    expect(screen.getByRole("dialog", { name: "Connect Telegram" })).toContainElement(open);
    expect(screen.queryByRole("button", { name: /check/i })).not.toBeInTheDocument();
    expect(screen.getByText("Come back and reload this page to see the connection.")).toBeInTheDocument();
  });

  it("offers Check connection only once a link exists, then says when still not connected", async () => {
    const onCheckConnection = vi.fn();
    render(
      <VendorTelegramSection
        connected={false}
        onConnect={vi.fn().mockResolvedValue(link)}
        onCheckConnection={onCheckConnection}
      />,
    );
    expect(screen.queryByRole("button", { name: /check/i })).not.toBeInTheDocument();
    await makeLink();
    expect(screen.queryByText(NOT_YET)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check connection" }));
    expect(await screen.findByText(NOT_YET)).toHaveAttribute("role", "status");
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
  });

  it("holds the not connected status until a transition's refresh finishes", async () => {
    let finish = () => {};
    const refresh = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const onConnect = vi.fn().mockResolvedValue(link);
    function Kit() {
      const [checking, startTransition] = React.useTransition();
      return (
        <VendorTelegramSection
          connected={false}
          onConnect={onConnect}
          onCheckConnection={() => startTransition(() => refresh)}
          checking={checking}
        />
      );
    }
    render(<Kit />);
    await makeLink();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Check connection" }));
    });
    const button = screen.getByRole("button", { name: "Checking…" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText(NOT_YET)).not.toBeInTheDocument();
    await act(async () => finish());
    expect(screen.getByText(NOT_YET)).toBeInTheDocument();
  });

  it("does not carry a check from the unknown state into a new link", async () => {
    const onCheckConnection = vi.fn();
    const { rerender } = render(
      <VendorTelegramSection connected="unknown" onCheckConnection={onCheckConnection} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    });
    rerender(
      <VendorTelegramSection
        connected={false}
        onConnect={vi.fn().mockResolvedValue(link)}
        onCheckConnection={onCheckConnection}
      />,
    );
    await makeLink();
    for (const status of screen.getAllByRole("status")) expect(status).toBeEmptyDOMElement();
  });

  it("keeps the empty status mounted without taking space", async () => {
    render(
      <VendorTelegramSection
        connected={false}
        onConnect={vi.fn().mockResolvedValue(link)}
        onCheckConnection={vi.fn()}
      />,
    );
    await makeLink();
    for (const status of screen.getAllByRole("status")) expect(status).toHaveClass("empty:sr-only");
  });

  it("moves focus into the dialog, then to the heading once connected", async () => {
    const onConnect = vi.fn().mockResolvedValue(link);
    const { rerender } = render(
      <VendorTelegramSection connected={false} onConnect={onConnect} />,
    );
    expect(document.body).toHaveFocus();
    await makeLink();
    await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
    rerender(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(screen.getByRole("heading", { name: "Telegram alerts" })).toHaveFocus();
  });

  it("leaves focus alone when it loads already connected or becomes connected unprompted", () => {
    const { unmount } = render(
      <VendorTelegramSection connected onDisconnect={vi.fn()} />,
    );
    expect(document.body).toHaveFocus();
    unmount();
    const { rerender } = render(<VendorTelegramSection connected={false} onConnect={vi.fn()} />);
    rerender(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    expect(document.body).toHaveFocus();
  });

  it("reports a failed check and claims nothing about the connection", async () => {
    const onError = vi.fn();
    render(
      <VendorTelegramSection
        connected={false}
        onConnect={vi.fn().mockResolvedValue(link)}
        onCheckConnection={vi.fn().mockRejectedValue(new Error("offline"))}
        onError={onError}
      />,
    );
    await makeLink();
    fireEvent.click(screen.getByRole("button", { name: "Check connection" }));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(screen.queryByText(NOT_YET)).not.toBeInTheDocument();
  });

  it("closes the dialog once connected, and it stays gone", async () => {
    const onConnect = vi.fn().mockResolvedValue(link);
    const { rerender } = render(
      <VendorTelegramSection connected={false} onConnect={onConnect} />,
    );
    await makeLink();
    rerender(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    rerender(<VendorTelegramSection connected={false} onConnect={onConnect} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /connect telegram/i })).toBeInTheDocument();
  });

  it("unknown: says so and offers only Check again", () => {
    const onCheckConnection = vi.fn();
    render(
      <VendorTelegramSection connected="unknown" onCheckConnection={onCheckConnection} />,
    );
    expect(
      screen.getByText("Could not check whether Telegram is connected."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
  });

  it("unknown without a check callback: no actions", () => {
    render(<VendorTelegramSection connected="unknown" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("separates the kit's settings from the footer with one divider", () => {
    const { container } = render(
      <VendorTelegramSection connected="unknown">
        <p>Own settings</p>
      </VendorTelegramSection>,
    );
    const dividers = container.querySelectorAll(".border-t");
    expect(dividers).toHaveLength(1);
    expect(dividers[0]).not.toContainElement(screen.getByText("Own settings"));
  });

  it("takes a description override and a section wrapper", () => {
    render(
      <VendorTelegramSection
        connected="unknown"
        description="Low stock messages."
        sectionWrapper={(content) => <div data-testid="shell">{content}</div>}
        onCheckConnection={vi.fn()}
      >
        <p>Own settings</p>
      </VendorTelegramSection>,
    );
    const shell = within(screen.getByTestId("shell"));
    expect(shell.getByText("Low stock messages.")).toBeInTheDocument();
    expect(shell.getByRole("heading", { name: "Telegram alerts" })).toBeInTheDocument();
    expect(shell.getByText("Own settings")).toBeInTheDocument();
    expect(shell.getByRole("button", { name: "Check again" })).toBeInTheDocument();
  });
});

describe("VendorTelegramSection connect dialog", () => {
  const first = { deepLink: "https://t.me/MerqoNotifyBot?start=first", qrSvgMarkup: "<svg />" };
  const second = { deepLink: "https://t.me/MerqoNotifyBot?start=second", qrSvgMarkup: "<svg />" };
  const MINUTE = 60_000;
  const EXPIRED = "This code has expired.";
  const FAILED = "Could not get a new code. Try again.";

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  }

  const tick = (ms = 0) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  const press = async (name: string) => {
    await act(async () => void fireEvent.click(screen.getByRole("button", { name })));
    await tick();
  };
  const returnToPage = async (state: DocumentVisibilityState = "visible") => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
    await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
  };
  const escape = async () => {
    await act(async () => void fireEvent.keyDown(document.activeElement!, { key: "Escape" }));
    await tick(10);
  };

  async function open(
    extra: Partial<{
      onConnect: () => Promise<typeof first>;
      onCheckConnection: () => void | Promise<void>;
      onError: (error: unknown) => void;
      linkLifetimeMinutes: number;
      checking: boolean;
    }> = {},
  ) {
    vi.useFakeTimers();
    const props = {
      onConnect: vi.fn().mockResolvedValueOnce(first).mockResolvedValue(second),
      ...extra,
    };
    const view = render(<VendorTelegramSection connected={false} {...props} />);
    screen.getByRole("button", { name: "Connect Telegram" }).focus();
    await press("Connect Telegram");
    return { ...view, props };
  }

  it("keeps the button pending and the dialog shut until a link arrives", async () => {
    const mint = deferred<typeof first>();
    await open({ onConnect: () => mint.promise });
    expect(screen.getByRole("button", { name: "Connecting…" })).toBeDisabled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await act(async () => mint.resolve(first));
    expect(screen.getByRole("dialog", { name: "Connect Telegram" })).toHaveAccessibleDescription(
      "This code works once, for 30 minutes.",
    );
  });

  it("says the lifetime it was given", async () => {
    await open({ linkLifetimeMinutes: 1 });
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
      "This code works once, for 1 minute.",
    );
  });

  it("opens nothing when the mint fails", async () => {
    const onError = vi.fn();
    await open({ onConnect: vi.fn().mockRejectedValue(new Error("x")), onError });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("scrolls only the body on short screens, keeping the title and X in place", async () => {
    await open();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("flex", "flex-col", "overflow-hidden", "max-h-[calc(100dvh-2rem)]");
    const body = screen.getByRole("link").closest(".overflow-y-auto")!;
    expect(body).not.toBe(dialog);
    expect(body).toHaveClass("min-h-0", "px-6", "pb-6");
    expect(body).toContainElement(screen.getByRole("img"));
    expect(body).not.toContainElement(screen.getByRole("button", { name: "Close" }));
    expect(body).not.toContainElement(screen.getByText("Connect Telegram", { selector: "h2" }));
  });

  it("stops describing a lifetime once the code has expired", async () => {
    await open();
    await tick(30 * MINUTE);
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription("Get a new code to connect.");
    expect(screen.queryByText(/works once/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(EXPIRED)).toHaveLength(1);
    await press("Get a new code");
    expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
      "This code works once, for 30 minutes.",
    );
  });

  it("forgets a failed renewal once connected, so a later code is clean", async () => {
    const onConnect = vi
      .fn()
      .mockResolvedValueOnce(first)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(second);
    const { rerender } = await open({ onConnect });
    await tick(30 * MINUTE);
    await press("Get a new code");
    expect(screen.getByRole("alert")).toHaveTextContent(FAILED);
    rerender(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    await tick(10);
    rerender(<VendorTelegramSection connected={false} onConnect={onConnect} />);
    await press("Connect Telegram");
    expect(screen.getByRole("link", { name: "Open Telegram" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps focus in an outside field when the connection arrives after a close", async () => {
    vi.useFakeTimers();
    const onConnect = vi.fn().mockResolvedValue(first);
    const Page = ({ connected }: { connected: boolean }) => (
      <>
        <input aria-label="Shop name" />
        {connected ? (
          <VendorTelegramSection connected onDisconnect={vi.fn()} />
        ) : (
          <VendorTelegramSection connected={false} onConnect={onConnect} />
        )}
      </>
    );
    const { rerender } = render(<Page connected={false} />);
    await press("Connect Telegram");
    await escape();
    screen.getByRole("textbox", { name: "Shop name" }).focus();
    rerender(<Page connected />);
    await tick(10);
    expect(screen.getByRole("textbox", { name: "Shop name" })).toHaveFocus();
  });

  async function closeDuringCheck(extra: { onError?: (error: unknown) => void } = {}) {
    const running = deferred<void>();
    const onCheckConnection = vi.fn<() => Promise<void>>().mockReturnValueOnce(running.promise);
    onCheckConnection.mockRejectedValue(new Error("offline"));
    const view = await open({ onCheckConnection, ...extra });
    await press("Check connection");
    await escape();
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
    return { ...view, running, onCheckConnection };
  }

  it("runs the close-time check once, silently, after the one in flight settles", async () => {
    const onError = vi.fn();
    const { running, onCheckConnection } = await closeDuringCheck({ onError });
    await act(async () => running.resolve());
    await tick(10);
    expect(onCheckConnection).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
    await press("Connect Telegram");
    expect(screen.queryByText(/not connected/i)).not.toBeInTheDocument();
    expect(onCheckConnection).toHaveBeenCalledTimes(2);
  });

  it("runs the close-time check after a pending transition finishes", async () => {
    const onCheckConnection = vi.fn();
    const onConnect = vi.fn().mockResolvedValue(first);
    const { rerender } = await open({ onCheckConnection, onConnect, checking: true });
    await escape();
    expect(onCheckConnection).not.toHaveBeenCalled();
    rerender(
      <VendorTelegramSection
        connected={false}
        onConnect={onConnect}
        onCheckConnection={onCheckConnection}
        checking={false}
      />,
    );
    await tick(10);
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
  });

  it("drops the owed check once connected", async () => {
    const { running, onCheckConnection, rerender } = await closeDuringCheck();
    rerender(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    await act(async () => running.resolve());
    await tick(10);
    rerender(
      <VendorTelegramSection
        connected={false}
        onConnect={vi.fn()}
        onCheckConnection={onCheckConnection}
      />,
    );
    await tick(10);
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
  });

  it("drops the owed check after unmount", async () => {
    const { running, onCheckConnection, unmount } = await closeDuringCheck();
    unmount();
    await act(async () => running.resolve());
    await tick(10);
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
  });

  it("drops the code once its lifetime has passed since it arrived", async () => {
    await open();
    await tick(30 * MINUTE - 1000);
    expect(screen.getByRole("link", { name: "Open Telegram" })).toBeInTheDocument();
    await tick(1000);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByText(EXPIRED)).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Get a new code" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Check connection" })).not.toBeInTheDocument();
  });

  it("mounts the expiry status before it has anything to announce", async () => {
    await open();
    const [status] = screen.getAllByRole("status");
    await tick(30 * MINUTE);
    expect(status).toHaveTextContent(EXPIRED);
  });

  it("expires on return to a page whose timers were suspended", async () => {
    const onCheckConnection = vi.fn();
    await open({ onCheckConnection });
    vi.setSystemTime(Date.now() + 31 * MINUTE);
    await returnToPage("hidden");
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
    expect(onCheckConnection).not.toHaveBeenCalled();
    await returnToPage();
    expect(screen.getByText(EXPIRED)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Check connection" })).toHaveAttribute(
      "data-variant",
      "secondary",
    );
    expect(screen.getByText("Not connected yet. Get a new code to try again.")).toBeInTheDocument();
    expect(screen.queryByText(/press start/i)).not.toBeInTheDocument();
  });

  it("mints a new code in place and restarts the lifetime", async () => {
    const mint = deferred<typeof first>();
    const onConnect = vi.fn().mockResolvedValueOnce(first).mockReturnValue(mint.promise);
    await open({ onConnect });
    await tick(30 * MINUTE);
    await press("Get a new code");
    expect(screen.getByRole("button", { name: "Getting a new code…" })).toBeDisabled();
    await act(async () => mint.resolve(second));
    expect(screen.getByRole("link", { name: "Open Telegram" })).toHaveAttribute("href", second.deepLink);
    expect(screen.queryByText(EXPIRED)).not.toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveFocus();
    await tick(30 * MINUTE - 1000);
    expect(screen.getByRole("link", { name: "Open Telegram" })).toBeInTheDocument();
    await tick(1000);
    expect(screen.getByText(EXPIRED)).toBeInTheDocument();
  });

  it.each([
    ["a rejected mint", () => Promise.reject(new Error("offline"))],
    ["an unsafe link", () => Promise.resolve({ deepLink: "https://evil.com", qrSvgMarkup: "" })],
  ])("says so in the dialog and calls onError after %s", async (_, next) => {
    const onError = vi.fn();
    const onConnect = vi.fn().mockResolvedValueOnce(first).mockImplementation(next);
    await open({ onConnect, onError });
    await tick(30 * MINUTE);
    await press("Get a new code");
    expect(screen.getByRole("alert")).toHaveTextContent(FAILED);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get a new code" })).toBeEnabled();
    onConnect.mockResolvedValue(second);
    await press("Get a new code");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Telegram" })).toBeInTheDocument();
  });

  it("checks on return to the page, never over a check in flight", async () => {
    const running = deferred<void>();
    const onCheckConnection = vi.fn(() => running.promise);
    await open({ onCheckConnection });
    await returnToPage();
    await returnToPage();
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Checking…" })).toBeDisabled();
    await act(async () => running.resolve());
    expect(screen.getByText(/not connected yet\. press start/i)).toBeInTheDocument();
    await returnToPage();
    expect(onCheckConnection).toHaveBeenCalledTimes(2);
  });

  it("does not check over a transition that is still pending", async () => {
    const onCheckConnection = vi.fn();
    await open({ onCheckConnection, checking: true });
    await returnToPage();
    expect(onCheckConnection).not.toHaveBeenCalled();
  });

  it("does not check on return while the dialog is shut", async () => {
    const onCheckConnection = vi.fn();
    render(
      <VendorTelegramSection connected={false} onConnect={vi.fn()} onCheckConnection={onCheckConnection} />,
    );
    await returnToPage();
    expect(onCheckConnection).not.toHaveBeenCalled();
  });

  it("stays open when tapped outside, and closes from the X", async () => {
    const user = userEvent.setup();
    render(<VendorTelegramSection connected={false} onConnect={vi.fn().mockResolvedValue(first)} />);
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Connect Telegram" }),
    });
    await screen.findByRole("dialog");
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    await user.pointer({
      keys: "[TouchA]",
      target: document.querySelector('[data-slot="dialog-overlay"]')!,
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("button", { name: "Close" }) });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("on Escape returns focus to Connect, checks once silently and mints anew next time", async () => {
    const onCheckConnection = vi.fn();
    const { props } = await open({ onCheckConnection });
    await escape();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect Telegram" })).toHaveFocus();
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/not connected/i)).not.toBeInTheDocument();
    await press("Connect Telegram");
    expect(props.onConnect).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("link", { name: "Open Telegram" })).toHaveAttribute("href", second.deepLink);
    expect(screen.queryByText(/not connected/i)).not.toBeInTheDocument();
  });

  it("does not report a failing check made on close", async () => {
    const onError = vi.fn();
    await open({ onError, onCheckConnection: vi.fn().mockRejectedValue(new Error("offline")) });
    await escape();
    expect(onError).not.toHaveBeenCalled();
  });

  it("ignores a check that finishes after the dialog closed", async () => {
    const running = deferred<void>();
    const onError = vi.fn();
    const onCheckConnection = vi.fn(() => running.promise);
    await open({ onCheckConnection, onError });
    await press("Check connection");
    await escape();
    expect(onCheckConnection).toHaveBeenCalledTimes(1);
    await press("Connect Telegram");
    await act(async () => running.reject(new Error("late")));
    expect(onError).not.toHaveBeenCalled();
    expect(screen.queryByText(/not connected/i)).not.toBeInTheDocument();
  });

  it.each(["resolves", "rejects"])(
    "ignores a new code that %s after the dialog closed",
    async (outcome) => {
      const mint = deferred<typeof first>();
      const onError = vi.fn();
      const onConnect = vi.fn().mockResolvedValueOnce(first).mockReturnValue(mint.promise);
      await open({ onConnect, onError });
      await tick(30 * MINUTE);
      await press("Get a new code");
      await escape();
      await act(async () =>
        outcome === "resolves" ? mint.resolve(second) : mint.reject(new Error("late")),
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(onError).not.toHaveBeenCalled();
    },
  );

  it("stays quiet when a mint fails after unmount", async () => {
    const mint = deferred<typeof first>();
    const onError = vi.fn();
    const { unmount } = await open({ onConnect: () => mint.promise, onError });
    unmount();
    await act(async () => mint.reject(new Error("late")));
    expect(onError).not.toHaveBeenCalled();
  });

  it("keeps the dialog through unknown, claiming nothing, and can still renew", async () => {
    const onCheckConnection = vi.fn();
    const { rerender, props } = await open({ onCheckConnection });
    await press("Check connection");
    expect(screen.getByText(/not connected yet/i)).toBeInTheDocument();
    rerender(<VendorTelegramSection connected="unknown" onCheckConnection={onCheckConnection} />);
    expect(screen.getByRole("link", { name: "Open Telegram" })).toBeInTheDocument();
    expect(screen.queryByText(/not connected/i)).not.toBeInTheDocument();
    await tick(30 * MINUTE);
    await press("Get a new code");
    expect(props.onConnect).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("link", { name: "Open Telegram" })).toHaveAttribute("href", second.deepLink);
  });
});

describe("VendorTelegramSection card layout", () => {
  const header = () =>
    screen.getByRole("heading", { name: "Telegram alerts" }).closest("header")!;
  const footerOf = (name: string) =>
    screen.getByRole("button", { name }).closest<HTMLElement>(".border-t")!;

  it("connected: the badge is in the header, not the footer", () => {
    render(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    expect(within(header()).getByText("Connected")).toBeInTheDocument();
    expect(within(footerOf("Disconnect")).queryByText("Connected")).toBeNull();
  });

  it("shows no badge when not connected or unknown", () => {
    const { rerender } = render(
      <VendorTelegramSection connected={false} onConnect={vi.fn()} />,
    );
    expect(screen.queryByText("Connected")).toBeNull();
    expect(footerOf("Connect Telegram")).not.toBeNull();
    rerender(<VendorTelegramSection connected="unknown" onCheckConnection={vi.fn()} />);
    expect(screen.queryByText("Connected")).toBeNull();
    expect(
      within(footerOf("Check again")).getByText(/could not check/i),
    ).toBeInTheDocument();
  });

  it("connected: Disconnect is an outline button at the default size", () => {
    render(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Disconnect" });
    expect(button).toHaveAttribute("data-variant", "outline");
    expect(button).toHaveAttribute("data-size", "default");
    expect(button).not.toHaveClass("text-muted-foreground");
  });

  it("shows the note in the footer only while connected", () => {
    const note = "Last alert 30 Dec, 12:50 pm";
    const { rerender } = render(
      <VendorTelegramSection connected onDisconnect={vi.fn()} note={note} />,
    );
    expect(within(footerOf("Disconnect")).getByText(note)).toHaveClass("text-muted-foreground");
    rerender(<VendorTelegramSection connected={false} onConnect={vi.fn()} note={note} />);
    expect(screen.queryByText(note)).toBeNull();
    rerender(<VendorTelegramSection connected="unknown" note={note} />);
    expect(screen.queryByText(note)).toBeNull();
  });

  it("renders no description paragraph for an empty description", () => {
    render(<VendorTelegramSection connected={false} onConnect={vi.fn()} description="" />);
    expect(header().querySelector("p")).toBeNull();
  });

  it("touch: Cancel keeps the connection and confirm disconnects once", async () => {
    const user = userEvent.setup();
    const onDisconnect = vi.fn(async () => {});
    render(<VendorTelegramSection connected onDisconnect={onDisconnect} />);
    const tap = (target: Element) => user.pointer({ keys: "[TouchA]", target });
    await tap(screen.getByRole("button", { name: "Disconnect" }));
    const first = await screen.findByRole("alertdialog", { name: "Disconnect Telegram?" });
    await tap(within(first).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onDisconnect).not.toHaveBeenCalled();
    await tap(screen.getByRole("button", { name: "Disconnect" }));
    const second = await screen.findByRole("alertdialog");
    await tap(within(second).getByRole("button", { name: "Disconnect" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(onDisconnect).toHaveBeenCalledTimes(1);
  });
});

describe("VendorTelegramSection narrow footer and red Disconnect", () => {
  const rowOf = (name: string) =>
    screen.getByRole("button", { name }).parentElement!;
  const fills = ["@max-[22rem]:w-full", "@max-[22rem]:[&>*]:flex-1"];
  const test = <button type="button">Send test</button>;

  it.each([
    ["Disconnect", { connected: true, onDisconnect: vi.fn() }],
    ["Connect Telegram", { connected: false, onConnect: vi.fn() }],
    ["Check again", { connected: "unknown", onCheckConnection: vi.fn() }],
  ] as const)("%s fills a narrow footer, sized by the card", (name, props) => {
    render(<VendorTelegramSection {...props} />);
    expect(rowOf(name)).toHaveClass("flex", "flex-wrap", ...fills);
    expect(rowOf(name).closest(".border-t")).toHaveClass("@container");
  });

  it.each([
    ["one button", test],
    ["a fragment", <>{test}<button type="button">Other</button></>],
  ])("puts %s and Disconnect in the same row", (_, actions) => {
    render(<VendorTelegramSection connected onDisconnect={vi.fn()} actions={actions} />);
    const row = rowOf("Disconnect");
    expect(rowOf("Send test")).toBe(row);
    expect(row).toHaveClass(...fills);
  });

  it("Disconnect is an outline button in the destructive colour", () => {
    render(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
    const button = screen.getByRole("button", { name: "Disconnect" });
    expect(button).toHaveAttribute("data-variant", "outline");
    expect(button).toHaveClass(
      "border",
      "border-destructive/50",
      "dark:border-destructive/50",
      "text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_30%)]",
      "hover:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_30%)]",
      "focus-visible:border-destructive",
    );
    expect(button).not.toHaveClass("dark:border-input", "hover:text-accent-foreground");
  });
});
