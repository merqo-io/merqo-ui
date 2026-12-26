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

describe("FestiveBackdrop side margins", () => {
  // The content column inside `main`, in viewport coordinates.
  let column = { left: 160, right: 1440, top: 400 };
  let view = 1600;
  let observers: FakeObserver[] = [];

  class FakeObserver {
    observed: Element[] = [];
    disconnected = false;
    constructor(readonly callback: () => void) {
      observers.push(this);
    }
    observe(node: Element) {
      this.observed.push(node);
    }
    disconnect() {
      this.disconnected = true;
    }
  }

  const side = (name: "left" | "right") => document.querySelector<HTMLElement>(`[data-festive-side="${name}"]`);
  const resize = () =>
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
  const inMain = () =>
    render(
      <main>
        <FestiveBackdrop />
      </main>,
    );

  beforeEach(() => {
    column = { left: 160, right: 1440, top: 400 };
    view = 1600;
    observers = [];
    vi.stubGlobal("ResizeObserver", FakeObserver);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockImplementation(() => view);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return (this.tagName === "MAIN" ? { left: 0, right: view, top: 100 } : column) as DOMRect;
    });
  });

  it("runs a pane down each wide margin, from the top of `main`", () => {
    inMain();
    for (const name of ["left", "right"] as const) {
      expect(side(name)!.style.width).toBe("160px");
      expect(side(name)!.style[name]).toBe("-160px");
      expect(side(name)!.style.top).toBe("-300px");
      expect((side(name)!.firstElementChild as HTMLElement).style.getPropertyValue("--festive-drop")).toBe("300px");
      expect(part("backdrop")).toContainElement(side(name));
    }
    expect(part("backdrop")!.firstElementChild).not.toHaveAttribute("data-festive-side");
  });

  it("shows no pane in a margin under 60px", () => {
    column = { left: 59, right: 1541, top: 400 };
    inMain();
    expect(side("left")).toBeNull();
    expect(side("right")).toBeNull();
    expect(document.querySelector("pattern")).not.toHaveAttribute("x");
  });

  it("decides each side on its own", () => {
    column = { left: 244, right: 1580, top: 400 };
    inMain();
    expect(side("left")).not.toBeNull();
    expect(side("right")).toBeNull();
    column = { left: 20, right: 1540, top: 400 };
    resize();
    expect(side("left")).toBeNull();
    expect(side("right")).not.toBeNull();
  });

  it("lines every pattern up on the middle of the page, under its own id", () => {
    column = { left: 160, right: 1500, top: 400 };
    inMain();
    const patterns = [...document.querySelectorAll("pattern")];
    expect(new Set(patterns.map((node) => node.id)).size).toBe(3);
    // Christmas tiles are 230 wide: one is centred at x 800 and starts at the box top, y 400.
    expect(patterns.map((node) => [node.getAttribute("x"), node.getAttribute("y")])).toEqual([
      ["685", "0"],
      ["685", "300"],
      // The right pane starts at viewport x 1500.
      ["-815", "300"],
    ]);
  });

  it("follows content that grows while the box has no height", () => {
    inMain();
    const observer = observers.at(-1)!;
    expect(observer.observed).toEqual([part("backdrop"), document.querySelector("main")]);
    column = { left: 160, right: 1440, top: 2000 };
    act(() => observer.callback());
    expect(side("left")!.style.top).toBe("-1900px");
  });

  it("keeps the class name on the element holding every pane", () => {
    render(
      <main>
        <FestiveBackdrop className="kit-clip" />
      </main>,
    );
    expect(part("backdrop")).toHaveClass("kit-clip");
    expect(part("backdrop")!.querySelectorAll("[data-festive-side]")).toHaveLength(2);
  });

  it("has no panes in server HTML or before anything can be measured", () => {
    expect(renderToString(<FestiveBackdrop now={CHRISTMAS} />)).not.toContain("data-festive-side");
    view = 0;
    inMain();
    expect(document.querySelector("[data-festive-side]")).toBeNull();
  });

  it("disconnects its observer and listener on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    inMain().unmount();
    expect(observers.every((observer) => observer.disconnected)).toBe(true);
    expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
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
