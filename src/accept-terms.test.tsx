import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AcceptTermsForm, AcceptTermsPage } from "./accept-terms";

describe("AcceptTermsForm", () => {
  it("keeps the submit button disabled until the box is ticked, by touch", async () => {
    const user = userEvent.setup();
    render(<AcceptTermsForm action={() => {}} next="/dashboard" />);
    const submit = screen.getByRole("button", { name: "Continue" });
    expect(submit).toBeDisabled();
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("checkbox") });
    expect(submit).toBeEnabled();
    await user.pointer({ keys: "[TouchA]", target: screen.getByRole("checkbox") });
    expect(submit).toBeDisabled();
  });

  it("sends the sanitised next path with the form action", async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(<AcceptTermsForm action={action} next="/dashboard/orders" />);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(action).toHaveBeenCalledTimes(1);
    const data = action.mock.calls[0][0] as FormData;
    expect(data.get("next")).toBe("/dashboard/orders");
  });

  it("uses a custom submit label, class and basePath for the legal links", () => {
    const { container } = render(
      <AcceptTermsForm
        action={() => {}}
        next="/"
        submitLabel="Agree"
        className="custom-form"
        basePath="/kit"
      />,
    );
    expect(screen.getByRole("button", { name: "Agree" })).toBeInTheDocument();
    expect(container.querySelector("form")).toHaveClass("custom-form");
    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute(
      "href",
      "/kit/terms",
    );
  });
});

describe("AcceptTermsPage", () => {
  it("renders the default heading and description", () => {
    render(<AcceptTermsPage action={() => {}} next="/" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Our terms have been updated" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Please review and accept before continuing.")).toBeInTheDocument();
  });

  it("accepts a custom title, description and wordmark", () => {
    render(
      <AcceptTermsPage
        action={() => {}}
        next="/"
        title="New terms"
        description="Read on"
        wordmark={<span>Kit mark</span>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "New terms" })).toBeInTheDocument();
    expect(screen.getByText("Read on")).toBeInTheDocument();
    expect(screen.getByText("Kit mark")).toBeInTheDocument();
  });
});
