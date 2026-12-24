import {
  ADMIN_REASON_MAX,
  ADMIN_RISK_POLICY,
  type AdminCapability,
  type AdminManifest,
} from "../admin-manifest";
import type { ActionResult } from "../kit-api/action-result";
import { isRedirectError } from "../redirect-error";
import {
  failureCode,
  failureMessage,
  recordAudit,
  recordAuditStrict,
  type AuditClientSource,
} from "./audit";

export type AdminActionInput = {
  targetId: string | null;
  /** Required for high and severe capabilities. */
  reason?: string;
  /** Extra audit context. `reason`, `outcome` and `correlationId` are dropped. */
  detail?: Record<string, unknown>;
};

export type AdminActionContext = {
  actorId: string;
  /** Cleaned, trimmed and cut to `ADMIN_REASON_MAX`; null when none was given. */
  reason: string | null;
};

export type AdminActionOptions<
  K extends string,
  C extends Record<string, AdminCapability>,
> = {
  manifest: AdminManifest<K, C>;
  /** Resolves to the acting user's id; may redirect or call notFound. */
  requireAdmin: () => Promise<string>;
  /** A service-role client, or a factory for one. */
  audit: AuditClientSource;
};

export type AdminActionRunner<C extends Record<string, AdminCapability>> = <
  T extends object = object,
>(
  capability: keyof C & string,
  input: AdminActionInput,
  callback: (context: AdminActionContext) => Promise<ActionResult<T>>,
) => Promise<ActionResult<T>>;

const NO_ACCESS_CHECK = "Could not check your access. Try again.";
const NO_REASON = "Enter a reason for this action.";
const NOT_RECORDED = "Could not record this action, so it was not run. Try again.";
const UNFINISHED = "The action did not finish. Refresh, check what changed, then try again.";

// A jsonb column rejects NUL and unpaired surrogates, which would lose the
// audit row. Under the `u` flag a paired surrogate is one character, not `Cs`.
const UNSTORABLE = /[\0\p{Cs}]/gu;
const INVISIBLE_ONLY = /^[\s\p{Default_Ignorable_Code_Point}]*$/u;
const RUNNER_KEYS = ["reason", "outcome", "correlationId"];

// `notFound()`, `forbidden()` and `unauthorized()` throw these digests. Matched
// by digest so this package never imports Next.js internals.
function isHttpFallbackError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const digest = (error as { digest?: unknown }).digest;
  return (
    typeof digest === "string" &&
    (digest === "NEXT_NOT_FOUND" || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK;"))
  );
}

function isNavigation(error: unknown): boolean {
  return isRedirectError(error) || isHttpFallbackError(error);
}

// The raw error stays in the server log; the caller gets a fixed message.
function refuse(capability: string, error: unknown, message: string) {
  console.error(
    `admin action ${capability} failed`,
    failureMessage(error),
    failureCode(error),
  );
  return { success: false as const, error: message };
}

function cleanReason(reason: unknown): string | null {
  // Server action arguments are untrusted, whatever their declared type. The
  // cut is by code point so that it cannot leave half a surrogate pair.
  if (typeof reason !== "string") return null;
  const text = reason.replace(UNSTORABLE, "").trim();
  const cut = Array.from(text).slice(0, ADMIN_REASON_MAX).join("");
  return INVISIBLE_ONLY.test(cut) ? null : cut;
}

function cleanJson(_key: string, value: unknown): unknown {
  if (typeof value === "string") return value.replace(UNSTORABLE, "");
  if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key.replace(UNSTORABLE, ""), item]),
  );
}

// Stored in place of kit detail that cannot become a JSON object, so the row
// is still written and shows that context is missing.
const UNSERIALISABLE = { detailError: "unserialisable" };

// The runner's keys are removed after cleaning, so a key that only becomes one
// of them once cleaned is removed too.
function callerDetail(input: Record<string, unknown> | undefined) {
  let detail: Record<string, unknown>;
  try {
    // Cleans what the client would send, at any depth. `toJSON` can replace
    // the whole object with a value that is not an object.
    const sent: unknown = JSON.parse(JSON.stringify({ ...input }), cleanJson);
    if (typeof sent !== "object" || sent === null || Array.isArray(sent)) {
      return { ...UNSERIALISABLE };
    }
    detail = sent as Record<string, unknown>;
  } catch {
    // A cycle, a BigInt, a throwing getter or a `toJSON` that yields nothing.
    return { ...UNSERIALISABLE };
  }
  for (const key of RUNNER_KEYS) delete detail[key];
  return detail;
}

// A server action's argument is untrusted whatever its declared type, and a
// value the column rejects would lose the row.
function cleanTargetId(targetId: unknown): string | null {
  return typeof targetId === "string" ? targetId.replace(UNSTORABLE, "") : null;
}

/**
 * Builds the one way a kit's staff actions run: access check, then the reason
 * and audit rules of the capability's risk level. The audit log is append-only,
 * so a strict action writes a "started" row and then a second row with the
 * outcome, linked by `detail.correlationId`.
 */
export function createAdminAction<
  K extends string,
  C extends Record<string, AdminCapability>,
>({ manifest, requireAdmin, audit }: AdminActionOptions<K, C>): AdminActionRunner<C> {
  return async function runAdminAction<T extends object = object>(
    capability: keyof C & string,
    input: AdminActionInput,
    callback: (context: AdminActionContext) => Promise<ActionResult<T>>,
  ): Promise<ActionResult<T>> {
    let actorId: string;
    try {
      actorId = await requireAdmin();
      if (typeof actorId !== "string" || actorId === "") {
        throw new Error("requireAdmin resolved without a user id");
      }
    } catch (error) {
      if (isNavigation(error)) throw error;
      return refuse(capability, error, NO_ACCESS_CHECK);
    }

    if (!Object.hasOwn(manifest.capabilities, capability)) {
      throw new Error(`Unknown admin capability: ${capability}`);
    }
    const declared: AdminCapability = manifest.capabilities[capability];
    const policy = ADMIN_RISK_POLICY[declared.risk];
    const reason = cleanReason(input.reason);
    if (policy.reason && reason === null) return { success: false, error: NO_REASON };

    const entry = {
      actorId,
      action: capability,
      targetId: cleanTargetId(input.targetId),
    };
    const detail = {
      ...callerDetail(input.detail),
      ...(reason === null ? {} : { reason }),
    };
    let finish = async (succeeded: boolean): Promise<void> => {
      if (succeeded) await recordAudit(audit, { ...entry, detail });
    };

    if (policy.strictAudit || declared.strictAudit === true) {
      const linked = { ...detail, correlationId: crypto.randomUUID() };
      try {
        await recordAuditStrict(audit, {
          ...entry,
          detail: { ...linked, outcome: "started" },
        });
      } catch {
        return { success: false, error: NOT_RECORDED };
      }
      finish = (succeeded) =>
        recordAudit(audit, {
          ...entry,
          detail: { ...linked, outcome: succeeded ? "completed" : "failed" },
        });
    }

    let result: ActionResult<T>;
    try {
      result = await callback({ actorId, reason });
    } catch (error) {
      // A redirect is how a successful server action often ends.
      await finish(isRedirectError(error));
      if (isNavigation(error)) throw error;
      return refuse(capability, error, UNFINISHED);
    }
    await finish(result.success);
    return result;
  };
}
