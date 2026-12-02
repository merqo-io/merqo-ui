import type { Metadata } from "next";
import { kitDisplayName } from "./kit-family";

/**
 * Root `metadata` for a kit: `%s | <kit>` title template, kit name (PascalCase
 * for a known slug) as the default title. Pass `overrides` to add description, icons and so on. A
 * string `title` becomes the default title; an object `title`
 * (default/template/absolute) is merged over the kit defaults.
 */
export function kitMetadata(kitName: string, overrides: Metadata = {}): Metadata {
  const { title, ...rest } = overrides;
  const name = kitDisplayName(kitName);
  const base = { default: name, template: `%s | ${name}` };
  if (typeof title === "string") return { ...rest, title: { ...base, default: title } };
  if (title && typeof title === "object") return { ...rest, title: { ...base, ...title } };
  return { ...rest, title: base };
}
