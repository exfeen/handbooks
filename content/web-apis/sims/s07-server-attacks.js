// Server-side attacks: where a file name with ../ in it really lands, and which URLs an SSRF check lets through.
(() => {
  const { svg, esc } = APT;

  // ---------- path traversal: the server's disk, and the folder it means to serve
  const ROOT = "/srv/app/uploads";
  const TREE = [
    ["/", 0], ["/etc", 1], ["/etc/passwd", 2], ["/srv", 1], ["/srv/app", 2], ["/srv/app/.env", 3],
    ["/srv/app/uploads", 3], ["/srv/app/uploads/report.pdf", 4],
  ];
  const FILES = ["/etc/passwd", "/srv/app/.env", "/srv/app/uploads/report.pdf"];
  const NAME = (p) => (p === "/" ? "/" : p.slice(p.lastIndexOf("/") + 1));
  const INPUTS = {
    "report.pdf": "report.pdf",
    "../../../etc/passwd": "../../../etc/passwd",
    "..%2f.env": "..%2f.env",
    "....//....//....//etc/passwd": "....//....//....//etc/passwd",
    "/etc/passwd": "/etc/passwd",
  };
  const SHORT = { "report.pdf": "report.pdf", "../../../etc/passwd": "../x3", "..%2f.env": "..%2f", "....//....//....//etc/passwd": "....//", "/etc/passwd": "absolute" };
  const PICKS = Object.values(SHORT);
  const byShort = (s) => Object.keys(SHORT).find((k) => SHORT[k] === s) || "report.pdf";

  function resolve(input, fix) {
    let raw = INPUTS[input];
    if (fix === "strip-../") raw = raw.split("../").join("");   // the filter runs once, before the URL is decoded
    const path = decodeURIComponent(raw);
    let at = path.startsWith("/") ? "/" : ROOT;
    const visits = [at];
    for (const seg of path.split("/")) {
      if (!seg || seg === ".") continue;
      if (seg === "..") at = at === "/" ? "/" : at.slice(0, at.lastIndexOf("/")) || "/";
      else at = (at === "/" ? "" : at) + "/" + seg;
      visits.push(at);
    }
    const inside = at.startsWith(ROOT + "/") || at === ROOT;
    const status = fix === "resolve+check" && !inside ? 403 : FILES.includes(at) ? 200 : 404;
    return { raw, path, at, visits, inside, status };
  }

  APT.sim("s07-path", {
    title: "where does the file name really land?",
    controls: {
      name: { label: "?name=", pick: PICKS, v: "../x3" },
      fix: { label: "server", pick: ["no-check", "strip-../", "resolve+check"], v: "no-check" },
    },
    height: 12,
    draw(v, t, W) {
      const r = resolve(byShort(v.name), v.fix), small = W < 420;
      const req = "GET /files?name=" + INPUTS[byShort(v.name)], fits = req.length * 6.2 < W - 8;
      let s = svg.text(4, 20, fits ? req : "GET /files?name=", "t-blue t-small"), y = 44;
      if (!fits) { s += svg.text(4, y, INPUTS[byShort(v.name)], "t-blue t-small"); y += 24; }
      if (v.fix === "strip-../") { s += svg.text(4, y, (fits ? "after the filter: " : "filtered: ") + r.raw, "t-grey t-small"); y += 24; }
      const top = y - 12, rowY = (i) => top + i * 32 + 16, X = (d) => 14 + d * (small ? 18 : 26);
      // the folder the server means to serve
      const ui = TREE.findIndex(([p]) => p === ROOT);
      const bw = Math.min(W - X(3) + 6, 250);
      s += svg.rect(X(3) - 10, rowY(ui) - 14, bw, 60, "s-green");
      s += svg.text(X(3) - 10 + bw - 6, rowY(ui) + 5, small ? "root" : "served folder", "t-green t-small", "end");
      TREE.forEach(([p, d], i) => {
        const here = r.at === p, hit = r.visits.includes(p);
        s += here ? svg.circle(X(d), rowY(i), 6, r.status === 200 && !r.inside ? "s-red" : "s-ink", r.status === 200 && !r.inside ? "f-red" : "f-yellow") : svg.dot(X(d), rowY(i), 3, hit ? "f-ink" : "f-grey");
        const cls = here ? (r.status === 200 ? (r.inside ? "t-green" : "t-red") : "t-ink") : "t-ink";
        s += svg.text(X(d) + 10, rowY(i) + 5, NAME(p) + (p === "/etc/passwd" ? " (users)" : p === "/srv/app/.env" ? " (secrets)" : ""), cls + " t-small");
      });
      // the walk from folder to folder
      const pos = (p) => { const i = TREE.findIndex(([q]) => q === p); return i < 0 ? null : [X(TREE[i][1]), rowY(i)]; };
      for (let i = 1; i < r.visits.length; i++) {
        const a = pos(r.visits[i - 1]), b = pos(r.visits[i]);
        if (a && b) s += svg.arrow(a[0] - 4, a[1], b[0] - 4, b[1] + (b[1] > a[1] ? -6 : 6), "s-red");
      }
      const by = top + TREE.length * 32 + 22;
      const said = r.status === 403 ? "403: outside the folder" : r.status === 200 ? (r.inside ? "200: the file you meant" : "200: " + NAME(r.at) + " leaked!") : "404: " + (small && r.at.length > 26 ? "…" + r.at.slice(-25) : r.at);
      s += svg.text(4, by, said, r.status === 200 && !r.inside ? "t-red" : r.status === 403 ? "t-green" : "t-ink");
      return s;
    },
    work(v) {
      const input = byShort(v.name), r = resolve(input, v.fix), lines = [];
      lines.push(`the name decodes to <b>${esc(r.path)}</b> and resolves to <b>${esc(r.at)}</b>`);
      if (v.fix === "strip-../" && input.startsWith("....")) lines.push("the filter removed <b>../</b> once, and what was left around it joined up into a new <b>../</b>: filters that edit the input are easy to fool");
      if (v.fix === "strip-../" && input.includes("%2f")) lines.push("the filter looked for <b>../</b> before the URL was decoded, so <b>..%2f</b> slipped past and became <b>../</b> afterwards");
      if (input === "/etc/passwd" && v.fix !== "resolve+check") lines.push("an absolute name throws the folder away: <code>path.resolve(root, \"/etc/passwd\")</code> is just <code>/etc/passwd</code>");
      if (r.status === 200 && !r.inside) lines.push(`<b>the attacker reads ${esc(r.at)}</b>, a file outside the served folder`);
      else if (r.status === 403) lines.push("the fix: decode, resolve to one full path, then refuse anything that does not start with the served folder");
      else if (r.status === 404 && !r.inside) lines.push("nothing there this time, but nothing stopped the walk out of the folder either");
      else if (r.status === 404) lines.push("it stayed inside the folder and found no such file: safe");
      else lines.push("an ordinary request: the file is inside the served folder");
      return lines;
    },
  });

  // ---------- SSRF: the server fetches a URL the user gave it
  const URLS = {
    partner: { url: "https://img.partner.com/a.png", host: "img.partner.com", ip: ["203.0.113.10"] },
    metadata: { url: "http://169.254.169.254/latest/meta-data/", host: "169.254.169.254", ip: ["169.254.169.254"] },
    decimal: { url: "http://2852039166/latest/meta-data/", host: "2852039166", ip: ["169.254.169.254"] },
    localhost: { url: "http://localhost:6379/", host: "localhost", ip: ["127.0.0.1"] },
    "dns-name": { url: "http://meta.evil.example/", host: "meta.evil.example", ip: ["169.254.169.254"] },
    rebind: { url: "http://rb.evil.example/", host: "rb.evil.example", ip: ["198.51.100.7", "169.254.169.254"] },
  };
  const BLOCK = ["localhost", "127.0.0.1", "169.254.169.254", "0.0.0.0", "[::1]"];
  const PRIVATE = (ip) => /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(ip);
  const WHERE = (ip) => (ip.startsWith("169.254.") ? "metadata" : ip.startsWith("127.") ? "redis" : ip === "198.51.100.7" ? "evil" : "public");

  function ssrf(v) {
    const u = URLS[v.url] || URLS.partner, first = u.ip[0], later = u.ip[u.ip.length - 1];
    if (v.defence === "allow-list") {
      const ok = u.host === "img.partner.com";
      return { u, checked: u.host, blocked: !ok, why: ok ? "the host is on the list" : "the host is not on the list", reached: ok ? WHERE(first) : null, ip: first };
    }
    if (v.defence === "block-list") {
      const bad = BLOCK.includes(u.host);
      return { u, checked: u.host, blocked: bad, why: bad ? "the name is on the block list" : "the name is not on the block list", reached: bad ? null : WHERE(later), ip: later };
    }
    if (v.defence === "check-IP") {
      const bad = PRIVATE(first);
      return { u, checked: first, blocked: bad, why: bad ? `${first} is a private address` : `${first} looks public`, reached: bad ? null : WHERE(later), ip: later, twice: u.ip.length > 1 };
    }
    return { u, checked: "", blocked: false, why: "nothing is checked", reached: WHERE(later), ip: later };
  }

  APT.sim("s07-ssrf", {
    title: "the server fetches whatever URL you give it",
    controls: {
      url: { label: "url", pick: Object.keys(URLS), v: "metadata" },
      defence: { label: "check", pick: ["none", "block-list", "check-IP", "allow-list"], v: "none" },
    },
    height: 8,
    draw(v, t, W) {
      const r = ssrf(v), small = W < 420;
      const room = Math.floor((W - 8) / 6.8), url = r.u.url.length > room ? r.u.url.slice(0, room - 1) + "…" : r.u.url;
      let s = svg.text(4, 20, url, "t-blue t-small");
      const appX = 6, appW = small ? 70 : 110, tx = W - (small ? 112 : 190), tw = W - tx - 6;
      const T = { public: ["public site", 88], evil: ["attacker's site", 88], metadata: ["cloud metadata", 152], redis: ["internal Redis", 216] };
      s += svg.rect(appX, 120, appW, 56, "s-ink", "f-paper") + svg.text(appX + appW / 2, 145, "your", "t-ink t-small", "middle") + svg.text(appX + appW / 2, 165, "server", "t-ink t-small", "middle");
      const shown = ["public", "metadata", "redis"];
      if (r.reached === "evil") shown[0] = "evil";
      for (const k of shown) {
        const [label, y] = T[k], hot = r.reached === k, inner = k === "metadata" || k === "redis";
        s += svg.rect(tx, y, tw, 40, hot ? (inner ? "s-red" : "s-green") : "s-grey", hot ? (inner ? "f-red" : "f-green") : "f-paper");
        s += svg.text(tx + tw / 2, y + 25, label, hot ? (inner ? "t-red t-small" : "t-green t-small") : "t-grey t-small", "middle");
      }
      s += svg.dashed(tx - 10, 140, tx - 10, 250, "s-grey") + svg.text(tx - 14, 244, small ? "inside" : "inside your network", "t-grey t-small", "end");
      const cx = appX + appW + (tx - appX - appW) / 2;
      if (r.blocked) {
        s += svg.arrow(appX + appW, 148, cx - 6, 148, "s-ink");
        s += svg.line(cx - 8, 136, cx + 8, 160, "s-red") + svg.line(cx + 8, 136, cx - 8, 160, "s-red");
        s += svg.text(cx, 128, "blocked", "t-green t-small", "middle");
      } else {
        const y = T[r.reached][1] + 20, inner = r.reached === "metadata" || r.reached === "redis";
        s += svg.arrow(appX + appW, 148, tx - 2, y, inner ? "s-red" : "s-green");
      }
      s += svg.text(4, 60, r.checked ? "checked: " + r.checked : "checked: nothing", "t-grey t-small");
      if (r.twice) s += svg.text(4, 84, "2nd lookup: " + r.u.ip[1], "t-red t-small");
      return s;
    },
    work(v) {
      const r = ssrf(v), lines = [`${esc(r.why)}`];
      if (r.blocked) lines.push("<b>blocked</b>: the request never leaves your server");
      else if (r.reached === "metadata") lines.push(`<b>the server fetched the cloud metadata service</b> at ${esc(r.ip)} and handed its reply to the attacker: with IMDSv1 that includes the machine's cloud keys`);
      else if (r.reached === "redis") lines.push("<b>the server talked to an internal service</b> that trusts anything on the inside");
      else if (r.reached === "evil") lines.push("the attacker's own public server: harmless");
      else lines.push("an ordinary public image: this is what the feature is for");
      if (v.url === "decimal" && v.defence === "block-list") lines.push("2852039166 is 169.254.169.254 written as one number: a list of names cannot know every spelling");
      if (v.url === "dns-name" && v.defence === "block-list") lines.push("the attacker's own DNS name points at 169.254.169.254: check the <b>address</b>, not the name");
      if (r.twice) lines.push("<b>DNS rebinding</b>: the check saw a public address, then the fetch looked the name up again and got an internal one. Connect to the exact IP you checked.");
      return lines;
    },
  });
})();
