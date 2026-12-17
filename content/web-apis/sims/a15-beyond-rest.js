// Beyond REST: how many requests and bytes one screen costs over REST and over GraphQL,
// and the N+1 problem a GraphQL server falls into without batching.
(() => {
  const { svg, fmt } = APT;

  // ---------- REST vs GraphQL for one screen
  // What the screen can show, and the bytes GraphQL sends back for it (only the fields asked for).
  const FIELDS = [
    { id: "name", label: "name", gql: 20 },
    { id: "avatar", label: "avatar", gql: 60 },
    { id: "posts", label: "3 posts", gql: 150 },
    { id: "comments", label: "comments", gql: 30 },
    { id: "friends", label: "friends", gql: 12 },
  ];
  // The REST endpoints that hold those fields: each sends back the whole resource.
  function restCalls(on) {
    const calls = [];
    if (on.name || on.avatar) calls.push({ path: "GET /users/42", bytes: 1400, used: (on.name ? 20 : 0) + (on.avatar ? 60 : 0), round: 1 });
    if (on.posts || on.comments) calls.push({ path: "GET /users/42/posts", bytes: 3600, used: on.posts ? 150 : 24, round: 1 });
    if (on.comments) for (const id of [7, 8, 9]) calls.push({ path: `GET /posts/${id}/comments`, bytes: 2000, used: 10, round: 2 });
    if (on.friends) calls.push({ path: "GET /users/42/friends", bytes: 4800, used: 12, round: 1 });
    return calls;
  }
  const MAX = 1400 + 3600 + 6000 + 4800;
  const kb = (b) => (b >= 1000 ? `${fmt(b / 1000, 1)} KB` : `${b} B`);

  function compare(v) {
    const calls = restCalls(v.on), any = FIELDS.some((f) => v.on[f.id]);
    const rest = { n: calls.length, rounds: calls.length ? Math.max(...calls.map((c) => c.round)) : 0, bytes: calls.reduce((s, c) => s + c.bytes, 0), used: calls.reduce((s, c) => s + c.used, 0) };
    const gq = { n: any ? 1 : 0, rounds: any ? 1 : 0, bytes: FIELDS.reduce((s, f) => s + (v.on[f.id] ? f.gql : 0), 0) };
    return { calls, rest, gq };
  }

  APT.sim("a15-fetch", {
    title: "tick what the screen shows: REST and GraphQL fetch it",
    controls: {
      rtt: { label: "one round trip", min: 20, max: 400, step: 10, v: 150, unit: "ms" },
    },
    height: 7,
    init(v) {
      const want = String(v.fields || "name,avatar,posts").split(",");
      v.on = {};
      for (const f of FIELDS) v.on[f.id] = want.includes(f.id);
    },
    draw(v, t, W) {
      // one row of five when there is room, else three above and two below
      const wide = W >= 560;
      let s = "";
      FIELDS.forEach((f, i) => {
        const row = wide || i < 3 ? 0 : 1, col = wide ? i : i < 3 ? i : i - 3, cw = (W - 8) / (wide ? 5 : row ? 2 : 3);
        const x = 4 + col * cw, y = row * 32, on = v.on[f.id];
        s += svg.hit("f:" + f.id, svg.rect(x + 2, y + 7, 18, 18, "s-ink", on ? "f-yellow" : "f-paper") +
          (on ? svg.text(x + 11, y + 22, "✓", "t-green", "middle") : "") + svg.text(x + 26, y + 22, f.label, (on ? "t-ink" : "t-grey") + (cw < 100 ? " t-small" : "")));
      });
      const { calls, rest, gq } = compare(v), L = 8, R = W - 8, X = (b) => (b / MAX) * (R - L);
      // REST: one bar per response, the part the screen uses in green
      s += svg.text(L, 90, `REST: ${rest.n} ${rest.n === 1 ? "request" : "requests"}, ${rest.rounds} ${rest.rounds === 1 ? "trip" : "trips"}, ${kb(rest.bytes)}`, "t-blue t-small");
      let x = L;
      for (const c of calls) {
        const w = Math.max(4, X(c.bytes)), u = Math.max(2, X(c.used));
        s += svg.rect(x, 100, w, 22, "s-grey", "f-grey") + svg.rect(x, 100, Math.min(u, w), 22, "s-green", "f-green");
        x += w + 3;
      }
      if (!calls.length) s += svg.text(L, 116, "nothing to fetch", "t-grey t-small");
      s += svg.text(L, 154, `GraphQL: ${gq.n} request, ${gq.rounds} trip, ${kb(gq.bytes)}`, "t-blue t-small");
      if (gq.n) s += svg.rect(L, 164, Math.max(4, X(gq.bytes)), 22, "s-green", "f-green");
      s += svg.text(L, 214, "green: shown", "t-green t-small") + svg.text(R, 214, "grey: sent, unused", "t-grey t-small", "end");
      return s;
    },
    work(v) {
      const { calls, rest, gq } = compare(v);
      if (!calls.length) return ["tick at least one thing the screen shows"];
      const lines = [
        `REST: ${calls.map((c) => c.path).join(", ")}. About <b>${fmt(rest.rounds * v.rtt)} ms</b> of waiting on the network (${rest.rounds} round ${rest.rounds === 1 ? "trip" : "trips"} of ${v.rtt} ms; requests in one trip go side by side).`,
        `GraphQL: one POST /graphql that names exactly these fields, about <b>${fmt(v.rtt)} ms</b>. Only ${kb(gq.bytes)} comes back instead of ${kb(rest.bytes)}: ${fmt(100 * (1 - rest.used / rest.bytes), 0)}% of the REST bytes were never shown (over-fetching).`,
      ];
      if (rest.rounds > 1) lines.push("The comments need the post ids first, so REST waits for one answer before it can ask the next question (under-fetching).");
      lines.push("The server still does the same database work for both: GraphQL moves the joining from the phone to the server.");
      return lines;
    },
    click(v, id) {
      const k = id.slice(2);
      v.on[k] = !v.on[k];
    },
  });

  // ---------- the N+1 problem: posts { title author { name } }
  APT.sim("a15-nplus1", {
    title: "posts with their authors: count the database queries",
    controls: {
      posts: { label: "posts on the page", min: 1, max: 50, step: 1, v: 10 },
      authors: { label: "different authors", min: 1, max: 20, step: 1, v: 4 },
      mode: { label: "author resolver", pick: ["one query each", "DataLoader"], v: "one query each" },
      ms: { label: "one query", min: 1, max: 20, step: 1, v: 5, unit: "ms" },
    },
    height: 6,
    queries(v) {
      const authors = Math.min(v.authors, v.posts);
      return v.mode === "DataLoader" ? { list: ["posts", "authors IN"], authors } : { list: ["posts", ...Array.from({ length: v.posts }, () => "author")], authors };
    },
    draw(v, t, W) {
      const { list } = this.queries(v), L = 8, size = 14, gap = 4, per = Math.max(1, Math.floor((W - 2 * L) / (size + gap)));
      let s = svg.text(L, 22, `${list.length} queries to the database`, "t-ink");
      list.forEach((q, i) => {
        const x = L + (i % per) * (size + gap), y = 36 + Math.floor(i / per) * (size + gap);
        if (q === "authors IN") s += svg.rect(x, y, Math.min(W - 2 * L - x + L, 180), size, "s-green", "f-green");
        else s += svg.rect(x, y, size, size, q === "posts" ? "s-blue" : "s-red", q === "posts" ? "f-blue" : "f-red");
      });
      if (v.mode === "DataLoader") s += svg.text(L + size + gap + 6, 47, "WHERE id IN (...)", "t-green t-small");
      const total = list.length * v.ms, worst = (1 + 50) * v.ms, w = Math.max(4, (total / worst) * (W - 2 * L));
      s += svg.text(L, 150, `one after another: ${fmt(total)} ms`, "t-grey t-small");
      s += svg.rect(L, 160, w, 16, list.length > 2 ? "s-red" : "s-green", list.length > 2 ? "f-red" : "f-green");
      return s;
    },
    work(v) {
      const { list, authors } = this.queries(v);
      if (v.mode === "DataLoader") {
        return [
          `<b>2 queries</b>, whatever the number of posts: one for the ${v.posts} posts, then DataLoader waits until every resolver in this tick has asked, and sends one <code>SELECT ... WHERE id IN (...)</code> with the ${authors} different author ids.`,
          "It also removes repeats: an author on many posts is fetched once per request.",
        ];
      }
      return [
        `<b>1 + ${v.posts} = ${list.length} queries</b>: one for the posts, then the author resolver runs once for every post and asks the database each time, even though there are only ${authors} different authors.`,
        "That is the N+1 problem. It grows with the page size, and a nested field (comments, then each comment's author) multiplies it again.",
      ];
    },
  });
})();
