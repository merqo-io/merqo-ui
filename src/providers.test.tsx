import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider, Toaster, Providers } from "./providers";

const sonner = vi.hoisted(() => ({ props: undefined as Record<string, unknown> | undefined }));
const themes = vi.hoisted(() => ({
  provider: undefined as Record<string, unknown> | undefined,
  resolvedTheme: undefined as string | undefined,
}));

vi.mock("sonner", () => ({
  Toaster: (props: Record<string, unknown>) => {
    sonner.props = props;
    return <div data-testid="sonner" />;
  },
}));

vi.mock("next-themes", () => ({
  ThemeProvider: ({ children, ...props }: Record<string, unknown> & { children: React.ReactNode }) => {
    themes.provider = props;
    return <div data-testid="themes">{children}</div>;
  },
  useTheme: () => ({ resolvedTheme: themes.resolvedTheme }),
}));

beforeEach(() => {
  sonner.props = undefined;
  themes.provider = undefined;
  themes.resolvedTheme = undefined;
});

describe("ThemeProvider", () => {
  it("preloads the family theme props and lets callers override them", () => {
    render(
      <ThemeProvider defaultTheme="dark">
        <p>child</p>
      </ThemeProvider>,
    );
    expect(screen.getByText("child")).toBeInTheDocument();
    expect(themes.provider).toMatchObject({
      attribute: "class",
      enableSystem: true,
      disableTransitionOnChange: true,
      defaultTheme: "dark",
    });
  });
});

describe("Toaster", () => {
  it("follows a dark resolved theme and falls back to light otherwise", () => {
    themes.resolvedTheme = "dark";
    const { rerender } = render(<Toaster />);
    expect(sonner.props?.theme).toBe("dark");
    themes.resolvedTheme = "light";
    rerender(<Toaster />);
    expect(sonner.props?.theme).toBe("light");
    themes.resolvedTheme = undefined;
    rerender(<Toaster />);
    expect(sonner.props?.theme).toBe("light");
  });

  it("defaults to top-right with rich colours, overridable", () => {
    render(<Toaster />);
    expect(sonner.props).toMatchObject({ position: "top-right", richColors: true });
    render(<Toaster position="bottom-left" />);
    expect(sonner.props?.position).toBe("bottom-left");
  });

  it("gives the action button a 44px coarse-pointer target and keeps caller classes", () => {
    render(<Toaster />);
    const bare = (sonner.props?.toastOptions as { classNames: { actionButton: string } }).classNames
      .actionButton;
    expect(bare).toContain("pointer-coarse:after:size-11");

    render(<Toaster toastOptions={{ classNames: { actionButton: "mine", error: "err" } }} />);
    const merged = (
      sonner.props?.toastOptions as { classNames: { actionButton: string; error: string } }
    ).classNames;
    expect(merged.actionButton).toContain("pointer-coarse:after:size-11");
    expect(merged.actionButton).toContain("mine");
    expect(merged.error).toBe("err");
  });
});

describe("Providers", () => {
  it("wraps children in the theme provider with a toaster beside them", () => {
    render(
      <Providers theme={{ defaultTheme: "light" }} toaster={{ position: "top-center" }}>
        <p>app</p>
      </Providers>,
    );
    expect(screen.getByTestId("themes")).toContainElement(screen.getByText("app"));
    expect(screen.getByTestId("themes")).toContainElement(screen.getByTestId("sonner"));
    expect(themes.provider?.defaultTheme).toBe("light");
    expect(sonner.props?.position).toBe("top-center");
  });
});
