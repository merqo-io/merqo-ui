// esbuild's code splitting moves hook-using modules into directive-less
// `chunk-*.js` files, and a server entry that imports such a chunk crashes
// (React #441: useState is not a function). Every shared chunk that calls a
// React hook therefore gets its own "use client" so the RSC bundler treats it
// as a client boundary. Entry files already carry their real directives.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const HOOK =
  /\b(?:React\.)?use(?:State|Effect|LayoutEffect|Reducer|Ref|Callback|Memo|Context|Transition|DeferredValue|SyncExternalStore|Id)\b/;
const LEADING_TRIVIA = /^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)+/;
const DIRECTIVE = /^(["'])use client\1/;

export function markClientChunks(dist = "dist") {
  const marked = [];
  for (const name of readdirSync(dist)) {
    if (!/^chunk-.*\.js$/.test(name)) continue;
    const file = join(dist, name);
    const source = readFileSync(file, "utf8");
    if (DIRECTIVE.test(source.replace(LEADING_TRIVIA, "")) || !HOOK.test(source)) continue;
    writeFileSync(file, `"use client";\n${source}`);
    marked.push(name);
  }
  return marked;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const marked = markClientChunks();
  console.log(`mark-client-chunks: ${marked.length} chunk(s) marked`);
  for (const name of marked) console.log(`  ${name}`);
}
