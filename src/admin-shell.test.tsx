import * as React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { adminTabs } from "./admin-manifest";
import { AdminShell } from "./admin-shell";

const tabs = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/vendors", label: "Vendors" },
  { href: "/admin/feedback", label: "Feedback" },
];

function setup(pathname: string, extra: Partial<React.ComponentProps<typeof AdminShell>> = {}) {
  return render(
    <AdminShell wordmark={<span>Kit</span>} tabs={tabs} pathname={pathname} {...extra}>
      <p>page</p>
    </AdminShell>,
  );
}

describe("AdminShell", () => {
  it("renders the Admin label, wordmark and children", () => {
    setup("/admin");
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("Kit")).toBeInTheDocument();
    expect(screen.getByText("page")).toBeInTheDocument();
  });

  it("renders the badge as a sentence-case label, not uppercase", () => {
    setup("/admin");
    const badge = screen.getByText("Admin");
    expect(badge).toHaveClass("font-medium", "text-muted-foreground", "text-xs");
    expect(badge).not.toHaveClass("text-sm");
    expect(badge.className).not.toMatch(/uppercase|tracking/);
  });

  it("shows a custom badge instead of Admin", () => {
    setup("/admin", { badge: "Staff" });
    expect(screen.getByText("Staff")).toBeInTheDocument();
    expect(screen.queryByText("Admin")).toBeNull();
  });

  it("marks only Overview active on the exact path", () => {
    setup("/admin");
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Vendors" })).not.toHaveAttribute("aria-current");
  });

  it("marks a tab active on a nested path and not Overview", () => {
    setup("/admin/vendors/123");
    expect(screen.getByRole("link", { name: "Vendors" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Overview" })).not.toHaveAttribute("aria-current");
  });

  it("does not match a sibling that only shares a prefix string", () => {
    setup("/admin/vendors-archive");
    expect(screen.getByRole("link", { name: "Vendors" })).not.toHaveAttribute("aria-current");
  });

  it("scrolls tabs horizontally", () => {
    setup("/admin");
    expect(screen.getByRole("navigation", { name: "Admin sections" }).className).toContain(
      "overflow-x-auto",
    );
  });

  it("renders a back link and actions when given", () => {
    setup("/admin", {
      backHref: "/dashboard",
      backLabel: "Back to dashboard",
      actions: <button>Out</button>,
    });
    expect(screen.getByRole("link", { name: /Back to dashboard/ })).toHaveAttribute(
      "href",
      "/dashboard",
    );
    expect(screen.getByRole("button", { name: "Out" })).toBeInTheDocument();
  });

  it("omits the back link by default", () => {
    setup("/admin");
    expect(screen.queryByRole("link", { name: /Back/ })).toBeNull();
  });

  it("renders links through LinkComponent and a tap reaches it", async () => {
    const clicked: string[] = [];
    function Custom({
      href,
      children,
      ...rest
    }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
      return (
        <a
          href={href}
          data-custom="1"
          onClick={(e) => {
            e.preventDefault();
            clicked.push(href);
          }}
          {...rest}
        >
          {children}
        </a>
      );
    }
    setup("/admin", { LinkComponent: Custom });
    const link = screen.getByRole("link", { name: "Vendors" });
    expect(link).toHaveAttribute("data-custom", "1");
    const user = userEvent.setup();
    await user.pointer({ keys: "[TouchA]", target: link });
    expect(clicked).toEqual(["/admin/vendors"]);
  });

  it("accepts adminTabs output and marks the nested tab", () => {
    const manifest = { sections: [{ id: "plans", label: "Plans", href: "/admin/plans" }] };
    setup("/admin/plans/1", { tabs: adminTabs(manifest) });
    expect(screen.getByRole("link", { name: "Plans" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Activity" })).toHaveAttribute(
      "href",
      "/admin/activity",
    );
  });

  it("adds no hub link or account slot, and keeps the header layout, by default", () => {
    setup("/admin", { actions: <button>Out</button> });
    expect(screen.queryByRole("link", { name: "Merqo admin" })).toBeNull();
    const row = screen.getByRole("banner").firstElementChild!;
    expect(row.className).toBe("mx-auto w-full max-w-screen-2xl flex items-center justify-between gap-3 px-5");
  });

  it("links to the hub with a 44px target, labelled Merqo admin unless told otherwise", async () => {
    setup("/admin", { hubHref: "https://merqo.example/admin" });
    const link = screen.getByRole("link", { name: "Merqo admin" });
    expect(link).toHaveAttribute("href", "https://merqo.example/admin");
    expect(link).toHaveClass("min-h-11");
  });

  it("uses a custom hub label", () => {
    setup("/admin", { hubHref: "/h", hubLabel: "All kits" });
    expect(screen.getByRole("link", { name: "All kits" })).toBeInTheDocument();
  });

  it("puts the account last in the header, after actions, and lets the row wrap", async () => {
    const taps: string[] = [];
    setup("/admin", {
      hubHref: "/h",
      actions: <button>Bell</button>,
      account: <button onClick={() => taps.push("account")}>Account</button>,
    });
    const header = screen.getByRole("banner");
    const controls = [...header.querySelectorAll("a, button")].map((el) => el.textContent);
    expect(controls).toEqual(["Merqo admin", "Bell", "Account"]);
    expect(header.firstElementChild).toHaveClass("flex-wrap");
    await userEvent.setup().pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: "Account" }),
    });
    expect(taps).toEqual(["account"]);
  });
});


describe("AdminShell tab strip on a narrow screen", () => {
  // jsdom lays nothing out, so a 300px strip of three 150px tabs is stubbed.
  const WIDTH = 300;
  const TAB = 150;
  let position = 0;
  let calls: ScrollToOptions[] = [];
  let reduced = false;

  beforeEach(() => {
    position = 0;
    calls = [];
    reduced = false;
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(WIDTH);
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(function (this: HTMLElement) {
      return TAB * this.children.length;
    });
    vi.spyOn(HTMLElement.prototype, "scrollLeft", "get").mockImplementation(() => position);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.tagName === "NAV") return new DOMRect(0, 0, WIDTH, 44);
      const index = Array.from(this.parentElement?.children ?? []).indexOf(this);
      return new DOMRect(index * TAB - position, 0, TAB, 44);
    });
    HTMLElement.prototype.scrollTo = function (this: HTMLElement, options?: ScrollToOptions | number) {
      const to = options as ScrollToOptions;
      calls.push(to);
      position = Math.max(0, Math.min(to.left ?? 0, this.scrollWidth - WIDTH));
    } as HTMLElement["scrollTo"];
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduced && query.includes("reduce") }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollTo;
  });

  const cue = (container: HTMLElement, side: "earlier" | "later") =>
    container.querySelector(`[data-slot="${side}-tabs"]`);
  const nav = () => screen.getByRole("navigation", { name: "Admin sections" });
  const shell = (pathname: string) => (
    <AdminShell wordmark="Kit" tabs={tabs} pathname={pathname} />
  );

  it("shows a cue only on the sides with more tabs", () => {
    const { container } = setup("/admin");
    expect(cue(container, "later")).toHaveAttribute("aria-hidden", "true");
    expect(cue(container, "earlier")).toBeNull();
    position = 60;
    fireEvent.scroll(nav());
    expect(cue(container, "earlier")).not.toBeNull();
    expect(cue(container, "later")).not.toBeNull();
    position = 150;
    fireEvent.scroll(nav());
    expect(cue(container, "later")).toBeNull();
    expect(cue(container, "earlier")).not.toBeNull();
  });

  it("brings the active tab into view on load without animating or taking focus", () => {
    const { container } = setup("/admin/feedback");
    expect(position).toBe(150);
    expect(calls.at(-1)).toEqual({ left: expect.any(Number), behavior: "auto" });
    expect(cue(container, "later")).toBeNull();
    expect(document.body).toHaveFocus();
  });

  it("leaves room for the cue beside a tab in the middle", () => {
    setup("/admin/vendors");
    // The second tab ends at 300 and the cue covers the last 40px.
    expect(position).toBe(40);
  });

  it("scrolls smoothly to a newly active tab", () => {
    const { rerender } = render(shell("/admin"));
    rerender(shell("/admin/feedback"));
    expect(position).toBe(150);
    expect(calls.at(-1)?.behavior).toBe("smooth");
    rerender(shell("/admin"));
    expect(position).toBe(0);
  });

  it("jumps instead when reduced motion is asked for", () => {
    reduced = true;
    const { rerender } = render(shell("/admin"));
    rerender(shell("/admin/feedback"));
    expect(calls.at(-1)?.behavior).toBe("auto");
  });

  // jsdom has no notion of keyboard versus pointer focus.
  const focusVisible = (visible: boolean) => {
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
      return selector === ":focus-visible" ? visible : matches.call(this, selector);
    });
  };
  const link = (name: string) => screen.getByRole("link", { name });

  it("moves a tab focused from the keyboard clear of the cue", () => {
    setup("/admin");
    focusVisible(true);
    // The second tab ends at 300, under the trailing cue.
    fireEvent.focus(link("Vendors"));
    expect(position).toBe(40);
    expect(calls.at(-1)?.behavior).toBe("auto");
    position = 130;
    // The first tab starts off-screen, under the leading cue.
    fireEvent.focus(link("Overview"));
    expect(position).toBe(0);
  });

  it("leaves the strip still when a pointer focuses a tab", () => {
    setup("/admin");
    focusVisible(false);
    calls = [];
    fireEvent.focus(link("Vendors"));
    expect(position).toBe(0);
    expect(calls).toHaveLength(0);
  });

  it("measures and observes again when tabs are added under the same active tab", () => {
    const observed = new Set<Element>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe(element: Element) {
          observed.add(element);
        }
        disconnect() {}
      },
    );
    const two = tabs.slice(0, 2);
    const { container, rerender } = render(<AdminShell wordmark="Kit" tabs={two} pathname="/admin" />);
    expect(cue(container, "later")).toBeNull();
    rerender(<AdminShell wordmark="Kit" tabs={tabs} pathname="/admin" />);
    expect(cue(container, "later")).not.toBeNull();
    expect(observed).toContain(link("Feedback"));
  });

  it("keeps the reader's place when the same tabs render again", () => {
    const { rerender } = render(shell("/admin"));
    position = 150;
    fireEvent.scroll(nav());
    calls = [];
    rerender(<AdminShell wordmark="Kit" tabs={tabs.map((tab) => ({ ...tab }))} pathname="/admin" />);
    expect(position).toBe(150);
    expect(calls).toHaveLength(0);
  });
});
