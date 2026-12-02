import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AboutMerqo } from "./about-merqo";

describe("AboutMerqo", () => {
  it("renders the origin story", () => {
    render(<AboutMerqo />);
    expect(screen.getByText("Why merqo")).toBeInTheDocument();
    expect(
      screen.getByText(/wedding, in the queue for a coffee cart/),
    ).toBeInTheDocument();
  });

  it("describes QKit as past its pilot and the rest as in early access, never live", () => {
    const { container } = render(<AboutMerqo />);
    const text = container.textContent ?? "";
    expect(text).toMatch(/It finished its pilot in Sep 2026 and is open for founding vendors\./);
    expect(text).toMatch(/all deployed and in early access/);
    expect(text).toMatch(/LoopKit/);
    expect(text).toMatch(/PayKit/);
    expect(text).toMatch(/StockKit/);
    expect(text).toMatch(/PrintKit for printing QKit orders on a receipt or label printer./);
    expect(text).not.toMatch(/Bluetooth/i);
    expect(text).not.toMatch(/few vendors/);
    expect(text).not.toMatch(/in pilot with/);
    expect(text).not.toMatch(/one sign-in/);
    expect(text).not.toMatch(/—/);
    expect(text).not.toMatch(/\b(live|now|available today|proven)\b/i);
  });

  it("does not name the reader's kit when kitName is omitted", () => {
    render(<AboutMerqo />);
    expect(screen.queryByText(/one kit in that/)).not.toBeInTheDocument();
  });

  it("names the reader's kit when kitName is given", () => {
    render(<AboutMerqo kitName="qkit" />);
    expect(screen.getByText(/reading this on QKit/)).toBeInTheDocument();
  });

  it("renders children (a caller-supplied CTA) inside its own container", () => {
    render(
      <AboutMerqo>
        <button>See the kits</button>
      </AboutMerqo>,
    );
    expect(screen.getByRole("button", { name: "See the kits" })).toBeInTheDocument();
  });
});
