// Documenting and testing APIs: an OpenAPI schema whose rules you change, checked against example
// requests, and a test pyramid that shows which kind of test catches which kind of bug.
(() => {
  const { svg, esc } = APT;

  // ---------- a request body schema and the requests it lets in
  const EXAMPLES = [
    { name: "Ana", email: "a@x.io" },
    { name: "Bo" },
    { name: "Cy", email: "c@x.io", age: 9 },
    { name: "Di", email: "d@x.io", admin: true },
    { name: "Ed", email: "e@x.io", role: "root" },
    { name: "Gu", email: "not-an-email" },
    { email: "f@x.io", age: "20" },
  ];
  function problems(v, body) {
    const out = [], has = (k) => Object.prototype.hasOwnProperty.call(body, k);
    if (!has("name")) out.push("name is required");
    if (v.need === "name+email" && !has("email")) out.push("email is required");
    if (has("age") && !Number.isInteger(body.age)) out.push("age must be an integer");
    else if (has("age") && v.age === "min13" && body.age < 13) out.push("age is below 13");
    if (has("role") && v.role === "enum" && !["user", "admin"].includes(body.role)) out.push("role must be user or admin");
    if (has("email") && v.fmt === "checked" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) out.push("email is not an email");
    if (v.extra === "refused") for (const k of Object.keys(body)) if (!["name", "email", "age", "role"].includes(k)) out.push(`unknown field ${k}`);
    return out;
  }
  const sp = (n) => "&nbsp;".repeat(n);
  const code = (s) => `<code style="font-size:14px">${s}</code>`;
  // spaces after commas and colons, so a long body can wrap between fields on a phone
  const show = (body) => JSON.stringify(body).replace(/,"/g, ', "').replace(/":/g, '": ');

  APT.sim("a13-schema", {
    title: "change the schema, see which requests get in",
    html: true,
    controls: {
      need: { label: "required", pick: ["name", "name+email"], v: "name+email" },
      age: { label: "age", pick: ["any", "min13"], v: "min13" },
      role: { label: "role", pick: ["string", "enum"], v: "enum" },
      fmt: { label: "email format", pick: ["ignored", "checked"], v: "ignored" },
      extra: { label: "unknown fields", pick: ["allowed", "refused"], v: "refused" },
    },
    draw(v) {
      const lines = [
        "type: object",
        `required: [${v.need === "name" ? "name" : "name, email"}]`,
        "properties:",
        `${sp(2)}name: {type: string}`,
        `${sp(2)}email: {type: string,`,
        `${sp(9)}format: email}`,
        `${sp(2)}age: {type: integer${v.age === "min13" ? "," : "}"}`,
        ...(v.age === "min13" ? [`${sp(7)}minimum: 13}`] : []),
        `${sp(2)}role: {type: string${v.role === "enum" ? "," : "}"}`,
        ...(v.role === "enum" ? [`${sp(8)}enum: [user, admin]}`] : []),
        `additionalProperties: ${v.extra === "refused" ? "false" : "true"}`,
      ];
      let out = lines.map((l) => `<p>${code(l)}</p>`).join("");
      out += `<p style="color:var(--ink-3)">POST /users with each body:</p>`;
      for (const body of EXAMPLES) {
        const bad = problems(v, body);
        const mark = bad.length ? `<span style="color:var(--accent)">✗ 400</span>` : `<span style="color:var(--green)">✓ 201</span>`;
        out += `<p>${mark} ${code(esc(show(body)))}${bad.length ? ` <span style="color:var(--ink-3)">${esc(bad.join(", "))}</span>` : ""}</p>`;
      }
      return out;
    },
    work(v) {
      const ok = EXAMPLES.filter((b) => !problems(v, b).length).length;
      const lines = [`<b>${ok} of ${EXAMPLES.length}</b> requests get in.`];
      if (v.fmt === "ignored") lines.push("In OpenAPI 3.1 (JSON Schema 2020-12), <code>format</code> is only a note unless your validator is told to check it, so <code>not-an-email</code> gets in.");
      if (v.extra === "allowed") lines.push("Unknown fields get in. That makes it easy to add fields later, but a client typo like <code>emial</code> is silently ignored.");
      else lines.push("Unknown fields are refused: typos are caught, but the server must be updated before any client sends a new field.");
      return lines;
    },
  });

  // ---------- the test pyramid: which layer catches which bug
  const LAYERS = [
    ["e2e", "end-to-end", "a handful", "seconds to minutes each, and the flakiest", "a deployed system through the real network, the way a user or client app would use it"],
    ["contract", "contract", "one per consumer interaction", "seconds", "that the provider still gives each consumer the fields and status codes it relies on (Pact), or still matches the OpenAPI document"],
    ["integration", "integration", "dozens to hundreds", "tens of milliseconds to a second each", "the real app and a real database (in a container), called through HTTP with supertest"],
    ["unit", "unit", "hundreds to thousands", "a few milliseconds each", "one function or class, with the database and network replaced by fakes"],
  ];
  const BUGS = {
    maths: { say: "calculateTotal() applies the discount twice", unit: "y", integration: "y", contract: "n", e2e: "m", load: "n" },
    sql: { say: "the repository searches the wrong column, so search returns nothing", unit: "n", integration: "y", contract: "m", e2e: "m", load: "n" },
    renamed: { say: "the API renames userName to username, and the mobile app shows blanks", unit: "n", integration: "n", contract: "y", e2e: "m", load: "n" },
    config: { say: "production is missing the PAYMENT_URL environment variable", unit: "n", integration: "n", contract: "n", e2e: "y", load: "n" },
    slow: { say: "search takes 4 s once 200 people search at once", unit: "n", integration: "n", contract: "n", e2e: "n", load: "y" },
  };
  const MARK = { y: ["✓", "f-green", "t-green"], n: ["✗", "f-paper", "t-grey"], m: ["?", "f-yellow", "t-orange"] };
  const NAME = { unit: "unit", integration: "integration", contract: "contract", e2e: "end-to-end", load: "a load test" };

  APT.sim("a13-pyramid", {
    title: "the test pyramid: tap a layer, pick a bug",
    controls: {
      bug: { label: "the bug", pick: Object.keys(BUGS), v: "maths" },
    },
    height: 7,
    init(v) { if (!v.layer) v.layer = "unit"; },
    draw(v, t, W) {
      const B = BUGS[v.bug], HW = Math.min(110, Math.max(60, (W - 20) * 0.25)), cx = 10 + HW, top = 8, band = 38, bottom = top + 4 * band;
      const hw = (y) => (HW * (y - top)) / (bottom - top);
      let s = "";
      LAYERS.forEach(([k, label], i) => {
        const y1 = top + i * band, y2 = y1 + band, [m, fill, tc] = MARK[B[k]];
        const shape = i === 0 ? [[cx, y1], [cx + hw(y2), y2], [cx - hw(y2), y2]] : [[cx - hw(y1), y1], [cx + hw(y1), y1], [cx + hw(y2), y2], [cx - hw(y2), y2]];
        const lx = cx + hw(y1 + band / 2) + 12;
        s += svg.hit("layer:" + k, svg.poly(shape, v.layer === k ? "s-red" : "s-ink", fill) +
          svg.text(lx, y1 + band / 2 + 5, `${label} ${m}`, v.layer === k ? "t-red t-small" : tc + " t-small"));
      });
      // load testing sits beside the pyramid, not inside it
      const [m, fill, tc] = MARK[B.load], y = bottom + 16;
      s += svg.rect(cx - HW, y, 2 * HW, 28, "s-grey", fill) + svg.text(cx, y + 19, "load test", "t-ink t-small", "middle");
      s += svg.text(cx + HW + 12, y + 19, m, tc + " t-small");
      if (W >= 340) s += svg.text(cx + HW + 12, 12, "fewer, slower ↑", "t-grey t-small");
      return s;
    },
    work(v) {
      const B = BUGS[v.bug], order = ["unit", "integration", "contract", "e2e", "load"];
      const first = order.find((k) => B[k] === "y");
      const L = LAYERS.find((x) => x[0] === v.layer);
      return [
        `The bug: <b>${esc(B.say)}</b>. Cheapest test that surely catches it: <b>${NAME[first]}</b>${B.e2e === "m" ? "; end-to-end tests only catch it if one happens to walk that path (?)" : ""}.`,
        `<b>${L[1]} tests</b>: ${L[2]}, ${L[3]}. They check ${L[4]}. Tap another layer.`,
      ];
    },
    click(v, id) { if (id.startsWith("layer:")) v.layer = id.slice(6); },
  });
})();
