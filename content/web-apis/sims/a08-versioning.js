// Versioning: pick a change to an API and see which kinds of client it breaks, shipped in place or only in a new version.
(() => {
  const { esc } = APT;
  const CLIENTS = [
    { id: "tolerant", name: "tolerant reader", about: "ignores unknown fields" },
    { id: "strict", name: "strict client", about: "refuses unknown fields" },
    { id: "mobile", name: "old mobile app", about: "uses every field, never updated" },
    { id: "partner", name: "partner script", about: "sends long names, skips status" },
  ];
  // for each change: which clients break, and why
  const CHANGES = {
    "add a response field": { breaks: { strict: "fails on the new field it does not know" }, safe: true },
    "add an optional input": { breaks: {}, safe: true },
    "make an input required": {
      breaks: { tolerant: "its requests lack the field: 422", strict: "its requests lack the field: 422", mobile: "its requests lack the field: 422", partner: "its requests lack the field: 422" },
    },
    "rename a field": {
      breaks: { tolerant: "name is gone, it reads nothing", strict: "name is missing from its model", mobile: "shows an empty name", partner: "its requests use the old name" },
    },
    "remove a rarely used field": { breaks: { strict: "its model requires the field", mobile: "it showed middle_name" } },
    "change a type": {
      breaks: { tolerant: "id is now text, its maths fails", strict: "number expected, got text", mobile: "crashes parsing id", partner: "stores id in a number column" },
    },
    "add an enum value": { breaks: { strict: "refuses the unknown status", mobile: "its switch on status has no default" }, safe: true },
    "tighter validation": { breaks: { partner: "names over 50 characters now get 422" } },
  };

  APT.sim("a08-change", {
    title: "pick a change and see who it breaks",
    html: true,
    controls: {
      change: { label: "the change", pick: Object.keys(CHANGES), v: "add a response field" },
      ship: { label: "shipped", pick: ["in place", "only in v2"], v: "in place" },
    },
    draw(v) {
      const c = CHANGES[v.change], v2 = v.ship === "only in v2";
      const rows = CLIENTS.map((k) => {
        const why = !v2 && c.breaks[k.id];
        const mark = why ? `<span style="color:var(--accent)">✗</span>` : `<span style="color:var(--green)">✓</span>`;
        return `<p>${mark} <b>${esc(k.name)}</b> (${esc(k.about)}): ${why ? esc(why) : v2 ? "stays on v1, nothing changes" : "works"}</p>`;
      });
      const n = v2 ? 0 : Object.keys(c.breaks).length;
      const head = n ? `<p style="color:var(--accent)">${n} of 4 clients break</p>` : `<p style="color:var(--green)">no client breaks</p>`;
      return head + rows.join("");
    },
    work(v) {
      const c = CHANGES[v.change];
      if (v.ship === "only in v2") return ["Old clients keep calling v1 and see no change. The price: you now run, test and document two versions until v1 is retired."];
      if (!Object.keys(c.breaks).length) return ["Safe: old clients never send the new optional field, and the server's default keeps their old behaviour."];
      if (c.safe) return ["Counted as <b>non-breaking</b> by most API guides, but only clients written as tolerant readers survive it. Say in your docs that fields and enum values may be added."];
      return ["<b>Breaking</b>: ship it as a new version, or use expand and contract so old and new clients both work during the move."];
    },
  });
})();
