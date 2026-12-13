import { describe, it, expect } from "vitest";
import { kitMetadata } from "./kit-metadata";

describe("kitMetadata", () => {
  it("builds the default title and template from a known slug", () => {
    expect(kitMetadata("qkit").title).toEqual({ default: "QKit", template: "%s | QKit" });
  });

  it("uses an unknown name unchanged", () => {
    expect(kitMetadata("Acme").title).toEqual({ default: "Acme", template: "%s | Acme" });
  });

  it("turns a string title into the default title", () => {
    expect(kitMetadata("paykit", { title: "Welcome" }).title).toEqual({
      default: "Welcome",
      template: "%s | PayKit",
    });
  });

  it("merges an object title over the kit defaults", () => {
    expect(kitMetadata("paykit", { title: { default: "Pay home", template: "%s - Pay" } }).title).toEqual({
      default: "Pay home",
      template: "%s - Pay",
    });
    expect(kitMetadata("paykit", { title: { absolute: "Only" } }).title).toEqual({
      default: "PayKit",
      template: "%s | PayKit",
      absolute: "Only",
    });
  });

  it("keeps other overrides", () => {
    const meta = kitMetadata("qkit", { description: "Queues" });
    expect(meta.description).toBe("Queues");
  });
});
