import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import * as server from "./admin";
import type {
  AdminAttentionItem,
  AdminKeyFact,
  AdminVendorDetail,
  AdminVendorRow,
} from "./admin";
import * as root from "./index";

const dist = path.resolve(__dirname, "../dist");
const built = existsSync(path.join(dist, "admin.js"));

// A kit's data module needs these without loading the root barrel.
const HELPERS = [
  "ADMIN_PAGE_SIZE",
  "ADMIN_UNRECOGNISED_VENDOR",
  "adminActivityHref",
  "adminActivityRange",
  "adminAuditEntry",
  "adminVendorListHref",
  "parseAdminActivityParams",
  "parseAdminVendorListParams",
  "sliceAdminPage",
] as const;

describe("@merqo/ui/admin entry", () => {
  it.each(HELPERS)("re-exports the root's %s", (name) => {
    expect((server as Record<string, unknown>)[name]).toBe((root as Record<string, unknown>)[name]);
  });
});

// `pnpm check` is what fails when the entry stops exporting one of these.
describe("@merqo/ui/admin data shapes", () => {
  it("types what a kit's data module builds", () => {
    const fact: AdminKeyFact = { label: "Plan", value: "Pro" };
    const item: AdminAttentionItem = { id: "1", title: "Stuck" };
    const detail: AdminVendorDetail = { name: "Kopi", facts: [fact], attention: [item], activity: [] };
    const row: AdminVendorRow = { id: "1", name: detail.name, href: "/admin/vendors/1" };
    expect(row.name).toBe("Kopi");
  });
});

describe.skipIf(!built)("@merqo/ui/admin build output", () => {
  const sources = () => {
    const seen = new Map<string, string>();
    const visit = (file: string) => {
      if (seen.has(file)) return;
      const source = readFileSync(path.join(dist, file), "utf-8");
      seen.set(file, source);
      for (const [, next] of source.matchAll(/(?:from|import)[\s(]*["']\.\/([^"']+\.js)["']/g)) visit(next);
    };
    visit("admin.js");
    return seen;
  };

  it("ships declarations whose relative imports all resolve", () => {
    const seen = new Set<string>();
    const visit = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const source = readFileSync(file, "utf-8");
      for (const [, next] of source.matchAll(/(?:from|import)[\s(]*["'](\.[^"']*)["']/g)) {
        const base = path.resolve(path.dirname(file), next.replace(/\.js$/, ""));
        const found = [`${base}.d.ts`, path.join(base, "index.d.ts")].find((candidate) => existsSync(candidate));
        expect(found, `${next} from ${file}`).toBeDefined();
        visit(found!);
      }
    };
    visit(path.join(dist, "admin", "index.d.ts"));
    expect([...seen].join()).toContain("admin-vendor-page.d.ts");
  });

  it("carries the helpers", () => {
    const code = [...sources().values()].join("\n");
    for (const name of HELPERS) expect(code).toContain(name);
  });

  it("stays free of client code, the root barrel, React and icons", () => {
    for (const [file, source] of sources()) {
      expect(file).not.toBe("index.js");
      expect(source).not.toMatch(/^\s*["']use client["']/);
      expect(source).not.toMatch(/(?:from|import)[\s(]*["'](?:react|react-dom|react\/[^"']*|lucide-react|\.\/index\.js)["']/);
    }
  });
});
