import { describe, it, expect } from "vitest";
import { THEME_PROVIDER_PROPS, themeProps } from "./theme-props";

describe("themeProps", () => {
  it("follows the system theme with a class attribute and no transition flash", () => {
    expect(themeProps).toEqual({
      attribute: "class",
      defaultTheme: "system",
      enableSystem: true,
      disableTransitionOnChange: true,
    });
  });

  it("exposes the same object under the legacy name", () => {
    expect(THEME_PROVIDER_PROPS).toBe(themeProps);
  });
});
