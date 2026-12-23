import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  adminManifestProblems,
  adminTabs,
  type AdminManifest,
  type AdminSection,
} from "../admin-manifest";

export type AdminContractOptions = {
  manifest: AdminManifest;
  /** The kit's admin app folder, usually `src/app/admin`. */
  adminDir: string;
  /**
   * Top-level folders under admin that have pages but no tab on purpose, such
   * as a legacy redirect: `"health"` or `"/admin/health"`.
   */
  allowUndeclared?: readonly string[];
  /** What the kit passes to `AdminShell`, to hold it to `adminTabs(manifest)`. */
  tabs?: readonly AdminSection[];
};

const PAGE_FILE = /^page\.[jt]sx?$/;
// `(name)` is a route group; `(.)name` and the like intercept another route.
const ROUTE_GROUP = /^\([^.)][^)]*\)$/;
// A private folder is not routed, and a slot adds no URL of its own.
const UNROUTED = /^(?:[_@]|\(\.)/;
const ONE_DYNAMIC_SEGMENT = /^\[[^.[\]]+\]$/;

/** The URL segments below admin of every page, one entry per page. */
function pageRoutes(dir: string, segments: string[] = []): string[][] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory())
      return PAGE_FILE.test(entry.name) ? [segments] : [];
    if (UNROUTED.test(entry.name)) return [];
    const next = ROUTE_GROUP.test(entry.name)
      ? segments
      : [...segments, entry.name];
    return pageRoutes(join(dir, entry.name), next);
  });
}

function isFolder(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
}

function belowAdmin(href: string): string {
  const [path] = href.split(/[?#]/);
  const segments = path.split("/").filter(Boolean);
  return (segments[0] === "admin" ? segments.slice(1) : segments).join("/");
}

function pageProblems(
  routes: string[][],
  tabs: AdminSection[],
  allowUndeclared: readonly string[],
): string[] {
  const paths = new Set(routes.map((segments) => segments.join("/")));
  const missing = tabs
    .filter((tab) => !paths.has(belowAdmin(tab.href)))
    .map((tab) => `tab "${tab.label}" (${tab.href}) has no page file`);
  const hasDetail = routes.some(
    (route) =>
      route.length === 2 &&
      route[0] === "vendors" &&
      ONE_DYNAMIC_SEGMENT.test(route[1]),
  );
  if (!hasDetail)
    missing.push("no vendor detail page: add vendors/[id]/page.tsx");

  const declared = new Set(
    [...tabs.map((tab) => tab.href), ...allowUndeclared].map(
      (href) => belowAdmin(href).split("/")[0],
    ),
  );
  const folders = routes.flatMap((route) => route.slice(0, 1));
  const undeclared = [...new Set(folders)]
    .filter((folder) => !declared.has(folder))
    .sort()
    .map(
      (folder) =>
        `"${folder}" has a page but no tab declares it: add a section or list it in allowUndeclared`,
    );
  return [...missing, ...undeclared];
}

function labelProblems(manifest: AdminManifest): string[] {
  return Object.entries(manifest.capabilities)
    .filter(([, capability]) => !String(capability?.label ?? "").trim())
    .map(([name]) => `capability "${name}" has no label`);
}

function tabProblems(
  given: readonly AdminSection[],
  expected: AdminSection[],
): string[] {
  const describe = (tabs: readonly AdminSection[]) =>
    tabs.map((tab) => `${tab.id} (${tab.href})`).join(", ");
  if (describe(given) === describe(expected)) return [];
  return [
    `tabs differ from adminTabs(manifest): expected ${describe(expected)}; got ${describe(given)}`,
  ];
}

/**
 * Holds a kit's admin app to the portal standard. Returns one string per
 * problem, so a kit's test is `expect(checkAdminContract(...)).toEqual([])`.
 * It reads only file names: access checks are the lint rule's job.
 */
export function checkAdminContract({
  manifest,
  adminDir,
  allowUndeclared = [],
  tabs,
}: AdminContractOptions): string[] {
  if (!isFolder(adminDir)) return [`admin folder not found: ${adminDir}`];
  if (
    !Array.isArray(manifest?.sections) ||
    typeof manifest.capabilities !== "object"
  ) {
    return ["manifest is incomplete: pass the object made by defineAdmin"];
  }
  const expected = adminTabs(manifest);
  return [
    ...adminManifestProblems(manifest),
    ...labelProblems(manifest),
    ...pageProblems(pageRoutes(adminDir), expected, allowUndeclared),
    ...(tabs ? tabProblems(tabs, expected) : []),
  ];
}
