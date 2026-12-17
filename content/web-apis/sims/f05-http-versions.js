// HTTP versions: loading many files over HTTP/1.1, HTTP/2 and HTTP/3 with a slow or lossy network, and how much HPACK saves on repeated headers.
(() => {
  const { svg, fmt } = APT;
  const TX = 10;   // ms to send one file's bytes at the line's speed
  const VERS = ["HTTP/1.1", "HTTP/2", "HTTP/3"];

  // does file i meet a lost packet? the same answer every time for the same loss rate
  function lost(i, loss) {
    if (!loss) return false;
    const x = Math.sin((i + 1) * 12.9898 + loss * 78.233) * 43758.5453, r = x - Math.floor(x);
    return r < 1 - Math.pow(1 - loss / 100, 5);   // a file is about 5 packets
  }
  // each file's start and end, in ms, for one version
  function timeline(ver, n, rtt, loss) {
    const out = [];
    if (ver === "HTTP/1.1") {
      const conns = Math.min(6, n), t = Array(conns).fill(2 * rtt);
      for (let i = 0; i < n; i++) {
        const c = i % conns, start = t[c], end = start + rtt + TX + (lost(i, loss) ? rtt : 0);
        out.push({ start, end, lost: lost(i, loss) });
        t[c] = end;
      }
      return { files: out, setup: 2 * rtt };
    }
    const h2 = ver === "HTTP/2", setup = h2 ? 2 * rtt : rtt;
    let stalls = 0;
    for (let i = 0; i < n; i++) {
      const l = lost(i, loss);
      if (h2 && l) stalls++;
      const end = setup + rtt + (i + 1) * TX + (h2 ? stalls * rtt : l ? rtt : 0);
      out.push({ start: setup, end, lost: l });
    }
    return { files: out, setup };
  }
  const total = (tl) => Math.max(...tl.files.map((f) => f.end));

  APT.sim("f05-load", {
    title: "load a page's files over each version of HTTP",
    controls: {
      ver: { label: "version", pick: VERS, v: "HTTP/1.1" },
      files: { label: "files", min: 1, max: 30, step: 1, v: 12 },
      rtt: { label: "round trip", min: 20, max: 300, step: 10, v: 100, unit: "ms" },
      loss: { label: "packet loss", min: 0, max: 10, step: 1, v: 0, unit: "%" },
    },
    height: 8,
    draw(v, t, W) {
      const all = Object.fromEntries(VERS.map((x) => [x, timeline(x, v.files, v.rtt, v.loss)]));
      const most = Math.max(...VERS.map((x) => total(all[x]))), L = 4, R = W - 4, X = (ms) => L + (ms / most) * (R - L);
      const tl = all[v.ver], rows = v.files, rh = Math.min(10, 140 / rows);
      let s = svg.rect(X(0), 6, X(tl.setup) - X(0), 148, "s-grey", "f-grey");
      if (X(tl.setup) - X(0) > 70) s += svg.text((X(0) + X(tl.setup)) / 2, 150, "handshakes", "t-grey t-small", "middle");
      tl.files.forEach((f, i) => {
        const y = 8 + i * rh;
        s += `<rect style="fill:${f.lost ? "var(--accent)" : "var(--green)"};opacity:${f.lost ? 0.75 : 0.45}" x="${X(f.start).toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(2, X(f.end) - X(f.start)).toFixed(1)}" height="${Math.max(2, rh - 2).toFixed(1)}"/>`;
      });
      VERS.forEach((x, k) => {
        const y = 170 + k * 28, end = total(all[x]), me = x === v.ver;
        s += svg.rect(X(0), y, Math.max(4, X(end) - X(0)), 16, me ? "s-blue" : "s-grey", me ? "f-blue" : "f-paper");
        const label = `${x}: ${fmt(end)} ms`, inside = X(end) - X(0) > label.length * 7 + 10;
        s += svg.text(inside ? X(0) + 6 : X(end) + 6, y + 13, label, me ? "t-blue t-small" : "t-small", "start");
      });
      return s;
    },
    work(v) {
      const tl = timeline(v.ver, v.files, v.rtt, v.loss), hit = tl.files.filter((f) => f.lost).length;
      const lines = [];
      if (v.ver === "HTTP/1.1") lines.push(`HTTP/1.1 opens up to <b>6 connections</b>, each paying for TCP and TLS (2 round trips), and each carries <b>one request at a time</b>. ${v.files > 6 ? `${v.files} files need ${Math.ceil(v.files / 6)} rounds of requests: the staircase.` : "With 6 files or fewer, every file gets its own connection."}`);
      if (v.ver === "HTTP/2") lines.push("HTTP/2 uses <b>one connection</b> (2 round trips to set up) and sends every request at once as separate streams. The files arrive interleaved, limited only by the line's speed.");
      if (v.ver === "HTTP/3") lines.push("HTTP/3 runs on QUIC: the connection and encryption take <b>1 round trip</b>, then all requests go at once, like HTTP/2.");
      if (hit) {
        if (v.ver === "HTTP/2") lines.push(`<b>${hit}</b> ${hit === 1 ? "file met" : "files met"} a lost packet (red). On one TCP connection, each loss stalls <b>every</b> stream behind it for a round trip: head-of-line blocking.`);
        else if (v.ver === "HTTP/3") lines.push(`<b>${hit}</b> ${hit === 1 ? "file met" : "files met"} a lost packet (red), but QUIC streams are independent, so only ${hit === 1 ? "that file waits" : "those files wait"} for the resend.`);
        else lines.push(`<b>${hit}</b> ${hit === 1 ? "file met" : "files met"} a lost packet (red); only the files queued on the same connection wait for the resend.`);
      } else if (v.loss) lines.push("No file happened to meet a lost packet at this loss rate. Try more files or more loss.");
      lines.push(`Last file arrives at <b>${fmt(total(tl))} ms</b>. Compare all three in the bars below; turn up the loss to see HTTP/2 suffer.`);
      return lines;
    },
  });

  // ---------- header bytes over many requests, with and without HPACK
  APT.sim("f05-hpack", {
    title: "header bytes sent for many requests to one site",
    controls: {
      requests: { label: "requests", min: 1, max: 30, step: 1, v: 10 },
      cookie: { label: "cookie size", min: 0, max: 4000, step: 100, v: 1000, unit: "bytes" },
    },
    height: 4,
    draw(v, t, W) {
      const each = 500 + v.cookie, h1 = v.requests * each, h2 = Math.round(each * 0.7) + (v.requests - 1) * 40;
      const L = 4, R = W - 4, X = (b) => L + (b / h1) * (R - L);
      let s = svg.text(L, 18, `HTTP/1.1: ${fmt(h1)} bytes`, "t-small");
      for (let i = 0; i < v.requests; i++) s += svg.rect(X(i * each), 26, Math.max(2, X(each) - X(0) - 1), 20, "s-ink", "f-yellow");
      s += svg.text(L, 82, `HTTP/2 with HPACK: ${fmt(h2)} bytes`, "t-blue t-small");
      s += svg.rect(X(0), 90, Math.max(3, X(each * 0.7) - X(0)), 20, "s-blue", "f-blue");
      if (v.requests > 1) s += svg.rect(X(each * 0.7), 90, Math.max(3, X(h2) - X(each * 0.7)), 20, "s-green", "f-green");
      return s;
    },
    work(v) {
      const each = 500 + v.cookie, h1 = v.requests * each, h2 = Math.round(each * 0.7) + (v.requests - 1) * 40;
      return [
        `HTTP/1.1 sends every header as text on every request: about 500 bytes of the usual headers plus a ${fmt(v.cookie)} byte cookie, ${v.requests} times.`,
        "HPACK sends the first request's headers once, squeezed with Huffman coding (blue), and both sides remember them in a table. Later requests only say \"same as entry 62\" plus what changed, like the path: a few dozen bytes each (green).",
        `${fmt(h1)} bytes become ${fmt(h2)}: <b>${fmt(100 - (100 * h2) / h1, 0)}% less</b>. It matters most for uploads, which are slow on many home and mobile lines.`,
      ];
    },
  });
})();
