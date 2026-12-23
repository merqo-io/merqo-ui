# src/admin

The action runner and the audit and ops-event writers shared by the kits' admin surfaces (`@merqo/ui/admin`).

- `action.ts`: `createAdminAction`, which runs a kit's staff actions under the access, reason and audit rules of each capability's risk level.
- `audit.ts`: `recordAudit` and `recordOpsEvent`, plus the minimal `AuditClient` shape they accept. `recordAuditStrict` throws on failure and is private to the runner.
- `index.ts`: the public entry; re-exports only what kits may import, including the manifest from `../admin-manifest.ts`. The manifest sits outside this folder because client components read it too.

Rule: the writers take the caller's Supabase client (or a factory for one) and never create their own, so authorization stays in the calling kit's database policies. Server-only; do not import from a client component.
