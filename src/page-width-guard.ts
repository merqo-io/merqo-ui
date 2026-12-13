// Framework-free so a kit's vitest suite can call it on a page or loading
// file's source. Widths belong to PageContainer; a literal max-w-* class on a
// dashboard page or skeleton, PageContainer's own className included, is how
// the two drift apart.
const MAX_W = /(?<![\w-])(?:[\w-]+:)*max-w-(?:\[[^\]\s]*\]|[\w./-]+)/g;

export function findPageWidthViolations(source: string): string[] {
  const violations: string[] = [];
  source.split("\n").forEach((line, index) => {
    for (const match of line.matchAll(MAX_W)) {
      violations.push(`line ${index + 1}: ${match[0]}`);
    }
  });
  return violations;
}
