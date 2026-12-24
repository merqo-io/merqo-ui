import * as React from "react";
import { AdminShell, adminTabs, AuditLogTable, type AuditLogEntry } from "../src";

const UNEVEN_AUDIT: AuditLogEntry[] = [
  { id: "u1", actor: "a@b.sg", action: "x", target: null, createdAt: "2026-01-01T00:00:00Z" },
  {
    id: "u2",
    actor: "ahsengtraditionalcharcoaltehtarikandkopipeng@hawkercentre.example.com",
    action: "suspend_vendor_after_repeated_payment_complaints",
    target: "Ah Seng Traditional Charcoal Teh Tarik and Kopi Peng Stall (Blk 123 Bedok North Hawker Centre)",
    detail: "Refunded every open order, then paused both booths until the owner replies to support",
    reason: "Repeated payment complaints from customers",
    outcome: "completed",
    createdAt: "2026-11-28T23:59:00Z",
  },
  { id: "u3", actor: "staff@merqo.io", action: "reset_pin", target: "Mdm Tan", outcome: "failed", createdAt: "2026-05-09T01:05:00Z" },
];

// The pathname lives in state so a tap moves the active tab, as a router would.
function CrowdedShell({ sections }: { sections: { id: string; label: string; href: string }[] }) {
  const tabs = adminTabs({ sections });
  const [pathname, setPathname] = React.useState(tabs[tabs.length - 1].href);
  const Link = React.useCallback(
    ({ href, onClick, ...props }: React.ComponentProps<"a"> & { href: string }) => (
      <a
        {...props}
        href={href}
        onClick={(event) => {
          event.preventDefault();
          onClick?.(event);
          setPathname(href);
        }}
      />
    ),
    [],
  );
  return (
    <AdminShell
      className="min-h-0"
      wordmark={<span className="font-semibold">stockkit</span>}
      tabs={tabs}
      pathname={pathname}
      backHref="/dashboard"
      LinkComponent={Link}
    />
  );
}

function Frame({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section data-group={name} className="space-y-4 border-t border-border pt-6">
      <h2 className="text-sm text-muted-foreground">{name}</h2>
      {children}
    </section>
  );
}

export function CrowdedShells() {
  return (
    <>
      <Frame name="AdminShell with a back link">
        <CrowdedShell sections={[]} />
      </Frame>
      <Frame name="AdminShell with ten tabs">
        <CrowdedShell
          sections={["Programs", "Payments", "Printers", "Booths", "Orders", "Feedback", "Pricing"].map((label) => ({
            id: label.toLowerCase(),
            label,
            href: `/admin/${label.toLowerCase()}`,
          }))}
        />
      </Frame>
    </>
  );
}

export function UnevenAudit() {
  return (
    <Frame name="AuditLogTable uneven rows">
      <AuditLogTable entries={UNEVEN_AUDIT} targetLabel="Affected vendor or booth" />
    </Frame>
  );
}
