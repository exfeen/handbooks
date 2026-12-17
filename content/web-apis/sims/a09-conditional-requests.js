// Conditional requests: a client revalidating with an ETag (fresh, 304 or 200), and two people saving the same document with and without If-Match.
(() => {
  const { svg, fmt, esc } = APT;
  const BODY = 40, SMALL = 0.3;   // KB: a full response, and a 304 with headers only

  // ten requests, one every v.gap seconds; the data on the server changes at v.change seconds (or never)
  function requests(v) {
    const change = v.changes === "never" ? Infinity : 150, out = [];
    let stored = -Infinity, ver = null;
    for (let i = 0; i < 10; i++) {
      const at = i * v.gap, live = at >= change ? 2 : 1;
      if (ver !== null && at - stored < v.maxage) out.push({ at, kind: ver === live ? "fresh" : "stale", kb: 0 });
      else if (ver !== null && v.etag === "yes" && ver === live) { stored = at; out.push({ at, kind: "304", kb: SMALL }); }
      else { stored = at; ver = live; out.push({ at, kind: "200", kb: BODY }); }
    }
    return { out, change };
  }
  const LOOK = { fresh: ["s-green", "f-green"], stale: ["s-orange", "f-orange"], 304: ["s-blue", "f-blue"], 200: ["s-red", "f-red"] };

  APT.sim("a09-revalidate", {
    title: "one client asks for the same resource ten times",
    controls: {
      maxage: { label: "max-age", min: 0, max: 300, step: 30, v: 60, unit: "s" },
      gap: { label: "a request every", min: 10, max: 120, step: 10, v: 30, unit: "s" },
      etag: { label: "server sends an ETag", pick: ["yes", "no"], v: "yes" },
      changes: { label: "the data changes", pick: ["never", "at 150 s"], v: "at 150 s" },
    },
    height: 4,
    draw(v, t, W) {
      const { out, change } = requests(v), span = 10 * v.gap, L = 16, R = W - 16;
      const X = (s) => L + (Math.min(s, span) / span) * (R - L);
      let s = svg.line(L, 60, R, 60, "s-ink");
      s += svg.text(L, 112, "0 s", "t-grey t-small") + svg.text(R, 112, `${fmt(span)} s`, "t-grey t-small", "end");
      if (change < span) s += svg.dashed(X(change), 26, X(change), 50, "s-red") + svg.text(X(change), 20, "data changes", "t-red t-small", "middle");
      for (const o of out) {
        s += svg.circle(X(o.at), 60, 6, ...LOOK[o.kind]);
        if (W >= 420 || o.kind !== "fresh") s += svg.text(X(o.at), 86, o.kind === "fresh" || o.kind === "stale" ? "c" : o.kind, "t-small " + (o.kind === "200" ? "t-red" : o.kind === "304" ? "t-blue" : "t-grey"), "middle");
      }
      return s;
    },
    work(v) {
      const { out } = requests(v), n = (k) => out.filter((o) => o.kind === k).length;
      const kb = out.reduce((a, o) => a + o.kb, 0);
      const lines = [
        `<b>${n("fresh") + n("stale")}</b> answered from the cache with no request at all (c), <b>${n("304")}</b> revalidated with a tiny 304 (blue), <b>${n("200")}</b> downloaded in full (red).`,
        `Data sent: <b>${fmt(kb, 1)} KB</b>, against ${10 * BODY} KB with no caching.`,
      ];
      if (n("stale")) lines.push(`<b>${n("stale")}</b> answers came from the cache after the data changed (orange): max-age trades freshness for speed.`);
      if (v.etag === "no") lines.push("Without an ETag (or Last-Modified) the client cannot ask \"has it changed?\", so every expired copy is downloaded again in full.");
      else if (v.maxage === 0) lines.push("max-age 0 (like no-cache) checks with the server every time, but a 304 is still far smaller than the body.");
      return lines;
    },
  });

  // ---------- two editors, one document
  function story(v) {
    const guard = v.guard === "If-Match";
    const rows = [
      ["Ana", "GET /docs/7", '200, ETag "v1"', ""],
      ["Ben", "GET /docs/7", '200, ETag "v1"', ""],
      ["Ana", `PUT title "Final plan"${guard ? ', If-Match "v1"' : ""}`, '200, ETag "v2"', "ok"],
    ];
    if (!guard) {
      rows.push(["Ben", 'PUT budget 120 (title "Q3 plan")', '200, ETag "v3"', "lost"]);
      return { rows, title: "Q3 plan", lost: true };
    }
    rows.push(["Ben", 'PUT budget 120, If-Match "v1"', "412 Precondition Failed", "stop"]);
    rows.push(["Ben", "GET /docs/7", '200, ETag "v2", sees "Final plan"', ""]);
    rows.push(["Ben", 'PUT budget 120, If-Match "v2"', '200, ETag "v3"', "ok"]);
    return { rows, title: "Final plan", lost: false };
  }

  APT.sim("a09-edit", {
    title: "Ana and Ben edit the same document",
    html: true,
    controls: { guard: { label: "saves send", pick: ["no If-Match", "If-Match"], v: "no If-Match" } },
    draw(v) {
      const { rows, title, lost } = story(v);
      const colour = { Ana: "var(--topic)", Ben: "var(--brown)" }, mark = { lost: "var(--accent)", stop: "var(--accent)", ok: "var(--green)", "": "var(--ink-3)" };
      const lines = rows.map(([who, ask, reply, k], i) =>
        `<p>${i + 1}. <span style="color:${colour[who]}">${who}</span>: ${esc(ask)} → <span style="color:${mark[k]}">${esc(reply)}</span></p>`);
      const end = `<p>stored now: title "${title}", budget 120 ${lost ? `<span style="color:var(--accent)">(Ana's title is lost)</span>` : `<span style="color:var(--green)">(both changes kept)</span>`}</p>`;
      return `<p>the document starts as: title "Q3 plan", budget 100</p>` + lines.join("") + end;
    },
    work(v) {
      const { lost } = story(v);
      return lost
        ? ["Ben's PUT sent his whole old copy, so it wrote back the old title over Ana's. Neither of them was told. This is the <b>lost update</b> problem."]
        : ["Ben's first save said \"only if it is still v1\". It was not, so the server refused with 412, and Ben reloaded, saw Ana's change and saved on top of it. This is <b>optimistic concurrency</b>."];
    },
  });
})();
