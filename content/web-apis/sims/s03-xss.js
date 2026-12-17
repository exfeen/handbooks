// XSS: what each way of putting a comment on the page builds in the DOM, and which scripts a Content Security Policy lets run.
(() => {
  const { svg, esc } = APT;
  const red = (s) => `<span style="color:var(--accent)">${s}</span>`;
  const green = (s) => `<span style="color:var(--green)">${s}</span>`;
  const grey = (s) => `<span style="color:var(--ink-3)">${s}</span>`;

  // ---------- a comment box: the same text put on the page three ways
  const INPUT = {
    text: "Great post!",
    bold: "<b>Great</b> post!",
    img: '<img src=x onerror="steal()">',
    script: "<script>steal()<\/script>",
    link: '<a href="javascript:steal()">me</a>',
  };
  const SINK = {
    innerHTML: "box.innerHTML = comment",
    textContent: "box.textContent = comment",
    DOMPurify: "box.innerHTML = DOMPurify.sanitize(comment)",
  };
  // what the browser builds, what the reader sees, and whether the attacker's code runs: "yes", "click" or "no"
  function result(v) {
    const raw = INPUT[v.input];
    if (v.sink === "textContent") return { dom: `#text "${raw}"`, sees: raw, runs: "no", why: "textContent never parses HTML: every character is shown as text, so there is nothing to run." };
    const clean = v.sink === "DOMPurify";
    switch (v.input) {
      case "text": return { dom: '#text "Great post!"', sees: "Great post!", runs: "no", why: "Plain text: every way of showing it is safe." };
      case "bold": return { dom: '<b> "Great" </b> #text " post!"', sees: "Great post! (Great in bold)", runs: "no", why: clean ? "DOMPurify keeps harmless tags like <b>, so formatting still works." : "innerHTML parsed the markup. Harmless this time, but it means the comment can add any element it likes." };
      case "img":
        return clean
          ? { dom: '<img src="x">', sees: "a broken image", runs: "no", why: "DOMPurify kept the image but removed the onerror attribute, so nothing runs." }
          : { dom: '<img src="x" onerror="steal()">', sees: "a broken image", runs: "yes", why: "The image fails to load, its onerror handler fires, and steal() runs as soon as the page shows the comment." };
      case "script":
        return clean
          ? { dom: "(nothing)", sees: "an empty comment", runs: "no", why: "DOMPurify removed the script element and its content." }
          : { dom: "<script> steal() <\/script>", sees: "an empty comment", runs: "no", why: "A trap that fools many tests: a script added with innerHTML is never run. Attackers simply use an img onerror or another handler instead." };
      default:
        return clean
          ? { dom: '<a> "me" </a>', sees: "a link that goes nowhere", runs: "no", why: "DOMPurify removed the javascript: address and kept the link text." }
          : { dom: '<a href="javascript:steal()"> "me" </a>', sees: "a link: me", runs: "click", why: "Nothing runs yet, but the moment a reader clicks the link, steal() runs on your page." };
    }
  }

  APT.sim("s03-render", {
    title: "one comment, put on the page three ways",
    html: true,
    controls: {
      input: { label: "the comment", pick: Object.keys(INPUT), v: "img" },
      sink: { label: "your code uses", pick: Object.keys(SINK), v: "innerHTML" },
    },
    draw(v) {
      const r = result(v);
      const verdict = r.runs === "yes" ? red("✗ steal() runs") : r.runs === "click" ? red("✗ steal() runs on a click") : green("✓ no code runs");
      return `<p>${grey("comment:")} <code>${esc(INPUT[v.input])}</code></p>` +
        `<p>${grey("your code:")} <code>${esc(SINK[v.sink])}</code></p>` +
        `<p>${grey("DOM built:")} <code>${esc(r.dom)}</code></p>` +
        `<p>${grey("reader sees:")} ${esc(r.sees)}</p>` +
        `<p>${verdict}</p>`;
    },
    work(v) {
      const r = result(v), lines = [esc(r.why)];
      if (r.runs !== "no") lines.push("steal() runs as your page, with your origin: it can read localStorage, read the page, and send requests that carry the reader's cookies.");
      else if (v.sink === "innerHTML" && v.input !== "text") lines.push("Safe this time is not safe: with innerHTML the comment decides what elements exist. Try the img comment.");
      return lines;
    },
  });

  // ---------- a Content Security Policy deciding which scripts run
  // the scripts on one page: ours (the server wrote them, with the nonce) and the attacker's (injected through a bug)
  const SCRIPTS = [
    { id: "app", label: "app.js", ours: true, src: "self", nonce: true },
    { id: "cdn", label: "chart.js from a CDN", ours: true, src: "cdn", nonce: true },
    { id: "init", label: "inline init()", ours: true, inline: true, nonce: true, hashed: true },
    { id: "chunk", label: "chunk.js, added by app.js", ours: true, src: "self", dynamic: true },
    { id: "xss", label: "injected <script>", inline: true },
    { id: "handler", label: "injected onerror=", inline: true, handler: true },
    { id: "evil", label: "injected evil.example", src: "evil" },
    { id: "cdnevil", label: "injected CDN package", src: "cdn" },
  ];
  const POLICY = {
    none: "(no Content-Security-Policy header)",
    self: "script-src 'self'",
    "self+cdn": "script-src 'self' cdn.jsdelivr.net",
    "self+unsafe-inline": "script-src 'self' 'unsafe-inline'",
    "self+hash": "script-src 'self' 'sha256-(hash of init)'",
    nonce: "script-src 'nonce-r4nd0m'",
    "nonce+strict-dynamic": "script-src 'nonce-r4nd0m' 'strict-dynamic'",
  };
  function allowed(p, s) {
    if (p === "none") return true;
    if (s.handler) return p === "self+unsafe-inline";   // event handlers need 'unsafe-inline' (or 'unsafe-hashes')
    if (p === "nonce") return !!s.nonce;
    if (p === "nonce+strict-dynamic") return !!s.nonce || !!s.dynamic;   // trust passes to scripts a trusted script adds
    if (s.inline) return p === "self+unsafe-inline" || (p === "self+hash" && !!s.hashed);
    if (s.src === "self") return true;   // every remaining policy has 'self'
    return s.src === "cdn" && p === "self+cdn";
  }
  function judge(v) {
    return SCRIPTS.map((s) => ({ ...s, ok: allowed(v.policy, s) }));
  }

  APT.sim("s03-csp", {
    title: "a policy decides which scripts on the page may run",
    controls: {
      policy: { label: "policy", pick: Object.keys(POLICY), v: "self" },
      mode: { label: "header", pick: ["enforce", "report-only"], v: "enforce" },
    },
    height: 9,
    draw(v, t, W) {
      const rows = judge(v), report = v.mode === "report-only";
      let s = svg.text(8, 20, "blue: ours", "t-blue t-small") + svg.text(86, 20, "red: injected", "t-red t-small") + svg.text(W - 8, 20, "result", "t-grey t-small", "end");
      rows.forEach((r, i) => {
        const y = 32 + i * 32, mark = r.ok ? "✓ runs" : report ? "! runs, reported" : "✗ blocked";
        const cls = r.ok ? (r.ours ? "t-green t-small" : "t-red t-small") : report ? "t-orange t-small" : r.ours ? "t-orange t-small" : "t-green t-small";
        if (i === 4) s += svg.dashed(8, y + 2, W - 8, y + 2, "s-grey");
        s += svg.text(8, y + 21, r.label, r.ours ? "t-blue t-small" : "t-red t-small");
        s += svg.text(W - 8, y + 21, mark, cls, "end");
      });
      return s;
    },
    work(v) {
      const rows = judge(v), report = v.mode === "report-only";
      const oursOk = rows.filter((r) => r.ours && r.ok).length, badOk = rows.filter((r) => !r.ours && r.ok).length;
      const lines = [`<code>${esc((report ? "Content-Security-Policy-Report-Only: " : "Content-Security-Policy: ") + POLICY[v.policy])}</code>`];
      if (report) {
        lines.push(`Report-only blocks nothing: every script runs, and the <b>${8 - oursOk - badOk}</b> that the policy would block are reported to you. Use it to test a policy before you enforce it.`);
        return lines;
      }
      lines.push(`Your scripts that run: <b>${oursOk} of 4</b>. The attacker's that run: <b>${badOk} of 4</b>.`);
      const tips = {
        none: "No policy: any script an attacker manages to inject runs.",
        self: "'self' stops injected inline code, but it also blocks your own inline init() and your CDN script.",
        "self+cdn": "Allowing a whole CDN host lets an attacker load any package hosted there: allow lists of hosts are easy to get around.",
        "self+unsafe-inline": "'unsafe-inline' lets injected inline scripts and onerror handlers run: it switches off most of what CSP is for.",
        "self+hash": "A hash allows exactly one inline script: if a single character of init() changes, it is blocked too.",
        nonce: "A nonce is a fresh random value on every response. Injected tags cannot know it, but chunk.js, added by your own code, has none either.",
        "nonce+strict-dynamic": "The strict policy: scripts with the nonce run, and so do scripts they add. Hosts and 'self' are ignored, so nothing injected runs.",
      };
      lines.push(tips[v.policy]);
      return lines;
    },
  });
})();
