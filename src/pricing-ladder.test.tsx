import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PricingLadder } from "./pricing-ladder";
import type { CatalogPlan, PlanCatalog } from "./plan-catalog";

const plan = (
  slug: string,
  name: string,
  monthly: number,
  annual: number,
): CatalogPlan => ({
  slug,
  kind: "x",
  name,
  monthly_cents: monthly,
  annual_cents: annual,
  kits: [],
});

const EVENT_PASS = { price_cents: 1400, days: 3 };

const CATALOG: PlanCatalog = {
  plans: [
    plan("free", "Free", 0, 0),
    plan("qkit", "Pro", 1990, 19900),
  ],
  event_pass: EVENT_PASS,
};

const CATALOG_WITH_INACTIVE_PLANS: PlanCatalog = {
  plans: [
    plan("free", "Free", 0, 0),
    plan("loopkit", "loopkit", 1000, 10000),
    plan("stockkit", "stockkit", 1500, 15000),
    plan("qkit", "Pro", 1990, 19900),
    plan("all_access", "All-Access", 3600, 36000),
  ],
  event_pass: EVENT_PASS,
};

const ALTERNATE_CATALOG_WITH_INACTIVE_PLANS: PlanCatalog = {
  plans: [
    plan("qkit", "Pro", 1733, 17330),
    plan("all_access", "All-Access", 4100, 41000),
  ],
  event_pass: { price_cents: 1500, days: 1 },
};

const card = (name: string) =>
  screen.getByRole("heading", { name, level: 3 }).closest("li") as HTMLElement;

describe("PricingLadder prices", () => {
  it("sets the price in tabular figures so plan cards align", () => {
    render(<PricingLadder catalog={CATALOG} />);
    const price = screen.getByText("S$19.90", { selector: "p" });
    expect(price).toHaveClass("tabular-nums");
  });

  it("renders every price from the catalog", () => {
    render(<PricingLadder catalog={CATALOG_WITH_INACTIVE_PLANS} />);
    expect(card("Pro")).toHaveTextContent("S$19.90 a month");
    expect(within(card("Pro")).getByText("or S$199 a year")).toBeInTheDocument();
    expect(within(card("All-Access")).getByText("or S$360 a year")).toBeInTheDocument();
  });

  it("renders different numbers for a different catalog", () => {
    render(<PricingLadder catalog={ALTERNATE_CATALOG_WITH_INACTIVE_PLANS} />);
    expect(within(card("Pro")).getByText("S$17.33")).toBeInTheDocument();
    expect(screen.getByText("or S$173.30 a year")).toBeInTheDocument();
    expect(screen.getByText("or S$410 a year")).toBeInTheDocument();
    expect(screen.queryByText(/S\$19\.90/)).not.toBeInTheDocument();
    const pass = screen.getByRole("region", { name: "Event Pass" });
    expect(pass).toHaveTextContent("S$15 per event, up to 1 day in a row, bought before the event");
  });

  it("shows Free with no annual line for the free plan", () => {
    render(<PricingLadder catalog={CATALOG} />);
    const free = within(card("Free"));
    expect(free.getByText("Free", { selector: "p" })).toBeInTheDocument();
    expect(free.queryByText(/a year/)).not.toBeInTheDocument();
    expect(free.queryByText(/a month/)).not.toBeInTheDocument();
  });
});

describe("PricingLadder highlight", () => {
  const recommended = () => screen.getAllByText("Recommended");

  it("highlights qkit by default", () => {
    render(<PricingLadder catalog={CATALOG} />);
    expect(recommended()).toHaveLength(1);
    expect(card("Pro")).toHaveAttribute("aria-current", "true");
    expect(within(card("Pro")).getByText("Recommended")).toBeInTheDocument();
  });

  it("highlights all_access when asked", () => {
    render(<PricingLadder catalog={CATALOG_WITH_INACTIVE_PLANS} highlight="all_access" />);
    expect(card("All-Access")).toHaveAttribute("aria-current", "true");
    expect(card("Pro")).not.toHaveAttribute("aria-current");
  });

  it("falls back to all_access when qkit is absent", () => {
    const catalog = { ...CATALOG_WITH_INACTIVE_PLANS, plans: CATALOG_WITH_INACTIVE_PLANS.plans.filter((p) => p.slug !== "qkit") };
    render(<PricingLadder catalog={catalog} />);
    expect(card("All-Access")).toHaveAttribute("aria-current", "true");
  });

  it("falls back to qkit when all_access is absent", () => {
    const catalog = { ...CATALOG_WITH_INACTIVE_PLANS, plans: CATALOG_WITH_INACTIVE_PLANS.plans.filter((p) => p.slug !== "all_access") };
    render(<PricingLadder catalog={catalog} highlight="all_access" />);
    expect(card("Pro")).toHaveAttribute("aria-current", "true");
  });

  it("resolves the highlight against the filtered plans", () => {
    render(
      <PricingLadder catalog={CATALOG_WITH_INACTIVE_PLANS} slugs={["free", "loopkit", "all_access"]} />,
    );
    expect(card("All-Access")).toHaveAttribute("aria-current", "true");
  });

  it("gives two ladders on one page distinct heading ids", () => {
    render(
      <>
        <PricingLadder catalog={CATALOG} />
        <PricingLadder catalog={CATALOG} />
      </>,
    );
    const regions = screen.getAllByRole("region", { name: "Event Pass" });
    const ids = regions.map((r) => r.getAttribute("aria-labelledby"));
    expect(new Set(ids).size).toBe(2);
  });

  it("highlights nothing without either plan", () => {
    const catalog = { ...CATALOG, plans: [plan("loopkit", "loopkit", 1000, 10000)] };
    render(<PricingLadder catalog={catalog} />);
    expect(screen.queryByText("Recommended")).not.toBeInTheDocument();
    expect(card("loopkit")).not.toHaveAttribute("aria-current");
  });
});

describe("PricingLadder billing toggle", () => {
  it("gives each billing option a 44px minimum touch target", () => {
    render(<PricingLadder catalog={CATALOG} showBillingToggle />);
    for (const name of ["Monthly", "Yearly"]) {
      const label = screen.getByRole("radio", { name: new RegExp(name) }).closest("label");
      expect(label).toHaveClass("min-h-11");
      expect(label).not.toHaveClass("min-h-9");
    }
  });
});

describe("PricingLadder copy", () => {
  it("honours description overrides", () => {
    render(
      <PricingLadder catalog={CATALOG} descriptions={{ qkit: "Queue and order." }} />,
    );
    expect(within(card("Pro")).getByText("Queue and order.")).toBeInTheDocument();
    expect(within(card("Free")).getByText(/order-ready alerts/)).toBeInTheDocument();
  });

  it("lists what Pro includes and never mentions CSV export", () => {
    const { container } = render(<PricingLadder catalog={CATALOG} />);
    expect(within(card("Pro")).getByText(/unlimited items/i)).toBeInTheDocument();
    expect(within(card("Pro")).getByText(/TV queue screen/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/csv/i);
  });

  it("renders no percentages, discount copy, strikethrough or em dash", () => {
    const { container } = render(<PricingLadder catalog={CATALOG} />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/%/);
    expect(text).not.toMatch(/save|discount|effective/i);
    expect(text).not.toMatch(/—/);
    expect(container.querySelector("s, del, strike")).toBeNull();
    expect(container.innerHTML).not.toMatch(/line-through/);
  });
});

describe("PricingLadder options", () => {
  it("renders the Event Pass section from the catalog", () => {
    render(<PricingLadder catalog={CATALOG} />);
    const pass = screen.getByRole("region", { name: "Event Pass" });
    expect(pass).toHaveTextContent(
      "S$14 per event, up to 3 days in a row, bought before the event",
    );
    expect(pass).not.toHaveTextContent(/per cup|minimum/);
  });

  it("hides the Event Pass when showEventPass is false", () => {
    render(<PricingLadder catalog={CATALOG} showEventPass={false} />);
    expect(screen.queryByText("Event Pass")).not.toBeInTheDocument();
  });

  it("renders no notice or pilot copy by default", () => {
    const { container } = render(<PricingLadder catalog={CATALOG} />);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/pilot/i);
  });

  it("renders the notice before the plan list", () => {
    render(<PricingLadder catalog={CATALOG} notice="Prices from 1 Jan." />);
    expect(screen.getByRole("note")).toHaveTextContent("Prices from 1 Jan.");
    const note = screen.getByRole("note");
    const list = screen.getByRole("list");
    expect(
      note.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps the notice when the Event Pass is hidden", () => {
    render(<PricingLadder catalog={CATALOG} notice="Heads up" showEventPass={false} />);
    expect(screen.getByRole("note")).toBeInTheDocument();
  });

  it("filters by slugs and keeps catalog order", () => {
    render(<PricingLadder catalog={CATALOG} slugs={["qkit", "free"]} />);
    const names = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(["Free", "Pro", "Event Pass"]);
  });

  it("calls renderAction once per rendered plan", () => {
    const renderAction = vi.fn((p: CatalogPlan) => <button>{`Pick ${p.slug}`}</button>);
    render(<PricingLadder catalog={CATALOG} slugs={["qkit", "free"]} renderAction={renderAction} />);
    expect(renderAction).toHaveBeenCalledTimes(2);
    expect(within(card("Pro")).getByRole("button", { name: "Pick qkit" })).toBeInTheDocument();
  });
});

describe("PricingLadder shape", () => {
  it("uses the in-page group radius with no shadow on every surface", () => {
    const { container } = render(<PricingLadder catalog={CATALOG} />);
    const surfaces = container.querySelectorAll(
      "li[class*='rounded'], section, [role='note']",
    );
    expect(surfaces.length).toBeGreaterThan(0);
    surfaces.forEach((el) => {
      expect(el).toHaveClass("rounded-xl");
      expect(el.className).not.toMatch(/rounded-(\[|lg|2xl)|shadow/);
    });
  });
});

describe("PricingLadder long names", () => {
  it("lets the plan name wrap and the badge drop below it", () => {
    const catalog: PlanCatalog = {
      plans: [plan("all_access", "An exceedingly long bundle plan name that will not fit", 4900, 49000)],
      event_pass: EVENT_PASS,
    };
    render(<PricingLadder catalog={catalog} highlight="all_access" renderAction={() => null} />);
    const name = screen.getByRole("heading", { name: /exceedingly long/ });
    expect(name).toHaveClass("min-w-0", "break-words");
    expect(name.parentElement).toHaveClass("flex-wrap");
    expect(screen.getByText("Recommended")).toHaveClass("shrink-0");
  });
});

describe("PricingLadder founders spots", () => {
  const withFounders: PlanCatalog = {
    ...CATALOG,
    founders: { cap: 20, spots_left: 19, closes_at: null, open: true },
  };

  it("shows the block on the Pro card, outside the price", () => {
    render(<PricingLadder catalog={withFounders} />);
    const pro = screen.getByRole("heading", { name: "Pro" }).closest("li");
    expect(pro).not.toBeNull();
    const card = within(pro as HTMLElement);
    const spots = card.getByText("Limited spots");
    expect(spots.closest("p")?.textContent).not.toContain("S$");
    expect(card.getByText("S$19.90").closest("del, s")).toBeNull();
    expect(screen.getAllByText("Limited spots")).toHaveLength(1);
  });

  it("hides the block when showFounders is false", () => {
    render(<PricingLadder catalog={withFounders} showFounders={false} />);
    expect(screen.queryByText("Limited spots")).toBeNull();
  });
});

describe("PricingLadder billing toggle and paywall sections", () => {
  const pair: PlanCatalog = {
    ...CATALOG,
    founders: {
      cap: 20,
      spots_left: 19,
      closes_at: null,
      open: true,
      monthly_cents: 1490,
      annual_cents: 14900,
    },
  };

  it("defaults to monthly, with yearly prices and badge ready for the toggle", async () => {
    const user = userEvent.setup();
    render(<PricingLadder catalog={CATALOG} showBillingToggle />);
    const monthly = screen.getByRole("radio", { name: "Monthly" });
    const yearly = screen.getByRole("radio", { name: /Yearly/ });
    expect(monthly).toBeChecked();
    expect(screen.getByText("2 months free")).toBeInTheDocument();
    expect(screen.getByText("S$19.90").className).toContain("ladder:hidden");
    expect(screen.getByText("S$199").className).toContain("ladder:block");
    await user.click(yearly);
    expect(yearly).toBeChecked();
    expect(monthly).not.toBeChecked();
    await user.click(monthly);
    expect(monthly).toBeChecked();
  });

  it("keeps the plain price layout and no toggle by default", () => {
    render(<PricingLadder catalog={pair} />);
    expect(screen.queryByText("2 months free")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByText("S$199")).toBeNull();
    expect(screen.queryByText(/S\$14\.90/)).toBeNull();
    expect(screen.getByText("Limited spots")).toBeInTheDocument();
  });

  it("keeps the toggle radios out of surrounding forms", () => {
    render(<PricingLadder catalog={CATALOG} showBillingToggle />);
    for (const radio of screen.getAllByRole("radio")) expect(radio).toHaveAttribute("form", "");
  });

  it("shows the Founders price pair for the toggle when present", () => {
    render(<PricingLadder catalog={pair} showBillingToggle />);
    expect(screen.getByText("S$14.90 a month").className).toContain("ladder:hidden");
    expect(screen.getByText("S$149 a year").className).toContain("ladder:block");
  });

  it("shows no Founders price when the pair is absent", () => {
    render(
      <PricingLadder
        showBillingToggle
        catalog={{
          ...CATALOG,
          founders: { cap: 20, spots_left: 19, closes_at: null, open: true },
        }}
      />,
    );
    expect(screen.getByText("Limited spots")).toBeInTheDocument();
    expect(screen.queryByText(/S\$14\.90/)).toBeNull();
  });

  it("renders headline, comparison and FAQ only when opted in", () => {
    const { container, rerender } = render(<PricingLadder catalog={CATALOG} />);
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("Can I cancel?")).toBeNull();
    rerender(<PricingLadder catalog={CATALOG} headline showComparison showFaq />);
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Can I cancel?")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/[\u2014\u2013]/);
    expect(container.textContent).not.toMatch(/for life|Charging starts|1 Jan/i);
  });

  it("accepts a custom headline", () => {
    render(<PricingLadder catalog={CATALOG} headline="Pick your plan" />);
    expect(screen.getByRole("heading", { level: 2, name: "Pick your plan" })).toBeInTheDocument();
  });
});
