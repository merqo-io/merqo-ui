import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LEGAL_PAGE_TITLES, LegalPage, legalPageMetadata } from "./legal-page";
import type { AppLinkProps } from "./app-link";

describe("legalPageMetadata", () => {
  it("titles each document", () => {
    expect(legalPageMetadata("terms")).toEqual({ title: "Terms of Service" });
    expect(legalPageMetadata("privacy")).toEqual({ title: "Privacy Policy" });
    expect(legalPageMetadata("pilot")).toEqual({ title: "Pilot Agreement" });
    expect(LEGAL_PAGE_TITLES.terms).toBe("Terms of Service");
  });
});

describe("LegalPage", () => {
  it("renders the document inside a main landmark", () => {
    render(<LegalPage doc="terms" kit="qkit" className="page" />);
    const main = screen.getByRole("main");
    expect(main).toHaveClass("page");
    expect(main.textContent?.length).toBeGreaterThan(200);
  });

  it("omits the header when no wordmark is given", () => {
    render(<LegalPage doc="privacy" />);
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
  });

  it("links the wordmark home with a touch-sized target", () => {
    render(<LegalPage doc="privacy" wordmark={<span>QKit</span>} />);
    const link = screen.getByRole("link", { name: "QKit" });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveClass("min-h-11");
  });

  it("honours homeHref and a custom LinkComponent", () => {
    const Custom = ({ href, children, ...rest }: AppLinkProps) => (
      <a href={href} data-custom="yes" {...rest}>
        {children}
      </a>
    );
    render(
      <LegalPage doc="terms" wordmark={<span>Mark</span>} homeHref="/home" LinkComponent={Custom} />,
    );
    const link = screen.getByRole("link", { name: "Mark" });
    expect(link).toHaveAttribute("href", "/home");
    expect(link).toHaveAttribute("data-custom", "yes");
  });
});
