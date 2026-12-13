import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { APPLE_ICON_SIZE, ICON_SIZE, brandIcon } from "./brand-icon";

describe("brandIcon", () => {
  it("exports the favicon and apple touch-icon sizes", () => {
    expect(ICON_SIZE).toEqual({ width: 32, height: 32 });
    expect(APPLE_ICON_SIZE).toEqual({ width: 180, height: 180 });
  });

  it("renders the monogram in a tile sized from the argument", () => {
    const { container } = render(
      brandIcon(100, { monogram: "Q", background: "#111111", foreground: "#eeeeee" }),
    );
    const tile = container.firstElementChild as HTMLElement;
    expect(tile).toHaveTextContent("Q");
    expect(tile.style.width).toBe("100px");
    expect(tile.style.height).toBe("100px");
    expect(tile.style.fontSize).toBe("62px");
    expect(tile.style.background).toBe("rgb(17, 17, 17)");
    expect(tile.style.color).toBe("rgb(238, 238, 238)");
  });

  it("applies the optional font family and radius, and is square by default", () => {
    const base = { monogram: "P", background: "red", foreground: "white" };
    const styled = render(
      brandIcon(32, { ...base, fontFamily: "Georgia", radius: 8 }),
    ).container.firstElementChild as HTMLElement;
    expect(styled.style.fontFamily).toBe("Georgia");
    expect(styled.style.borderRadius).toBe("8px");

    const plain = render(brandIcon(32, base)).container.firstElementChild as HTMLElement;
    expect(plain.style.borderRadius).toBe("");
    expect(plain.style.fontFamily).toBe("");
  });

  it("accepts a CSS length for the radius", () => {
    const tile = render(
      brandIcon(32, { monogram: "S", background: "red", foreground: "white", radius: "50%" }),
    ).container.firstElementChild as HTMLElement;
    expect(tile.style.borderRadius).toBe("50%");
  });
});
