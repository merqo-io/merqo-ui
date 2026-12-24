import { LEGAL_VERSIONS } from "../legal/version";

const TTL_MS = 5 * 60 * 1000;
const STALE_IF_ERROR_MS = 24 * 60 * 60 * 1000;
const DEFAULT_MERQO_BASE_URL = "https://www.merqo.io";
const CACHE_TABLE = "legal_check_state";

type CacheRow = { checked_at: string; is_current: boolean };

/** The table shape the cache needs: email, checked_at and is_current columns. */
type LegalCacheTable = {
  select(columns: string): {
    eq(column: string, value: string): { maybeSingle(): PromiseLike<{ data: CacheRow | null; error?: unknown }> };
  };
  upsert(row: {
    email: string;
    checked_at: string;
    is_current: boolean;
  }): PromiseLike<{ error: unknown }>;
};

/**
 * A service-role Supabase client scoped to the kit's schema. Typed loosely on
 * purpose: matching the real client's generic query builder structurally
 * overflows the compiler, so the cache table's shape is asserted internally.
 */
export type LegalGateClient = { from(table: never): unknown };

export type LegalGateOptions = {
  /** Service-role client scoped to the kit's schema. */
  createClient: () => Promise<LegalGateClient> | LegalGateClient;
  /** `MERQO_CUSTOMER_SECRET`. Without it the gate cannot ask merqo and fails closed. */
  customerSecret: string | undefined;
  /** `MERQO_BASE_URL`; defaults to https://www.merqo.io. */
  merqoBaseUrl?: string;
  /** Overridable for tests. */
  fetchImpl?: typeof fetch;
};

const RETRYABLE_STATUS = new Set([502, 503, 504]);
const RETRY_DELAY_MS = 100;

/**
 * One retry, after a short pause so it is less likely to reuse the same dead
 * pooled connection, for a dropped connection or a gateway error. A timeout is not
 * retried: it already spent the full budget and a second wait would stall the
 * render twice as long.
 */
async function fetchWithRetry(
  fetchImpl: typeof fetch,
  url: URL,
  secret: string,
): Promise<Response> {
  const attempt = () =>
    fetchImpl(url, {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(5000),
    });
  let res: Response;
  try {
    res = await attempt();
  } catch (err) {
    const name = (err as { name?: unknown } | null)?.name;
    if (name === "TimeoutError" || name === "AbortError") throw err;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return attempt();
  }
  if (!RETRYABLE_STATUS.has(res.status)) return res;
  // The discarded body would otherwise hold its socket until garbage collected.
  try {
    await res.body?.cancel();
  } catch {
    // The retry matters more than releasing the old body.
  }
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  return attempt();
}

/**
 * Compares merqo's accepted versions with the required ones and logs why when
 * they are behind, so a vendor stuck on the accept page leaves a reason in the
 * logs. Only version strings are logged, never the email or the request.
 */
function isCurrent(terms: string, privacy: string): boolean {
  const current = terms >= LEGAL_VERSIONS.terms && privacy >= LEGAL_VERSIONS.privacy;
  if (!current) {
    console.warn(
      `checkLegalAcceptance: acceptance not current (accepted terms ${terms}, privacy ${privacy}; required terms ${LEGAL_VERSIONS.terms}, privacy ${LEGAL_VERSIONS.privacy})`,
    );
  }
  return current;
}

/**
 * Asks merqo and returns its accepted versions, or null (after logging why)
 * when the answer is not definitive. Only a well-formed 200 is worth caching:
 * a 500, 401 or garbled body is a failed check, and caching it would lock a
 * vendor out of the dashboard for the whole TTL.
 */
async function askMerqo(
  email: string,
  options: LegalGateOptions,
): Promise<{ terms: string; privacy: string } | null> {
  const url = new URL("/api/merqo/legal-status", options.merqoBaseUrl ?? DEFAULT_MERQO_BASE_URL);
  url.searchParams.set("email", email);
  const res = await fetchWithRetry(options.fetchImpl ?? fetch, url, options.customerSecret ?? "");
  if (!res.ok) {
    console.error(`checkLegalAcceptance: legal-status returned HTTP ${res.status}`);
    return null;
  }
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    console.error("checkLegalAcceptance: legal-status body was not valid JSON");
    return null;
  }
  const { terms, privacy } = (body ?? {}) as { terms?: unknown; privacy?: unknown };
  if (typeof terms !== "string" || typeof privacy !== "string" || !terms || !privacy) {
    console.error(
      `checkLegalAcceptance: legal-status body malformed (terms: ${typeof terms}, privacy: ${typeof privacy})`,
    );
    return null;
  }
  return { terms, privacy };
}

/**
 * Bounded stale-on-error (RFC 5861): sending a vendor to the accept page
 * mid-event drops their printer's Bluetooth connection, so a merqo outage must
 * not do it to someone recently confirmed. Accepted cost: after a terms version
 * bump a vendor may go up to 24 h without the new prompt, only while merqo is
 * down. The row is never refreshed here, so the bound counts from the last real
 * answer.
 */
function allowStale(cached: CacheRow | null): boolean {
  if (cached?.is_current !== true) return false;
  const age = Date.now() - new Date(cached.checked_at).getTime();
  // Also rejects an unparsable timestamp, whose age is NaN.
  if (!(age >= 0 && age < STALE_IF_ERROR_MS)) return false;
  console.warn(
    `checkLegalAcceptance: no answer from merqo, allowing on a cached acceptance ${Math.round(age / 1000)}s old`,
  );
  return true;
}

async function readLegalAcceptance(email: string, options: LegalGateOptions): Promise<boolean> {
  const normalized = email.toLowerCase();
  const client = await options.createClient();
  const supabase = client as unknown as { from(table: string): LegalCacheTable };

  const { data: cached, error: cacheError } = await supabase
    .from(CACHE_TABLE)
    .select("checked_at, is_current")
    .eq("email", normalized)
    .maybeSingle();

  // A failed read is only a cache miss; merqo stays the source of truth.
  if (cacheError) console.error("checkLegalAcceptance: cache select failed", cacheError);

  if (cached) {
    const age = Date.now() - new Date(cached.checked_at).getTime();
    // A future-dated row (clock skew) would otherwise look fresh forever.
    if (age >= 0 && age < TTL_MS) return cached.is_current;
  }

  if (!options.customerSecret) {
    console.error("checkLegalAcceptance: MERQO_CUSTOMER_SECRET is not set, failing closed");
    return false;
  }

  let answer: Awaited<ReturnType<typeof askMerqo>> = null;
  try {
    answer = await askMerqo(normalized, options);
  } catch (err) {
    console.error("checkLegalAcceptance: merqo legal-status call failed", err);
  }
  if (!answer) return !cacheError && allowStale(cached);
  const current = isCurrent(answer.terms, answer.privacy);

  // Persisting the cache must never override the authoritative answer: a
  // vendor merqo says is current stays current when the upsert errors or throws.
  try {
    const { error } = await supabase.from(CACHE_TABLE).upsert({
      email: normalized,
      checked_at: new Date().toISOString(),
      is_current: current,
    });
    if (error) console.error("checkLegalAcceptance: cache upsert failed", error);
  } catch (err) {
    console.error("checkLegalAcceptance: cache upsert threw", err);
  }

  return current;
}

/**
 * Is this vendor's terms and privacy acceptance current with `LEGAL_VERSIONS`?
 *
 * The kit does not own the acceptance record; merqo does, so the check is an
 * HTTP call to merqo's `/api/merqo/legal-status`. It runs on every gated
 * dashboard render, so merqo's answer is cached per email in the kit's
 * `legal_check_state` table for 5 minutes. Only a well-formed 200 is cached;
 * failed checks are never stored.
 *
 * When merqo gives no definitive answer (timeout, network error, non-2xx or
 * malformed body), a cached "current" answer less than 24 hours old still
 * resolves to `true`. Otherwise it fails closed: `false`, which sends the
 * vendor to the accept page, as do a missing secret and a client error. A
 * failed cache write never changes merqo's answer.
 */
export async function checkLegalAcceptance(
  email: string,
  options: LegalGateOptions,
): Promise<boolean> {
  try {
    return await readLegalAcceptance(email, options);
  } catch (err) {
    console.error("checkLegalAcceptance: unexpected failure", err);
    return false;
  }
}
