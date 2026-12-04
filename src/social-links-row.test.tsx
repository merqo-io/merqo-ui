import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SocialLinksRow } from "./social-links-row";
import { SOCIAL_LINK_FIELDS } from "./social-icons";

describe("SocialLinksRow", () => {
  it("renders nothing when no link is set", () => {
    const { container } = render(<SocialLinksRow links={{}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders only the set links with safe external attributes", () => {
    render(
      <SocialLinksRow
        links={{ website: "https://a.test", tiktok: "https://tiktok.com/@a" }}
      />,
    );
    const site = screen.getByRole("link", { name: "Website" });
    expect(site).toHaveAttribute("href", "https://a.test");
    expect(site).toHaveAttribute("target", "_blank");
    expect(site).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "TikTok" })).toHaveAttribute(
      "href",
      "https://tiktok.com/@a",
    );
    expect(screen.queryByRole("link", { name: "Instagram" })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("merges className onto the wrapper", () => {
    const { container } = render(
      <SocialLinksRow links={{ website: "https://a.test" }} className="mt-4" />,
    );
    expect(container.firstElementChild).toHaveClass("mt-4", "flex");
  });

  it("renders the TikTok icon in currentColor with no hard-coded fill", () => {
    const tiktok = SOCIAL_LINK_FIELDS.find((f) => f.key === "tiktok")!;
    const Icon = tiktok.icon;
    const { container } = render(<Icon />);
    expect(container.querySelector("svg")).toHaveAttribute("fill", "currentColor");
  });
});
