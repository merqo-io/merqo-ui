// Pure data and checks, with no directive and no server imports: server actions
// read the risk levels here and client components read the same labels.

export type AdminRisk = "low" | "medium" | "high" | "severe";

export type AdminRiskPolicy = {
  /** Ask staff to confirm before the action runs. */
  confirm: boolean;
  /** A written reason is required. */
  reason: boolean;
  /** Staff type a phrase to confirm. A UI guard; the server cannot check it. */
  typedPhrase: boolean;
  /** The audit row must be written first, or the action stops. */
  strictAudit: boolean;
};

export const ADMIN_RISK_POLICY: Readonly<Record<AdminRisk, Readonly<AdminRiskPolicy>>> = {
  low: { confirm: false, reason: false, typedPhrase: false, strictAudit: false },
  medium: { confirm: true, reason: false, typedPhrase: false, strictAudit: false },
  high: { confirm: true, reason: true, typedPhrase: false, strictAudit: true },
  severe: { confirm: true, reason: true, typedPhrase: true, strictAudit: true },
};

/** Longest reason stored, in characters; longer input is cut. */
export const ADMIN_REASON_MAX = 500;

export type AdminSection = { id: string; label: string; href: string };

export type AdminCapability = {
  label: string;
  risk: AdminRisk;
  /**
   * Write the audit row first, or stop the action, whatever the risk level
   * says. Only `true`: a capability can tighten its level's rules, never
   * loosen them.
   */
  strictAudit?: true;
};

export type AdminManifest<
  K extends string = string,
  C extends Record<string, AdminCapability> = Record<string, AdminCapability>,
> = {
  kit: K;
  /** The kit's own sections only; `adminTabs` adds the required ones. */
  sections: readonly AdminSection[];
  /** Keyed `<kit>.<resource>.<action>`. */
  capabilities: C;
};

const OVERVIEW: AdminSection = { id: "overview", label: "Overview", href: "/admin" };
const VENDORS: AdminSection = { id: "vendors", label: "Vendors", href: "/admin/vendors" };
const ACTIVITY: AdminSection = { id: "activity", label: "Activity", href: "/admin/activity" };
const REQUIRED = [OVERVIEW, VENDORS, ACTIVITY];

function fail(kit: string, problem: string): never {
  throw new Error(`defineAdmin(${kit}): ${problem}`);
}

function checkSections(kit: string, sections: readonly AdminSection[]): void {
  const ids = new Set<string>();
  const hrefs = new Set<string>();
  for (const { id, label, href } of sections) {
    const path = href.endsWith("/") ? href.slice(0, -1) : href;
    const name = label.trim().toLowerCase();
    const clash = REQUIRED.some(
      (required) =>
        required.id === id || required.label.toLowerCase() === name || required.href === path,
    );
    if (clash) fail(kit, `section "${id}" reuses a required section's id, label or href`);
    if (!path.startsWith("/admin/")) fail(kit, `section href "${href}" must be under /admin/`);
    if (ids.has(id)) fail(kit, `section id "${id}" is used twice`);
    if (hrefs.has(path)) fail(kit, `section href "${href}" is used twice`);
    ids.add(id);
    hrefs.add(path);
  }
}

function checkCapabilityNames(kit: string, names: string[]): void {
  for (const name of names) {
    const parts = name.split(".");
    if (parts.length !== 3 || parts[0] !== kit || parts.some((part) => part === "")) {
      fail(kit, `capability "${name}" must be named ${kit}.<resource>.<action>`);
    }
  }
}

// A level without a policy would reach the runner with no rules to apply.
function checkCapabilityRisks(
  kit: string,
  capabilities: Record<string, AdminCapability>,
): void {
  for (const [name, { risk, strictAudit }] of Object.entries(capabilities)) {
    if (!Object.hasOwn(ADMIN_RISK_POLICY, risk)) {
      fail(kit, `capability "${name}" has an unknown risk "${risk}"`);
    }
    if (strictAudit !== undefined && strictAudit !== true) {
      fail(kit, `capability "${name}" has a strictAudit that is not true`);
    }
  }
}

/**
 * The rules `defineAdmin` enforces, as a list of failures, for a manifest that
 * may not have been through it. Each group of rules reports its first failure.
 */
export function adminManifestProblems(manifest: AdminManifest): string[] {
  const rules = [
    () => checkSections(manifest.kit, manifest.sections),
    () => checkCapabilityNames(manifest.kit, Object.keys(manifest.capabilities)),
    () => checkCapabilityRisks(manifest.kit, manifest.capabilities),
  ];
  return rules.flatMap((rule) => {
    try {
      rule();
      return [];
    } catch (error) {
      return [(error as Error).message];
    }
  });
}

/**
 * Declares what a kit adds to the staff portal. Capability keys keep their
 * literal types, so a misspelt name is a type error wherever one is passed.
 * Throws on a definition that breaks the portal standard.
 */
export function defineAdmin<
  const K extends string,
  const C extends Record<string, AdminCapability>,
>(manifest: AdminManifest<K, C>): AdminManifest<K, C> {
  checkSections(manifest.kit, manifest.sections);
  checkCapabilityNames(manifest.kit, Object.keys(manifest.capabilities));
  checkCapabilityRisks(manifest.kit, manifest.capabilities);
  return manifest;
}

/** The full tab list for `AdminShell`, in the order every kit uses. */
export function adminTabs(manifest: Pick<AdminManifest, "sections">): AdminSection[] {
  return [OVERVIEW, VENDORS, ...manifest.sections, ACTIVITY].map((tab) => ({ ...tab }));
}

/**
 * The label for a capability name. A name the manifest lacks, such as an older
 * audit row's `set_program_active`, is humanised instead.
 */
export function adminCapabilityLabel(
  manifest: Pick<AdminManifest, "capabilities">,
  name: string,
): string {
  if (Object.hasOwn(manifest.capabilities, name)) return manifest.capabilities[name].label;
  const spaced = name.replace(/[._-]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
