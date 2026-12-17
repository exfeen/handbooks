// Caching: a second request travelling browser cache, CDN and origin; a Cache-Control builder that says who may
// keep a response and for how long; and a load balancer handing requests to three servers.
(() => {
  const { svg, fmt, esc } = APT;
  const S_MAXAGE = 600, BODY = 200;   // the CDN's own lifetime in the s-maxage case, and the page's size in KB
  const ago = (s) => (s >= 31536000 ? "1 year" : s >= 86400 ? fmt(s / 86400) + " day" + (s === 86400 ? "" : "s") : s >= 3600 ? fmt(s / 3600) + " h" : fmt(s) + " s");

  // ---------- one page asked for again: where is it answered?
  function header(v) {
    const m = `max-age=${v.maxage}`;
    return { "max-age": m, "s-maxage": `${m}, s-maxage=${S_MAXAGE}`, private: `private, ${m}`, "no-cache": "no-cache", "no-store": "no-store" }[v.cc];
  }
  // how long each cache may use its copy without asking; -1: it does not keep one
  function lifetimes(v) {
    const b = { "max-age": v.maxage, "s-maxage": v.maxage, private: v.maxage, "no-cache": 0, "no-store": -1 }[v.cc];
    const c = { "max-age": v.maxage, "s-maxage": S_MAXAGE, private: -1, "no-cache": 0, "no-store": -1 }[v.cc];
    return { b, c };
  }
  function trip(v) {
    const { b, c } = lifetimes(v), etag = v.etag === "yes", age = v.age;
    const state = (life, empty) => (empty ? "empty" : life < 0 ? "not kept" : age < life ? "fresh" : "stale");
    const bs = state(b, v.who !== "same-user"), cs = state(c, false);
    const hops = [];   // { from, to, label, reply }
    if (bs === "fresh") return { bs, cs, hops, end: 0, origin: false };
    const cond = bs === "stale" && etag, full = "200 + page";
    hops.push({ from: 0, to: 1, label: cond ? "If-None-Match" : "GET" });
    if (cs === "fresh") {
      hops.push({ from: 1, to: 0, label: cond ? "304" : full, reply: true });
      return { bs, cs, hops, end: 1, cond, origin: false };
    }
    const ask = cond || (cs === "stale" && etag);
    hops.push({ from: 1, to: 2, label: ask ? "If-None-Match" : "GET" });
    hops.push({ from: 2, to: 1, label: ask ? "304" : full, reply: true });
    hops.push({ from: 1, to: 0, label: cond ? "304" : full, reply: true });
    return { bs, cs, hops, end: 2, cond, ask, origin: true };
  }
  const FILL = { fresh: "f-green", stale: "f-yellow", empty: "f-grey", "not kept": "f-grey" };

  APT.sim("f11-path", {
    title: "the same page asked for again: which cache answers?",
    controls: {
      cc: { label: "Cache-Control", pick: ["max-age", "s-maxage", "private", "no-cache", "no-store"], v: "max-age" },
      maxage: { label: "max-age", min: 0, max: 600, step: 30, v: 120, unit: "s" },
      age: { label: "asked again after", min: 0, max: 900, step: 30, v: 60, unit: "s" },
      who: { label: "asked again by", pick: ["same-user", "new-user"], v: "same-user" },
      etag: { label: "ETag sent", pick: ["yes", "no"], v: "yes" },
    },
    height: 5,
    draw(v, t, W) {
      const r = trip(v), names = ["browser", "CDN edge", "origin"], states = [r.bs, r.cs, "has it"];
      const gap = Math.min(60, W * 0.08), bw = (W - 8 - 2 * gap) / 3, X = (i) => 4 + i * (bw + gap), C = (i) => X(i) + bw / 2;
      let s = "";
      names.forEach((n, i) => {
        const live = i <= r.end, cls = i === r.end ? "s-red" : live ? "s-ink" : "s-grey";
        s += svg.rect(X(i), 6, bw, 58, cls, i === 2 ? "f-blue" : FILL[states[i]]);
        s += svg.text(C(i), 28, n, live ? "t-ink" : "t-grey", "middle") + svg.text(C(i), 52, states[i], i === r.end ? "t-red t-small" : "t-grey t-small", "middle");
      });
      if (!r.hops.length) s += svg.text(C(0), 98, "no request at all", "t-green t-small", W < 400 ? "start" : "middle");
      // requests on one line, replies on the next; a hop's label sits in the middle of its arrow
      for (const h of r.hops) {
        const y = h.reply ? 140 : 96, x1 = C(h.from), x2 = C(h.to), cls = h.reply ? "s-green" : "s-blue";
        s += h.reply ? `<g class="dash">${svg.arrow(x1, y, x2, y, cls)}</g>` : svg.arrow(x1, y, x2, y, cls);
        const mid = (x1 + x2) / 2, w = h.label.length * 6.6 + 6;
        s += `<rect class="f-paper" x="${(mid - w / 2).toFixed(1)}" y="${y - 21}" width="${w.toFixed(1)}" height="15"/>` + svg.text(mid, y - 9, h.label, h.reply ? "t-green t-small" : "t-blue t-small", "middle");
      }
      return s;
    },
    work(v) {
      const r = trip(v), { b, c } = lifetimes(v), body = r.hops.filter((h) => h.label.startsWith("200")).length * BODY;
      const life = (l) => (l < 0 ? "may not keep it" : l === 0 ? "keeps it but must check it every time" : `keeps it, fresh for ${ago(l)}`);
      const lines = [`<b>Cache-Control: ${esc(header(v))}</b>${v.etag === "yes" ? ', ETag: "v7"' : ", no ETag"}. The browser ${life(b)}; the CDN ${life(c)}.`];
      if (r.bs === "fresh") lines.push(`The browser's copy is ${fmt(v.age)} s old and still fresh, so it is used straight away: <b>no request, 0 KB</b>.`);
      else {
        const why = { empty: "a new user's browser has no copy", "not kept": "the browser was told not to keep a copy", stale: `the browser's copy is ${fmt(v.age)} s old, older than its lifetime` }[r.bs];
        lines.push(`${why}, so the request goes on${r.cond ? " with If-None-Match: \"v7\", asking only for a change" : ""}.`);
        if (r.end === 1) lines.push(`The CDN's copy is still fresh, so the <b>edge answers</b>: the origin never hears about it.`);
        else lines.push(r.ask ? `The CDN has no fresh copy, so it asks the origin; the page has not changed, so the origin sends a <b>304 Not Modified</b> with no body.` : `The CDN has no copy it may use${v.etag === "yes" ? "" : " and nothing to check it with"}, so the <b>origin sends the whole page</b> again.`);
        lines.push(`Page bytes sent: <b>${body} KB</b>${r.origin ? ", and the origin did work" : ""}.`);
      }
      return lines;
    },
  });

  // ---------- a Cache-Control header, built from its pieces
  APT.sim("f11-builder", {
    title: "build a Cache-Control header and see who may keep the response",
    html: true,
    controls: {
      who: { label: "who may keep it", pick: ["public", "private", "no-store"], v: "public" },
      maxage: { label: "max-age", pick: [0, 60, 3600, 31536000], v: 3600 },
      smax: { label: "s-maxage", pick: ["unset", 0, 600, 86400], v: "unset" },
      check: { label: "revalidate", pick: ["normal", "no-cache"], v: "normal" },
      swr: { label: "stale-while-revalidate", pick: [0, 60], v: 0 },
      immutable: { label: "immutable", pick: ["no", "yes"], v: "no" },
    },
    parts(v) {
      if (v.who === "no-store") return ["no-store"];
      const p = [v.who];
      if (v.check === "no-cache") p.push("no-cache");
      p.push(`max-age=${v.maxage}`);
      if (v.smax !== "unset" && v.who === "public") p.push(`s-maxage=${v.smax}`);
      if (v.swr) p.push(`stale-while-revalidate=${v.swr}`);
      if (v.immutable === "yes") p.push("immutable");
      return p;
    },
    // what one kind of cache does with it
    cache(v, shared) {
      if (v.who === "no-store") return { keep: false, say: "keeps nothing: every request goes to the origin" };
      if (shared && v.who === "private") return { keep: false, say: "may not keep it (private): it passes the response on and forgets it" };
      const life = shared && v.smax !== "unset" ? v.smax : v.maxage;
      if (v.check === "no-cache") return { keep: true, say: "keeps it, but asks the origin every time before using it (a 304 if nothing changed)" };
      let say = life === 0 ? "keeps it, but it is stale at once, so it checks before each use" : `uses its copy for <b>${ago(life)}</b> without asking, then checks with If-None-Match`;
      if (v.swr && life > 0) say += `; for ${v.swr} s after that it may still hand out the old copy while it fetches a new one in the background`;
      if (shared && v.smax !== "unset") say += " (s-maxage overrides max-age here)";
      return { keep: true, say };
    },
    draw(v) {
      const p = this.parts(v), b = this.cache(v, false), c = this.cache(v, true);
      const out = [`<p><code>Cache-Control: ${esc(p.join(", "))}</code></p>`,
        `<p><span style="color:var(--topic)">browser</span>: ${b.say}.</p>`,
        `<p><span style="color:var(--topic)">CDN, proxy</span>: ${c.say}.</p>`];
      if (v.immutable === "yes" && v.who !== "no-store") out.push(`<p><span style="color:var(--topic)">reload</span>: immutable, so even a reload does not ask while the copy is fresh.</p>`);
      return out.join("");
    },
    work(v) {
      const p = this.parts(v), year = v.maxage === 31536000;
      let use;
      if (v.who === "no-store") use = "bank statements, one-time codes, anything that must never be written to disk";
      else if (v.who === "private") use = "a signed-in user's own page or API data: the browser may keep it, shared caches may not";
      else if (v.check === "no-cache") use = "HTML pages: always checked, but a 304 makes the check cheap";
      else if (year && v.immutable === "yes") use = "a hashed file like app.3f9c2b.js: it never changes, a new version gets a new name";
      else if (year) use = "long-lived files; add immutable so reloads do not even ask";
      else if (v.smax !== "unset" && v.smax > v.maxage) use = "public API data: the CDN keeps it longer and you can purge the CDN, but not browsers";
      else use = "public data that may be a little out of date";
      const lines = [`good for: <b>${use}</b>`];
      if (v.who === "no-store" && (v.maxage || v.smax !== "unset" || v.swr || v.immutable === "yes" || v.check === "no-cache")) lines.push("no-store wins: every other directive is dropped because nothing is kept");
      if (v.smax !== "unset" && v.who === "private") lines.push("s-maxage is only for shared caches, which private shuts out, so it is left off");
      if (v.who === "public" && p.length > 1) lines.push("public is only needed to let shared caches keep a response they normally would not, such as one to a request with an Authorization header");
      return lines;
    },
  });

  // ---------- a load balancer sharing requests between three servers
  const CLIENTS = ["ana", "bo", "cy", "di", "ed"], HASH = { ana: 0, bo: 2, cy: 0, di: 0, ed: 1 }, HEAVY = 8, LIGHT = 1.5;
  function balance(v) {
    const reqs = [];
    for (let i = 0; i < v.n; i++) {
      const at = i, dur = i % 3 === 0 ? HEAVY : LIGHT, who = CLIENTS[i % 5];
      let to;
      if (v.algo === "round-robin") to = i % 3;
      else if (v.algo === "ip-hash") to = HASH[who];
      else {
        const busy = [0, 1, 2].map((s) => reqs.filter((r) => r.to === s && r.at <= at && at < r.at + r.dur).length);
        to = busy.indexOf(Math.min(...busy));
      }
      reqs.push({ i, at, dur, who, to });
    }
    // lanes: a request takes the first lane on its server that is free when it arrives
    const lanes = [[], [], []];
    for (const r of reqs) {
      const L = lanes[r.to];
      let k = L.findIndex((end) => end <= r.at);
      if (k < 0) { k = L.length; L.push(0); }
      L[k] = r.at + r.dur;
      r.lane = k;
    }
    const peak = [0, 1, 2].map((s) => Math.max(0, ...reqs.filter((r) => r.to === s).map((r) => reqs.filter((q) => q.to === s && q.at <= r.at && r.at < q.at + q.dur).length)));
    return { reqs, peak };
  }

  APT.sim("f11-lb", {
    title: "a load balancer picks a server for each request",
    controls: {
      algo: { label: "algorithm", pick: ["round-robin", "least-conn", "ip-hash"], v: "round-robin" },
      n: { label: "requests", min: 6, max: 15, step: 1, v: 12 },
    },
    height: 7,
    draw(v, t, W) {
      const { reqs } = balance(v), L = 30, R = W - 6, end = v.n - 1 + HEAVY, X = (s) => L + (s / end) * (R - L);
      let s = "";
      ["A", "B", "C"].forEach((name, k) => {
        const y = 8 + k * 64;
        s += svg.text(6, y + 30, name, "t-blue", "start") + svg.line(L, y + 60, R, y + 60, "s-grey");
        for (const r of reqs.filter((q) => q.to === k)) {
          const yy = y + 4 + Math.min(r.lane, 4) * 11;
          s += svg.rect(X(r.at), yy, Math.max(4, X(r.at + r.dur) - X(r.at) - 2), 9, r.dur === HEAVY ? "s-orange" : "s-blue", r.dur === HEAVY ? "f-orange" : "f-blue");
        }
      });
      s += svg.text(L, 214, "time", "t-grey t-small") + svg.text(R, 214, "each bar: one request", "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const { reqs, peak } = balance(v), count = [0, 1, 2].map((k) => reqs.filter((r) => r.to === k).length);
      const work = [0, 1, 2].map((k) => reqs.filter((r) => r.to === k).reduce((a, r) => a + r.dur, 0));
      const lines = [`requests per server: A ${count[0]}, B ${count[1]}, C ${count[2]}. Most at once: A ${peak[0]}, B ${peak[1]}, C ${peak[2]}. Busy time: A ${fmt(work[0])}, B ${fmt(work[1])}, C ${fmt(work[2])}.`];
      if (v.algo === "round-robin") lines.push("Round robin hands out turns: the counts are even, but every third request is a slow one (orange) and they all land on A. Turns ignore how busy a server is.");
      else if (v.algo === "least-conn") lines.push("Least connections sends each request to the server with the fewest open requests right now, so the slow ones spread out by themselves.");
      else lines.push("IP hash sends each client to the same server every time (ana, cy and di all hash to A). Good for sticky sessions and caches, but the load is only as even as the clients are.");
      return lines;
    },
  });
})();
