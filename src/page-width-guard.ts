// Framework-free so a kit's vitest suite can call it on a page or loading
// file's source. Widths belong to PageContainer; a literal max-w-* class on a
// dashboard page or skeleton is how the two drift apart.
const MAX_W = /(?<![\w-])(?:[\w-]+:)*max-w-(?:\[[^\]\s]*\]|[\w./-]+)/g;
const CONTAINER_OPEN_TAG = /<PageContainer\b[^>]*>/g;

// Blank the tag but keep its newlines so reported line numbers stay true.
function blankKeepingNewlines(match: string): string {
  return match.replace(/[^\n]/g, " ");
}

export function findPageWidthViolations(source: string): string[] {
  const scrubbed = source.replace(CONTAINER_OPEN_TAG, blankKeepingNewlines);
  const violations: string[] = [];
  scrubbed.split("\n").forEach((line, index) => {
    for (const match of line.matchAll(MAX_W)) {
      violations.push(`line ${index + 1}: ${match[0]}`);
    }
  });
  return violations;
}
