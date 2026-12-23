import { describe, expect, it } from "vitest";

import { adminAuditEntry } from "./admin-audit-entry";

const ROW = {
  id: "1",
  admin_id: "uid-1",
  action: "loopkit.card.remove",
  target_id: "card-9",
  detail: { reason: "Asked by vendor", outcome: "completed", correlationId: "c" },
  created_at: "2026-12-01T02:00:00Z",
};

describe("adminAuditEntry", () => {
  it("maps a row, reading reason and outcome from detail", () => {
    expect(adminAuditEntry(ROW)).toEqual({
      id: "1",
      actor: "uid-1",
      action: "loopkit.card.remove",
      target: "card-9",
      reason: "Asked by vendor",
      outcome: "completed",
      createdAt: "2026-12-01T02:00:00Z",
    });
  });

  it("prefers the names a kit looked up", () => {
    expect(adminAuditEntry({ ...ROW, actor: "a@merqo.sg", target: "Kopi Stall" })).toMatchObject({
      actor: "a@merqo.sg",
      target: "Kopi Stall",
    });
  });

  it("falls back to the target id only when the kit gave no target", () => {
    expect(adminAuditEntry({ ...ROW, target: undefined }).target).toBe("card-9");
    expect(adminAuditEntry({ ...ROW, target: null }).target).toBeNull();
    expect(adminAuditEntry({ ...ROW, target: "" }).target).toBeNull();
  });

  it("passes a kit's readable line and actor through", () => {
    expect(adminAuditEntry({ ...ROW, actor: "System", summary: "  Plan: free to pro " })).toMatchObject({
      actor: "System",
      detail: "Plan: free to pro",
    });
    for (const summary of [null, "", "   ", { a: 1 } as never]) {
      expect(adminAuditEntry({ ...ROW, summary }).detail).toBeUndefined();
    }
  });

  it("cuts a long reason between code points", () => {
    const reason = `${"a".repeat(499)}\u{1F600}\u{1F600}`;
    expect(adminAuditEntry({ ...ROW, detail: { reason } }).reason).toBe(`${"a".repeat(499)}\u{1F600}`);
  });

  it.each([null, undefined, "reason", 7, ["a"], { reason: { a: 1 }, outcome: "deleted" }, { reason: 5, outcome: ["failed"] }, { reason: "   ", outcome: "__proto__" }])(
    "ignores hostile detail %j",
    (detail) => {
      const entry = adminAuditEntry({ ...ROW, detail });
      expect(entry.reason).toBeNull();
      expect(entry.outcome).toBeNull();
      expect(entry.detail).toBeUndefined();
    },
  );

  it("cuts an oversized reason and tolerates missing fields", () => {
    const entry = adminAuditEntry({ ...ROW, admin_id: null, target_id: null, detail: { reason: "x".repeat(9000) } });
    expect(entry.reason).toHaveLength(500);
    expect(entry.actor).toBe("Unknown");
    expect(entry.target).toBeNull();
  });
});
