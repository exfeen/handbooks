// From a URL to a page: a waterfall of every fetch the first visit makes, and where the time goes.
(() => {
  const { svg, fmt } = APT;
  const DL = { html: 20, css: 15, js: 30, img: 25 };   // ms to move each file over the wire once it starts
  const EXEC = 60, RENDER = 16;                          // ms to run the script, and to lay out and paint a frame

  // Every bar of the first visit. Times are in ms from pressing Enter.
  function plan(v) {
    const r = v.rtt, htmlStart = 3 * r, ttfb = 4 * r + v.server, htmlEnd = ttfb + DL.html;
    const want = [{ name: "css", dl: DL.css }, { name: "js", dl: DL.js }];
    for (let i = 0; i < v.images; i++) want.push({ name: "img", dl: DL.img });
    const got = [];
    let conns = 1;
    if (v.http === "HTTP/2") {
      // one connection: every request goes out at once, the answers share the pipe one after another
      let pipe = htmlEnd + r;
      for (const w of want) { pipe += w.dl; got.push({ ...w, start: htmlEnd, end: pipe, hs: 0 }); }
    } else {
      // HTTP/1.1: one request at a time per connection, up to 6 connections, each new one pays TCP + TLS first
      const pool = [{ free: htmlEnd, fresh: false }];
      for (let i = 0; i < 5; i++) pool.push({ free: htmlEnd + 2 * r, fresh: true });
      for (const w of want) {
        const c = pool.reduce((a, b) => (b.free < a.free ? b : a));
        const hs = c.fresh ? c.free : 0;
        if (c.fresh) conns++;
        c.fresh = false;
        const start = c.free, end = start + r + w.dl;
        c.free = end;
        got.push({ ...w, start, end, hs, queued: htmlEnd });
      }
    }
    const css = got[0], js = got[1], imgs = got.slice(2);
    const jsRun = Math.max(js.end, css.end) + EXEC;
    const paint = (v.js === "blocking" ? Math.max(css.end, jsRun) : css.end) + RENDER;
    const load = Math.max(jsRun, ...got.map((g) => g.end));
    return { r, htmlStart, ttfb, htmlEnd, css, js, imgs, jsRun, paint, load, conns };
  }

  APT.sim("f07-waterfall", {
    title: "a first visit, bar by bar: what the page waits for",
    controls: {
      rtt: { label: "round trip", min: 10, max: 300, step: 10, v: 100, unit: "ms" },
      server: { label: "server work", min: 0, max: 600, step: 20, v: 100, unit: "ms" },
      images: { label: "images", min: 0, max: 18, step: 1, v: 8 },
      http: { label: "protocol", pick: ["HTTP/1.1", "HTTP/2"], v: "HTTP/1.1" },
      js: { label: "the script in the head is", pick: ["blocking", "defer"], v: "blocking" },
    },
    height: 10,
    draw(v, t, W) {
      const p = plan(v), L = 42, R = W - 8, total = p.load * 1.04;
      const X = (ms) => L + (Math.min(ms, total) / total) * (R - L);
      const bar = (a, b, y, h, s, f) => (b - a > 0 ? svg.rect(X(a), y, Math.max(2, X(b) - X(a)), h, s, f) : "");
      let s = "";
      const label = (row, text) => { s += svg.text(2, row * 32 + 21, text, "t-ink t-small"); };
      // the connection: one round trip each for DNS, TCP and TLS
      [["DNS", 0], ["TCP", 1], ["TLS", 2]].forEach(([name, k], i) => {
        label(i + 1, name);
        s += bar(k * p.r, (k + 1) * p.r, (i + 1) * 32 + 10, 12, "s-orange", "f-orange");
      });
      // the HTML: ask, wait for the server, download
      label(4, "HTML");
      s += bar(p.htmlStart, p.ttfb, 4 * 32 + 13, 6, "s-grey", "f-grey") + bar(p.ttfb, p.htmlEnd, 4 * 32 + 10, 12, "s-blue", "f-blue");
      // one row for a file: queued, a new connection's handshakes, waiting for the answer, then the bytes
      const file = (g, y, h) => {
        let out = "";
        if (g.hs) out += bar(g.hs - 2 * p.r, g.hs, y, h, "s-orange", "f-orange");
        else if (g.queued != null && g.start > g.queued) out += svg.dashed(X(g.queued), y + h / 2, X(g.start), y + h / 2, "s-grey");
        out += bar(g.start, g.end - g.dl, y + h / 4, h / 2, "s-grey", "f-grey") + bar(g.end - g.dl, g.end, y, h, "s-blue", "f-blue");
        return out;
      };
      label(5, "CSS");
      s += file(p.css, 5 * 32 + 10, 12);
      label(6, "JS");
      s += file(p.js, 6 * 32 + 10, 12) + bar(p.jsRun - EXEC, p.jsRun, 6 * 32 + 10, 12, "s-red", "f-yellow");
      label(7, "images");
      const n = p.imgs.length, h = n ? Math.min(10, 54 / n - 1) : 0;
      p.imgs.forEach((g, i) => { s += file(g, 7 * 32 + 4 + i * (h + 1), h); });
      if (!n) s += svg.text(L + 4, 7 * 32 + 21, "none", "t-grey t-small");
      // first paint and everything loaded
      const close = X(p.load) - X(p.paint) < 44;
      s += svg.dashed(X(p.paint), 30, X(p.paint), 9 * 32, "s-red") + svg.text(X(p.paint) - 3, close ? 13 : 26, "paint", "t-red t-small", "end");
      s += svg.dashed(X(p.load), 30, X(p.load), 9 * 32, "s-green") + svg.text(X(p.load) - 3, 26, "load", "t-green t-small", "end");
      s += svg.line(L, 9 * 32 + 6, R, 9 * 32 + 6, "s-ink") + svg.text(L, 9 * 32 + 26, "0", "t-grey t-small", "middle");
      s += svg.text(R, 9 * 32 + 26, `${fmt(Math.round(total))} ms`, "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const p = plan(v), lines = [];
      lines.push(`DNS, TCP and TLS cost <b>3 round trips</b> (${fmt(3 * p.r)} ms) before the first request goes out. The first byte of HTML arrives at <b>${fmt(p.ttfb)} ms</b> (time to first byte).`);
      const late = Math.max(0, p.jsRun - p.css.end);
      lines.push(v.js === "blocking" && late > 0
        ? `First paint at <b>${fmt(p.paint)} ms</b>: the CSS was ready at ${fmt(p.css.end)} ms, but the blocking script (the yellow bar is it running) held the page back another ${fmt(late)} ms. Try defer.`
        : `First paint at <b>${fmt(p.paint)} ms</b>: as soon as the CSS (${fmt(p.css.end)} ms) is in. ${v.js === "defer" ? "The deferred script runs later and does not hold the paint back." : ""}`);
      lines.push(v.http === "HTTP/2"
        ? `HTTP/2 sends every request at once on the one connection, so ${p.imgs.length} images add only their bytes. Everything is loaded at <b>${fmt(p.load)} ms</b>.`
        : `HTTP/1.1 asks one thing at a time per connection, so the browser opened <b>${p.conns}</b> connection${p.conns === 1 ? "" : "s"}, each new one paying 2 more round trips (orange). Everything is loaded at <b>${fmt(p.load)} ms</b>.`);
      lines.push("Raise the round trip: the whole page stretches. Latency, not bandwidth, is what makes a first visit slow.");
      return lines;
    },
  });
})();
