import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { festivalOn, type Festival } from "./festive-calendar";

// Pin the process zone away from SGT so any code that leaks the host zone
// would produce a different answer than the expectations below.
let originalTz: string | undefined;
beforeAll(() => {
  originalTz = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
});
afterAll(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

interface Run {
  festival: Festival;
  before: string;
  first: string;
  last: string;
  after: string;
}

const RUNS: Run[] = [
  {
    festival: "chinese-new-year",
    before: "2027-01-22",
    first: "2027-01-23",
    last: "2027-02-20",
    after: "2027-02-21",
  },
  {
    festival: "hari-raya-puasa",
    before: "2027-03-02",
    first: "2027-03-03",
    last: "2027-03-17",
    after: "2027-03-18",
  },
  {
    festival: "national-day",
    before: "2027-07-31",
    first: "2027-08-01",
    last: "2027-08-10",
    after: "2027-08-11",
  },
  {
    festival: "deepavali",
    before: "2027-10-13",
    first: "2027-10-14",
    last: "2027-10-29",
    after: "2027-10-30",
  },
  {
    festival: "christmas",
    before: "2027-11-30",
    first: "2027-12-01",
    last: "2027-12-26",
    after: "2027-12-27",
  },
];

const startOfDay = (key: string) => `${key}T00:00:00+08:00`;
const endOfDay = (key: string) => `${key}T23:59:59.999+08:00`;

describe("festivalOn", () => {
  it.each(RUNS)(
    "runs $festival from $first to $last inclusive",
    ({ festival, before, first, last, after }) => {
      expect(festivalOn(endOfDay(before))).toBeNull();
      expect(festivalOn(startOfDay(first))).toBe(festival);
      expect(festivalOn(endOfDay(last))).toBe(festival);
      expect(festivalOn(startOfDay(after))).toBeNull();
    },
  );

  it("turns over at Singapore midnight, not UTC or host midnight", () => {
    expect(festivalOn("2027-01-22T15:59:59Z")).toBeNull();
    expect(festivalOn("2027-01-22T16:00:00Z")).toBe("chinese-new-year");
    expect(festivalOn("2027-02-20T15:59:59Z")).toBe("chinese-new-year");
    expect(festivalOn("2027-02-20T16:00:00Z")).toBeNull();
  });

  it("repeats National Day and Christmas every year", () => {
    expect(festivalOn(startOfDay("2028-08-01"))).toBe("national-day");
    expect(festivalOn(endOfDay("2028-08-10"))).toBe("national-day");
    expect(festivalOn(startOfDay("2026-12-01"))).toBe("christmas");
    expect(festivalOn(endOfDay("2026-12-26"))).toBe("christmas");
  });

  it("shows no lunar festival in a year without an entry", () => {
    for (const key of ["2028-01-23", "2028-03-03", "2028-10-14"]) {
      expect(festivalOn(startOfDay(key))).toBeNull();
    }
  });

  it("accepts a Date and epoch milliseconds", () => {
    const instant = new Date(startOfDay("2027-10-28"));
    expect(festivalOn(instant)).toBe("deepavali");
    expect(festivalOn(instant.getTime())).toBe("deepavali");
  });

  it("returns null for invalid input", () => {
    expect(festivalOn("not a date")).toBeNull();
    expect(festivalOn(Number.NaN)).toBeNull();
    expect(festivalOn(new Date(Number.NaN))).toBeNull();
  });
});
