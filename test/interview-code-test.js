// Runs every JavaScript answer in the system design interview chapters.
//
//   node test/interview-code-test.js
//
// Each ```js block must run, and the ```test block after it must pass.
// Blocks in one answer share a scope, so a test can use what they define.

const fs = require("fs"), path = require("path"), assert = require("assert"), vm = require("vm");
const folder = path.join(__dirname, "..", "content", "system-design");

(async () => {
  let ran = 0, tested = 0;
  const failed = [], untested = [];
  for (const file of fs.readdirSync(folder).filter((f) => f.endsWith(".md")).sort()) {
    for (const answer of fs.readFileSync(path.join(folder, file), "utf8").split(/^### /m).slice(1)) {
      const title = answer.split("\n", 1)[0];
      const blocks = [...answer.matchAll(/^```(js|test)\b[^\n]*\n([\s\S]*?)^```/gm)];
      if (!blocks.length) continue;
      const code = blocks.map((b) => b[2]).join("\n");
      ran++;
      if (blocks.some((b) => b[1] === "test")) tested++; else untested.push(`${file}: ${title}`);
      try {
        const run = vm.runInNewContext(`(async () => {"use strict";\n${code}\n})`, { assert, console, setTimeout, clearTimeout, setInterval, clearInterval, setImmediate, queueMicrotask, performance, structuredClone, require, Buffer, process, URL, AbortController }, { filename: title });
        await Promise.race([run(), new Promise((_, no) => setTimeout(() => no(new Error("took over 5 s")), 5000).unref())]);
      } catch (e) {
        failed.push(`${file}: ${title}\n    ${e.stack.split("\n").slice(0, 4).join("\n    ")}`);
      }
    }
  }
  for (const f of failed) console.log("FAIL  " + f);
  for (const u of untested) console.log("NO TEST  " + u);
  console.log(`${ran} code answers run, ${tested} with checks, ${failed.length} failed`);
  process.exit(failed.length || untested.length ? 1 : 0);
})();
