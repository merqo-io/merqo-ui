// No directive: Server Components map rows before rendering them.
import { ADMIN_REASON_MAX } from "./admin-manifest";
import type { AuditLogEntry } from "./audit-log-table";

/** An `admin_audit` row, plus the names a kit looked up for its ids. */
export type AdminAuditRow = {
  id: string;
  admin_id: string | null;
  action: string;
  target_id: string | null;
  detail?: unknown;
  created_at: string;
  /** Staff name or email; falls back to `admin_id`. */
  actor?: string | null;
  /** The vendor's name; falls back to `target_id`. */
  target?: string | null;
};

const OUTCOMES = ["started", "completed", "failed"] as const;

// `detail` is a jsonb column any writer may have filled, so only strings are
// read and nothing else from it reaches the page.
function field(detail: unknown, key: string): string | null {
  if (typeof detail !== "object" || detail === null || !Object.hasOwn(detail, key)) return null;
  const value = (detail as Record<string, unknown>)[key];
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

export function adminAuditEntry(row: AdminAuditRow): AuditLogEntry {
  const outcome = field(row.detail, "outcome");
  return {
    id: row.id,
    actor: row.actor || row.admin_id || "Unknown",
    action: row.action,
    target: row.target || row.target_id,
    reason: field(row.detail, "reason")?.slice(0, ADMIN_REASON_MAX) ?? null,
    outcome: OUTCOMES.find((known) => known === outcome) ?? null,
    createdAt: row.created_at,
  };
}
