// Origins and sites: compare two URLs part by part, and see what a page on one origin may do with another.
(() => {
  const { svg, esc } = APT;
  // a tiny public suffix list: enough for the examples on the page
  const SUFFIXES = ["github.io", "co.uk", "com", "org", "io"];
  function site(host) {
    const suffix = SUFFIXES.find((x) => host === x || host.endsWith("." + x));
    if (!suffix) return host;
    const rest = host.slice(0, -suffix.length - 1).split(".");
    return rest[rest.length - 1] + "." + suffix;
  }
  function compare(v) {
    const a = { scheme: "https", host: v.ha, port: 443 };
    const b = { scheme: v.sb, host: v.hb, port: v.pb === "default" ? (v.sb === "https" ? 443 : 80) : Number(v.pb) };
    const same = { scheme: a.scheme === b.scheme, host: a.host === b.host, port: a.port === b.port };
    const sa = site(a.host), sb = site(b.host);
    return { a, b, same, origin: same.scheme && same.host && same.port, sameSite: same.scheme && sa === sb, sa, sb };
  }
  const url = (u, dflt) => `${u.scheme}://${u.host}${u.port === dflt ? "" : ":" + u.port}`;

  APT.sim("s01-origin", {
    title: "two URLs: same origin? same site?",
    controls: {
      ha: { label: "A's host", pick: ["app.example.com", "alice.github.io"], v: "app.example.com" },
      sb: { label: "B's scheme", pick: ["https", "http"], v: "https" },
      hb: { label: "B's host", pick: ["app.example.com", "api.example.com", "example.com", "example.org", "example.com.evil.io", "alice.github.io", "bob.github.io"], v: "api.example.com" },
      pb: { label: "B's port", pick: ["default", 8443], v: "default" },
    },
    height: 6,
    draw(v, t, W) {
      const r = compare(v), narrow = W < 420, x0 = 4, xs = 28, xh = narrow ? 84 : 120, xp = W - (narrow ? 40 : 90);
      const tick = (ok) => (ok ? "✓" : "✗");
      let s = svg.text(xs, 22, "scheme", "t-grey t-small") + svg.text(xh, 22, "host", "t-grey t-small") + svg.text(xp, 22, "port", "t-grey t-small");
      [["A", r.a], ["B", r.b]].forEach(([name, u], i) => {
        const y = 54 + i * 32;
        s += svg.text(x0, y, name, "t-blue");
        s += svg.text(xs, y, u.scheme, r.same.scheme ? "t-ink t-small" : "t-red t-small");
        s += svg.text(xh, y, u.host, r.same.host ? "t-ink t-small" : "t-red t-small");
        s += svg.text(xp, y, String(u.port), r.same.port ? "t-ink t-small" : "t-red t-small");
      });
      s += svg.line(x0, 96, W - 4, 96, "s-grey");
      s += svg.text(xs + 12, 118, tick(r.same.scheme), r.same.scheme ? "t-green" : "t-red", "middle");
      s += svg.text(xh + 12, 118, tick(r.same.host), r.same.host ? "t-green" : "t-red", "middle");
      s += svg.text(xp + 12, 118, tick(r.same.port), r.same.port ? "t-green" : "t-red", "middle");
      s += svg.text(x0, 152, `same origin: ${r.origin ? "yes" : "no"}`, r.origin ? "t-green" : "t-red");
      s += svg.text(x0, 184, `same site: ${r.sameSite ? "yes" : "no"}`, r.sameSite ? "t-green" : "t-red");
      return s;
    },
    work(v) {
      const r = compare(v), diff = Object.entries(r.same).filter(([, ok]) => !ok).map(([k]) => k);
      const lines = [`A is <b>${esc(url(r.a, 443))}</b>, B is <b>${esc(url(r.b, r.b.scheme === "https" ? 443 : 80))}</b>.`];
      lines.push(r.origin ? "Scheme, host and port all match: <b>same origin</b>, so scripts on A may read B freely." : `The ${diff.join(" and ")} ${diff.length > 1 ? "differ" : "differs"}, so they are <b>different origins</b>: the same-origin policy stands between them.`);
      lines.push(`A's site is ${esc(r.a.scheme + "://" + r.sa)}, B's is ${esc(r.b.scheme + "://" + r.sb)}. ` +
        (r.sameSite ? "<b>Same site</b>: SameSite cookies flow between them, even if the origins differ." :
          r.sa === r.sb ? "Same registrable domain but a different scheme, so browsers today treat them as <b>different sites</b>." :
            `<b>Different sites</b>${v.hb.endsWith("github.io") && v.ha.endsWith("github.io") ? ": github.io is a public suffix, so each user's name is its own site" : ""}.`));
      return lines;
    },
  });

  // ---------- what a page on origin A may do with origin B
  // each action: [label, sent?, read? for same origin, other origin, other origin with CORS, the explanation]
  const ACTIONS = [
    ["fetch() a GET", ["yes", "yes", "yes"], ["yes", "no", "yes"],
      "A simple GET is always sent, with B's cookies if credentials are included. Without CORS the browser hands the script an error instead of the body: the request was not blocked, the reading was."],
    ["fetch() JSON POST", ["yes", "no", "yes"], ["yes", "no", "yes"],
      "A JSON body needs a preflight. Without CORS only the OPTIONS question goes out, it gets no permission, and the real POST is never sent."],
    ["<form> POST", ["yes", "yes", "yes"], ["yes", "no", "no"],
      "Forms have posted to any site since the 1990s, so the browser still allows it (this is why CSRF exists). The page moves to B; A's script never sees the reply. CORS does not apply to forms."],
    ["<img src>", ["yes", "yes", "yes"], ["yes", "no", "yes"],
      "Any page may show any image. Reading its pixels through a canvas is blocked for another origin, unless the img has crossorigin and B answers with CORS headers."],
    ["<script src>", ["yes", "yes", "yes"], ["yes", "no", "no"],
      "The script runs inside A's page with A's full power, which is why you must trust every script you include. A still cannot read its source text."],
    ["<iframe> DOM", ["yes", "yes", "yes"], ["yes", "no", "no"],
      "B's page shows inside the frame, but A cannot touch its DOM. CORS headers do not change that: the two pages talk with postMessage instead."],
    ["window.open()", ["yes", "yes", "yes"], ["yes", "no", "no"],
      "A may open B in a new window, but may not read its document. It keeps only a few things, like navigating it or posting a message to it."],
    ["B's localStorage", ["none", "none", "none"], ["yes", "no", "no"],
      "Storage belongs to an origin. Only scripts running on B can read B's localStorage. No header can open it to A."],
  ];
  const REL = ["same-origin", "cross-origin", "cross-origin+CORS"];

  APT.sim("s01-reach", {
    title: "what page A may do with B: tap a row",
    controls: { rel: { label: "B is", pick: REL, v: "cross-origin" } },
    height: 9,
    init(v) { v.row = 0; },
    draw(v, t, W) {
      const k = Math.max(0, REL.indexOf(v.rel)), cs = W - (W < 420 ? 104 : 180), cr = W - (W < 420 ? 44 : 80);
      const mark = (x) => (x === "yes" ? ["✓", "t-green"] : x === "no" ? ["✗", "t-red"] : ["n/a", "t-grey t-small"]);
      let s = svg.text(4, 22, "A tries", "t-grey t-small") + svg.text(cs, 22, "sent", "t-grey t-small", "middle") + svg.text(cr, 22, "A reads", "t-grey t-small", "middle");
      ACTIONS.forEach(([label, sent, read], i) => {
        const y = 32 + i * 32, on = i === v.row, [a, ac] = mark(sent[k]), [b, bc] = mark(read[k]);
        const row = (on ? svg.rect(1, y + 3, W - 2, 26, "s-red", "f-yellow") : `<rect class="f-paper" x="0" y="${y}" width="${W}" height="32" opacity="0"/>`) +
          svg.text(6, y + 21, label, on ? "t-ink t-small" : "t-blue t-small") + svg.text(cs, y + 21, a, ac, "middle") + svg.text(cr, y + 21, b, bc, "middle");
        s += svg.hit("r" + i, row);
      });
      return s;
    },
    work(v) {
      const row = ACTIONS[v.row] || ACTIONS[0];
      return [`<b>${esc(row[0])}</b>: ${esc(row[3])}`, "The rule underneath: a page may <b>send</b> to and <b>embed</b> other origins, but may not <b>read</b> them."];
    },
    click(v, id) { v.row = Number(id.slice(1)); },
  });
})();
