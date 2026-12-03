import * as React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToggleRow } from "./toggle-row";

function Harness({ disabled }: { disabled?: boolean }) {
  const [on, setOn] = React.useState(false);
  return (
    <form aria-label="f">
      <ToggleRow
        id="bday"
        name="bday"
        label="Birthday bonus"
        description="One extra stamp"
        checked={on}
        onCheckedChange={setOn}
        disabled={disabled}
      >
        {on ? <p>Nested fields</p> : null}
      </ToggleRow>
    </form>
  );
}

describe("ToggleRow", () => {
  it("labels the switch, describes it and toggles", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const sw = screen.getByRole("switch", { name: /Birthday bonus/ });
    expect(sw).toHaveAttribute("aria-describedby", "bday-description");
    expect(document.getElementById("bday-description")).toHaveTextContent("One extra stamp");
    expect(screen.queryByText("Nested fields")).toBeNull();
    await user.click(sw);
    expect(sw).toBeChecked();
    expect(screen.getByText("Nested fields")).toBeInTheDocument();
  });

  it("toggles from a tap on the label text", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.pointer({ keys: "[TouchA]", target: screen.getByText("Birthday bonus") });
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("posts its name with the form only while on", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const form = screen.getByRole("form") as HTMLFormElement;
    expect(new FormData(form).has("bday")).toBe(false);
    await user.click(screen.getByRole("switch"));
    expect(new FormData(form).get("bday")).toBe("on");
  });

  it("does not toggle when disabled and omits describedby without a description", async () => {
    const user = userEvent.setup();
    render(<Harness disabled />);
    await user.click(screen.getByRole("switch"));
    expect(screen.getByRole("switch")).not.toBeChecked();
    render(<ToggleRow id="x" label="Plain" checked={false} onCheckedChange={() => {}} />);
    expect(screen.getByRole("switch", { name: "Plain" })).not.toHaveAttribute("aria-describedby");
  });

  it("is exported from the package root", async () => {
    const root = await import("./index");
    expect(root.ToggleRow).toBe(ToggleRow);
  });
});
