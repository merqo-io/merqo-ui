import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPlanCatalog, formatCatalogPrice } from "./plan-catalog";

const FIXTURE = {
  plans: [
    { slug: "free", kind: "free", name: "Free", monthly_cents: 0, annual_cents: 0, kits: [] },
    { slug: "qkit", kind: "kit", name: "Pro", monthly_cents: 1990, annual_cents: 19900, kits: ["qkit", "printkit", "paykit"] },
  ],
  event_pass: { price_cents: 1400, days: 3 },
};

function stubFetch(impl: () => unknown) {
  const fn = vi.fn((..._args: unknown[]) => impl());
  vi.stubGlobal("fetch", fn);
  return fn;
}

const ok = (body: unknown) => () =>
  Promise.resolve(new Response(JSON.stringify(body), { status: 200 }));

afterEach(() => vi.unstubAllGlobals());

describe("fetchPlanCatalog event pass shapes", () => {
  it("resolves to null for a legacy-only per-cup payload", async () => {
    stubFetch(
      ok({
        ...FIXTURE,
        event_pass: { per_cup_cents: 15, min_cents: 1400, cap_cents: 2800, days: 2 },
      }),
    );
    expect(await fetchPlanCatalog("https://merqo.test")).toBeNull();
  });

  it("strips unknown keys beside price_cents", async () => {
    stubFetch(ok({ ...FIXTURE, event_pass: { price_cents: 1400, days: 3, extra: true } }));
    const result = await fetchPlanCatalog("https://merqo.test");
    expect(result?.event_pass).toEqual({ price_cents: 1400, days: 3 });
  });
});

describe("fetchPlanCatalog", () => {
  it("returns the parsed catalog and ignores unknown keys", async () => {
    const fn = stubFetch(ok({ ...FIXTURE, extra: 1 }));
    const result = await fetchPlanCatalog("https://merqo.test");
    expect(result).toEqual(FIXTURE);
    expect(fn.mock.calls[0]![0]).toBe("https://merqo.test/api/plans");
  });

  it("strips trailing slashes from the base url", async () => {
    const fn = stubFetch(ok(FIXTURE));
    await fetchPlanCatalog("https://merqo.test//");
    expect(fn.mock.calls[0]![0]).toBe("https://merqo.test/api/plans");
  });

  it("uses revalidate and a timeout by default; caller init overrides", async () => {
    const fn = stubFetch(ok(FIXTURE));
    await fetchPlanCatalog("https://merqo.test");
    const first = fn.mock.calls[0]![1] as Record<string, unknown>;
    expect(first.next).toEqual({ revalidate: 300 });
    expect(first.signal).toBeInstanceOf(AbortSignal);
    await fetchPlanCatalog("https://merqo.test", { cache: "no-store" });
    const second = fn.mock.calls[1]![1] as Record<string, unknown>;
    expect(second.cache).toBe("no-store");
  });

  it("returns null on a non-2xx response", async () => {
    stubFetch(() => Promise.resolve(new Response("{}", { status: 500 })));
    expect(await fetchPlanCatalog("https://merqo.test")).toBeNull();
  });

  it("returns null when fetch throws", async () => {
    stubFetch(() => Promise.reject(new TypeError("offline")));
    expect(await fetchPlanCatalog("https://merqo.test")).toBeNull();
  });

  it("returns null on invalid JSON", async () => {
    stubFetch(() => Promise.resolve(new Response("not json", { status: 200 })));
    expect(await fetchPlanCatalog("https://merqo.test")).toBeNull();
  });

  it.each([
    ["missing event_pass", { plans: FIXTURE.plans }],
    ["fractional cents", { ...FIXTURE, plans: [{ ...FIXTURE.plans[1], monthly_cents: 12.5 }] }],
    ["negative cents", { ...FIXTURE, event_pass: { ...FIXTURE.event_pass, price_cents: -1 } }],
    ["zero days", { ...FIXTURE, event_pass: { ...FIXTURE.event_pass, days: 0 } }],
  ])("returns null on schema mismatch: %s", async (_name, body) => {
    stubFetch(ok(body));
    expect(await fetchPlanCatalog("https://merqo.test")).toBeNull();
  });
});

describe("formatCatalogPrice", () => {
  it.each([
    [1990, "S$19.90"],
    [1333, "S$13.33"],
    [15, "15c"],
    [0, "S$0"],
    [19900, "S$199"],
  ])("formats %i as %s", (value, expected) => {
    expect(formatCatalogPrice(value)).toBe(expected);
  });
});

describe("fetchPlanCatalog founders", () => {
  const founders = { cap: 20, spots_left: 19, closes_at: null, open: true };

  it("parses catalogs with, without and with null founders", async () => {
    for (const body of [{ ...FIXTURE, founders }, FIXTURE, { ...FIXTURE, founders: null }]) {
      stubFetch(ok(body));
      expect(await fetchPlanCatalog("https://merqo.test")).not.toBeNull();
    }
    stubFetch(ok({ ...FIXTURE, founders }));
    expect((await fetchPlanCatalog("https://merqo.test"))?.founders).toEqual(founders);
  });

  it("parses the Founders price pair and tolerates its absence or null", async () => {
    const pair = { ...founders, monthly_cents: 1490, annual_cents: 14900 };
    stubFetch(ok({ ...FIXTURE, founders: pair }));
    expect((await fetchPlanCatalog("https://merqo.test"))?.founders).toEqual(pair);
    stubFetch(ok({ ...FIXTURE, founders: { ...founders, monthly_cents: null, annual_cents: null } }));
    expect(await fetchPlanCatalog("https://merqo.test")).not.toBeNull();
  });

  it("rejects a malformed founders block", async () => {
    stubFetch(ok({ ...FIXTURE, founders: { ...founders, spots_left: -1 } }));
    expect(await fetchPlanCatalog("https://merqo.test")).toBeNull();
  });
});
