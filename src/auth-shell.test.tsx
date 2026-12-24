import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { AuthShell } from "./auth-shell";

describe("AuthShell", () => {
  it("renders wordmark, title, subtitle, children and footer", () => {
    render(
      <AuthShell
        wordmark={<span>Kit</span>}
        title="Welcome back"
        subtitle="Sign in to continue"
        footer={<p>Terms apply</p>}
      >
        <p>form body</p>
      </AuthShell>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByText("Kit")).toBeInTheDocument();
    expect(screen.getByText("Sign in to continue")).toBeInTheDocument();
    expect(screen.getByText("form body")).toBeInTheDocument();
    expect(screen.getByText("Terms apply")).toBeInTheDocument();
  });

  it("omits optional slots", () => {
    const { container } = render(<AuthShell title="Only title">x</AuthShell>);
    expect(container.querySelector("footer")).toBeNull();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("renders a tagline under the wordmark", () => {
    render(
      <AuthShell wordmark={<span>Kit</span>} tagline={<span>Sell more</span>} title="T">
        x
      </AuthShell>,
    );
    expect(screen.getByText("Sell more")).toBeInTheDocument();
  });

  it("keeps the default DOM: h1, subtitle and children are siblings in the card", () => {
    render(
      <AuthShell title="T" subtitle="S">
        <p>body</p>
      </AuthShell>,
    );
    const h1 = screen.getByRole("heading", { level: 1 });
    const card = h1.parentElement!;
    expect(screen.getByText("S").parentElement).toBe(card);
    expect(screen.getByText("body").parentElement?.parentElement).toBe(card);
    expect(h1).not.toHaveClass("text-center");
    expect(screen.getByText("S")).not.toHaveClass("text-center");
  });

  it("centres the title and subtitle on request", () => {
    render(
      <AuthShell title="T" subtitle="S" align="center">
        x
      </AuthShell>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("text-center");
    expect(screen.getByText("S")).toHaveClass("text-center");
  });

  it("centres a title without a subtitle", () => {
    render(
      <AuthShell title="T" align="center">
        x
      </AuthShell>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("text-center");
  });

  it("combines tagline, wordmark and align", () => {
    render(
      <AuthShell tagline="Sell more" align="center" title="T">
        x
      </AuthShell>,
    );
    expect(screen.getByText("Sell more")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("text-center");
  });

  it("renders no header block without wordmark or tagline", () => {
    const { container } = render(<AuthShell title="T">x</AuthShell>);
    expect(container.querySelector(".mb-8")).toBeNull();
  });
});

describe("AuthShell signature", () => {
  it("renders the signature aria-hidden inside the card and pads the title", () => {
    render(
      <AuthShell title="T" signature={<svg data-testid="mark" />}>
        x
      </AuthShell>,
    );
    const wrapper = screen.getByTestId("mark").parentElement as HTMLElement;
    expect(wrapper).toHaveAttribute("aria-hidden", "true");
    expect(wrapper).toHaveClass("absolute", "end-4", "pointer-events-none");
    expect(wrapper.parentElement).toHaveClass("relative");
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("pe-12");
  });

  it("adds no wrapper or padding without a signature", () => {
    const { container } = render(<AuthShell title="T">x</AuthShell>);
    expect(container.querySelector("[aria-hidden]")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).not.toHaveClass("pe-12");
  });
  it("pads both sides of a centred title so it stays centred", () => {
    render(
      <AuthShell title="T" align="center" signature={<svg />}>
        x
      </AuthShell>,
    );
    const h = screen.getByRole("heading", { level: 1 });
    expect(h).toHaveClass("px-12");
    expect(h).not.toHaveClass("pe-12");
  });
});

describe("AuthShell decoration", () => {
  const html = (node: React.ReactElement) => renderToStaticMarkup(node);

  it("leaves the markup untouched when absent", () => {
    expect(html(<AuthShell title="T" decoration={undefined}>x</AuthShell>)).toBe(html(<AuthShell title="T">x</AuthShell>));
    expect(html(<AuthShell title="T">x</AuthShell>)).toContain(
      '<main class="flex min-h-screen items-center justify-center p-5"><div class="w-full max-w-md">',
    );
  });

  it("layers the decoration behind the card and clears its strip", () => {
    render(
      <AuthShell title="T" decoration={<span data-testid="deco" />}>
        x
      </AuthShell>,
    );
    const main = screen.getByRole("main");
    expect(main).toHaveClass("relative", "has-data-[festive=login]:pt-16");
    expect(main.firstElementChild).toBe(screen.getByTestId("deco"));
    expect(main.lastElementChild).toHaveClass("relative");
  });

  it("drops the title padding when the signature renders nothing", () => {
    const Nothing = () => null;
    render(
      <AuthShell title="T" signature={<Nothing />}>
        x
      </AuthShell>,
    );
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveClass("peer-empty:pe-0");
    expect(h1.previousElementSibling).toHaveClass("peer");
    expect(h1.previousElementSibling).toBeEmptyDOMElement();
  });
});
