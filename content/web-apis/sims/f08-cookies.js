// Cookies: which requests carry a cookie once you flip its attributes, and how third-party cookies follow you across sites.
(() => {
  const { svg, esc } = APT;

  // The cookie is set by https://shop.com/account/login. Each row is one request (or a script) that might carry it.
  const ROWS = [
    { label: "shop.com/account/orders", host: "shop.com", path: "/account", https: true, cross: "", what: "a request from shop.com's own page" },
    { label: "shop.com/help", host: "shop.com", path: "/help", https: true, cross: "", what: "a request to another path on the same host" },
    { label: "api.shop.com/account", host: "api.shop.com", path: "/account", https: true, cross: "", what: "a request to a subdomain, from shop.com's page" },
    { label: "http://shop.com/account", host: "shop.com", path: "/account", https: false, cross: "", what: "the user typing the plain http address" },
    { label: "link on news.com, clicked", host: "shop.com", path: "/account", https: true, cross: "nav", what: "a link on news.com that takes the whole tab to shop.com (a top-level GET)" },
    { label: "form on news.com, POST", host: "shop.com", path: "/account", https: true, cross: "post", what: "a form on news.com that POSTs to shop.com" },
    { label: "image on news.com", host: "shop.com", path: "/account", https: true, cross: "sub", what: "an image, fetch or iframe on news.com that loads from shop.com" },
    { label: "document.cookie on shop.com", host: "shop.com", path: "/account", https: true, cross: "", js: true, what: "JavaScript on https://shop.com/account/settings reading document.cookie" },
  ];

  function header(v) {
    const parts = ["id=a3f9"];
    if (v.domain === "shop.com") parts.push("Domain=shop.com");
    parts.push(`Path=${v.path}`);
    if (v.secure === "on") parts.push("Secure");
    if (v.httponly === "on") parts.push("HttpOnly");
    if (v.samesite !== "unset") parts.push(`SameSite=${v.samesite}`);
    return "Set-Cookie: " + parts.join("; ");
  }

  // { ok: yes | no | some, short, long } for one row
  function judge(v, r) {
    if (v.samesite === "None" && v.secure === "off")
      return { ok: "no", short: "never stored", long: "SameSite=None without Secure is refused when it is set, so the browser never stores the cookie at all. Turn Secure on." };
    if (r.host !== "shop.com" && v.domain !== "shop.com")
      return { ok: "no", short: "host-only cookie", long: "With no Domain attribute the cookie is host-only: it goes back to shop.com exactly, never to api.shop.com. Set Domain=shop.com to share it with subdomains." };
    if (v.path === "/account" && r.path !== "/account")
      return { ok: "no", short: "outside the Path", long: "Path=/account limits the cookie to URLs under /account, so /help does not get it. Path is about tidiness, not security: any page on the origin can still reach it." };
    if (!r.https && v.secure === "on")
      return { ok: "no", short: "Secure: https only", long: "A Secure cookie is only sent over HTTPS, so a plain http:// request goes without it and anyone on the network could not see it." };
    if (r.js) return v.httponly === "on"
      ? { ok: "no", short: "HttpOnly hides it", long: "HttpOnly cookies are still sent with requests, but JavaScript cannot see them, so a script injected by XSS cannot steal the value." }
      : { ok: "yes", short: "script can read it", long: "Without HttpOnly any script on the page can read document.cookie, including a script an attacker injects (XSS)." };
    if (!r.https) return { ok: "yes", short: "sent in plain text", long: "Without Secure the cookie is sent over plain http too, where anyone on the same network can read it. Turn Secure on." };
    if (!r.cross) return { ok: "yes", short: "same site", long: r.host === "shop.com" ? "The request goes from shop.com to shop.com, so every SameSite setting lets the cookie through." : "api.shop.com is a different origin but the same site (same registrable domain, shop.com), so SameSite does not block it." };
    const ss = v.samesite === "unset" ? "Lax" : v.samesite, note = v.samesite === "unset" ? " No SameSite was set, and Chrome and Edge treat that as Lax (Firefox and Safari do not)." : "";
    if (ss === "Strict") return { ok: "no", short: "Strict: cross-site", long: "SameSite=Strict never sends the cookie on a request that starts on another site, not even a plain link. The user arrives looking logged out." + note };
    if (ss === "Lax") return r.cross === "nav"
      ? { ok: "yes", short: "Lax allows links", long: "SameSite=Lax sends the cookie when another site's link takes the whole tab to shop.com with a GET, so users arrive logged in." + note }
      : { ok: "no", short: r.cross === "post" ? "Lax: no cross POST" : "Lax: no embeds", long: (r.cross === "post" ? "SameSite=Lax does not send the cookie on a cross-site POST. This is what stops most CSRF attacks." : "SameSite=Lax does not send the cookie on images, fetches or iframes loaded by another site.") + note };
    if (r.cross === "sub") return { ok: "some", short: "third-party: Chrome", long: "SameSite=None allows it, but now it is a third-party cookie. Chrome still sends it by default; Safari blocks it and Firefox keeps a separate jar per site, so there it is not sent." };
    return { ok: "yes", short: "None: always sent", long: "SameSite=None sends the cookie on every cross-site request, which also means another site can make the user's browser send it. That is how CSRF works." };
  }
  const MARK = { yes: ["✓", "t-green"], no: ["✗", "t-red"], some: ["~", "t-orange"] };

  APT.sim("f08-jar", {
    title: "flip the cookie's attributes: which requests carry it?",
    controls: {
      samesite: { label: "SameSite", pick: ["Lax", "Strict", "None", "unset"], v: "Lax" },
      secure: { label: "Secure", pick: ["on", "off"], v: "on" },
      httponly: { label: "HttpOnly", pick: ["on", "off"], v: "on" },
      domain: { label: "Domain", pick: ["host-only", "shop.com"], v: "host-only" },
      path: { label: "Path", pick: ["/", "/account"], v: "/" },
    },
    height: 8,
    init(v) { if (v.sel == null) v.sel = 4; },
    draw(v, t, W) {
      const wide = W >= 600;
      let s = "";
      ROWS.forEach((r, i) => {
        const j = judge(v, r), y = i * 32, [m, cls] = MARK[j.ok];
        let row = svg.rect(2, y + 3, W - 4, 26, i === v.sel ? "s-blue" : "s-grey", i === v.sel ? "f-yellow" : "f-paper");
        row += svg.text(14, y + 22, m, cls, "middle") + svg.text(28, y + 21, r.label, W < 330 ? "t-ink t-small" : "t-ink");
        if (wide) row += svg.text(W - 10, y + 21, j.short, cls + " t-small", "end");
        s += svg.hit("r" + i, row);
      });
      return s;
    },
    work(v) {
      const all = ROWS.map((r) => judge(v, r)), req = all.slice(0, 7);
      const sent = req.filter((j) => j.ok === "yes").length, some = req.filter((j) => j.ok === "some").length;
      const r = ROWS[v.sel], j = all[v.sel];
      return [
        `<code>${esc(header(v))}</code>`,
        `sent with <b>${sent}</b> of the 7 requests${some ? `, and ${some} more only in some browsers` : ""}; JavaScript ${all[7].ok === "yes" ? "<b>can</b>" : "<b>cannot</b>"} read it. Tap a row to see why.`,
        `<b>${esc(r.label)}</b>, ${esc(r.what)}: ${esc(j.long)}`,
      ];
    },
    click(v, id) { v.sel = Number(id.slice(1)); },
  });

  // ---------- one ad server embedded on three sites
  const SITES = ["news.com", "shop.com", "blog.com"];
  APT.sim("f08-tracker", {
    title: "one ad server embedded on three sites",
    controls: { mode: { label: "third-party cookies", pick: ["allowed", "partitioned", "blocked"], v: "allowed" } },
    height: 6,
    draw(v, t, W) {
      const bw = (W - 16) / 3;
      let s = "";
      SITES.forEach((site, i) => {
        const x = 4 + i * (bw + 4), cx = x + bw / 2;
        s += svg.text(cx, 22, site, "t-blue t-small", "middle");
        s += svg.rect(x, 30, bw, 98, "s-ink", "f-paper");
        s += svg.rect(x + 8, 44, bw - 16, 70, "s-grey", "f-grey") + svg.text(cx, 66, "ads.com", "t-ink t-small", "middle");
        const id = v.mode === "allowed" ? "id=7f3" : v.mode === "partitioned" ? ["id=a1", "id=b2", "id=c3"][i] : "no cookie";
        s += svg.text(cx, 96, id, v.mode === "allowed" ? "t-red t-small" : v.mode === "partitioned" ? "t-orange t-small" : "t-grey t-small", "middle");
        s += svg.arrow(cx, 130, W / 2 + (cx - W / 2) * 0.3, 158, v.mode === "blocked" ? "s-grey" : "s-ink");
      });
      const box = Math.min(W - 8, 300);
      s += svg.rect((W - box) / 2, 162, box, 26, "s-ink", v.mode === "allowed" ? "f-red" : "f-green");
      const line = v.mode === "allowed" ? "ads.com: 1 person, 3 sites" : v.mode === "partitioned" ? "ads.com: 3 unrelated visitors" : "ads.com: no ID at all";
      return s + svg.text(W / 2, 180, line, "t-ink t-small", "middle");
    },
    work(v) {
      if (v.mode === "allowed") return [
        "The ads.com frame on every site reads and writes <b>the same cookie jar</b> for ads.com, so the same ID comes back from news.com, shop.com and blog.com.",
        "ads.com joins the visits into one profile of everything you read and buy. This is cross-site tracking, and it is why browsers are restricting third-party cookies. Chrome still allows them by default.",
      ];
      if (v.mode === "partitioned") return [
        "Each top-level site gets <b>its own jar</b> for ads.com: the key is (ads.com, the site you are on). A chat widget still remembers you on shop.com, but cannot join shop.com to news.com.",
        "Firefox does this for every third-party cookie (Total Cookie Protection). Elsewhere a cookie opts in with the <code>Partitioned</code> attribute (CHIPS).",
      ];
      return [
        "The browser stores and sends <b>no cookies</b> for ads.com while you are on another site. Safari has done this by default since 2020, and any user can turn it on in other browsers.",
        "Embedded logins, chat widgets and payment frames that relied on third-party cookies break, unless they use CHIPS or ask with the Storage Access API.",
      ];
    },
  });
})();
