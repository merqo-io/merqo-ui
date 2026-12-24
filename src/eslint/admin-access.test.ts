import { describe, expect, it } from "vitest";
import { ESLint, type Linter } from "eslint";
import tseslint from "typescript-eslint";
import {
  merqoAdminAccess,
  merqoNoLocalCopies,
  type MerqoAdminAccessOptions,
} from "./index";

const PAGE = "src/app/admin/page.tsx";
const ROUTE = "src/app/admin/export/route.ts";
const ACTIONS = "src/app/admin/actions.ts";

function makeLint(options?: MerqoAdminAccessOptions) {
  const eslint = new ESLint({
    cwd: process.cwd(),
    overrideConfigFile: true,
    overrideConfig: [
      tseslint.configs.base as Linter.Config,
      ...merqoNoLocalCopies(),
      ...merqoAdminAccess(options),
    ],
  });
  return async (code: string, filePath = PAGE) => {
    const [result] = await eslint.lintText(`${code}\n`, { filePath });
    expect(result.messages.filter((m) => m.fatal)).toEqual([]);
    return result.messages.filter(
      (m) => m.ruleId === "merqo-admin/access-check",
    );
  };
}

const lint = makeLint({ runners: ["runAdminAction"] });

const page = (body: string) =>
  `export default async function Page({ params, searchParams }) {\n${body}\n}`;
const action = (body: string) =>
  `"use server";\nexport async function act(id, formData) {\n${body}\n}`;

describe("merqoAdminAccess", () => {
  it.each([
    ["a bare check", "await requireAdmin();\n await db.read();"],
    ["an assigned check", "const user = await requireAdmin();"],
    ["a destructured check", "const { user } = await requireAdmin();"],
    [
      "a check after plain statements",
      'const label = "x";\n type A = string;\n const load = () => db.read();\n await requireAdmin();',
    ],
    [
      "parsing its own arguments first",
      'const { id } = await params;\n const n = Number(params.id), t = decodeURIComponent(String(searchParams.get("q")));\n await requireAdmin();',
    ],
    ["a check used in place", "const id = (await requireAdmin()).user.id;"],
    ["a returned check", "return await requireAdmin();"],
    [
      "awaiting params first",
      "const { id } = await params;\n await requireAdmin();",
    ],
    [
      "awaiting searchParams first",
      "const query = await searchParams;\n await requireAdmin();",
    ],
    [
      "awaiting both together first",
      "const [{ id }, query] = await Promise.all([params, searchParams]);\n await requireAdmin();",
    ],
    ["a second declarator", "const a = 1, user = await requireAdmin();"],
    [
      "an early return of nothing",
      "if (!ok) return null;\n await requireAdmin();",
    ],
  ])("passes a page with %s", async (_name, body) => {
    expect(await lint(page(body))).toEqual([]);
  });

  it.each([
    ["no check", "return <div />;"],
    ["an un-awaited check", "requireAdmin();\n await db.read();"],
    ["a check that is not awaited", "const user = requireAdmin();"],
    [
      "an earlier read",
      "const rows = await db.read();\n await requireAdmin();",
    ],
    ["a check inside an if", "if (ok) {\n await requireAdmin();\n }"],
    ["a check inside try", "try {\n await requireAdmin();\n } catch {}"],
    [
      "a check in a closure",
      "const load = async () => { await requireAdmin(); };\n await load();",
    ],
    [
      "a check behind a condition",
      "const u = ok ? await requireAdmin() : null;",
    ],
    ["a check behind &&", "const u = ok && (await requireAdmin());"],
    [
      "a check in Promise.all",
      "const [u, rows] = await Promise.all([requireAdmin(), db.read()]);",
    ],
    [
      "a check after a parallel read",
      "await Promise.all([params, db.read()]);\n await requireAdmin();",
    ],
    [
      "a check after a loop read",
      "for (const x of xs) { await db.read(x); }\n await requireAdmin();",
    ],
    [
      "a check after for await",
      "for await (const x of xs) {}\n await requireAdmin();",
    ],
    [
      "a check after a then chain",
      "db.read().then(save);\n await requireAdmin();",
    ],
    [
      "a check after a returned read",
      "if (ok) return db.read();\n await requireAdmin();",
    ],
    [
      "a check after returned markup",
      "if (ok) return <Table />;\n await requireAdmin();",
    ],
    [
      "a check whose argument reads first",
      "await requireAdmin(await db.read());",
    ],
    [
      "a check after an earlier declarator",
      "const a = await db.read(), u = await requireAdmin();",
    ],
    ["another object's check", "await auth.requireAdmin();"],
    ["another name", "await requireUser();"],
    [
      "a read of a called param",
      "await params.load();\n await requireAdmin();",
    ],
  ])("flags a page with %s", async (_name, body) => {
    const messages = await lint(page(body));
    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain("await requireAdmin()");
    expect(messages[0].severity).toBe(2);
  });

  it.each([
    'export default function Page() { redirect("/admin"); }',
    'export default function Page() { return redirect("/admin"); }',
    "export default async function Page() { notFound(); }",
    'const Page = () => permanentRedirect("/admin");\nexport default Page;',
  ])("passes a page that only navigates: %s", async (code) => {
    expect(await lint(code)).toEqual([]);
  });

  it.each([
    "export default async function Page() { redirect(await db.target()); }",
    'export default function Page() { log(); redirect("/admin"); }',
  ])("flags a page that does more than navigate: %s", async (code) => {
    expect(await lint(code)).toHaveLength(1);
  });

  it.each([
    "export default async function () { await requireAdmin(); }",
    "export default async () => { await requireAdmin(); };",
    "async function Page() { await requireAdmin(); }\nexport default Page;",
    "const Page = async () => { await requireAdmin(); };\nexport default Page;",
    "const Page = async function () { await requireAdmin(); };\nconst Alias = Page;\nexport default Alias;",
    "async function Page() { await requireAdmin(); }\nexport { Page as default };",
    "export default (async () => { await requireAdmin(); }) satisfies Component;",
    'export const metadata = { title: "Admin" };\nexport default async function Page() { await requireAdmin(); }',
  ])("resolves the default export: %s", async (code) => {
    expect(await lint(code)).toEqual([]);
  });

  it.each([
    "export default async () => db.read();",
    "async function Page() {}\nexport default Page;",
    "async function Page() {}\nexport { Page as default };",
  ])("flags an unchecked default export: %s", async (code) => {
    expect(await lint(code)).toHaveLength(1);
  });

  it.each([
    'export { default } from "./view";',
    'export { View as default } from "./view";',
    'export * from "./view";',
    'import View from "./view";\nexport default View;',
    'import { View } from "./view";\nexport { View as default };',
    "export default withAdmin(async () => { await requireAdmin(); });",
    "const Page = memo(View);\nexport default Page;",
    "let Page = async () => { await requireAdmin(); };\nPage = View;\nexport default Page;",
    "const A = B;\nconst B = A;\nexport default A;",
    "export default class Page {}",
    "export default unknownName;",
  ])("fails closed on what it cannot resolve: %s", async (code) => {
    const messages = await lint(code);
    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain("cannot be verified");
  });

  it("checks generateMetadata and layouts", async () => {
    const code =
      "export async function generateMetadata() { return db.title(); }\nexport default async function L() { await requireAdmin(); }";
    const messages = await lint(code, "app/admin/layout.tsx");
    expect(messages).toHaveLength(1);
    expect(messages[0].message).toContain("generateMetadata");
    expect(
      await lint(
        "export const generateMetadata = async () => { await requireAdmin(); };",
      ),
    ).toEqual([]);
  });

  it("leaves helpers that are not exported alone", async () => {
    const code =
      "async function load() { return db.read(); }\nexport default async function P() { await requireAdmin(); await load(); }";
    expect(await lint(code)).toEqual([]);
  });

  it.each(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])(
    "checks the %s route handler",
    async (method) => {
      expect(
        await lint(
          `export async function ${method}() { return db.read(); }`,
          ROUTE,
        ),
      ).toHaveLength(1);
      expect(
        await lint(
          `export async function ${method}() { await requireAdmin(); }`,
          ROUTE,
        ),
      ).toEqual([]);
    },
  );

  it.each([
    'export { GET } from "./handler";',
    'export * from "./handler";',
    "export const GET = withAuth(handler);",
    "export const { GET, POST } = handlers;",
    'import { handler } from "./handler";\nexport { handler as POST };',
  ])("fails closed on a route export: %s", async (code) => {
    expect((await lint(code, ROUTE)).length).toBeGreaterThan(0);
  });

  it("allows a route to read its own request before the check", async () => {
    const code = (body: string) =>
      `export async function POST(request, ctx) { ${body} await requireAdmin(); }`;
    expect(
      await lint(
        code("const data = await request.json(); const p = await ctx.params;"),
        ROUTE,
      ),
    ).toEqual([]);
    expect(await lint(code("await other.json();"), ROUTE)).toHaveLength(1);
  });

  it.each([
    ["a check", "await requireAdmin();\n await db.write(id);"],
    [
      "an awaited runner",
      'const result = await runAdminAction("k.a.b", { targetId: id }, async () => db.write(id));',
    ],
    [
      "a returned runner",
      'return runAdminAction("k.a.b", { targetId: id }, async () => { await db.write(id); });',
    ],
    [
      "validation before the runner",
      'if (!id) return { success: false };\n return await runAdminAction("k.a.b", { targetId: id }, save);',
    ],
    [
      "form reading before the runner",
      'const name = formData.get("name");\n return runAdminAction("k.a.b", { targetId: id, detail: { name } }, save);',
    ],
  ])("passes an action with %s", async (_name, body) => {
    expect(await lint(action(body), ACTIONS)).toEqual([]);
  });

  it.each([
    ["no check", "await db.write(id);"],
    [
      "a read before the runner",
      'const row = await db.read(id);\n return runAdminAction("k.a.b", { targetId: row.id }, save);',
    ],
    [
      "a read in the runner's arguments",
      'return runAdminAction("k.a.b", { targetId: (await db.read(id)).id }, save);',
    ],
    [
      "a runner that is not awaited",
      'runAdminAction("k.a.b", { targetId: id }, save);',
    ],
    [
      "a conditional runner",
      'if (id) { return runAdminAction("k.a.b", { targetId: id }, save); }\n await db.write();',
    ],
    ["an unknown runner", 'return runOther("k.a.b", { targetId: id }, save);'],
  ])("flags an action with %s", async (_name, body) => {
    expect(await lint(action(body), ACTIONS)).toHaveLength(1);
  });

  it("covers every export of a use server module", async () => {
    const code = [
      '"use server";',
      "export type A = string;",
      'export type { B } from "./types";',
      'export const LIMIT = "5";',
      "export const one = async () => { await db.write(); };",
      "async function two() {}",
      "export { two, two as three };",
      "export default async function () {}",
    ].join("\n");
    expect(await lint(code, ACTIONS)).toHaveLength(3);
  });

  it.each([
    '"use server";\nexport { act } from "./other";',
    '"use server";\nexport * from "./other";',
    '"use server";\nexport const act = withAdmin(async () => {});',
    '"use server";\nimport { act } from "./other";\nexport { act };',
  ])("fails closed on a use server export: %s", async (code) => {
    expect(await lint(code, ACTIONS)).toHaveLength(1);
  });

  it("checks inline use server functions in any admin file", async () => {
    const code = (body: string) =>
      `export function Form() {\n const save = async () => {\n "use server";\n ${body}\n };\n return <form action={save} />;\n}`;
    const file = "src/app/admin/form.tsx";
    expect(await lint(code("await db.write();"), file)).toHaveLength(1);
    expect(await lint(code("await requireAdmin();"), file)).toEqual([]);
  });

  it("reports an exported inline use server function once", async () => {
    const code = '"use server";\nexport async function act() { "use server"; }';
    expect(await lint(code, ACTIONS)).toHaveLength(1);
  });

  it.each([
    "app/admin/page.tsx",
    "src/app/admin/vendors/[id]/page.tsx",
    "src/app/(ops)/admin/page.jsx",
    "apps/web/src/app/[locale]/(x)/admin/(y)/page.js",
    "src\\app\\admin\\page.tsx",
  ])("covers %s", async (filePath) => {
    expect(
      await lint("export default async function P() {}", filePath),
    ).toHaveLength(1);
  });

  it.each([
    "src/app/page.tsx",
    "src/app/administration/page.tsx",
    "src/components/admin/page.tsx",
    "src/app/admin/page.test.tsx",
    "src/app/admin/route.spec.ts",
    "src/app/admin/__tests__/page.tsx",
    "src/app/admin/loading.tsx",
  ])("ignores %s", async (filePath) => {
    expect(
      await lint("export default async function P() {}", filePath),
    ).toEqual([]);
  });

  it("takes the kit's own check names and severity", async () => {
    const custom = makeLint({
      accessChecks: ["requireMerqoTeam"],
      severity: "warn",
    });
    expect(await custom(page("await requireMerqoTeam();"))).toEqual([]);
    const [message] = await custom(page("await requireAdmin();"));
    expect(message.severity).toBe(1);
    expect(message.message).toContain("await requireMerqoTeam()");
  });

  it("accepts no runner unless the kit names one", async () => {
    const plain = makeLint();
    expect(
      await plain(action("return runAdminAction(id);"), ACTIONS),
    ).toHaveLength(1);
  });
});

describe("merqoAdminAccess before the check", () => {
  it.each([
    "deleteVendor(id);\n await requireAdmin();",
    "void db.delete(id);\n await requireAdmin();",
    "const p = purge(id);\n await requireAdmin();\n return p;",
    "const p = Promise.all([purge(id)]);\n await requireAdmin();",
    "const p = new Purge(id);\n await requireAdmin();",
    "const p = sql`delete from vendors`;\n await requireAdmin();",
    'const p = import("./purge");\n await requireAdmin();',
    "if (purge(id)) {}\n await requireAdmin();",
    "const n = Number(purge(id));\n await requireAdmin();",
    "const n = formData.delete(id);\n await requireAdmin();",
    "const n = formData.get(purge());\n await requireAdmin();",
    "const n = db.get(id);\n await requireAdmin();",
    "await params[purge()];\n await requireAdmin();",
    "await requireAdmin(createClient());",
    'return runAdminAction("k.a.b", { targetId: purge(id) }, save);',
  ])("flags an action that runs %s", async (body) => {
    expect(await lint(action(body), ACTIONS)).toHaveLength(1);
  });

  it("flags a page that starts a load before the check", async () => {
    expect(
      await lint(page("const p = load();\n await requireAdmin();")),
    ).toHaveLength(1);
  });

  it.each([
    "id = await purge()",
    "x = purge()",
    "{ x = purge() }",
    "[x = purge()]",
    "{ [purge()]: x }",
    "x = await requireAdmin()",
  ])("scans the parameter pattern %s", async (params) => {
    const code = `"use server";\nexport async function act(${params}) { await requireAdmin(); }`;
    expect(await lint(code, ACTIONS)).toHaveLength(1);
  });

  it("allows a parameter default that only parses another argument", async () => {
    const code =
      '"use server";\nexport async function act(id, n = Number(id), fn = () => purge()) { await requireAdmin(); }';
    expect(await lint(code, ACTIONS)).toEqual([]);
  });

  it.each([
    "a ??= await requireAdmin();",
    "a ||= await requireAdmin();",
    "a &&= await requireAdmin();",
    "const { a = await requireAdmin() } = {};",
    "const [a = await requireAdmin()] = [];",
    "maybe?.(await requireAdmin());",
    "maybe?.run(await requireAdmin());",
    "const x = maybe?.[await requireAdmin()];",
  ])("does not count a check that may not run: %s", async (body) => {
    expect(await lint(page(body))).toHaveLength(1);
  });

  it("counts a check that fills a pattern with a default", async () => {
    expect(await lint(page("const { a = 1 } = await requireAdmin();"))).toEqual(
      [],
    );
  });

  it.each([
    "export default function Page() { redirect(purge()); }",
    "export default function Page() { return redirect(`/admin/${purge()}`); }",
    'export default function Page({ x = purge() }) { redirect("/admin"); }',
  ])("flags navigation that runs something: %s", async (code) => {
    expect(await lint(code)).toHaveLength(1);
  });

  it("checks generateViewport", async () => {
    const code = (body: string) =>
      `export async function generateViewport() { ${body} }\nexport default async function P() { await requireAdmin(); }`;
    expect(await lint(code("return db.theme();"))).toHaveLength(1);
    expect(await lint(code("await requireAdmin();"))).toEqual([]);
  });
});

describe("merqoAdminAccess optional calls", () => {
  it.each([
    ["an optional check", "await requireAdmin?.();\n await db.read();"],
    ["an assigned optional check", "const user = await requireAdmin?.();"],
    ["a returned optional check", "return await requireAdmin?.();"],
    ["a wrapped optional check", "await (requireAdmin?.() as Promise<void>);"],
    ["an awaited optional runner", "await runAdminAction?.(params);"],
    ["a returned optional runner", "return runAdminAction?.(params);"],
  ])("reports a page with %s", async (_name, body) => {
    expect(await lint(page(body))).toHaveLength(1);
  });

  it("reports an optional runner as a concise body", async () => {
    const code = '"use server";\nexport const act = async (id) => runAdminAction?.(id);';
    expect(await lint(code, ACTIONS)).toHaveLength(1);
  });

  it("says that a call counts as much as an await", async () => {
    const [problem] = await lint(page("load();\n await requireAdmin();"));
    expect(problem.message).toContain("before anything else is awaited or called");
  });
});
