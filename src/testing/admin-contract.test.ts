import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { adminTabs, defineAdmin, type AdminManifest } from "../admin-manifest";
import { checkAdminContract } from "./index";

const manifest = defineAdmin({
  kit: "loopkit",
  sections: [{ id: "messages", label: "Messages", href: "/admin/messages" }],
  capabilities: {
    "loopkit.message.resolve": { label: "Resolve message", risk: "low" },
  },
});

const FULL = [
  "page.tsx",
  "layout.tsx",
  "vendors/page.tsx",
  "vendors/[id]/page.tsx",
  "messages/page.tsx",
  "activity/page.tsx",
];

const roots: string[] = [];

function adminDir(files: string[]): string {
  const root = mkdtempSync(join(tmpdir(), "admin-contract-"));
  roots.push(root);
  for (const file of files) {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, "");
  }
  return root;
}

const without = (file: string) => FULL.filter((entry) => entry !== file);

const check = (files: string[], overrides: Partial<AdminManifest> = {}) =>
  checkAdminContract({
    manifest: { ...manifest, ...overrides },
    adminDir: adminDir(files),
  });

afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

describe("checkAdminContract", () => {
  it("passes a complete admin app", () => {
    expect(check(FULL)).toEqual([]);
  });

  it("finds pages through route groups and every page extension", () => {
    expect(
      check([
        "(ops)/page.jsx",
        "(ops)/vendors/(list)/page.ts",
        "vendors/(detail)/[email]/page.js",
        "(ops)/messages/page.tsx",
        "activity/(x)/(y)/page.tsx",
      ]),
    ).toEqual([]);
  });

  it.each([
    ["page.tsx", 'tab "Overview" (/admin) has no page file'],
    ["vendors/page.tsx", 'tab "Vendors" (/admin/vendors) has no page file'],
    ["messages/page.tsx", 'tab "Messages" (/admin/messages) has no page file'],
    ["activity/page.tsx", 'tab "Activity" (/admin/activity) has no page file'],
    [
      "vendors/[id]/page.tsx",
      "no vendor detail page: add vendors/[id]/page.tsx",
    ],
  ])("reports a missing %s", (file, problem) => {
    expect(check(without(file))).toEqual([problem]);
  });

  it.each([
    "vendors/[...slug]/page.tsx",
    "vendors/new/page.tsx",
    "vendors/[id]/edit/page.tsx",
  ])("does not take %s for the vendor detail page", (file) => {
    expect(check([...without("vendors/[id]/page.tsx"), file])).toEqual([
      "no vendor detail page: add vendors/[id]/page.tsx",
    ]);
  });

  it("does not count pages in private folders or parallel route slots", () => {
    expect(
      check([
        ...without("messages/page.tsx"),
        "messages/_draft/page.tsx",
        "@modal/x/page.tsx",
      ]),
    ).toEqual(['tab "Messages" (/admin/messages) has no page file']);
  });

  it("reports each top-level page folder that no tab declares", () => {
    const files = [
      ...FULL,
      "health/page.tsx",
      "(ops)/booths/[id]/page.tsx",
      "export/route.ts",
    ];
    expect(check(files)).toEqual([
      '"booths" has a page but no tab declares it: add a section or list it in allowUndeclared',
      '"health" has a page but no tab declares it: add a section or list it in allowUndeclared',
    ]);
    expect(
      checkAdminContract({
        manifest,
        adminDir: adminDir(files),
        allowUndeclared: ["health", "/admin/booths"],
      }),
    ).toEqual([]);
  });

  it.each([
    ["", 'capability "loopkit.message.resolve" has no label'],
    ["  ", 'capability "loopkit.message.resolve" has no label'],
    [undefined, 'capability "loopkit.message.resolve" has no label'],
  ])("reports the capability label %j", (label, problem) => {
    const capabilities = {
      "loopkit.message.resolve": {
        label: label as string,
        risk: "low" as const,
      },
    };
    expect(check(FULL, { capabilities })).toEqual([problem]);
  });

  it("applies the manifest rules to an object that skipped defineAdmin", () => {
    const problems = check(FULL, {
      sections: [
        ...manifest.sections,
        { id: "activity", label: "Log", href: "/admin/messages" },
      ],
      capabilities: {
        "qkit.booth.close": { label: "Close", risk: "low" },
        "loopkit.message.resolve": {
          label: "Resolve",
          risk: "extreme" as never,
        },
      },
    });
    expect(problems).toEqual([
      expect.stringContaining('section "activity" reuses a required section'),
      expect.stringContaining('capability "qkit.booth.close" must be named'),
      expect.stringContaining('unknown risk "extreme"'),
    ]);
  });

  it("reports a manifest that is not shaped like one, without throwing", () => {
    expect(
      checkAdminContract({
        manifest: {} as AdminManifest,
        adminDir: adminDir(FULL),
      }),
    ).toEqual([expect.stringContaining("manifest is incomplete")]);
  });

  it.each(["missing", "page.tsx"])(
    "reports an admin folder that is %s",
    (name) => {
      const path = join(adminDir(FULL), name);
      expect(checkAdminContract({ manifest, adminDir: path })).toEqual([
        `admin folder not found: ${path}`,
      ]);
    },
  );

  describe("tabs", () => {
    const run = (tabs: AdminManifest["sections"]) =>
      checkAdminContract({ manifest, adminDir: adminDir(FULL), tabs });
    const problem =
      "tabs differ from adminTabs(manifest): expected overview (/admin), vendors (/admin/vendors), messages (/admin/messages), activity (/admin/activity)";

    it("passes what adminTabs returns", () => {
      expect(run(adminTabs(manifest))).toEqual([]);
    });

    const [overview, vendors, messages, activity] = adminTabs(manifest);
    it.each([
      ["reordered", [vendors, overview, messages, activity]],
      ["short", [overview, vendors, activity]],
      ["renamed", [overview, vendors, { ...messages, id: "inbox" }, activity]],
      [
        "repointed",
        [overview, vendors, { ...messages, href: "/admin/inbox" }, activity],
      ],
    ])("reports a %s list", (_name, tabs) => {
      expect(run(tabs)).toEqual([expect.stringContaining(problem)]);
    });
  });
});
