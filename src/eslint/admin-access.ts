import type { Linter, Rule } from "eslint";
import {
  checksFirst,
  FUNCTION_TYPES,
  onlyNavigates,
  paramNames,
  TYPE_DECLARATIONS,
  unwrap,
  type Node,
} from "./admin-access-flow";

export type MerqoAdminAccessOptions = {
  /** Functions that must be awaited first. Default: `["requireAdmin"]`. */
  accessChecks?: string[];
  /**
   * Functions that check access themselves before doing anything, such as
   * runners made by `createAdminAction`. Awaiting or returning a call to one
   * first is enough. Default: none.
   */
  runners?: string[];
  /** Default: `"error"`. */
  severity?: "error" | "warn";
};

const SOURCE_FILE = /\.[cm]?[jt]sx?$/;
const TEST_FILE = /\.(?:test|spec)\.|\/__(?:tests|mocks)__\//;
const ADMIN_FILE = /(?:^|\/)app\/(?:\[[^\]/]+\]\/)?admin\//;
const ROUTE_GROUP = /\/\([^/.][^/]*\)(?=\/)/g;
const HTTP_METHODS = [
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
];
const PAGE_EXPORTS = ["default", "generateMetadata", "generateViewport", "*"];
const isUseServer = (body: Node[]) =>
  body.some((node) => node.directive === "use server");

function isInlineAction(fn: Node): boolean {
  const body = fn.body as Node;
  return body.type === "BlockStatement" && isUseServer(body.body as Node[]);
}

type Resolved = Node | "unknown" | "value";

// The names one top-level statement binds for good.
function bindings(top: Node): [string, Node][] {
  const node = top.type === "ExportNamedDeclaration" ? top.declaration : top;
  if (node?.type === "FunctionDeclaration" && node.id)
    return [[node.id.name as string, node]];
  // A `let` or `var` can be reassigned to something unchecked.
  if (node?.type !== "VariableDeclaration" || node.kind !== "const") return [];
  return (node.declarations ?? []).flatMap(({ id, init }) =>
    id?.type === "Identifier" && init
      ? [[id.name as string, init] as [string, Node]]
      : [],
  );
}

/** Top-level names that can be followed to what they hold. */
function declarations(program: Node[]): Map<string, Node> {
  return new Map(program.flatMap(bindings));
}

function resolve(
  node: Node,
  names: Map<string, Node>,
  seen = new Set<string>(),
): Resolved {
  const value = unwrap(node);
  if (FUNCTION_TYPES.has(value.type)) return value;
  if (value.type === "Literal" || value.type === "TemplateLiteral")
    return "value";
  const name = value.type === "Identifier" ? (value.name as string) : undefined;
  const target =
    name === undefined || seen.has(name) ? undefined : names.get(name);
  if (name === undefined || target === undefined) return "unknown";
  return resolve(target, names, seen.add(name));
}

type ExportedEntry = { name: string; node: Node; value?: Node };

const exportedName = (node: Node | undefined) =>
  String(node?.name ?? node?.value);

/** Every runtime export, with the node to follow when it is declared here. */
function exportsOf(top: Node): ExportedEntry[] {
  if (top.exportKind === "type") return [];
  if (top.type === "ExportAllDeclaration") return [{ name: "*", node: top }];
  if (top.type === "ExportDefaultDeclaration") {
    return [{ name: "default", node: top, value: top.declaration as Node }];
  }
  if (top.type !== "ExportNamedDeclaration") return [];
  const declaration = top.declaration;
  if (!declaration) {
    return (top.specifiers ?? [])
      .filter((specifier) => specifier.exportKind !== "type")
      .map((specifier) => ({
        name: exportedName(specifier.exported),
        node: specifier,
        value: top.source ? undefined : specifier.local,
      }));
  }
  if (TYPE_DECLARATIONS.has(declaration.type)) return [];
  if (declaration.type === "VariableDeclaration") {
    return (declaration.declarations ?? []).flatMap(({ id, init }) => {
      const target = id as Node;
      if (target.type === "Identifier") {
        const value =
          declaration.kind === "const" ? (init ?? undefined) : undefined;
        return [{ name: target.name as string, node: target, value }];
      }
      return paramNames(target).map((name) => ({ name, node: target }));
    });
  }
  return [
    {
      name: exportedName(declaration.id ?? undefined),
      node: declaration,
      value: declaration,
    },
  ];
}

// Which exports of this file a request can reach.
function guardedExports(
  file: string,
  isActions: boolean,
): (name: string) => boolean {
  const base = file.slice(file.lastIndexOf("/") + 1).replace(SOURCE_FILE, "");
  if (isActions) return () => true;
  if (base === "page" || base === "layout") {
    return (name) => PAGE_EXPORTS.includes(name);
  }
  if (base === "route")
    return (name) => name === "*" || HTTP_METHODS.includes(name);
  return () => false;
}

function isAdminFile(file: string): boolean {
  return (
    SOURCE_FILE.test(file) &&
    !TEST_FILE.test(file) &&
    ADMIN_FILE.test(file.replace(ROUTE_GROUP, ""))
  );
}

/** Holds every export a request can reach to the access check. */
function verifyExports(
  program: Node[],
  file: string,
  report: (node: Node, name: string, messageId: "unresolved") => void,
  verify: (fn: Node, name: string) => void,
) {
  const isActions = isUseServer(program);
  const guarded = guardedExports(file, isActions);
  const isRender = !isActions && !/\/route\.[^/]+$/.test(file);
  const names = declarations(program);
  for (const entry of program
    .flatMap(exportsOf)
    .filter(({ name }) => guarded(name))) {
    const target = entry.value ? resolve(entry.value, names) : "unknown";
    // A constant such as a string is not something a request can run.
    if (target === "value") continue;
    if (target === "unknown") report(entry.node, entry.name, "unresolved");
    else if (!(isRender && entry.name === "default" && onlyNavigates(target))) {
      verify(target, entry.name);
    }
  }
}

const rule: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [
      {
        type: "object",
        properties: {
          accessChecks: {
            type: "array",
            items: { type: "string" },
            minItems: 1,
          },
          runners: { type: "array", items: { type: "string" } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      unchecked:
        "'{{name}}' must run the access check first: await {{checks}}() before anything else is awaited or called, outside any condition.",
      unresolved:
        "The access check in '{{name}}' cannot be verified. Declare it in this file as a plain function that awaits {{checks}}() first.",
    },
  },
  create(context) {
    const file = context.filename.replace(/\\/g, "/");
    if (!isAdminFile(file)) return {};
    const options = (context.options[0] ?? {}) as MerqoAdminAccessOptions;
    const accessChecks = options.accessChecks ?? ["requireAdmin"];
    const config = {
      checks: new Set(accessChecks),
      runners: new Set(options.runners ?? []),
    };
    const checks = accessChecks.join("() or ");
    const reported = new Set<Node>();

    function report(
      node: Node,
      name: string,
      messageId: "unchecked" | "unresolved",
    ) {
      reported.add(node);
      context.report({
        node: node as unknown as Rule.Node,
        messageId,
        data: { name, checks },
      });
    }

    function verify(fn: Node, name: string) {
      if (!reported.has(fn) && !checksFirst(fn, config))
        report(fn, name, "unchecked");
    }

    function inline(node: unknown) {
      const fn = node as Node;
      if (isInlineAction(fn)) verify(fn, fn.id?.name ?? "use server function");
    }

    return {
      "Program:exit"(node) {
        verifyExports(node.body as unknown as Node[], file, report, verify);
      },
      "FunctionDeclaration:exit": inline,
      "FunctionExpression:exit": inline,
      "ArrowFunctionExpression:exit": inline,
    };
  },
};

/**
 * Flags pages, layouts, route handlers and server actions under `app/admin`
 * that do not check access before anything else. It fails closed: an export it
 * cannot follow is reported. Not part of `merqoEslintPreset`: each kit turns it
 * on and names its own access check.
 */
export function merqoAdminAccess({
  accessChecks,
  runners,
  severity = "error",
}: MerqoAdminAccessOptions = {}): Linter.Config[] {
  const options = {
    ...(accessChecks && { accessChecks }),
    ...(runners && { runners }),
  };
  return [
    {
      name: "merqo/admin-access",
      files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
      // Its own namespace: ESLint rejects one plugin name defined twice.
      plugins: { "merqo-admin": { rules: { "access-check": rule } } },
      rules: { "merqo-admin/access-check": [severity, options] },
    },
  ];
}
