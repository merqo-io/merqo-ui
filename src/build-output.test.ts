import ts from "typescript";
import { beforeAll, describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

// Build before running this suite; missing artifacts are a validation failure.
const distIndexPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../dist/index.js",
);
const distExists = existsSync(distIndexPath);

const distDtsPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../dist/index.d.ts",
);
const distDtsExists = existsSync(distDtsPath);

const hasUseClient = (file: string) =>
  /^\s*["']use client["']/.test(readFileSync(file, "utf-8"));

function clientSourceMarkers(contents: string, packageRoot: string, file: string) {
  return [...contents.matchAll(/^\/\/ (src\/\S+)$/gm)]
    .filter((marker) => {
      const source = path.resolve(packageRoot, marker[1]);
      return existsSync(source) && hasUseClient(source);
    })
    .map((marker) => `${marker[1]} in ${path.basename(file)}`);
}

// Walks the imports of a directive-less dist entry, stopping at "use client"
// files. A directive-less file reached on the way that carries a `// src/x`
// marker of a "use client" source is a leak: a Server Component renderer would
// treat that client code as server code.
function walkServerGraph(entryFile: string, packageRoot: string) {
  const reached = new Set<string>();
  const leaks: string[] = [];
  const queue = [entryFile];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (reached.has(file)) continue;
    reached.add(file);
    if (hasUseClient(file)) continue;
    const contents = readFileSync(file, "utf-8");
    if (file !== entryFile) leaks.push(...clientSourceMarkers(contents, packageRoot, file));
    for (const match of contents.matchAll(/(?:from|import)\s+"(\.[^"]+)"/g)) {
      queue.push(path.resolve(path.dirname(file), match[1]));
    }
  }
  return { reached: [...reached], leaks };
}

function parseBuildEntries(config: string) {
  const source = ts.createSourceFile(
    "tsup.config.ts",
    config,
    ts.ScriptTarget.Latest,
    true,
  );
  const declaration = source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find((item) => ts.isIdentifier(item.name) && item.name.text === "ENTRIES");
  const initializer = declaration?.initializer;
  if (!initializer || !ts.isObjectLiteralExpression(initializer)) return [];
  return initializer.properties.flatMap((property) => {
    if (
      !ts.isPropertyAssignment(property) ||
      !ts.isStringLiteral(property.initializer)
    )
      return [];
    if (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
      return [{ name: property.name.text, source: property.initializer.text }];
    return [];
  });
}

describe("build output", () => {
  beforeAll(() => {
    expect(
      distExists,
      "Run pnpm build before these tests: dist/index.js is missing",
    ).toBe(true);
    expect(
      distDtsExists,
      "Run pnpm build before these tests: dist/index.d.ts is missing",
    ).toBe(true);
  });
  // A cold import of the whole barrel can take 15 to 22 s on a Windows
  // checkout, and longer while the rest of the suite runs beside it, so both
  // limits sit far above the 30 s default in vitest.config.ts.
  it("loads actual built exports in a fresh Node process", { timeout: 150_000 }, () => {
    const script = `const built = await import(process.argv[1]);
      console.log(JSON.stringify({ google: typeof built.GoogleMark,
        socialFields: Array.isArray(built.SOCIAL_LINK_FIELDS),
        legalVersion: typeof built.LEGAL_VERSIONS.terms,
        qr: typeof built.qrSvg }));`;
    const stdout = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", script, pathToFileURL(distIndexPath).href],
      {
        encoding: "utf8",
        env: {
          NODE_ENV: "test",
          ...(process.env.SystemRoot
            ? { SystemRoot: process.env.SystemRoot }
            : {}),
        },
        timeout: 120_000,
      },
    );
    expect(JSON.parse(stdout)).toEqual({
      google: "function",
      socialFields: true,
      legalVersion: "string",
      qr: "function",
    });
  });
  it("no built module imports the Simple Icons barrel (it re-exports about 3,400 icon modules, which every Node importer of this package would load; import one icon file per icon instead)", () => {
    const distDir = path.dirname(distIndexPath);
    const offenders = readdirSync(distDir)
      .filter((file) => file.endsWith(".js"))
      .filter((file) =>
        /from\s*["']@icons-pack\/react-simple-icons["']/.test(
          readFileSync(path.join(distDir, file), "utf-8"),
        ),
      );
    expect(offenders).toEqual([]);
  });

  it('dist/index.js carries no "use client" directive (regression guard: a package-wide directive turns every plain-data export into a client reference, so a Server Component reading e.g. SOCIAL_LINK_FIELDS gets an opaque stub instead of the array - see qkit docs/meta/2026-09-18 AAR)', () => {
    const contents = readFileSync(distIndexPath, "utf-8");
    expect(contents.startsWith('"use client";')).toBe(false);
    expect(contents).not.toMatch(/["']use client["']/);
  });

  it('every entry whose source declares "use client" keeps that directive in its own dist file (regression guard: esbuild strips bare directives when it bundles several modules into one output, which is why index re-exports instead of bundling - see scripts/build-index.mjs)', () => {
    const distDir = path.dirname(distIndexPath);
    const packageRoot = path.resolve(distDir, "..");
    // Read tsup.config.ts as text rather than importing it: importing pulls
    // in tsup -> esbuild, which refuses to load under vitest's jsdom
    // environment ("new TextEncoder().encode('') instanceof Uint8Array").
    const config = readFileSync(
      path.resolve(packageRoot, "tsup.config.ts"),
      "utf-8",
    );
    const entries = parseBuildEntries(config);
    expect(entries.length).toBeGreaterThan(0);
    const clientEntries = entries.filter(({ source }) =>
      readFileSync(path.resolve(packageRoot, source), "utf-8").startsWith(
        '"use client"',
      ),
    );
    expect(clientEntries.length).toBeGreaterThan(0);
    for (const { name } of clientEntries) {
      const built = path.resolve(distDir, `${name}.js`);
      expect(existsSync(built), `dist/${name}.js is missing`).toBe(true);
      expect(
        readFileSync(built, "utf-8").startsWith('"use client";'),
        `dist/${name}.js lost its "use client" directive`,
      ).toBe(true);
    }
  });

  it('dist/legal-document.js carries no "use client" while dist/legal-back-button.js does (regression guard: the directive on LegalDocument ships react-markdown and the legal text in every kit client bundle)', () => {
    const distDir = path.dirname(distIndexPath);
    expect(
      readFileSync(path.resolve(distDir, "legal-document.js"), "utf-8"),
    ).not.toMatch(/["']use client["']/);
    expect(
      readFileSync(path.resolve(distDir, "legal-back-button.js"), "utf-8").startsWith(
        '"use client";',
      ),
    ).toBe(true);
  });

  it("no directive-less entry reaches code from a \"use client\" source without crossing a \"use client\" dist file (regression guard: a directive-less shared chunk holding client code makes a Server Component renderer treat its handlers as server code)", () => {
    const distDir = path.dirname(distIndexPath);
    const packageRoot = path.resolve(distDir, "..");
    const entries = parseBuildEntries(
      readFileSync(path.resolve(packageRoot, "tsup.config.ts"), "utf-8"),
    );
    for (const { name } of entries) {
      const entryFile = path.resolve(distDir, `${name}.js`);
      if (!existsSync(entryFile) || hasUseClient(entryFile)) continue;
      const { reached, leaks } = walkServerGraph(entryFile, packageRoot);
      expect(leaks, `dist/${name}.js reaches client source through a directive-less file`).toEqual([]);
      if (name === "legal-document") {
        expect(reached).toContain(path.resolve(distDir, "legal-back-button.js"));
      }
    }
  });

  it("dist/tier-chip.js and dist/tier-label.js carry no \"use client\" and TierChip renders server-side (regression guard: tierLabel imported from a client module is an opaque reference in a Server Component)", { timeout: 60_000 }, () => {
    const distDir = path.dirname(distIndexPath);
    for (const name of ["tier-chip", "tier-label"]) {
      expect(readFileSync(path.resolve(distDir, `${name}.js`), "utf-8")).not.toMatch(
        /["']use client["']/,
      );
    }
    const script = `const m = await import(process.argv[1]);
      const { renderToStaticMarkup } = await import("react-dom/server");
      const { createElement } = await import("react");
      console.log(renderToStaticMarkup(createElement(m.TierChip, { tier: "qkit" })));`;
    const stdout = execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        script,
        pathToFileURL(path.resolve(distDir, "tier-chip.js")).href,
      ],
      {
        encoding: "utf8",
        cwd: path.resolve(distDir, ".."),
        env: {
          NODE_ENV: "test",
          ...(process.env.SystemRoot
            ? { SystemRoot: process.env.SystemRoot }
            : {}),
        },
        timeout: 30_000,
      },
    );
    expect(stdout).toContain(">Pro<");
  });

  it("every sibling module dist/index.d.ts re-exports from actually exists (regression guard: a Linux-only rollup-plugin-dts failure once left dist/index.d.ts pointing at sibling .d.ts files that were never emitted, silently degrading every @merqo/ui import to `any` in consumers - see tsup.config.ts's dts:false comment)", () => {
    const contents = readFileSync(distDtsPath, "utf-8");
    const distDir = path.dirname(distDtsPath);
    const specifiers = [...contents.matchAll(/from ["'](\.[^"']+)["']/g)].map(
      (m) => m[1],
    );
    expect(specifiers.length).toBeGreaterThan(0);
    for (const specifier of specifiers) {
      const resolved = path.resolve(distDir, `${specifier}.d.ts`);
      expect(
        existsSync(resolved),
        `${specifier}.d.ts (from index.d.ts) is missing`,
      ).toBe(true);
    }
  });

  describe("subpath entries", () => {
    const distDir = path.dirname(distIndexPath);
    const entries = ["eslint", "security", "contracts", "testing", "next"];

    it.each(entries)("dist/%s.js exists", (name) => {
      expect(existsSync(path.join(distDir, `${name}.js`))).toBe(true);
    });

    it.each(["security", "contracts", "next"])(
      "dist/%s.js imports no React (it must load in a proxy or API route)",
      (name) => {
        const contents = readFileSync(path.join(distDir, `${name}.js`), "utf-8");
        expect(contents).not.toMatch(/from\s*["']react(-dom)?(\/[^"']*)?["']/);
      },
    );

    it.each([
      ["testing", "checkAdminContract"],
      ["eslint", "merqoAdminAccess"],
    ])("dist/%s.js exports %s and loads in plain Node", (entry, name) => {
      const url = pathToFileURL(path.resolve(distDir, `${entry}.js`)).href;
      const stdout = execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          "const m = await import(process.argv[1]); process.stdout.write(typeof m[process.argv[2]]);",
          url,
          name,
        ],
        { encoding: "utf8", cwd: path.resolve(distDir, ".."), timeout: 30_000 },
      );
      expect(stdout).toBe("function");
    });
  });
});
