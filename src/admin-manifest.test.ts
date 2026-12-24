import { describe, expect, expectTypeOf, it } from "vitest";
import {
  ADMIN_REASON_MAX,
  ADMIN_RISK_POLICY,
  adminCapabilityLabel,
  adminTabs,
  defineAdmin,
  type AdminSection,
} from "./admin-manifest";

const manifest = defineAdmin({
  kit: "loopkit",
  sections: [{ id: "programs", label: "Programs", href: "/admin/programs" }],
  capabilities: {
    "loopkit.program.deactivate": { label: "Turn program off", risk: "medium" },
    "loopkit.card.remove": { label: "Remove card", risk: "severe" },
  },
});

const withSections = (...sections: AdminSection[]) =>
  defineAdmin({ kit: "loopkit", sections, capabilities: {} });

const section = (patch: Partial<AdminSection> = {}): AdminSection => ({
  id: "programs",
  label: "Programs",
  href: "/admin/programs",
  ...patch,
});

describe("defineAdmin", () => {
  it("keeps the kit name and capability keys as literal types", () => {
    expectTypeOf(manifest.kit).toEqualTypeOf<"loopkit">();
    expectTypeOf<keyof typeof manifest.capabilities>().toEqualTypeOf<
      "loopkit.program.deactivate" | "loopkit.card.remove"
    >();
    expect(manifest.capabilities["loopkit.card.remove"].risk).toBe("severe");
  });

  it.each([
    "qkit.program.deactivate",
    "loopkit.deactivate",
    "loopkit.program.card.remove",
    "loopkit..remove",
    "loopkit.program.",
  ])("rejects the capability key %s", (key) => {
    expect(() =>
      defineAdmin({
        kit: "loopkit",
        sections: [],
        capabilities: { [key]: { label: "x", risk: "low" } },
      }),
    ).toThrow(`capability "${key}"`);
  });

  it.each(["critical", "toString", "", undefined])("rejects the risk %j", (risk) => {
    expect(() =>
      defineAdmin({
        kit: "loopkit",
        sections: [],
        capabilities: { "loopkit.card.remove": { label: "x", risk: risk as "low" } },
      }),
    ).toThrow('capability "loopkit.card.remove" has an unknown risk');
  });

  it("accepts a low or medium capability that opts in to the strict audit", () => {
    const declared = defineAdmin({
      kit: "loopkit",
      sections: [],
      capabilities: {
        "loopkit.message.resolve": { label: "x", risk: "low", strictAudit: true },
        "loopkit.program.deactivate": { label: "x", risk: "medium" },
      },
    });
    expectTypeOf(
      declared.capabilities["loopkit.message.resolve"].strictAudit,
    ).toEqualTypeOf<true>();
  });

  it.each([false, "true", 1, null])("rejects a strictAudit of %j", (strictAudit) => {
    expect(() =>
      defineAdmin({
        kit: "loopkit",
        sections: [],
        capabilities: {
          "loopkit.card.remove": {
            label: "x",
            risk: "high",
            strictAudit: strictAudit as unknown as true,
          },
        },
      }),
    ).toThrow('capability "loopkit.card.remove" has a strictAudit that is not true');
  });

  it("types strictAudit so that it cannot be switched off", () => {
    const off = () =>
      defineAdmin({
        kit: "loopkit",
        sections: [],
        capabilities: {
          // @ts-expect-error -- a capability can only tighten its risk level
          "loopkit.card.remove": { label: "x", risk: "high", strictAudit: false },
        },
      });
    expectTypeOf(off).toBeFunction();
  });

  it("rejects a duplicate section id", () => {
    expect(() => withSections(section(), section({ href: "/admin/other" }))).toThrow(
      'section id "programs"',
    );
  });

  it("rejects a duplicate section href", () => {
    expect(() => withSections(section(), section({ id: "other" }))).toThrow(
      'section href "/admin/programs"',
    );
  });

  it.each([
    { id: "overview" },
    { id: "vendors" },
    { id: "activity" },
    { label: "Overview" },
    { label: " vendors " },
    { label: "Activity" },
    { href: "/admin/vendors" },
    { href: "/admin/activity/" },
    { href: "/admin" },
    { href: "/admin/" },
  ])("rejects a section reusing a required section: %o", (patch) => {
    expect(() => withSections(section(patch))).toThrow("required section");
  });

  it.each(["/settings", "admin/programs", "/administer/x"])(
    "rejects the section href %s",
    (href) => {
      expect(() => withSections(section({ href }))).toThrow("under /admin/");
    },
  );
});

describe("adminTabs", () => {
  it("puts the kit's sections between Vendors and Activity", () => {
    expect(adminTabs(manifest).map(({ label, href }) => [label, href])).toEqual([
      ["Overview", "/admin"],
      ["Vendors", "/admin/vendors"],
      ["Programs", "/admin/programs"],
      ["Activity", "/admin/activity"],
    ]);
  });

  it("returns only the required sections for a kit that adds none", () => {
    expect(adminTabs(withSections()).map((tab) => tab.id)).toEqual([
      "overview",
      "vendors",
      "activity",
    ]);
  });
});

describe("ADMIN_RISK_POLICY", () => {
  it("states what each risk level demands", () => {
    expect(ADMIN_RISK_POLICY).toEqual({
      low: { confirm: false, reason: false, typedPhrase: false, strictAudit: false },
      medium: { confirm: true, reason: false, typedPhrase: false, strictAudit: false },
      high: { confirm: true, reason: true, typedPhrase: false, strictAudit: true },
      severe: { confirm: true, reason: true, typedPhrase: true, strictAudit: true },
    });
    expect(ADMIN_REASON_MAX).toBe(500);
  });
});

describe("adminCapabilityLabel", () => {
  it("returns the declared label", () => {
    expect(adminCapabilityLabel(manifest, "loopkit.card.remove")).toBe("Remove card");
  });

  it.each([
    ["set_program_active", "Set program active"],
    ["loopkit.program.old-thing", "Loopkit program old thing"],
    ["constructor", "Constructor"],
    ["", ""],
  ])("humanises the unknown name %j", (name, label) => {
    expect(adminCapabilityLabel(manifest, name)).toBe(label);
  });
});
