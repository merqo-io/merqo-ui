import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readAllRows, readAllRowsResult } from "./read-all";

const rows = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => offset + i);
const ok = (data: number[]) => Promise.resolve({ data, error: null });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("readAllRows", () => {
  it("returns a single short page", async () => {
    const page = vi.fn(() => ok(rows(3)));
    expect(await readAllRows(page)).toEqual([0, 1, 2]);
    expect(page).toHaveBeenCalledWith(0, 999);
  });

  it("returns an empty list for an empty first page", async () => {
    expect(await readAllRows(() => ok([]))).toEqual([]);
  });

  it("requests contiguous inclusive ranges until a partial page", async () => {
    const sizes = new Map([
      [0, 1000],
      [1000, 1000],
      [2000, 7],
    ]);
    const page = vi.fn((from: number) => ok(rows(sizes.get(from) ?? 0, from)));
    const result = await readAllRows(page);
    expect(result).toHaveLength(2007);
    expect(page.mock.calls).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("asks once more when the last page is exactly full", async () => {
    const page = vi.fn((from: number) => (from === 0 ? ok(rows(1000)) : ok([])));
    expect(await readAllRows(page)).toHaveLength(1000);
    expect(page).toHaveBeenCalledTimes(2);
  });

  it("throws, not truncates, when a page errors", async () => {
    const page = vi.fn((from: number) =>
      from === 0 ? ok(rows(1000)) : Promise.resolve({ data: null, error: { message: "db down" } }),
    );
    await expect(readAllRows(page)).rejects.toThrow("Could not load complete query results");
    expect(console.error).toHaveBeenCalledWith("readAllRows: page failed", "db down");
  });

  it("throws when a page has no data and no error", async () => {
    await expect(readAllRows(() => Promise.resolve({ data: null, error: null }))).rejects.toThrow(
      "Could not load complete query results",
    );
    expect(console.error).toHaveBeenCalledWith("readAllRows: page failed", "no data");
  });

  it("throws after 1000 full pages instead of looping forever", async () => {
    const page = vi.fn(() => ok(rows(1000)));
    await expect(readAllRows(page)).rejects.toThrow("Could not load complete query results");
    expect(page).toHaveBeenCalledTimes(1000);
  });
});

describe("readAllRowsResult", () => {
  it("wraps success in { data, error: null }", async () => {
    expect(await readAllRowsResult(() => ok(rows(2)))).toEqual({ data: [0, 1], error: null });
  });

  it("maps a failure to { data: null, error }", async () => {
    const result = await readAllRowsResult(() =>
      Promise.resolve({ data: null, error: { message: "x" } }),
    );
    expect(result).toEqual({ data: null, error: { message: "Could not load complete query results" } });
  });
});
