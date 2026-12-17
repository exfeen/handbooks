// Runs every simulation of a study book in Node, the way the page would:
// with the values each chapter and question sets, at both ends of every slider, with every
// choice picked, through the whole animation, at a phone's width and a desktop's, and after
// clicking everything clickable. Any error, NaN, undefined or broken SVG fails the run.
//
//   node test/studybook-sims-check.mjs aptitude            every simulation of a book
//   node test/studybook-sims-check.mjs aptitude q04 q05    only those used in these chapters
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const ROOT = new URL("..", import.meta.url).pathname;
const [book, ...only] = process.argv.slice(2);
if (!book) { console.log("name a book: node test/studybook-sims-check.mjs aptitude | web-apis [chapter ids]"); process.exit(1); }
const FOLDER = ROOT + "content/" + book + "/", SHARED = ROOT + "content/studybook/";
const ctx = vm.createContext({ console, Math, Number, String, Object, Array, JSON, isNaN, isFinite });
vm.runInContext(readFileSync(SHARED + "core.js", "utf8"), ctx, { filename: "core.js" });
vm.runInContext(readFileSync(SHARED + "common.js", "utf8"), ctx, { filename: "common.js" });
// With chapters named, only their own simulation files are loaded (and the shared ones).
const mine = (f) => !only.length || only.some((c) => f.startsWith(c));
for (const f of readdirSync(FOLDER + "sims").filter((f) => f.endsWith(".js") && mine(f)).sort()) {
  vm.runInContext(readFileSync(FOLDER + "sims/" + f, "utf8"), ctx, { filename: "sims/" + f });
}
const APT = ctx.APT;
const uses = JSON.parse(execFileSync("python3", [ROOT + ".github/scripts/studybook.py", book, "--uses", ...only], { encoding: "utf8" }));

const problems = [];
let runs = 0;
const VOID = new Set(["path", "circle", "polygon", "rect", "line", "ellipse", "polyline", "br", "img", "input", "hr", "use", "stop"]);
function wellFormed(markup) {
  const stack = [];
  for (const m of markup.matchAll(/<(\/?)([a-zA-Z][\w-]*)[^>]*?(\/?)>/g)) {
    const [, close, tag, self] = m;
    if (self || (!close && VOID.has(tag))) continue;
    if (!close) stack.push(tag);
    else if (stack.pop() !== tag) return `</${tag}> does not close an open <${tag}>`;
  }
  return stack.length ? `<${stack.pop()}> is never closed` : "";
}
function look(where, out, kind) {
  if (typeof out !== "string") return problems.push(`${where}: ${kind} gave ${typeof out}, not text`);
  // "null" is a real JSON value in the Web & APIs book, so there it only counts inside an attribute
  const bad = out.match(book === "aptitude" ? /NaN|undefined|Infinity|\[object |null/ : /NaN|undefined|Infinity|\[object |="null"/);
  if (bad) problems.push(`${where}: ${kind} shows "${bad[0]}": ${out.slice(Math.max(0, bad.index - 60), bad.index + 40)}`);
  const broken = wellFormed(out);
  if (broken) problems.push(`${where}: ${kind}: ${broken}`);
}
function run(where, def, v, t, W) {
  runs++;
  try {
    look(where, def.draw(v, t, W), "draw");
    const lines = def.work ? def.work(v, t) : [];
    if (!Array.isArray(lines)) return problems.push(`${where}: work must give an array of lines`);
    lines.forEach((l) => look(where, l, "work"));
  } catch (e) {
    problems.push(`${where}: ${e.message}`);
  }
}
const copy = (v) => JSON.parse(JSON.stringify(v));

for (const use of uses) {
  const def = APT.sims[use.sim];
  const at = `${use.where} [${use.sim}]`;
  if (!def) { problems.push(`${at}: no such simulation`); continue; }
  let first;
  try { first = APT.start(def, use.set); } catch (e) { problems.push(`${at}: ${e.message}`); continue; }
  const lines = typeof def.height === "function" ? def.height(first.v) : def.height;
  if (lines != null && !(Number.isInteger(lines) && lines > 0)) problems.push(`${at}: height is a whole number of lines, not ${lines}`);
  if (!def.html && def.height == null) problems.push(`${at}: give a height in lines`);
  const times = def.play ? [0, 0.1, 0.33, 0.5, 0.77, 0.99, 1] : [1];
  for (const W of [300, 720]) for (const t of times) run(`${at} at ${W}px, t=${t}`, def, copy(first.v), t, W);
  // every slider at both ends and in the middle, every choice, one at a time
  for (const [k, c] of Object.entries(first.ctl)) {
    const values = c.pick ? c.pick : [c.min, c.max, (c.min + c.max) / 2];
    for (const x of values) {
      const v = copy(first.v);
      v[k] = x;
      for (const t of def.play ? [0, 0.5, 1] : [1]) run(`${at} with ${k}=${x}, t=${t}`, def, v, t, 300);
    }
  }
  // all sliders at their lowest, then all at their highest
  for (const end of ["min", "max"]) {
    const v = copy(first.v);
    for (const [k, c] of Object.entries(first.ctl)) if (!c.pick) v[k] = c[end];
    run(`${at} with every slider at its ${end}`, def, v, 1, 720);
  }
  // click whatever can be clicked, a few rounds, in order and backwards
  if (def.click) {
    for (const order of ["forward", "backward"]) {
      const v = copy(first.v);
      for (let round = 0; round < 12; round++) {
        const ids = [...def.draw(v, 1, 720).matchAll(/data-hit="([^"]*)"/g)].map((m) => m[1]);
        if (!ids.length) break;
        const id = order === "forward" ? ids[round % ids.length] : ids[ids.length - 1 - (round % ids.length)];
        try { def.click(v, id); } catch (e) { problems.push(`${at}: click ${id}: ${e.message}`); break; }
        run(`${at} after clicking ${id}`, def, v, 1, 720);
      }
    }
  }
}
const unused = Object.keys(APT.sims).filter((n) => !uses.some((u) => u.sim === n));
if (!only.length && unused.length) console.log(`not used on any page yet: ${unused.join(", ")}`);
if (problems.length) {
  console.log([...new Set(problems)].slice(0, 40).join("\n"));
  console.log(`${problems.length} problems in ${runs} runs`);
  process.exit(1);
}
console.log(`${uses.length} simulations on the pages, ${runs} runs: all fine`);
