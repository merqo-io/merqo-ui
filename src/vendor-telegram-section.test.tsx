import * as React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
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

describe("VendorTelegramSection heading", () => {
  it("has no decorative icon in the heading", () => {
    const { container } = render(<VendorTelegramSection connected={false} onConnect={vi.fn()} />);
    const heading = screen.getByText("Telegram alerts");
    expect(heading.closest("header")?.querySelector("svg")).toBeNull();
    expect(container.querySelector("header .rounded-full")).toBeNull();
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

  it("link made: opens Telegram safely and drops the Connect button", async () => {
    render(
      <VendorTelegramSection connected={false} onConnect={vi.fn().mockResolvedValue(link)} />,
    );
    const open = await makeLink();
    expect(open).toHaveAttribute("target", "_blank");
    expect(open).toHaveAttribute("rel", "noreferrer");
    expect(screen.queryByRole("button", { name: /connect telegram/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /check/i })).not.toBeInTheDocument();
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
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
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
    expect(screen.getByRole("status")).toHaveClass("empty:sr-only");
  });

  it("moves focus to the link panel, then to the heading once connected", async () => {
    const onConnect = vi.fn().mockResolvedValue(link);
    const { rerender } = render(
      <VendorTelegramSection connected={false} onConnect={onConnect} />,
    );
    expect(document.body).toHaveFocus();
    await makeLink();
    expect(screen.getByRole("group", { name: "Connect with Telegram" })).toHaveFocus();
    rerender(<VendorTelegramSection connected onDisconnect={vi.fn()} />);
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

  it("removes the link panel once connected, and it stays gone", async () => {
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

  it("renders children below a divider, and no divider without them", () => {
    const { container, rerender } = render(
      <VendorTelegramSection connected="unknown">
        <p>Own settings</p>
      </VendorTelegramSection>,
    );
    expect(screen.getByText("Own settings").parentElement).toHaveClass("border-t");
    rerender(
      <VendorTelegramSection connected="unknown">{false}{null}</VendorTelegramSection>,
    );
    expect(container.querySelector(".border-t")).toBeNull();
  });

  it("takes a description override and a section wrapper", () => {
    render(
      <VendorTelegramSection
        connected="unknown"
        description="Low stock messages."
        sectionWrapper={(content) => <div data-testid="shell">{content}</div>}
      />,
    );
    expect(
      within(screen.getByTestId("shell")).getByText("Low stock messages."),
    ).toBeInTheDocument();
  });
});
