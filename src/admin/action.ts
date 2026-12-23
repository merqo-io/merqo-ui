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
  /** Extra audit context. `reason`, `outcome` and `correlationId` are set here. */
  detail?: Record<string, unknown>;
};

export type AdminActionContext = {
  actorId: string;
  /** Trimmed and cut to `ADMIN_REASON_MAX`; null when none was given. */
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
  // cut is by code point: half a surrogate pair is rejected by a jsonb column.
  if (typeof reason !== "string") return null;
  return Array.from(reason.trim()).slice(0, ADMIN_REASON_MAX).join("") || null;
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
    } catch (error) {
      if (isNavigation(error)) throw error;
      return refuse(capability, error, NO_ACCESS_CHECK);
    }

    if (!Object.hasOwn(manifest.capabilities, capability)) {
      throw new Error(`Unknown admin capability: ${capability}`);
    }
    const policy = ADMIN_RISK_POLICY[manifest.capabilities[capability].risk];
    const reason = cleanReason(input.reason);
    if (policy.reason && reason === null) return { success: false, error: NO_REASON };

    const entry = { actorId, action: capability, targetId: input.targetId };
    const detail = { ...input.detail, ...(reason === null ? {} : { reason }) };
    let finish = async (succeeded: boolean): Promise<void> => {
      if (succeeded) await recordAudit(audit, { ...entry, detail });
    };

    if (policy.strictAudit) {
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
