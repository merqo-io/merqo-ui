import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Avatar, AvatarIdentity, initials } from "./avatar";

describe("initials", () => {
  it("takes the first two letters of a single word", () => {
    expect(initials("manfred")).toBe("MA");
  });
  it("takes first and last initial of several words", () => {
    expect(initials("Ada Byron Lovelace")).toBe("AL");
  });
  it("splits on dots, dashes and underscores", () => {
    expect(initials("ada.lovelace")).toBe("AL");
  });
  it("falls back to a bullet for an empty name", () => {
    expect(initials("   ")).toBe("•");
  });
});

describe("Avatar", () => {
  it("shows initials when there is no photo", () => {
    render(<Avatar name="Ada Lovelace" />);
    expect(screen.getByText("AL")).toBeInTheDocument();
  });
  it("shows the photo when avatarUrl is set", () => {
    const { container } = render(<Avatar name="Ada" avatarUrl="/a.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/a.png");
    expect(screen.queryByText("AD")).not.toBeInTheDocument();
  });
  it("decodes the photo off the main thread without lazy loading it", () => {
    const { container } = render(<Avatar name="Ada" avatarUrl="/a.png" />);
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("decoding", "async");
    expect(img).not.toHaveAttribute("loading");
  });
});

describe("Avatar broken photo", () => {
  it("falls back to initials when the image fails to load", () => {
    const { container } = render(<Avatar name="Ada Lovelace" avatarUrl="/bad.png" />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("AL")).toBeInTheDocument();
  });
  it("tries a new avatarUrl after a failure", () => {
    const { container, rerender } = render(<Avatar name="Ada" avatarUrl="/bad.png" />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    rerender(<Avatar name="Ada" avatarUrl="/good.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/good.png");
  });
  it("AvatarIdentity inherits the fallback", () => {
    const { container } = render(<AvatarIdentity name="Ada Lovelace" avatarUrl="/bad.png" />);
    fireEvent.error(container.querySelector("img") as HTMLImageElement);
    expect(screen.getByText("AL")).toBeInTheDocument();
  });
});

describe("AvatarIdentity", () => {
  it("renders the avatar before the name, with the name hidden below sm and truncated", () => {
    const { container } = render(<AvatarIdentity name="Ada Lovelace" />);
    const root = container.firstElementChild as HTMLElement;
    const [avatar, label] = Array.from(root.children);
    expect(avatar).toHaveTextContent("AL");
    expect(label).toHaveTextContent("Ada Lovelace");
    expect(label).toHaveClass("hidden", "sm:inline", "truncate");
  });
  it("renders a different label than the initials source", () => {
    render(<AvatarIdentity name="Ada" label="Ada's Stall" />);
    expect(screen.getByText("Ada's Stall")).toBeInTheDocument();
  });
  it("renders the avatar alone when label is null", () => {
    const { container } = render(<AvatarIdentity name="Ada" label={null} />);
    expect(container.firstElementChild?.children).toHaveLength(1);
  });
});

describe("AvatarIdentity full value", () => {
  it("carries the full label as a title on the truncated text", () => {
    render(<AvatarIdentity name="Ada Lovelace" label="a.very.long.label@example.com" />);
    expect(screen.getByText("a.very.long.label@example.com")).toHaveAttribute(
      "title",
      "a.very.long.label@example.com",
    );
  });
});

describe("Avatar reserved space", () => {
  it("holds a square slot with a soft placeholder before the photo decodes", () => {
    const { container } = render(<Avatar name="Ada" avatarUrl="/a.png" />);
    expect(container.querySelector("img")).toHaveClass("size-8", "aspect-square", "bg-muted");
  });
});
