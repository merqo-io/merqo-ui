import type { Linter, Rule } from "eslint";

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

type Node = {
  type: string;
  name?: string;
  value?: unknown;
  body?: Node | Node[];
  expression?: Node;
  argument?: Node | null;
  arguments?: Node[];
  callee?: Node;
  object?: Node;
  property?: Node;
  params?: Node[];
  id?: Node | null;
  init?: Node | null;
  left?: Node;
  right?: Node;
  test?: Node;
  elements?: (Node | null)[];
  properties?: Node[];
  declaration?: Node | null;
  declarations?: Node[];
  specifiers?: Node[];
  source?: Node | null;
  local?: Node;
  exported?: Node;
  kind?: string;
  exportKind?: string;
  importKind?: string;
  directive?: string;
  await?: boolean;
};

type Config = {
  checks: Set<string>;
  runners: Set<string>;
  params: Set<string>;
};

/** What a piece of code does first: check access, read something, or neither. */
type Verdict = "checked" | "blocked" | "clean";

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
const NAVIGATION = new Set(["redirect", "permanentRedirect", "notFound"]);
const REQUEST_READERS = new Set([
  "json",
  "formData",
  "text",
  "arrayBuffer",
  "blob",
]);
const PROMISE_CHAIN = new Set(["then", "catch", "finally"]);
const FUNCTION_TYPES = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
]);
const TYPE_WRAPPERS = new Set([
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
  "TSTypeAssertion",
  "TSInstantiationExpression",
  "ChainExpression",
]);
const TYPE_DECLARATIONS = new Set([
  "TSInterfaceDeclaration",
  "TSTypeAliasDeclaration",
  "TSDeclareFunction",
]);

function unwrap(node: Node): Node {
  return TYPE_WRAPPERS.has(node.type) && node.expression
    ? unwrap(node.expression)
    : node;
}

function isNode(value: unknown): value is Node {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Node).type === "string"
  );
}

// `parent` points back up the tree, and type annotations run nothing.
function children(node: Node): Node[] {
  return Object.entries(node)
    .filter(
      ([key]) =>
        !["parent", "typeAnnotation", "returnType", "typeArguments"].includes(
          key,
        ),
    )
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter(isNode);
}

/** Whether any node below, outside nested functions, matches. */
function some(node: Node, matches: (node: Node) => boolean): boolean {
  if (FUNCTION_TYPES.has(node.type)) return false;
  return matches(node) || children(node).some((child) => some(child, matches));
}

const awaits = (node: Node) =>
  node.type === "AwaitExpression" ||
  (node.type === "ForOfStatement" && node.await === true) ||
  (node.type === "VariableDeclaration" && node.kind === "await using");

const calls = (node: Node) =>
  ["CallExpression", "NewExpression", "TaggedTemplateExpression"].includes(
    node.type,
  );

// What a returned value can set running: a call, or markup whose server
// components fetch their own data.
const runs = (node: Node) =>
  calls(node) || node.type === "JSXElement" || node.type === "JSXFragment";

// Each of these starts or hands back work that the access check has not covered.
function reads(node: Node, config: Config): boolean {
  if (node.type === "AwaitExpression")
    return !readsOwnInput(node.argument as Node, config);
  if (awaits(node)) return true;
  if (node.type === "ReturnStatement")
    return !!node.argument && some(node.argument, runs);
  if (node.type !== "CallExpression") return false;
  const callee = unwrap(node.callee as Node);
  return (
    FUNCTION_TYPES.has(callee.type) ||
    (callee.type === "MemberExpression" &&
      PROMISE_CHAIN.has(callee.property?.name ?? ""))
  );
}

function isOwnValue(node: Node, config: Config): boolean {
  const value = unwrap(node);
  if (value.type === "MemberExpression")
    return isOwnValue(value.object as Node, config);
  return value.type === "Identifier" && config.params.has(value.name as string);
}

/**
 * Awaiting a function's own arguments, or parsing its own request, reads only
 * what the caller sent, so it may come before the check. Next pages await
 * `params` and `searchParams` this way.
 */
function readsOwnInput(node: Node, config: Config): boolean {
  if (isOwnValue(node, config)) return true;
  const call = unwrap(node);
  if (call.type !== "CallExpression") return false;
  const callee = unwrap(call.callee as Node);
  if (callee.type !== "MemberExpression") return false;
  const method = callee.property?.name ?? "";
  const args = call.arguments ?? [];
  if (callee.object?.name === "Promise" && method === "all") {
    const [list] = args;
    return (
      list?.type === "ArrayExpression" &&
      (list.elements ?? []).every((item) => !!item && isOwnValue(item, config))
    );
  }
  return (
    args.length === 0 &&
    REQUEST_READERS.has(method) &&
    isOwnValue(callee.object as Node, config)
  );
}

function isCallTo(node: Node, names: Set<string>): boolean {
  const call = unwrap(node);
  if (call.type !== "CallExpression") return false;
  const callee = unwrap(call.callee as Node);
  return callee.type === "Identifier" && names.has(callee.name as string);
}

function inOrder(nodes: Node[], config: Config): Verdict {
  for (const node of nodes) {
    const verdict = scan(node, config);
    if (verdict !== "clean") return verdict;
  }
  return "clean";
}

// A branch that may not run cannot be the check, and any read in it counts.
function conditional(always: Node, branches: Node[], config: Config): Verdict {
  const first = scan(always, config);
  if (first !== "clean") return first;
  return branches.some((branch) => some(branch, (node) => reads(node, config)))
    ? "blocked"
    : "clean";
}

/** Walks an expression in evaluation order. */
function scan(node: Node, config: Config): Verdict {
  if (FUNCTION_TYPES.has(node.type)) return "clean";
  if (node.type === "AwaitExpression") {
    const awaited = unwrap(node.argument as Node);
    if (isCallTo(awaited, config.checks) || isCallTo(awaited, config.runners)) {
      // The arguments run before the call does.
      const before = inOrder(awaited.arguments ?? [], config);
      return before === "clean" ? "checked" : before;
    }
  }
  if (node.type === "ConditionalExpression") {
    const { test, consequent, alternate } = node as Node & {
      consequent: Node;
      alternate: Node;
    };
    return conditional(test as Node, [consequent, alternate], config);
  }
  if (node.type === "LogicalExpression") {
    return conditional(node.left as Node, [node.right as Node], config);
  }
  const inner = inOrder(children(node), config);
  if (inner !== "clean") return inner;
  return reads(node, config) ? "blocked" : "clean";
}

function returned(value: Node, config: Config): Verdict {
  const call = unwrap(value);
  if (isCallTo(call, config.runners)) {
    const before = inOrder(call.arguments ?? [], config);
    return before === "clean" ? "checked" : before;
  }
  const verdict = scan(value, config);
  if (verdict !== "clean") return verdict;
  return some(value, runs) ? "blocked" : "clean";
}

function statement(node: Node, config: Config): Verdict {
  if (FUNCTION_TYPES.has(node.type) || TYPE_DECLARATIONS.has(node.type))
    return "clean";
  if (node.type === "ExpressionStatement")
    return scan(node.expression as Node, config);
  if (node.type === "VariableDeclaration" && node.kind !== "await using") {
    return inOrder(node.declarations ?? [], config);
  }
  if (node.type === "ReturnStatement") {
    return node.argument ? returned(node.argument, config) : "clean";
  }
  // Blocks, branches and loops may not run, so a check inside one never counts.
  return some(node, (inner) => reads(inner, config)) ? "blocked" : "clean";
}

function paramNames(pattern: Node): string[] {
  if (pattern.type === "Identifier") return [pattern.name as string];
  if (pattern.type === "AssignmentPattern")
    return paramNames(pattern.left as Node);
  if (pattern.type === "Property") return paramNames(pattern.value as Node);
  return children(pattern).flatMap(paramNames);
}

function checksFirst(fn: Node, options: Omit<Config, "params">): boolean {
  const config = {
    ...options,
    params: new Set((fn.params ?? []).flatMap(paramNames)),
  };
  const body = fn.body as Node;
  if (body.type !== "BlockStatement")
    return returned(body, config) === "checked";
  for (const node of body.body as Node[]) {
    const verdict = statement(node, config);
    if (verdict !== "clean") return verdict === "checked";
  }
  return false;
}

// A page that only sends the visitor elsewhere reads nothing to protect.
function onlyNavigates(fn: Node): boolean {
  const body = fn.body as Node;
  let expression: Node | null | undefined = body;
  if (body.type === "BlockStatement") {
    const [only, ...rest] = body.body as Node[];
    if (rest.length > 0 || !only) return false;
    expression =
      only.type === "ReturnStatement" ? only.argument : only.expression;
  }
  return (
    !!expression &&
    isCallTo(expression, NAVIGATION) &&
    !some(expression, awaits)
  );
}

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
    return (name) => ["default", "generateMetadata", "*"].includes(name);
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
        "'{{name}}' must run the access check first: await {{checks}}() before anything else is awaited, outside any condition.",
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
