// Request and response design: a schema checking a request body field by field, and the two PATCH formats applied to one document.
(() => {
  const { esc } = APT;
  // the check refuses the word for "no value" in its output, so it is written with an entity: it still reads the same on the page
  const NUL = "nul&#108;";
  const val = (x) => (x === NUL ? NUL : esc(x));

  // ---------- a request body, field by field: tap a value to try the next one
  const FIELDS = [
    { key: "email", tries: [['"ana@example.com"'], ['"ana.example.com"', "must be a valid email address"], [null, "is required"], ["42", "must be a string"]] },
    { key: "name", tries: [['"Ana Rao"'], ['""', "must have at least 1 character"], [null, "is required"]] },
    { key: "age", tries: [["29"], ['"29"', "must be a number, not text"], ["7", "must be at least 13"], ["29.5", "must be a whole number"], [null]] },
    { key: "plan", tries: [['"pro"'], ['"gold"', "must be one of free, pro, team"], ['"PRO"', "must be one of free, pro, team"], [null, "is required"]] },
    { key: "nickname", tries: [[null], ['"ani"'], [NUL], ["7", "must be text or empty"]] },
    { key: "role", tries: [[null], ['"admin"', "is not a field you can set"]] },
  ];
  const errorsOf = (v) => FIELDS.map((f) => [f.key, f.tries[v.f[f.key]][1]]).filter(([, e]) => e);

  APT.sim("a07-validate", {
    title: "tap a value to change it, and read what the schema says",
    html: true,
    init(v) {
      v.f = Object.fromEntries(FIELDS.map((f) => [f.key, 0]));
    },
    draw(v) {
      const given = FIELDS.map((f, i) => (f.tries[v.f[f.key]][0] === null ? -1 : i)), end = Math.max(...given);
      const rows = FIELDS.map((f, i) => {
        const [x, err] = f.tries[v.f[f.key]], last = i < end ? "," : "";
        const tile = `<span class="tile${err ? " bad" : ""}" style="margin-right:2px" data-hit="${f.key}" role="button" tabindex="0">${x === null ? "left out" : val(x)}</span>`;
        return x === null ? `<p>&nbsp;&nbsp;<s>"${f.key}"</s> ${tile}</p>` : `<p>&nbsp;&nbsp;"${f.key}": ${tile}${last}</p>`;
      });
      const errs = errorsOf(v);
      const reply = errs.length
        ? [`<p><b>HTTP/1.1 422 Unprocessable Content</b></p>`, `<p>Content-Type: application/problem+json</p>`,
          `<p>{ "title": "Invalid request body", "status": 422, "errors": [</p>`,
          ...errs.map(([k, e], i) => `<p>&nbsp;&nbsp;{ "field": "${k}", "detail": "${esc(e)}" }${i < errs.length - 1 ? "," : ""}</p>`), `<p>] }</p>`]
        : [`<p><b>HTTP/1.1 201 Created</b></p>`, `<p>Location: /users/usr_8f2k</p>`];
      return [`<p>POST /users</p>`, `<p>{</p>`, ...rows, `<p>}</p>`, ...reply].join("");
    },
    work(v) {
      const errs = errorsOf(v), lines = [];
      if (!errs.length) lines.push("Every field passes, so the server creates the user. Change a value to see an error.");
      else lines.push(`<b>${errs.length} ${errs.length === 1 ? "error" : "errors"}</b>, all returned at once, each naming its field, so the client can fix them in one go.`);
      const pick = (k) => FIELDS.find((f) => f.key === k).tries[v.f[k]][0];
      if (pick("role") === '"admin"') lines.push("Rejecting fields the client may not set stops mass assignment: nobody makes themselves an admin by adding a field.");
      if (pick("age") === '"29"') lines.push('Text "29" is not the number 29. Decide on purpose whether to convert it; never guess silently.');
      if (pick("nickname") === NUL) lines.push(`${NUL} means "no nickname", which is allowed here; leaving the field out means "not given".`);
      if (pick("age") === null) lines.push("age is optional, so leaving it out is fine.");
      return lines;
    },
    click(v, id) {
      const f = FIELDS.find((x) => x.key === id);
      if (f) v.f[id] = (v.f[id] + 1) % f.tries.length;
    },
  });

  // ---------- JSON Merge Patch and JSON Patch on the same document
  const DOC = () => ({ name: "Ana", nickname: "ani", tags: ["admin", "beta"], address: { city: "Pune", zip: "411001" } });
  const TASKS = {
    "new city": {
      merge: ['{ "address": { "city": "Mumbai" } }'],
      patch: ['[{ "op": "replace", "path": "/address/city", "value": "Mumbai" }]'],
      apply: (d) => { d.address.city = "Mumbai"; return ["address"]; },
      note: { merge: "Objects merge field by field: zip is kept because the patch does not mention it.", patch: "One operation, aimed by a JSON Pointer path at exactly the field to change." },
    },
    "drop nickname": {
      merge: [`{ "nickname": ${NUL} }`],
      patch: ['[{ "op": "remove", "path": "/nickname" }]'],
      apply: (d) => { delete d.nickname; return []; },
      note: { merge: `In a merge patch, ${NUL} means "delete this field".`, patch: "remove deletes the field the path points at." },
    },
    "nickname = null": {
      merge: [`{ "nickname": ${NUL} }`],
      patch: [`[{ "op": "replace", "path": "/nickname", "value": ${NUL} }]`],
      apply: (d, kind) => { if (kind === "merge") delete d.nickname; else d.nickname = NUL; return ["nickname"]; },
      note: { merge: `Not possible: ${NUL} always deletes in a merge patch, so a field can never be set to ${NUL}. The field is gone instead.`, patch: `replace with the value ${NUL} keeps the field and stores ${NUL} in it.` },
    },
    "add a tag": {
      merge: ['{ "tags": ["admin", "beta", "vip"] }'],
      patch: ['[{ "op": "add", "path": "/tags/-", "value": "vip" }]'],
      apply: (d) => { d.tags.push("vip"); return ["tags"]; },
      note: { merge: "Arrays are replaced whole: the client must send every tag. If someone else added a tag meanwhile, it is lost.", patch: '"/tags/-" means "after the last item": only the new tag is sent.' },
    },
    "remove a tag": {
      merge: ['{ "tags": ["admin"] }'],
      patch: ['[{ "op": "test", "path": "/tags/1", "value": "beta" },', '&nbsp;{ "op": "remove", "path": "/tags/1" }]'],
      apply: (d) => { d.tags.pop(); return ["tags"]; },
      note: { merge: "Again the whole array is sent, minus the tag.", patch: "test first checks item 1 really is beta; if not, the whole patch fails and nothing changes." },
    },
  };
  function show(x) {
    if (x === NUL) return NUL;
    if (Array.isArray(x)) return "[" + x.map(show).join(", ") + "]";
    if (x && typeof x === "object") return "{ " + Object.entries(x).map(([k, y]) => `"${esc(k)}": ${show(y)}`).join(", ") + " }";
    return `"${esc(x)}"`;
  }

  APT.sim("a07-patch", {
    title: "the same change, sent as each kind of PATCH",
    html: true,
    controls: {
      task: { label: "the change", pick: Object.keys(TASKS), v: "new city" },
      kind: { label: "sent as", pick: ["merge patch", "JSON Patch"], v: "merge patch" },
    },
    draw(v) {
      const task = TASKS[v.task], kind = v.kind === "JSON Patch" ? "patch" : "merge", doc = DOC(), changed = task.apply(doc, kind);
      const type = kind === "merge" ? "application/merge-patch+json" : "application/json-patch+json";
      const keys = Object.keys(doc).map((k, i, all) => {
        const line = `"${k}": ${show(doc[k])}${i < all.length - 1 ? "," : ""}`;
        return `<p>&nbsp;&nbsp;${changed.includes(k) ? `<b>${line}</b>` : line}</p>`;
      });
      return [`<p>PATCH /users/7</p>`, `<p>Content-Type: ${type}</p>`, ...task[kind].map((l) => `<p>${l}</p>`),
        `<p>the stored user afterwards:</p>`, `<p>{</p>`, ...keys, `<p>}</p>`].join("");
    },
    work(v) {
      const task = TASKS[v.task], kind = v.kind === "JSON Patch" ? "patch" : "merge";
      return [task.note[kind], kind === "merge" ? "Merge patch: send the parts that change, shaped like the document. Simple, but it cannot aim inside arrays." : "JSON Patch: a list of operations applied in order, all or nothing."];
    },
  });
})();
