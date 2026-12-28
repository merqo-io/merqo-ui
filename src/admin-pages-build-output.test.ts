import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const built = (name: string) => readFileSync(path.resolve("dist", `${name}.js`), "utf8");

describe("admin page templates build output", () => {
  it.each([
    "admin-vendor-list",
    "admin-vendor-page",
    "admin-activity-page",
    "admin-overview",
    "admin-page-skeletons",
    "admin-list-params",
    "admin-audit-entry",
  ])("keeps %s usable from a Server Component", (name) => {
    expect(built(name)).not.toMatch(/^["']use client["']/);
  });

  // A shared chunk marked "use client" would turn a template's own helpers,
  // which take functions, into client references and crash the server render.
  it.each([
    "admin-vendor-list",
    "admin-vendor-page",
    "admin-activity-page",
    "admin-overview",
    "admin-page-skeletons",
  ])(
    "reaches client code from %s only through named client modules",
    (entry) => {
      const seen = new Set<string>();
      const clientFiles: string[] = [];
      const visit = (name: string) => {
        if (seen.has(name)) return;
        seen.add(name);
        const source = built(name);
        if (/^["']use client["']/.test(source)) {
          clientFiles.push(name);
          return;
        }
        for (const [, next] of source.matchAll(/from\s*"\.\/([^"]+)\.js"/g)) visit(next);
      };
      visit(entry);
      const exported = clientFiles.map((name) => built(name).split(/^export\s*\{/m)[1] ?? "");
      expect(exported.join()).not.toMatch(/admin/i);
    },
  );

  it("imports the search field across its client boundary", () => {
    expect(built("admin-vendor-list")).toContain('from "./search-field.js"');
  });
});

describe("linked audit targets build output", () => {
  // `LinkComponent` is a function, which only a server module can be handed.
  it("keeps the audit table usable from a Server Component", () => {
    expect(built("audit-log-table")).not.toMatch(/^["']use client["']/);
  });
});

describe("admin helpers exported for the kits", () => {
  // Followed from the package root, as a kit imports them.
  it.each(["admin-page-parts", "admin-list-params"])("keeps %s usable from a Server Component", (name) => {
    expect(built(name)).not.toMatch(/^["']use client["']/);
  });

  it("hands the root's exports over as real values", async () => {
    const root = await import(pathToFileURL(path.resolve("dist", "index.js")).href);
    expect(typeof root.ADMIN_MAIN).toBe("string");
    expect(typeof root.AdminLoadError).toBe("function");
    expect(typeof root.adminActionLabel).toBe("function");
    expect(built("index")).not.toMatch(/AdminSectionBlock|AdminLinkButton|AdminListBody|ADMIN_VALUE_LINK/);
  });
});
