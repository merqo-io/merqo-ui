import { act, render } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FestiveBackdrop } from "./festive-backdrop";
import { FestiveLoginDecoration } from "./festive-login-decoration";
import { FestiveMotif } from "./festive-motif";

const CHRISTMAS = "2026-12-10T04:00:00Z";
const part = (name: string) => document.querySelector<HTMLElement>(`[data-festive="${name}"]`);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(CHRISTMAS));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("out of season", () => {
  it("renders nothing", () => {
    vi.setSystemTime(new Date("2026-06-01T04:00:00Z"));
    const { container } = render(
      <>
        <FestiveBackdrop />
        <FestiveLoginDecoration />
        <FestiveMotif />
      </>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("FestiveBackdrop", () => {
  it("takes only leftover room and never pointer events", () => {
    render(<FestiveBackdrop />);
    expect(part("backdrop")).toHaveAttribute("aria-hidden", "true");
    expect(part("backdrop")).toHaveClass("flex-1", "min-h-0", "pointer-events-none", "print:hidden");
    expect(part("backdrop")!.querySelector("pattern")!.id).toMatch(/^festive-[\w-]+$/);
  });

  it("gives each backdrop its own pattern id", () => {
    render(
      <>
        <FestiveBackdrop />
        <FestiveBackdrop />
      </>,
    );
    const ids = [...document.querySelectorAll("pattern")].map((node) => node.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("is in server HTML only when `now` is given", () => {
    expect(renderToString(<FestiveBackdrop now={CHRISTMAS} />)).toContain("<pattern");
    expect(renderToString(<FestiveBackdrop />)).toBe("");
  });

  it("bleeds to both page edges", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1600);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 160, right: 1440 } as DOMRect);
    render(<FestiveBackdrop />);
    const fill = part("backdrop")!.firstElementChild as HTMLElement;
    expect(fill.style.left).toBe("-160px");
    expect(fill.style.right).toBe("-160px");
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(fill.style.left).toBe("-160px");
  });
});

describe("FestiveLoginDecoration", () => {
  it("lays a strip across the top over a full page pattern", () => {
    render(<FestiveLoginDecoration />);
    expect(part("login")).toHaveClass("absolute", "inset-0", "pointer-events-none", "print:hidden");
    expect(part("login")).toHaveAttribute("aria-hidden", "true");
    expect(part("login")!.querySelector("pattern")).not.toBeNull();
    expect(part("strip")).toHaveClass("mb-0", "sm:mb-0");
  });

  it("renders on the server from `now`", () => {
    expect(renderToString(<FestiveLoginDecoration now={CHRISTMAS} />)).toContain('data-festive="login"');
  });
});

describe("FestiveMotif", () => {
  it("sits beside a wordmark without taking room", () => {
    const { container } = render(<FestiveMotif />);
    expect(container.querySelector("svg")).toHaveClass("absolute", "pointer-events-none", "print:hidden");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("fills the corner slot when asked", () => {
    const { container } = render(<FestiveMotif placement="corner" />);
    expect(container.querySelector("svg")).not.toHaveClass("absolute");
    expect(container.querySelector("svg")).toHaveClass("size-full");
  });
});

describe.each([
  {
    name: "FestiveBackdrop",
    element: <FestiveBackdrop />,
    served: <FestiveBackdrop now={CHRISTMAS} />,
    dimmed: "opacity-[.62]",
    layer: '[data-festive="backdrop"] > div',
  },
  {
    name: "FestiveLoginDecoration",
    element: <FestiveLoginDecoration />,
    served: <FestiveLoginDecoration now={CHRISTMAS} />,
    dimmed: "opacity-80",
    layer: '[data-festive="backdrop"]',
  },
])("$name look", ({ element, served, dimmed, layer }) => {
  const pattern = () => document.querySelector("pattern")!.closest("svg")!;
  const choose = (stored: string) => localStorage.setItem("merqo:festive-look", stored);
  const expectSubtle = () => {
    expect(pattern()).toHaveAttribute("data-festive-tone");
    expect(pattern().querySelector("style")!.textContent).toContain("var(--background)");
    expect(document.querySelector(layer)!.className).not.toContain("opacity");
  };

  afterEach(() => {
    localStorage.clear();
    document.body.innerHTML = "";
  });

  it.each([null, '"subtle"', '"loud"'])("is subtle when %s is stored", (stored) => {
    if (stored) choose(stored);
    render(element);
    expectSubtle();
  });

  it("is subtle in server HTML", () => {
    const html = renderToString(served);
    expect(html).toContain("data-festive-tone");
    expect(html).not.toContain(dimmed);
  });

  it("keeps the artwork's own colours and dimming in colour", () => {
    choose('"colour"');
    render(element);
    expect(pattern()).not.toHaveAttribute("data-festive-tone");
    expect(pattern().querySelector("style")).toBeNull();
    expect(document.querySelector(layer)).toHaveClass(dimmed);
  });

  it("renders nothing when off", () => {
    choose('"off"');
    const { container } = render(element);
    expect(container).toBeEmptyDOMElement();
  });

  it.each(['"colour"', '"off"'])("changes to %s at hydration without a mismatch", async (stored) => {
    choose(stored);
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(served);
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, "error");
    await act(async () => {
      hydrateRoot(container, served, { onRecoverableError });
    });
    expect(container.querySelector("[data-festive-tone]")).toBeNull();
    expect(container.querySelector("pattern") === null).toBe(stored === '"off"');
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });
});
