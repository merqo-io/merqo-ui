import * as React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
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
    expect(row.className).toBe("mx-auto flex max-w-5xl items-center justify-between gap-3");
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

