import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ErrorPage, GlobalError } from "./error-page";

const colors = {
  background: "white",
  foreground: "black",
  mutedForeground: "gray",
  primary: "orange",
  primaryForeground: "white",
};

describe("ErrorPage", () => {
  it("reports the error and retries by touch", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = Object.assign(new Error("boom"), { digest: "abc123" });
    render(<ErrorPage error={error} reset={reset} wordmark={<b>Kit</b>} actions={<a href="/">Home</a>} />);
    expect(spy).toHaveBeenCalledWith("Unhandled error", error);
    expect(screen.getByText("Reference: abc123")).toBeInTheDocument();
    expect(screen.getByText("Home")).toBeInTheDocument();
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("button", { name: "Try again" }) });
    expect(reset).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it("uses a custom reporter and copy", () => {
    const onError = vi.fn();
    const error = new Error("x");
    render(
      <ErrorPage
        error={error}
        reset={() => {}}
        onError={onError}
        eyebrow="Oops"
        title="Custom"
        description="Desc"
        resetLabel="Retry"
      />,
    );
    expect(onError).toHaveBeenCalledWith(error);
    expect(screen.getByRole("heading", { name: "Custom" })).toBeInTheDocument();
    expect(screen.getByText("Oops")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.queryByText(/Reference/)).toBeNull();
  });
});

describe("GlobalError", () => {
  it("renders its own html and body with the kit colours", () => {
    const html = renderToStaticMarkup(
      <GlobalError reset={() => {}} colors={colors} fontFamily="serif" radius="4px" lang="en-SG" />,
    );
    expect(html).toContain('<html lang="en-SG">');
    expect(html).toContain("background:white");
    expect(html).toContain("color:black");
    expect(html).toContain("font-family:serif");
    expect(html).toContain("border-radius:4px");
    expect(html).toContain("<main");
    expect(html).toContain("Could not load the app");
  });

  it("calls reset from the button by touch", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    const container = document.createElement("div");
    document.body.appendChild(container);
    const { createRoot } = await import("react-dom/client");
    const { act } = await import("react");
    const root = createRoot(container);
    // html/body cannot nest in a div, so mount only the button path via a stub render.
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      root.render(<GlobalError reset={reset} colors={colors} resetLabel="Go again" />);
    });
    errSpy.mockRestore();
    const button = container.querySelector("button") ?? document.querySelector("button");
    expect(button).not.toBeNull();
    await user.pointer({ keys: "[TouchA]", target: button as HTMLElement });
    expect(reset).toHaveBeenCalled();
    await act(async () => root.unmount());
    container.remove();
  });
});

describe("customer font sizes", () => {
  it("ErrorPage retry button is 16px and the reference line is 14px", () => {
    render(<ErrorPage error={Object.assign(new Error("x"), { digest: "abc123" })} reset={() => {}} onError={() => {}} />);
    expect(screen.getByRole("button", { name: "Try again" })).toHaveClass("text-base");
    const reference = screen.getByText("Reference: abc123");
    expect(reference).toHaveClass("text-sm");
    expect(reference).not.toHaveClass("text-xs");
  });

  it("GlobalError description and button are 16px", () => {
    const html = renderToStaticMarkup(<GlobalError reset={() => {}} colors={colors} />);
    expect(html.match(/font-size:1rem/g)).toHaveLength(2);
    expect(html).not.toContain("font-size:0.875rem");
  });
});

describe("ErrorPage media", () => {
  it("threads media to the status card", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorPage
        error={new Error("boom")}
        reset={() => {}}
        media={<img alt="" src="/x.png" data-testid="media" />}
      />,
    );
    expect(screen.getByTestId("media")).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe("alignment and default copy", () => {
  it("GlobalError text reads from the left edge", () => {
    const colors = { background: "white", foreground: "black", primary: "p", primaryForeground: "pf", mutedForeground: "m", border: "b" };
    const html = renderToStaticMarkup(
      <GlobalError reset={() => {}} colors={colors as never} fontFamily="serif" radius="4px" />,
    );
    expect(html).toContain("text-align:left");
    expect(html).not.toContain("text-align:center");
    expect(html).not.toMatch(/Please|Sorry|Something went wrong/);
  });
});

describe("ErrorPage signature", () => {
  it("threads signature to the status card", () => {
    render(<ErrorPage error={new Error("x")} reset={() => {}} onError={() => {}} signature={<svg data-testid="mark" />} />);
    expect(screen.getByTestId("mark").parentElement).toHaveAttribute("aria-hidden", "true");
  });
});
