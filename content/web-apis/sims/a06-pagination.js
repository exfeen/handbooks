// Pagination: what offset and cursor paging hand back when rows change between two requests, and how many rows each makes the database read.
(() => {
  const { svg, fmt } = APT;

  // 20 rows, ids 1..20, newest (biggest id) first. Page 1 is read, then the list changes, then page 2 is asked for.
  function pages(v) {
    const size = v.size, n = v.n, old = [];
    for (let id = 20; id >= 1; id--) old.push(id);
    const first = old.slice(0, size), last = first[first.length - 1];
    let now, gone = [], fresh = [];
    if (v.change === "added") {
      for (let i = n; i >= 1; i--) fresh.push(20 + i);
      now = fresh.concat(old);
    } else {
      gone = old.slice(1, 1 + n);
      now = old.filter((id) => !gone.includes(id));
    }
    const right = now.filter((id) => id < last).slice(0, size);
    const second = v.method === "offset" ? now.slice(size, 2 * size) : right;
    const twice = second.filter((id) => first.includes(id));
    const low = Math.min(...second);
    const missed = now.filter((id) => id < last && id > low && !second.includes(id));
    return { first, last, now, fresh, gone, second, twice, missed };
  }

  function boxes(ids, y, W, count, look) {
    const w = Math.min(44, (W - 8) / count);
    let s = "";
    ids.forEach((id, i) => {
      const [cls, fill, tcls] = look(id);
      s += svg.rect(4 + i * w + 1, y + 4, w - 2, 24, cls, fill) + svg.text(4 + i * w + w / 2, y + 21, String(id), tcls, "middle");
    });
    return s;
  }

  APT.sim("a06-shift", {
    title: "rows change between page 1 and page 2",
    controls: {
      method: { label: "page 2 asks for", pick: ["offset", "cursor"], v: "offset" },
      change: { label: "meanwhile rows are", pick: ["added", "deleted"], v: "added" },
      n: { label: "how many", min: 0, max: 4, step: 1, v: 2 },
      size: { label: "page size", min: 3, max: 6, step: 1, v: 5 },
    },
    height: 6,
    draw(v, t, W) {
      const p = pages(v), shown = Math.min(p.now.length, Math.max(2 * v.size + v.n, 8));
      const list = p.now.slice(0, shown), add = v.change === "added";
      let s = svg.text(4, 20, "page 1, read first", "t-grey t-small");
      s += boxes(p.first, 32, W, v.size, () => ["s-ink", "f-paper", "t-ink t-small"]);
      const note = v.n ? (add ? `${v.n} new at the top` : `${p.gone.join(", ")} deleted`) : "nothing changed";
      s += svg.text(4, 84, "the list now: " + note, "t-grey t-small");
      s += boxes(list, 96, W, shown, (id) => {
        if (p.second.includes(id)) return ["s-blue", p.twice.includes(id) ? "f-red" : "f-yellow", p.twice.includes(id) ? "t-red t-small" : "t-ink t-small"];
        if (p.missed.includes(id)) return ["s-orange", "f-orange", "t-ink t-small"];
        return [p.fresh.includes(id) ? "s-green" : "s-grey", "", p.fresh.includes(id) ? "t-green t-small" : "t-grey t-small"];
      });
      const ask = v.method === "offset" ? `GET ?offset=${v.size}&limit=${v.size}` : `GET ?after=${p.last}&limit=${v.size}`;
      s += svg.text(4, 148, "page 2: " + ask, "t-blue t-small");
      s += boxes(p.second, 160, W, v.size, (id) => (p.twice.includes(id) ? ["s-red", "f-red", "t-red t-small"] : ["s-ink", "f-paper", "t-ink t-small"]));
      return s;
    },
    work(v) {
      const p = pages(v), lines = [];
      if (!v.n) lines.push("Nothing changed between the two requests, so offset and cursor give the same page 2.");
      else if (v.method === "cursor") lines.push(`The cursor means "rows older than id ${p.last}", not "skip ${v.size} rows", so changes above it cannot move it: <b>no repeats, nothing skipped</b>.`);
      else if (v.change === "added") lines.push(`${v.n} new rows pushed every row down by ${v.n}, so skipping ${v.size} now lands on rows the user already saw: <b>${p.twice.length} shown twice</b> (red).`);
      else lines.push(`${v.n} rows above the cut were deleted, so every row moved up by ${v.n} and skipping ${v.size} jumps past some: <b>${p.missed.length} never shown</b> (orange).`);
      lines.push("Yellow boxes are what page 2 returns. A feed that changes while people scroll needs a cursor.");
      return lines;
    },
  });

  // how many rows the database reads to answer one page
  APT.sim("a06-scan", {
    title: "rows the database reads to serve one page",
    controls: {
      page: { label: "page number", min: 1, max: 5000, step: 1, v: 50 },
      size: { label: "page size", min: 10, max: 100, step: 10, v: 20 },
    },
    height: 6,
    draw(v, t, W) {
      const L = 8, R = W - 8, top = 40, base = 164, maxPage = 5000;
      const most = maxPage * v.size, X = (p) => L + ((p - 1) / (maxPage - 1)) * (R - L), Y = (rows) => base - (rows / most) * (base - top);
      const offset = v.page * v.size;
      let s = svg.line(L, base, R, base, "s-ink") + svg.line(L, base, L, top - 8, "s-ink");
      s += svg.line(X(1), Y(v.size), X(maxPage), Y(most), "s-red");
      s += svg.line(X(1), base - 2, X(maxPage), base - 2, "s-green");
      s += svg.dashed(X(v.page), top, X(v.page), base, "s-grey");
      s += svg.circle(X(v.page), Y(offset), 5, "s-red", "f-red") + svg.circle(X(v.page), base - 2, 5, "s-green", "f-green");
      s += svg.text(L + 6, 18, `offset reads ${fmt(offset)} rows`, "t-red t-small");
      s += svg.text(L + 6, 34, `keyset reads ${fmt(v.size)} rows`, "t-green t-small");
      s += svg.text(X(3500) - 8, Y(3500 * v.size) + 4, "offset", "t-red t-small", "end");
      s += svg.text(R, base - 8, "keyset", "t-green t-small", "end");
      s += svg.text(L, 184, "page 1", "t-grey t-small") + svg.text(R, 184, "page 5,000", "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const thrown = (v.page - 1) * v.size, times = v.page;
      return [
        `<b>Offset</b> (LIMIT ${v.size} OFFSET ${fmt(thrown)}): the database finds and throws away ${fmt(thrown)} rows before it returns ${v.size}. The work grows with the page number.`,
        `<b>Keyset</b> (WHERE (created_at, id) &lt; cursor LIMIT ${v.size}): an index jumps straight to the cursor and reads ${v.size} rows, on page 1 or page ${fmt(v.page)}.`,
        times > 1 ? `Here offset reads <b>${fmt(times)} times</b> as many rows as keyset.` : "On page 1 both read the same rows: the difference only shows on deep pages.",
      ];
    },
  });
})();
