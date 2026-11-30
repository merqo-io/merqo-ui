import { toCsv } from "./csv";

/**
 * Saves a Blob through a transient anchor; browser-only. The object URL is
 * revoked after a short delay because some browsers (Safari) start the save
 * asynchronously and fail if the URL disappears in the same tick.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/** Saves rows (or ready CSV text) as UTF-8 with a BOM so Excel reads non-ASCII correctly. */
export function downloadCsv(
  filename: string,
  data: unknown[][] | string,
): void {
  const text = typeof data === "string" ? data : toCsv(data);
  downloadBlob(
    new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" }),
    filename,
  );
}
