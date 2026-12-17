// DNS: how a resolver's cache and the TTL decide when the name servers are asked, and how long an old address lives on.
(() => {
  const { svg, fmt } = APT;

  // ten visits, one every v.gap seconds; the resolver keeps an answer for v.ttl seconds
  function visits(v) {
    const out = [], change = v.change === "yes" ? 4.5 * v.gap : Infinity;
    let fetched = -Infinity, addr = "old";
    for (let i = 0; i < 10; i++) {
      const at = i * v.gap, live = at >= change ? "new" : "old";
      if (at - fetched < v.ttl) out.push({ at, kind: addr === live ? "hit" : "stale" });
      else { fetched = at; addr = live; out.push({ at, kind: "miss" }); }
    }
    return { out, change };
  }
  const COLOUR = { miss: ["s-red", "f-red"], hit: ["s-green", "f-green"], stale: ["s-orange", "f-orange"] };

  APT.sim("f03-cache", {
    title: "a resolver's cache: the TTL decides who gets asked",
    controls: {
      ttl: { label: "TTL", min: 30, max: 900, step: 30, v: 300, unit: "s" },
      gap: { label: "a visit every", min: 10, max: 300, step: 10, v: 60, unit: "s" },
      change: { label: "the site moves to a new IP halfway", pick: ["no", "yes"], v: "no" },
    },
    height: 4,
    draw(v, t, W) {
      const { out, change } = visits(v), span = 10 * v.gap, L = 16, R = W - 16;
      const X = (s) => L + (Math.min(s, span) / span) * (R - L);
      let s = svg.line(L, 56, R, 56, "s-ink");
      s += svg.text(L, 108, "0 s", "t-grey t-small") + svg.text(R, 108, `${fmt(span)} s`, "t-grey t-small", "end");
      // how long each answer stays in the cache
      for (const o of out) if (o.kind === "miss") s += svg.rect(X(o.at), 70, Math.max(3, X(o.at + v.ttl) - X(o.at)), 10, "s-orange", "f-yellow");
      if (isFinite(change)) s += svg.dashed(X(change), 24, X(change), 86, "s-red") + svg.text(X(change), 18, "new IP", "t-red t-small", "middle");
      for (const o of out) s += svg.circle(X(o.at), 56, 6, ...COLOUR[o.kind]);
      return s;
    },
    work(v) {
      const { out } = visits(v), n = (k) => out.filter((o) => o.kind === k).length;
      const lines = [
        `<b>${n("miss")} of 10</b> visits went all the way to the name servers (red); <b>${n("hit")}</b> were answered from the cache (green) in about a millisecond.`,
        `Each yellow bar is one answer living in the cache for its TTL of ${fmt(v.ttl)} s.`,
      ];
      if (n("stale")) lines.push(`<b>${n("stale")}</b> visits got the <b>old</b> address (orange) after the site moved: the cache keeps it until the TTL runs out.`);
      else if (v.change === "yes") lines.push("The site moved, but every cached answer ran out before anyone was sent to the old address.");
      lines.push("Long TTL: fewer lookups, slower changes. Short TTL: faster changes, more traffic to the name servers.");
      return lines;
    },
  });
})();
