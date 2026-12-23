// The flow analysis behind `merqoAdminAccess`: whether a function reaches the
// access check before it runs anything else.

export type Node = {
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
  optional?: boolean;
  computed?: boolean;
  operator?: string;
  key?: Node;
};

export type Config = {
  checks: Set<string>;
  runners: Set<string>;
  params: Set<string>;
};

/** What a piece of code does first: check access, read something, or neither. */
type Verdict = "checked" | "blocked" | "clean";

const NAVIGATION = new Set(["redirect", "permanentRedirect", "notFound"]);
// The whole allow list of what may run before the check, all of it on the
// function's own arguments: these methods, and these built-in conversions.
const OWN_METHODS = new Set([
  "json",
  "formData",
  "text",
  "arrayBuffer",
  "blob",
  "get",
  "getAll",
  "has",
]);
const CONVERSIONS = new Set([
  "Number",
  "String",
  "Boolean",
  "decodeURIComponent",
]);
const LOGICAL_ASSIGNMENTS = new Set(["&&=", "||=", "??="]);
export const FUNCTION_TYPES = new Set([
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
export const TYPE_DECLARATIONS = new Set([
  "TSInterfaceDeclaration",
  "TSTypeAliasDeclaration",
  "TSDeclareFunction",
]);

export function unwrap(node: Node): Node {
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

const invokes = (node: Node) =>
  [
    "CallExpression",
    "NewExpression",
    "TaggedTemplateExpression",
    "ImportExpression",
  ].includes(node.type);

/** Anything that runs code or waits, wherever it appears. */
const effects = (node: Node) => invokes(node) || awaits(node);

// Markup whose server components fetch their own data once it is returned.
const renders = (node: Node) =>
  node.type === "JSXElement" || node.type === "JSXFragment";

// Each of these starts or hands back work that the access check has not covered.
function reads(node: Node, config: Config): boolean {
  if (node.type === "AwaitExpression")
    return !isOwnInput(node.argument as Node, config);
  if (awaits(node)) return true;
  if (node.type === "ReturnStatement")
    return !!node.argument && some(node.argument, renders);
  return invokes(node) && !isOwnInput(node, config);
}

function isOwnValue(node: Node, config: Config): boolean {
  const value = unwrap(node);
  if (value.type !== "MemberExpression") {
    return (
      value.type === "Identifier" && config.params.has(value.name as string)
    );
  }
  if (value.computed && some(value.property as Node, effects)) return false;
  return isOwnValue(value.object as Node, config);
}

// `Promise.all`, a built-in conversion or a parsing method, on own input only.
function isOwnCall(call: Node, config: Config): boolean {
  const callee = unwrap(call.callee as Node);
  const args = call.arguments ?? [];
  const own = (item: Node | null) => !!item && isOwnInput(item, config);
  if (callee.type === "Identifier") {
    return CONVERSIONS.has(callee.name as string) && args.every(own);
  }
  if (callee.type !== "MemberExpression" || callee.computed) return false;
  const method = callee.property?.name ?? "";
  const object = callee.object as Node;
  if (object.name === "Promise" && method === "all") {
    const [list] = args;
    return list?.type === "ArrayExpression" && (list.elements ?? []).every(own);
  }
  return (
    OWN_METHODS.has(method) && isOwnValue(object, config) && args.every(own)
  );
}

/**
 * Taking apart a function's own arguments or request reads only what the caller
 * sent, so it may come before the check. Next pages await `params` and
 * `searchParams` this way. Every other call counts as a read, awaited or not:
 * an un-awaited one has already started.
 */
function isOwnInput(node: Node, config: Config): boolean {
  const value = unwrap(node);
  if (value.type === "Literal") return true;
  if (value.type === "CallExpression") return isOwnCall(value, config);
  return isOwnValue(value, config);
}

function isCallTo(node: Node, names: Set<string>): boolean {
  const call = unwrap(node);
  // `check?.()` is skipped when the function is missing, so it checks nothing.
  if (call.type !== "CallExpression" || call.optional) return false;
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

// Whether an optional link earlier in the chain can skip the rest of it.
function shortCircuits(node: Node): boolean {
  if (node.optional) return true;
  const link = node.type === "CallExpression" ? node.callee : node.object;
  return !!link && shortCircuits(unwrap(link));
}

/** The part of a node that always runs, and the parts that may not. */
function branches(node: Node): [Node, Node[]] | undefined {
  const { type } = node;
  if (type === "ConditionalExpression") {
    const { test, consequent, alternate } = node as Node & {
      consequent: Node;
      alternate: Node;
    };
    return [test as Node, [consequent, alternate]];
  }
  if (type === "LogicalExpression" || type === "AssignmentPattern") {
    return [node.left as Node, [node.right as Node]];
  }
  if (
    type === "AssignmentExpression" &&
    LOGICAL_ASSIGNMENTS.has(node.operator as string)
  ) {
    return [node.left as Node, [node.right as Node]];
  }
  if (type === "CallExpression" && shortCircuits(node)) {
    return [node.callee as Node, node.arguments ?? []];
  }
  if (type === "MemberExpression" && node.computed && shortCircuits(node)) {
    return [node.object as Node, [node.property as Node]];
  }
  return undefined;
}

// A declarator's value is worked out before its pattern takes it apart.
function parts(node: Node): Node[] {
  if (node.type !== "VariableDeclarator") return children(node);
  return [node.init, node.id].filter(isNode);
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
  const split = branches(node);
  const inner = split
    ? conditional(...split, config)
    : inOrder(parts(node), config);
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
  return some(value, renders) ? "blocked" : "clean";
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

export function paramNames(pattern: Node): string[] {
  if (pattern.type === "Identifier") return [pattern.name as string];
  if (pattern.type === "AssignmentPattern")
    return paramNames(pattern.left as Node);
  if (pattern.type === "Property") return paramNames(pattern.value as Node);
  return children(pattern).flatMap(paramNames);
}

export function checksFirst(
  fn: Node,
  options: Omit<Config, "params">,
): boolean {
  const patterns = fn.params ?? [];
  const config = { ...options, params: new Set(patterns.flatMap(paramNames)) };
  // Defaults and computed keys run before the body does.
  if (patterns.some((pattern) => some(pattern, (node) => reads(node, config))))
    return false;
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
export function onlyNavigates(fn: Node): boolean {
  if ((fn.params ?? []).some((pattern) => some(pattern, effects))) return false;
  const body = fn.body as Node;
  let expression: Node | null | undefined = body;
  if (body.type === "BlockStatement") {
    const [only, ...rest] = body.body as Node[];
    if (rest.length > 0 || !only) return false;
    expression =
      only.type === "ReturnStatement" ? only.argument : only.expression;
  }
  if (!expression || !isCallTo(expression, NAVIGATION)) return false;
  return !(unwrap(expression).arguments ?? []).some((argument) =>
    some(argument, effects),
  );
}
