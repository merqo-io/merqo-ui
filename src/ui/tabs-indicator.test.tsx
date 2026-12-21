// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Tabs, TabsList, TabsTrigger } from "./tabs";

const widths: Record<string, number> = { Alpha: 40, Beta: 50, Gamma: 60 };
const lefts: Record<string, number> = { Alpha: 0, Beta: 40, Gamma: 90 };
let resize: (() => void) | null = null;

function Example({ value }: { value?: string }) {
  return (
    <Tabs defaultValue={value ? undefined : "a"} value={value}>
      <TabsList>
        <TabsTrigger value="a">Alpha</TabsTrigger>
        <TabsTrigger value="b">Beta</TabsTrigger>
        <TabsTrigger value="c">Gamma</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

const indicator = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-slot='tabs-indicator']");

beforeEach(() => {
  for (const [prop, source] of [
    ["offsetLeft", lefts],
    ["offsetWidth", widths],
  ] as const) {
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      get(this: HTMLElement) {
        return source[this.textContent ?? ""] ?? 0;
      },
    });
  }
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return this.textContent ? 44 : 0;
    },
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(cb: () => void) {
        resize = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  for (const prop of ["offsetLeft", "offsetWidth", "offsetHeight"]) {
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop];
  }
  vi.unstubAllGlobals();
  resize = null;
});

describe("TabsList indicator", () => {
  it("is decorative, eased over the state duration and near-zero under reduced motion", () => {
    const { container } = render(<Example />);
    const pill = indicator(container)!;
    expect(pill).toHaveAttribute("aria-hidden", "true");
    expect(pill).toHaveClass("pointer-events-none", "duration-200", "ease-out", "motion-reduce:duration-1!");
  });

  it("snaps to the active tab on mount", () => {
    const { container } = render(<Example />);
    const pill = indicator(container)!;
    expect(pill).toHaveClass("transition-none");
    expect(pill.style.width).toBe("40px");
    expect(pill.style.transform).toBe("translate(0px, 0px)");
  });

  it("slides to the tab picked by touch", async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("tab", { name: "Beta" }) });
    await waitFor(() => expect(indicator(container)!.style.width).toBe("50px"));
    const pill = indicator(container)!;
    expect(pill).not.toHaveClass("transition-none");
    expect(pill.style.transform).toBe("translate(40px, 0px)");
  });

  it("follows keyboard navigation", async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    screen.getByRole("tab", { name: "Alpha" }).focus();
    await user.keyboard("{ArrowRight}");
    await waitFor(() => expect(indicator(container)!.style.transform).toBe("translate(40px, 0px)"));
  });

  it("follows a controlled value change", async () => {
    const { container, rerender } = render(<Example value="a" />);
    rerender(<Example value="c" />);
    await waitFor(() => expect(indicator(container)!.style.width).toBe("60px"));
  });

  it("snaps when only the size changes", async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("tab", { name: "Beta" }) });
    widths.Beta = 70;
    const realNow = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(realNow + 1000);
    act(() => resize?.());
    vi.mocked(Date.now).mockRestore();
    widths.Beta = 50;
    const pill = indicator(container)!;
    expect(pill).toHaveClass("transition-none");
    expect(pill.style.width).toBe("70px");
  });

  it("hands the tint to the indicator once it is measured", () => {
    const { container } = render(<Example />);
    expect(container.querySelector("[data-slot='tabs-list']")).toHaveAttribute("data-indicator", "on");
  });
});

describe("TabsList without layout", () => {
  it("renders no indicator and keeps the trigger tint", () => {
    vi.unstubAllGlobals();
    delete (HTMLElement.prototype as unknown as Record<string, unknown>).offsetWidth;
    const { container } = render(<Example />);
    expect(indicator(container)).toBeNull();
    expect(container.querySelector("[data-slot='tabs-list']")).not.toHaveAttribute("data-indicator");
  });
});

describe("TabsList dynamic and mid-slide behaviour", () => {
  it("measures a tab added after mount", async () => {
    function Dynamic({ extra }: { extra: boolean }) {
      return (
        <Tabs value={extra ? "c" : "a"}>
          <TabsList>
            <TabsTrigger value="a">Alpha</TabsTrigger>
            {extra && <TabsTrigger value="c">Gamma</TabsTrigger>}
          </TabsList>
        </Tabs>
      );
    }
    const { container, rerender } = render(<Dynamic extra={false} />);
    rerender(<Dynamic extra />);
    await waitFor(() => expect(indicator(container)!.style.width).toBe("60px"));
  });

  it("keeps sliding when an unrelated resize fires mid-slide", async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("tab", { name: "Beta" }) });
    await waitFor(() => expect(indicator(container)!.style.width).toBe("50px"));
    act(() => resize?.());
    expect(indicator(container)).not.toHaveClass("transition-none");
  });

  it("passes the list node to a consumer ref once", () => {
    const calls: unknown[] = [];
    const ref = (node: HTMLDivElement | null) => {
      calls.push(node);
    };
    const { rerender } = render(
      <Tabs defaultValue="a">
        <TabsList ref={ref}>
          <TabsTrigger value="a">Alpha</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    rerender(
      <Tabs defaultValue="a">
        <TabsList ref={ref}>
          <TabsTrigger value="a">Alpha</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect(calls.filter((c) => c === null)).toHaveLength(0);
  });
});
