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
const DIRECTIVE = /^\s*(["'])use client\1/;

export function markClientChunks(dist = "dist") {
  const marked = [];
  for (const name of readdirSync(dist)) {
    if (!/^chunk-.*\.js$/.test(name)) continue;
    const file = join(dist, name);
    const source = readFileSync(file, "utf8");
    if (DIRECTIVE.test(source) || !HOOK.test(source)) continue;
    writeFileSync(file, `"use client";\n${source}`);
    marked.push(name);
  }
  return marked;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`mark-client-chunks: ${markClientChunks().length} chunk(s) marked`);
}
