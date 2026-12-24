// The state of the staff list pages lives in the URL, so it can be shared,
// survives a refresh and can be passed to a database query. Everything read
// from a URL is untrusted. No directive: Server Components call these.

import { adminCapabilityLabel, type AdminCapability } from "./admin-manifest";
import type { VendorActivityStatus } from "./contracts/vendor-activity";
import type { StatusBadgeConfig } from "./status-badge";

/** The words every kit uses for a vendor's status. */
export const ADMIN_VENDOR_STATUSES: Readonly<Record<VendorActivityStatus, StatusBadgeConfig>> = {
  attention: { label: "Needs attention", className: "border-destructive/40 bg-destructive/10 text-destructive" },
  stuck: { label: "Stuck", className: "border-warning/40 bg-warning/12 text-foreground" },
  quiet: { label: "Quiet", className: "border-border bg-muted text-muted-foreground" },
  new: { label: "New", className: "border-primary/40 bg-primary/10 text-foreground" },
  healthy: { label: "Healthy", className: "border-success/40 bg-success/12 text-foreground" },
  expiring: { label: "Expiring", className: "border-warning/40 bg-warning/12 text-foreground" },
};

/** The statuses offered as filters unless a kit passes its own list. */
export const ADMIN_VENDOR_FILTER_STATUSES: readonly VendorActivityStatus[] = [
  "attention",
  "stuck",
  "quiet",
  "new",
  "healthy",
];

export const ADMIN_PAGE_SIZE = 25;
export const ADMIN_QUERY_MAX = 100;
const PAGE_MAX = 100_000;
// The longest email address, the longest thing a kit keys a vendor by.
const VENDOR_MAX = 254;
/**
 * The `vendor` a state and its URL hold when one was asked for but the value
 * cannot be used. It is truthy, so `if (state.vendor)` still narrows the query,
 * and no id or email looks like it. A kit returns no rows for it.
 */
export const ADMIN_UNRECOGNISED_VENDOR = "!unrecognised";
const RESERVED = ["q", "status", "page"];

export type AdminSearchParams = Record<string, string | string[] | undefined>;

/** A kit's own vendor-list filter, rendered as one row of links. */
export type AdminListFilter = {
  /** The URL parameter. Not `q`, `status` or `page`. */
  name: string;
  label: string;
  options: readonly { value: string; label: string }[];
};

export type AdminVendorListState = {
  q: string;
  status: VendorActivityStatus | null;
  page: number;
  /** Kit filters that are set, by name. */
  filters: Readonly<Record<string, string>>;
};

/**
 * An action the log holds that the manifest does not declare: one old rows use,
 * or a live action on a vendor, device or the system that is not a staff button.
 */
export type AdminLegacyAction = { name: string; label: string };

/** Every action the log can be filtered by. A manifest capability wins a shared name. */
export function adminActivityActions(
  manifest: { capabilities: Record<string, AdminCapability> },
  legacyActions: readonly AdminLegacyAction[] = [],
): AdminLegacyAction[] {
  const labels = new Map<string, string>();
  for (const [name, { label }] of Object.entries(manifest.capabilities)) labels.set(name, label);
  for (const { name, label } of legacyActions) if (!labels.has(name)) labels.set(name, label);
  return Array.from(labels, ([name, label]) => ({ name, label }));
}

export function adminActionLabel(
  manifest: { capabilities: Record<string, AdminCapability> },
  legacyActions: readonly AdminLegacyAction[],
  name: string,
): string {
  const known = adminActivityActions(manifest, legacyActions).find((action) => action.name === name);
  return known ? known.label : adminCapabilityLabel(manifest, name);
}

export type AdminActivityState = {
  action: string | null;
  /** Singapore calendar days, "YYYY-MM-DD". */
  from: string | null;
  to: string | null;
  page: number;
  /**
   * Whose activity to show. Unset means everyone's. Return no rows for a value
   * that matches no vendor, `ADMIN_UNRECOGNISED_VENDOR` included.
   */
  vendor?: string | null;
};

function read(params: AdminSearchParams, key: string): string {
  if (!Object.hasOwn(params, key)) return "";
  const value: unknown = params[key];
  const first: unknown = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" ? first : "";
}

function readPage(params: AdminSearchParams): number {
  const text = read(params, "page");
  if (!/^\d+$/.test(text)) return 1;
  return Math.min(Math.max(1, Number(text)), PAGE_MAX);
}

function readQuery(params: AdminSearchParams): string {
  // Control characters and lone surrogates make a database reject the query.
  const clean = read(params, "q").replace(/[\p{Cc}\p{Cs}]+/gu, " ").trim();
  return Array.from(clean).slice(0, ADMIN_QUERY_MAX).join("").trim();
}

// Dropping an unusable value would widen one vendor's log to everyone's.
function readVendor(params: AdminSearchParams): string | undefined {
  const value = read(params, "vendor").trim();
  if (!value) return undefined;
  const unusable = Array.from(value).length > VENDOR_MAX || /[\p{Cc}\p{Cs}]/u.test(value);
  return unusable ? ADMIN_UNRECOGNISED_VENDOR : value;
}

export function parseAdminVendorListParams(
  params: AdminSearchParams,
  options: {
    statuses?: readonly VendorActivityStatus[];
    filters?: readonly AdminListFilter[];
  } = {},
): AdminVendorListState {
  const statuses = options.statuses ?? ADMIN_VENDOR_FILTER_STATUSES;
  const filters: Record<string, string> = {};
  for (const filter of options.filters ?? []) {
    if (RESERVED.includes(filter.name)) {
      throw new Error(`parseAdminVendorListParams: "${filter.name}" is a reserved parameter`);
    }
    const value = read(params, filter.name);
    if (filter.options.some((option) => option.value === value)) filters[filter.name] = value;
  }
  const status = read(params, "status");
  return {
    q: readQuery(params),
    status: statuses.find((known) => known === status) ?? null,
    page: readPage(params),
    filters,
  };
}

function href(path: string, entries: [string, string | null][], page: number): string {
  const search = new URLSearchParams();
  for (const [key, value] of entries) if (value) search.set(key, value);
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

/** The URL for `state` with `change` applied. Any change without a `page` returns to page 1. */
export function adminVendorListHref(
  path: string,
  state: AdminVendorListState,
  change?: Partial<AdminVendorListState>,
): string {
  const next = { ...state, ...change };
  const page = change ? (change.page ?? 1) : state.page;
  return href(path, [["q", next.q], ["status", next.status], ...Object.entries(next.filters)], page);
}

// Years outside this window are typing mistakes, and the far ends overflow the
// ISO format once a day is added.
function readDay(params: AdminSearchParams, key: string): string | null {
  const text = read(params, key);
  if (!/^2\d{3}-\d{2}-\d{2}$/.test(text)) return null;
  const date = new Date(`${text}T00:00:00Z`);
  // Date rolls 30 February over into March; only a real day round-trips.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) ? text : null;
}

export function parseAdminActivityParams(
  params: AdminSearchParams,
  manifest: { capabilities: Record<string, AdminCapability> },
  options: {
    legacyActions?: readonly AdminLegacyAction[];
    /** Read `?vendor=`. Only for a kit whose query narrows by `state.vendor`. */
    vendorFilter?: boolean;
  } = {},
): AdminActivityState {
  const action = read(params, "action");
  let from = readDay(params, "from");
  let to = readDay(params, "to");
  if (from && to && from > to) [from, to] = [to, from];
  const vendor = options.vendorFilter ? readVendor(params) : undefined;
  return {
    action: adminActivityActions(manifest, options.legacyActions).some((a) => a.name === action)
      ? action
      : null,
    from,
    to,
    page: readPage(params),
    ...(vendor !== undefined && { vendor }),
  };
}

/**
 * The state's vendor, or `null` without one. A blank value built by hand would
 * reparse as no filter, so it stands for an unrecognised vendor.
 */
export function adminActivityVendor({ vendor }: Pick<AdminActivityState, "vendor">): string | null {
  if (typeof vendor !== "string") return null;
  return vendor.trim() ? vendor : ADMIN_UNRECOGNISED_VENDOR;
}

/** The URL for `state` with `change` applied. Any change without a `page` returns to page 1. */
export function adminActivityHref(
  path: string,
  state: AdminActivityState,
  change?: Partial<AdminActivityState>,
): string {
  const next = { ...state, ...change };
  const page = change ? (change.page ?? 1) : state.page;
  return href(
    path,
    [["action", next.action], ["from", next.from], ["to", next.to], ["vendor", adminActivityVendor(next)]],
    page,
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The chosen Singapore days as instants: `created_at >= fromInclusive` and `< toExclusive`. */
export function adminActivityRange(state: Pick<AdminActivityState, "from" | "to">): {
  fromInclusive: string | null;
  toExclusive: string | null;
} {
  // Singapore has no daylight saving, so a fixed offset and 24 hour days hold.
  const start = (day: string) => Date.parse(`${day}T00:00:00+08:00`);
  return {
    fromInclusive: state.from ? new Date(start(state.from)).toISOString() : null,
    toExclusive: state.to ? new Date(start(state.to) + DAY_MS).toISOString() : null,
  };
}

/** For a list already in memory: the `result` a template takes for one page. */
export function sliceAdminPage<T>(
  rows: readonly T[],
  page: number,
  pageSize: number = ADMIN_PAGE_SIZE,
): { rows: T[]; total: number } {
  return { rows: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length };
}
