import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Stepper } from "./stepper";

describe("Stepper", () => {
  it("marks only the current step with aria-current", () => {
    render(<Stepper steps={["Type", "Basics", "Rules"]} current={1} className="mb-2" />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(screen.getByText("2. Basics")).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("1. Type")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("3. Rules")).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("list")).toHaveClass("mb-2");
  });

  it("accepts label objects and names the list", () => {
    render(<Stepper steps={[{ label: "A" }, { label: "B" }]} current={0} aria-label="Progress" />);
    expect(screen.getByRole("list", { name: "Progress" })).toBeInTheDocument();
    expect(screen.getByText("1. A")).toHaveAttribute("aria-current", "step");
  });

  it("is exported from the package root", async () => {
    const root = await import("./index");
    expect(root.Stepper).toBe(Stepper);
  });
});
