// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Input } from "./input";
import { Textarea } from "./textarea";

describe("showCount off", () => {
  it("renders a bare field with no wrapper or counter", () => {
    const { container } = render(
      <>
        <Input aria-label="i" maxLength={10} />
        <Textarea aria-label="t" maxLength={10} />
      </>,
    );
    expect(container.querySelector('[data-slot="counted-field"]')).toBeNull();
    expect(container.children).toHaveLength(2);
    expect(screen.getByLabelText("i").tagName).toBe("INPUT");
    expect(screen.getByLabelText("t").tagName).toBe("TEXTAREA");
    expect(
      screen.getByLabelText("i").getAttribute("aria-describedby"),
    ).toBeNull();
  });
});

describe.each([
  ["Input", Input],
  ["Textarea", Textarea],
])("%s showCount", (_n, Field) => {
  it("counts uncontrolled typing, warns near and at the limit", async () => {
    const user = userEvent.setup();
    render(<Field aria-label="f" showCount maxLength={10} defaultValue="ab" />);
    const f = screen.getByLabelText("f");
    const count = screen.getByText("2 / 10");
    expect(count.dataset.level).toBe("ok");
    expect(f.getAttribute("aria-describedby")).toBe(count.id);
    await user.type(f, "cdefghi");
    expect(screen.getByText("9 / 10").dataset.level).toBe("warn");
    expect(screen.getByRole("status").textContent).toBe(
      "Approaching character limit",
    );
    await user.type(f, "jkl");
    expect(screen.getByText("10 / 10").dataset.level).toBe("limit");
    expect((f as HTMLInputElement).value).toBe("abcdefghij");
    expect(screen.getByRole("status").textContent).toBe(
      "Character limit reached",
    );
  });

  it("follows a controlled value and keeps caller describedby and onChange", async () => {
    const user = userEvent.setup();
    let seen = "";
    function C() {
      const [v, setV] = React.useState("");
      return (
        <Field
          aria-label="f"
          aria-describedby="hint"
          showCount
          maxLength={5}
          value={v}
          onChange={(e) => {
            seen = e.target.value;
            setV(e.target.value);
          }}
        />
      );
    }
    render(<C />);
    const f = screen.getByLabelText("f");
    expect(f.getAttribute("aria-describedby")).toMatch(/^hint /);
    await user.type(f, "xy");
    expect(seen).toBe("xy");
    expect(screen.getByText("2 / 5")).toBeTruthy();
  });

  it("resets the count when the owning form resets", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Field aria-label="f" showCount maxLength={10} defaultValue="ab" />
        <button type="reset">reset</button>
      </form>,
    );
    await user.type(screen.getByLabelText("f"), "cde");
    expect(screen.getByText("5 / 10")).toBeTruthy();
    await user.click(screen.getByText("reset"));
    await waitFor(() => expect(screen.getByText("2 / 10")).toBeTruthy());
  });

  it("uses translated announcements", async () => {
    const user = userEvent.setup();
    render(
      <Field
        aria-label="f"
        showCount
        maxLength={10}
        countLabels={{ warning: "Casi", limit: "Limite" }}
      />,
    );
    await user.type(screen.getByLabelText("f"), "123456789");
    expect(screen.getByRole("status").textContent).toBe("Casi");
    await user.type(screen.getByLabelText("f"), "0");
    expect(screen.getByRole("status").textContent).toBe("Limite");
  });

  it("forwards ref", () => {
    const ref = React.createRef<HTMLInputElement & HTMLTextAreaElement>();
    render(<Field aria-label="f" showCount maxLength={5} ref={ref as never} />);
    expect(ref.current).toBe(screen.getByLabelText("f"));
  });
});

describe("showCount hydration", () => {
  it("renders the same markup on the server and the client for large counts", () => {
    const el = (
      <Textarea
        aria-label="f"
        id="f"
        showCount
        maxLength={5000}
        defaultValue={"x".repeat(1234)}
      />
    );
    const server = renderToString(el);
    expect(server.replaceAll("<!-- -->", "")).toContain("1234 / 5000");
    const { container } = render(el);
    expect(container.textContent).toContain("1234 / 5000");
  });
});
