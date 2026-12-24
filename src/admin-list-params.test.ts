import { describe, expect, it } from "vitest";

import { defineAdmin } from "./admin-manifest";
import {
  ADMIN_UNRECOGNISED_VENDOR,
  ADMIN_VENDOR_STATUSES,
  adminActivityHref,
  adminActivityRange,
  adminVendorListHref,
  parseAdminActivityParams,
  parseAdminVendorListParams,
  sliceAdminPage,
  type AdminListFilter,
} from "./admin-list-params";
import { vendorStatusSchema } from "./contracts/vendor-activity";

const admin = defineAdmin({
  kit: "loopkit",
  sections: [],
  capabilities: { "loopkit.card.remove": { label: "Remove card", risk: "severe" } },
});
const PLAN: AdminListFilter = { name: "plan", label: "Plan", options: [{ value: "pro", label: "Pro" }] };

describe("ADMIN_VENDOR_STATUSES", () => {
  it("has a word for every contract status, and no other", () => {
    expect(Object.keys(ADMIN_VENDOR_STATUSES).sort()).toEqual([...vendorStatusSchema.options].sort());
    expect(Object.values(ADMIN_VENDOR_STATUSES).map((s) => s.label)).toEqual([
      "Needs attention", "Stuck", "Quiet", "New", "Healthy", "Expiring",
    ]);
  });
});

describe("parseAdminVendorListParams", () => {
  it("reads a good query", () => {
    expect(
      parseAdminVendorListParams({ q: "  kopi ", status: "stuck", page: "3", plan: "pro" }, { filters: [PLAN] }),
    ).toEqual({ q: "kopi", status: "stuck", page: 3, filters: { plan: "pro" } });
  });

  it("defaults everything", () => {
    expect(parseAdminVendorListParams({})).toEqual({ q: "", status: null, page: 1, filters: {} });
  });

  it.each(["0", "-4", "2.5", "1e9", "abc", "", " ", "NaN", "Infinity"])("treats page %j as the first", (page) => {
    expect(parseAdminVendorListParams({ page }).page).toBe(1);
  });

  it("clamps a huge page and a long query, and takes the first of repeated values", () => {
    const state = parseAdminVendorListParams({ q: ["a".repeat(5000), "b"], page: "9".repeat(40) });
    expect(state.q).toBe("a".repeat(100));
    expect(state.page).toBe(100_000);
  });

  it("cuts a long query between characters and drops control characters", () => {
    expect(parseAdminVendorListParams({ q: `${"a".repeat(99)}\u{1F600}x` }).q).toBe(`${"a".repeat(99)}\u{1F600}`);
    expect(parseAdminVendorListParams({ q: "a\u0000b\nc\ud800" }).q).toBe("a b c");
  });

  it("drops unknown statuses, filters and values", () => {
    for (const status of ["expiring", "__proto__", "constructor", "Healthy"]) {
      expect(parseAdminVendorListParams({ status }).status).toBeNull();
    }
    const state = parseAdminVendorListParams({ plan: "gold", other: "x" }, { filters: [PLAN] });
    expect(state.filters).toEqual({});
  });

  it("offers expiring only when the kit asks", () => {
    expect(parseAdminVendorListParams({ status: "expiring" }, { statuses: ["expiring"] }).status).toBe("expiring");
  });

  it("survives values of the wrong type", () => {
    const hostile = { q: { toString: null }, status: 4, page: [{}] } as never;
    expect(parseAdminVendorListParams(hostile)).toEqual({ q: "", status: null, page: 1, filters: {} });
  });

  it("rejects a kit filter that takes a reserved name", () => {
    expect(() => parseAdminVendorListParams({}, { filters: [{ ...PLAN, name: "page" }] })).toThrow(/page/);
  });
});

describe("adminVendorListHref", () => {
  const state = { q: "a&b", status: "stuck" as const, page: 4, filters: { plan: "pro" } };

  it("keeps the state and omits defaults", () => {
    expect(adminVendorListHref("/admin/vendors", state)).toBe("/admin/vendors?q=a%26b&status=stuck&plan=pro&page=4");
    expect(adminVendorListHref("/admin/vendors", { q: "", status: null, page: 1, filters: {} })).toBe("/admin/vendors");
  });

  it("resets the page when a filter changes", () => {
    expect(adminVendorListHref("/v", state, { status: null })).toBe("/v?q=a%26b&plan=pro");
    expect(adminVendorListHref("/v", state, { page: 2 })).toBe("/v?q=a%26b&status=stuck&plan=pro&page=2");
    expect(adminVendorListHref("/v", state, { filters: { plan: "" } })).toBe("/v?q=a%26b&status=stuck");
  });
});

describe("parseAdminActivityParams", () => {
  it("reads a good query", () => {
    expect(
      parseAdminActivityParams(
        { action: "loopkit.card.remove", from: "2026-12-01", to: "2026-12-02", page: "2" },
        admin,
      ),
    ).toEqual({ action: "loopkit.card.remove", from: "2026-12-01", to: "2026-12-02", page: 2 });
  });

  it("drops unknown actions and impossible dates", () => {
    for (const bad of ["2026-02-30", "2026-13-01", "26-01-01", "2026-1-1", "9999-12-31", "0000-01-01", "x' or 1=1"]) {
      expect(parseAdminActivityParams({ from: bad, to: bad }, admin)).toMatchObject({ from: null, to: null });
    }
    for (const action of ["loopkit.card.add", "__proto__", "toString"]) {
      expect(parseAdminActivityParams({ action }, admin).action).toBeNull();
    }
  });

  it("accepts the kit's legacy actions, and no other name", () => {
    const legacyActions = [{ name: "set_pricing", label: "Set pricing" }];
    expect(parseAdminActivityParams({ action: "set_pricing" }, admin, { legacyActions }).action).toBe("set_pricing");
    expect(parseAdminActivityParams({ action: "set_pricing" }, admin).action).toBeNull();
    for (const action of ["delete_product", "__proto__"]) {
      expect(parseAdminActivityParams({ action }, admin, { legacyActions }).action).toBeNull();
    }
  });

  it("puts a reversed range in order", () => {
    expect(parseAdminActivityParams({ from: "2026-12-09", to: "2026-12-01" }, admin)).toMatchObject({
      from: "2026-12-01",
      to: "2026-12-09",
    });
  });
});

describe("adminActivityHref and adminActivityRange", () => {
  const state = { action: null, from: "2026-12-01", to: "2026-12-01", page: 3 };

  it("builds the URL and resets the page on a new filter", () => {
    expect(adminActivityHref("/a", state)).toBe("/a?from=2026-12-01&to=2026-12-01&page=3");
    expect(adminActivityHref("/a", state, { to: null })).toBe("/a?from=2026-12-01");
  });

  it("covers whole Singapore days, inclusive start and exclusive end", () => {
    expect(adminActivityRange(state)).toEqual({
      fromInclusive: "2026-11-30T16:00:00.000Z",
      toExclusive: "2026-12-01T16:00:00.000Z",
    });
    expect(adminActivityRange({ from: null, to: null })).toEqual({ fromInclusive: null, toExclusive: null });
  });
});

describe("sliceAdminPage", () => {
  const rows = [1, 2, 3, 4, 5];
  it("returns one page, and nothing past the end", () => {
    expect(sliceAdminPage(rows, 2, 2)).toEqual({ rows: [3, 4], total: 5 });
    expect(sliceAdminPage(rows, 9, 2)).toEqual({ rows: [], total: 5 });
  });
});

describe("activity vendor filter", () => {
  const parse = (params: Record<string, string | string[] | undefined>) =>
    parseAdminActivityParams(params, admin, { vendorFilter: true });
  const read = (vendor: string | string[] | undefined) => parse({ vendor }).vendor;
  const state = { action: null, from: null, to: null, page: 3 };

  it("reads a trimmed vendor, the first of a repeated parameter", () => {
    expect(read("  ah@example.com \n")).toBe("ah@example.com");
    expect(read(["v-1", "v-2"])).toBe("v-1");
    expect(read("a".repeat(254))).toBe("a".repeat(254));
  });

  it("treats an absent or blank value as no filter", () => {
    for (const value of [undefined, "", "   ", "\t\n", []]) expect(read(value)).toBeUndefined();
  });

  it("ignores the parameter unless the filter is turned on", () => {
    for (const vendor of ["v-1", "a\u0000b", ""]) {
      for (const options of [undefined, {}, { vendorFilter: false }]) {
        expect(parseAdminActivityParams({ vendor }, admin, options)).toStrictEqual({
          action: null,
          from: null,
          to: null,
          page: 1,
        });
      }
    }
  });

  it("keeps an unusable value as asked for, never as no filter", () => {
    expect(ADMIN_UNRECOGNISED_VENDOR).toBe("!unrecognised");
    for (const value of ["a".repeat(255), "a\u0000b", "a\nb", "\u0007", "\ud800"]) {
      expect(read(value)).toBe(ADMIN_UNRECOGNISED_VENDOR);
    }
  });

  it("round-trips every form through the URL", () => {
    for (const vendor of ["v-1", "a+b @example.com&x=1", ADMIN_UNRECOGNISED_VENDOR]) {
      const url = new URL(adminActivityHref("/a", { ...state, vendor }), "https://kit.test");
      expect(url.searchParams.get("vendor")).toBe(vendor);
      expect(parse(Object.fromEntries(url.searchParams))).toMatchObject({ vendor, page: 3 });
    }
  });

  it("writes a blank hand-built vendor as unrecognised, so it cannot reparse as no filter", () => {
    for (const vendor of ["", "   "]) {
      expect(adminActivityHref("/a", { ...state, vendor })).toBe("/a?vendor=%21unrecognised&page=3");
    }
  });

  it("writes no parameter without a vendor, and drops the page when it is cleared", () => {
    for (const vendor of [undefined, null]) {
      expect(adminActivityHref("/a", { ...state, vendor })).toBe("/a?page=3");
    }
    expect(adminActivityHref("/a", { ...state, from: "2026-12-01", vendor: "v-1" }, { vendor: null })).toBe(
      "/a?from=2026-12-01",
    );
  });
});
