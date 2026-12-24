import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { defineAdmin, type AdminCapability, type AdminManifest } from "../admin-manifest";
import type { ActionResult } from "../kit-api/action-result";
import { createAdminAction } from "./action";
import type { AuditClient } from "./audit";

const manifest = defineAdmin({
  kit: "loopkit",
  sections: [],
  capabilities: {
    "loopkit.message.resolve": { label: "Resolve message", risk: "low" },
    "loopkit.program.deactivate": { label: "Turn program off", risk: "medium" },
    "loopkit.plan.cancel": { label: "Cancel plan", risk: "high" },
    "loopkit.card.remove": { label: "Remove card", risk: "severe" },
    "loopkit.message.reopen": { label: "Reopen message", risk: "low", strictAudit: true },
    "loopkit.program.activate": { label: "Turn program on", risk: "medium", strictAudit: true },
  },
});

type Row = {
  admin_id: string;
  action: string;
  target_id: string | null;
  detail: Record<string, unknown>;
};

let steps: string[];
let rows: Row[];
let insertResults: unknown[];

function setup(
  requireAdmin?: () => Promise<string>,
  declared: AdminManifest<
    "loopkit",
    Record<keyof typeof manifest.capabilities, AdminCapability>
  > = manifest,
) {
  const client: AuditClient = {
    from: () => ({
      insert: async (row) => {
        const inserted = row as Row;
        rows.push(inserted);
        steps.push(`insert:${String(inserted.detail.outcome ?? "plain")}`);
        return (insertResults.shift() ?? { error: null }) as { error: null };
      },
    }),
  };
  return createAdminAction({
    manifest: declared,
    requireAdmin:
      requireAdmin ??
      (async () => {
        steps.push("requireAdmin");
        return "admin-1";
      }),
    audit: () => client,
  });
}

const succeed = async (): Promise<ActionResult> => {
  steps.push("callback");
  return { success: true };
};

const nextError = (digest: string) => Object.assign(new Error(digest), { digest });
const redirect = nextError("NEXT_REDIRECT;replace;/admin;307;");
const notFound = nextError("NEXT_HTTP_ERROR_FALLBACK;404");
const legacyNotFound = nextError("NEXT_NOT_FOUND");

const throwing = (error: unknown) => async (): Promise<ActionResult> => {
  steps.push("callback");
  throw error;
};

const UNFINISHED = {
  success: false,
  error: "The action did not finish. Refresh, check what changed, then try again.",
};

beforeEach(() => {
  steps = [];
  rows = [];
  insertResults = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

describe("createAdminAction", () => {
  it("rejects a misspelt capability at type level", () => {
    const run = setup();
    const misspelt = () =>
      // @ts-expect-error -- not a capability in the manifest
      run("loopkit.card.remvoe", { targetId: null }, succeed);
    expectTypeOf(misspelt).toBeFunction();
  });

  it("types the callback's payload through to the result", async () => {
    const result = await setup()(
      "loopkit.message.resolve",
      { targetId: null },
      async () => ({ success: true, count: 2 }),
    );
    if (result.success) expectTypeOf(result.count).toBeNumber();
    expect(result).toEqual({ success: true, count: 2 });
  });

  it.each(["loopkit.message.resolve", "loopkit.card.remove"] as const)(
    "checks access first and runs nothing when it throws (%s)",
    async (capability) => {
      for (const error of [redirect, notFound, legacyNotFound]) {
        const run = setup(async () => {
          throw error;
        });
        await expect(run(capability, { targetId: "t", reason: "r" }, succeed)).rejects.toBe(
          error,
        );
      }
      expect(steps).toEqual([]);
    },
  );

  it("hides any other access check failure and runs nothing", async () => {
    const run = setup(async () => {
      throw new Error("secret connection string");
    });
    await expect(run("loopkit.message.resolve", { targetId: null }, succeed)).resolves.toEqual({
      success: false,
      error: "Could not check your access. Try again.",
    });
    expect(steps).toEqual([]);
  });

  it.each(["", undefined, null, 7, {}])(
    "refuses an access check that resolves to %j and runs nothing",
    async (id) => {
      for (const capability of ["loopkit.message.resolve", "loopkit.card.remove"] as const) {
        const run = setup(async () => id as unknown as string);
        await expect(run(capability, { targetId: "t", reason: "r" }, succeed)).resolves.toEqual({
          success: false,
          error: "Could not check your access. Try again.",
        });
      }
      expect(steps).toEqual([]);
    },
  );

  it("refuses a capability that is not in the manifest, after the access check", async () => {
    const run = setup();
    await expect(run("toString" as never, { targetId: null }, succeed)).rejects.toThrow(
      "Unknown admin capability",
    );
    expect(steps).toEqual(["requireAdmin"]);
  });

  describe.each(["loopkit.message.resolve", "loopkit.program.deactivate"] as const)(
    "best effort (%s)",
    (capability) => {
      it("writes one row after success, with no reason needed", async () => {
        await expect(
          setup()(capability, { targetId: "t", detail: { name: "Coffee" } }, succeed),
        ).resolves.toEqual({ success: true });
        expect(steps).toEqual(["requireAdmin", "callback", "insert:plain"]);
        expect(rows[0]).toEqual({
          admin_id: "admin-1",
          action: capability,
          target_id: "t",
          detail: { name: "Coffee" },
        });
      });

      it("keeps a reason when one is given", async () => {
        await setup()(capability, { targetId: null, reason: "  asked  " }, succeed);
        expect(rows[0].detail).toEqual({ reason: "asked" });
      });

      it.each(["reason", "outcome", "correlationId", "out\u0000come"])(
        "drops the runner's key %j from kit detail",
        async (key) => {
          await setup()(
            capability,
            { targetId: null, detail: { [key]: "fake", name: "Coffee" } },
            succeed,
          );
          expect(rows[0].detail).toStrictEqual({ name: "Coffee" });
        },
      );

      it.each(["\u0000", "\ud800", " \u200b\u200c\u200d\u2060\ufeff\n "])(
        "treats the reason %j as missing",
        async (reason) => {
          const seen = vi.fn(succeed);
          await setup()(capability, { targetId: null, reason }, seen);
          expect(seen).toHaveBeenCalledWith({ actorId: "admin-1", reason: null });
          expect(rows[0].detail).toStrictEqual({});
        },
      );

      it("removes text a jsonb column rejects, however deeply kit detail nests it", async () => {
        const detail = {
          name: "Cof\u0000fee\ud800",
          "ke\udc00y": [{ note: "\u0000ok \u{1F600}" }, 2, true, null],
          at: new Date(0),
        };
        await setup()(capability, { targetId: null, detail }, succeed);
        expect(rows[0].detail).toStrictEqual({
          name: "Coffee",
          key: [{ note: "ok \u{1F600}" }, 2, true, null],
          at: "1970-01-01T00:00:00.000Z",
        });
      });

      const circular: Record<string, unknown> = { outcome: "fake" };
      circular.self = circular;

      it.each([
        ["circular", circular],
        ["a BigInt", { total: 1n }],
        ["a toJSON of null", { toJSON: () => null }],
        ["a toJSON of a string", { toJSON: () => "abc" }],
        ["a toJSON of an array", { toJSON: () => [1] }],
        ["a toJSON of undefined", { toJSON: () => undefined }],
        [
          "a getter that throws",
          {
            get name(): string {
              throw new Error("boom");
            },
          },
        ],
      ])("writes the row with a marker when kit detail is %s", async (_name, detail) => {
        await expect(
          setup()(capability, { targetId: null, reason: "asked", detail }, succeed),
        ).resolves.toEqual({ success: true });
        expect(rows.map((row) => row.detail)).toStrictEqual([
          { detailError: "unserialisable", reason: "asked" },
        ]);
      });

      it("removes text a jsonb column rejects from the target id", async () => {
        await setup()(capability, { targetId: "t\u0000-\ud8001\u{1F600}" }, succeed);
        expect(rows[0]).toMatchObject({ target_id: "t-1\u{1F600}" });
      });

      it.each([[["t\u0000"]], [1n], [{ id: "t" }], [7], [undefined]])(
        "stores no target id when it is not a string (%s)",
        async (targetId) => {
          await setup()(capability, { targetId: targetId as unknown as string }, succeed);
          expect(rows[0]).toMatchObject({ target_id: null });
        },
      );

      it("still succeeds when the row cannot be written", async () => {
        insertResults = [{ error: { message: "rls" } }];
        await expect(setup()(capability, { targetId: null }, succeed)).resolves.toEqual({
          success: true,
        });
      });

      it("writes nothing when the callback reports failure", async () => {
        const failure = { success: false, error: "Already off." } as const;
        await expect(
          setup()(capability, { targetId: null }, async () => failure),
        ).resolves.toEqual(failure);
        expect(rows).toEqual([]);
      });

      it("returns a plain message and writes nothing when the callback throws", async () => {
        await expect(
          setup()(capability, { targetId: null }, throwing(new Error("pg: secret"))),
        ).resolves.toEqual(UNFINISHED);
        expect(rows).toEqual([]);
      });

      it("counts a redirect as success and passes it through", async () => {
        await expect(setup()(capability, { targetId: null }, throwing(redirect))).rejects.toBe(
          redirect,
        );
        expect(rows).toHaveLength(1);
      });

      it("counts not-found as failure and passes it through", async () => {
        await expect(setup()(capability, { targetId: null }, throwing(notFound))).rejects.toBe(
          notFound,
        );
        expect(rows).toEqual([]);
      });
    },
  );

  describe.each(["loopkit.plan.cancel", "loopkit.card.remove"] as const)(
    "strict (%s)",
    (capability) => {
      const input = { targetId: "t", reason: "Asked by owner" };
      const outcomes = () => rows.map((row) => row.detail.outcome);

      it.each([undefined, "", "   ", 42 as unknown as string, "\u0000", "\udc00", "\u200b \u200d"])(
        "does not run without a reason (%j)",
        async (reason) => {
          await expect(
            setup()(capability, { targetId: "t", reason }, succeed),
          ).resolves.toEqual({ success: false, error: "Enter a reason for this action." });
          expect(steps).toEqual(["requireAdmin"]);
        },
      );

      it("writes started before the callback and completed after, linked", async () => {
        const seen = vi.fn(succeed);
        await setup()(capability, { ...input, detail: { name: "Coffee" } }, seen);
        expect(seen).toHaveBeenCalledWith({ actorId: "admin-1", reason: "Asked by owner" });
        expect(steps).toEqual([
          "requireAdmin",
          "insert:started",
          "callback",
          "insert:completed",
        ]);
        const { correlationId } = rows[0].detail;
        expect(correlationId).toEqual(expect.any(String));
        for (const [row, outcome] of [
          [rows[0], "started"],
          [rows[1], "completed"],
        ] as const) {
          expect(row).toEqual({
            admin_id: "admin-1",
            action: capability,
            target_id: "t",
            detail: { name: "Coffee", reason: "Asked by owner", outcome, correlationId },
          });
        }
      });

      it("gives each run its own correlation id", async () => {
        const run = setup();
        await run(capability, input, succeed);
        await run(capability, input, succeed);
        expect(rows[0].detail.correlationId).not.toBe(rows[2].detail.correlationId);
      });

      it("marks detail that cannot be serialised on both rows", async () => {
        await setup()(
          capability,
          { ...input, targetId: "t\u0000", detail: { total: 1n } },
          succeed,
        );
        expect(rows).toHaveLength(2);
        for (const row of rows) {
          expect(row).toMatchObject({
            target_id: "t",
            detail: { detailError: "unserialisable", reason: "Asked by owner" },
          });
        }
      });

      it("does not let kit detail overwrite the reason or outcome", async () => {
        await setup()(
          capability,
          { ...input, detail: { reason: "fake", outcome: "fake", correlationId: "fake" } },
          succeed,
        );
        expect(rows[0].detail).toMatchObject({ reason: "Asked by owner", outcome: "started" });
        expect(rows[0].detail.correlationId).not.toBe("fake");
      });

      it("trims the reason and cuts it without splitting a character", async () => {
        const emoji = "\u{1F600}";
        await setup()(capability, { targetId: "t", reason: ` ${emoji.repeat(600)} ` }, succeed);
        expect(rows[0].detail.reason).toBe(emoji.repeat(500));
      });

      it("cleans the reason and keeps joiners inside real text", async () => {
        const family = "\u{1F468}\u200d\u{1F469}";
        await setup()(
          capability,
          { targetId: null, reason: `\u0000 \ud800As\u0000ked ${family}\udc00 ` },
          succeed,
        );
        expect(rows[0].detail.reason).toBe(`Asked ${family}`);
      });

      it("never ends a cut reason on half a surrogate pair", async () => {
        const reason = `${"a".repeat(499)}\u{1F600}b`;
        await setup()(capability, { targetId: null, reason }, succeed);
        expect(rows[0].detail.reason).toBe(`${"a".repeat(499)}\u{1F600}`);
      });

      it("treats a reason as missing when only invisible characters survive the cut", async () => {
        const reason = `${"\u200b".repeat(500)}late`;
        await expect(
          setup()(capability, { targetId: null, reason }, succeed),
        ).resolves.toEqual({ success: false, error: "Enter a reason for this action." });
      });

      it.each([{ error: { message: "rls" } }, null])(
        "does not run when the started row cannot be written (%j)",
        async (result) => {
          insertResults = [result ?? Promise.reject(new Error("offline"))];
          await expect(setup()(capability, input, succeed)).resolves.toEqual({
            success: false,
            error: "Could not record this action, so it was not run. Try again.",
          });
          expect(steps).toEqual(["requireAdmin", "insert:started"]);
        },
      );

      it("still succeeds when the completed row cannot be written", async () => {
        insertResults = [{ error: null }, { error: { message: "rls" } }];
        await expect(setup()(capability, input, succeed)).resolves.toEqual({ success: true });
      });

      it("records failed when the callback reports failure", async () => {
        await setup()(capability, input, async () => ({ success: false, error: "No." }));
        expect(outcomes()).toEqual(["started", "failed"]);
      });

      it("records failed and returns a plain message when the callback throws", async () => {
        await expect(
          setup()(capability, input, throwing(new Error("pg: secret"))),
        ).resolves.toEqual(UNFINISHED);
        expect(outcomes()).toEqual(["started", "failed"]);
      });

      it("records completed for a redirect and passes it through", async () => {
        await expect(setup()(capability, input, throwing(redirect))).rejects.toBe(redirect);
        expect(outcomes()).toEqual(["started", "completed"]);
      });

      it.each([notFound, legacyNotFound])(
        "records failed for not-found and passes it through",
        async (error) => {
          await expect(setup()(capability, input, throwing(error))).rejects.toBe(error);
          expect(outcomes()).toEqual(["started", "failed"]);
        },
      );
    },
  );

  describe.each(["loopkit.message.reopen", "loopkit.program.activate"] as const)(
    "strict by opt-in (%s)",
    (capability) => {
      const input = { targetId: "t" };
      const outcomes = () => rows.map((row) => row.detail.outcome);

      it("writes started before the callback and completed after, with no reason", async () => {
        await expect(setup()(capability, input, succeed)).resolves.toEqual({ success: true });
        expect(steps).toEqual([
          "requireAdmin",
          "insert:started",
          "callback",
          "insert:completed",
        ]);
        const { correlationId } = rows[0].detail;
        expect(correlationId).toEqual(expect.any(String));
        expect(rows.map((row) => row.detail)).toEqual([
          { outcome: "started", correlationId },
          { outcome: "completed", correlationId },
        ]);
      });

      it("keeps a reason that is given on both rows", async () => {
        await setup()(capability, { ...input, reason: "  asked  " }, succeed);
        expect(rows.map((row) => row.detail.reason)).toEqual(["asked", "asked"]);
      });

      it.each([{ error: { message: "rls" } }, null])(
        "does not run when the started row cannot be written (%j)",
        async (result) => {
          insertResults = [result ?? Promise.reject(new Error("offline"))];
          await expect(setup()(capability, input, succeed)).resolves.toEqual({
            success: false,
            error: "Could not record this action, so it was not run. Try again.",
          });
          expect(steps).toEqual(["requireAdmin", "insert:started"]);
        },
      );

      it("records failed with the same correlation id when the callback fails", async () => {
        await setup()(capability, input, async () => ({ success: false, error: "No." }));
        await setup()(capability, input, throwing(new Error("pg: secret")));
        expect(outcomes()).toEqual(["started", "failed", "started", "failed"]);
        expect(rows[1].detail.correlationId).toBe(rows[0].detail.correlationId);
        expect(rows[3].detail.correlationId).toBe(rows[2].detail.correlationId);
      });
    },
  );

  // An untyped kit can hand the runner a value the manifest type rules out.
  it.each([
    ["high", false],
    ["severe", false],
    ["severe", undefined],
  ] as const)("stays strict for %s whatever strictAudit holds (%j)", async (risk, value) => {
    const run = setup(undefined, {
      ...manifest,
      capabilities: {
        ...manifest.capabilities,
        "loopkit.card.remove": { label: "Remove card", risk, strictAudit: value as true },
      },
    });
    await run("loopkit.card.remove", { targetId: "t", reason: "asked" }, succeed);
    expect(steps).toEqual(["requireAdmin", "insert:started", "callback", "insert:completed"]);
  });
});
