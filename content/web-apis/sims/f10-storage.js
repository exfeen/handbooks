// Browser storage: which store still has a value after a reload, a new tab or a restart, and which store fits a job.
(() => {
  const { svg, esc } = APT;
  const MARK = { yes: ["✓", "t-green"], no: ["✗", "t-red"], some: ["~", "t-orange"] };

  // a value saved in every store by a page on https://app.shop.com, in one tab
  const STORES = ["JS variable", "sessionStorage", "session cookie", "cookie, Max-Age", "localStorage", "IndexedDB", "Cache Storage"];
  const DISK = ["localStorage", "IndexedDB", "Cache Storage"];
  function look(v, i) {
    const name = STORES[i], cookie = i === 2 || i === 3, where = v.then;
    if (where === "reload") return i === 0
      ? ["no", "gone on reload", "A variable lives in the page's memory. A reload builds a fresh page, so it starts empty."]
      : ["yes", "still there", i === 1 ? "sessionStorage lives as long as the tab, and a reload keeps the same tab." : `${name} is kept for the origin, and a reload does not touch it.`];
    if (where === "other-site") return cookie
      ? ["no", "not readable", "Scripts on evil.com cannot read app.shop.com's cookies. Requests from evil.com to app.shop.com may still carry them, which is what SameSite limits."]
      : ["no", "other origin", "Storage belongs to one origin (scheme, host and port). evil.com gets its own empty storage and can never see app.shop.com's."];
    if (where === "subdomain") return cookie
      ? ["some", "if Domain=shop.com", "A cookie set with Domain=shop.com is shared with www.shop.com; a host-only cookie is not. Cookies are the one store that can cross subdomains."]
      : ["no", "other origin", "www.shop.com is a different origin from app.shop.com, so it gets separate storage, even though it is the same site."];
    if (where === "new-tab") {
      if (i === 0) return ["no", "each page has its own", "Every page has its own memory; a new tab starts empty."];
      if (i === 1) return ["no", "one per tab", "sessionStorage is per tab. A new tab gets its own, empty one (only Duplicate Tab copies it)."];
      return ["yes", "shared by all tabs", `${name} is shared by every tab of the same origin.`];
    }
    // restart: quit the browser and open the site again
    if (v.window === "private") return ["no", "private: wiped", "A private window keeps everything only until the last private window closes. Then every store is wiped."];
    if (i === 0) return ["no", "gone", "Memory is gone when the browser quits."];
    if (i === 1 || i === 2) return ["some", "only if tabs restore", `${name} ends with the browser session, but browsers that reopen your tabs at start-up ("continue where you left off") restore it too.`];
    return ["yes", "kept on disk", `${name} is saved on disk and survives a restart, unless it expires${DISK.includes(name) ? ", the user clears site data, or the browser evicts it when the disk is full" : " or the user clears it"}.`];
  }

  APT.sim("f10-scope", {
    title: "app.shop.com saved a value in every store. Where is it still?",
    controls: {
      then: { label: "then", pick: ["reload", "new-tab", "restart", "subdomain", "other-site"], v: "new-tab" },
      window: { label: "window", pick: ["normal", "private"], v: "normal" },
    },
    height: 7,
    init(v) { if (v.sel == null) v.sel = 1; },
    draw(v, t, W) {
      const wide = W >= 560;
      let s = "";
      STORES.forEach((name, i) => {
        const [ok, short] = look(v, i), [m, cls] = MARK[ok], y = i * 32;
        let row = svg.rect(2, y + 3, W - 4, 26, i === v.sel ? "s-blue" : "s-grey", i === v.sel ? "f-yellow" : "f-paper");
        row += svg.text(14, y + 22, m, cls, "middle") + svg.text(28, y + 21, name, W < 330 ? "t-ink t-small" : "t-ink");
        if (wide) row += svg.text(W - 10, y + 21, short, cls + " t-small", "end");
        s += svg.hit("r" + i, row);
      });
      return s;
    },
    work(v) {
      const where = { reload: "you reload the page", "new-tab": "you open app.shop.com in a new tab", restart: "you quit the browser and open app.shop.com again", subdomain: "a page on www.shop.com looks", "other-site": "a page on evil.com looks" }[v.then];
      const kept = STORES.filter((_, i) => look(v, i)[0] === "yes").length, [, short, long] = look(v, v.sel);
      return [
        `${where}${v.window === "private" ? " (in a private window)" : ""}: <b>${kept}</b> of ${STORES.length} stores still have the value. Tap a row to see why.`,
        `<b>${esc(STORES[v.sel])}</b>, ${esc(short)}: ${esc(long)}`,
      ];
    },
    click(v, id) { v.sel = Number(id.slice(1)); },
  });

  // ---------- which store fits the job
  const ROWS = ["memory (JS)", "sessionStorage", "localStorage", "IndexedDB", "Cache Storage", "cookie", "server only"];
  const USE = { 0: "memory", 5: "an HttpOnly cookie", 6: "your server" };
  // for each job: [what it is, then for each row: verdict and a short reason]
  const JOBS = {
    theme: ["the user's dark mode choice", [
      ["no", "lost on reload"], ["no", "lost with the tab"], ["best", "small, lasts, simple"], ["ok", "works, but overkill"],
      ["no", "for HTTP responses"], ["ok", "if the server renders it"], ["ok", "if it follows the account"]]],
    draft: ["a half-written form in this tab", [
      ["no", "lost on reload"], ["best", "survives reload, per tab"], ["ok", "but shared by all tabs"], ["ok", "works, more code"],
      ["no", "for HTTP responses"], ["no", "sent with every request"], ["ok", "autosave to the account"]]],
    offline: ["50 MB of records for offline use", [
      ["no", "lost, and too big"], ["no", "about 5 MB, one tab"], ["no", "about 5 MB, blocks the page"], ["best", "big, async, indexed"],
      ["ok", "for responses, not records"], ["no", "4 KB each"], ["no", "needs the network"]]],
    login: ["who is logged in", [
      ["ok", "short token, gone on reload"], ["no", "any script can read it"], ["no", "XSS can steal it"], ["no", "XSS can steal it"],
      ["no", "not for this"], ["best", "HttpOnly: no script reads it"], ["ok", "the data, not the ID"]]],
    files: ["the app's own HTML, CSS and JS, offline", [
      ["no", "lost on reload"], ["no", "strings, one tab"], ["no", "strings, about 5 MB"], ["ok", "possible, but awkward"],
      ["best", "made for this"], ["no", "4 KB each"], ["no", "needs the network"]]],
    secret: ["a secret API key for a payment service", [
      ["no", "shipped to the browser"], ["no", "anyone can read it"], ["no", "anyone can read it"], ["no", "anyone can read it"],
      ["no", "anyone can read it"], ["no", "the user still has it"], ["best", "never send it out"]]],
  };
  const WHY = {
    theme: "localStorage is made for small settings that should last: one line to save, one to read. If the server renders the page, a plain cookie lets it send the dark page straight away, with no flash of white.",
    draft: "sessionStorage survives a reload but belongs to this one tab, so two tabs can hold two different drafts without overwriting each other.",
    offline: "IndexedDB stores objects (not just strings), holds hundreds of megabytes or more, has indexes for searching and never blocks the page, because it is asynchronous.",
    login: "An HttpOnly, Secure, SameSite cookie keeps the session ID where page scripts, and so XSS, cannot read it. Anything a script can read, an injected script can steal.",
    files: "Cache Storage holds whole HTTP responses, and a service worker can answer the page's requests from it, so the app opens with no network at all.",
    secret: "Everything in the browser belongs to the user and to any script on the page. A secret key must stay on your server, which calls the payment service for the browser.",
  };
  // the row tapped for this job, or else the best one
  const picked = (v) => (v.selJob === v.job && v.sel >= 0 ? v.sel : JOBS[v.job][1].findIndex((r) => r[0] === "best"));
  const VERDICT = { best: ["★", "t-green"], ok: ["~", "t-orange"], no: ["✗", "t-red"] };

  APT.sim("f10-pick", {
    title: "which store fits the job?",
    controls: { job: { label: "keep", pick: Object.keys(JOBS), v: "theme" } },
    height: 7,
    init(v) { v.sel = -1; v.selJob = ""; },
    draw(v, t, W) {
      const wide = W >= 560, rows = JOBS[v.job][1], sel = picked(v);
      let s = "";
      ROWS.forEach((name, i) => {
        const [ok, short] = rows[i], [m, cls] = VERDICT[ok], y = i * 32;
        let row = svg.rect(2, y + 3, W - 4, 26, i === sel ? "s-blue" : "s-grey", i === sel ? "f-yellow" : "f-paper");
        row += svg.text(14, y + 22, m, cls, "middle") + svg.text(28, y + 21, name, (ok === "best" ? "t-green" : "t-ink") + (W < 330 ? " t-small" : ""));
        if (wide) row += svg.text(W - 10, y + 21, short, cls + " t-small", "end");
        s += svg.hit("r" + i, row);
      });
      return s;
    },
    work(v) {
      const [what, rows] = JOBS[v.job], best = rows.findIndex((r) => r[0] === "best"), sel = picked(v);
      const lines = [`to keep <b>${esc(what)}</b>, use <b>${esc(USE[best] || ROWS[best])}</b>. ${esc(WHY[v.job])}`];
      if (sel !== best) lines.push(`${esc(ROWS[sel])}: ${esc(rows[sel][1])}.`);
      else lines.push("Tap another row to see why it fits less well.");
      return lines;
    },
    click(v, id) { v.sel = Number(id.slice(1)); v.selJob = v.job; },
  });
})();
