// Simulations more than one chapter uses.
(() => {
  const { esc } = APT;

  // Put jumbled pieces in order: tap the one that comes next.
  //   ```sim arrange
  //   items=The early bird|catches|the worm      the right order, split by |
  //   lines=no                                   yes: one piece per line (for sentences)
  //   ```
  // The pieces are shown jumbled (the same way every time), labelled P, Q, R... when lines=yes.
  APT.sim("arrange", {
    title: "tap the piece that comes next",
    html: true,
    init(v) {
      v.list = String(v.items || "").split("|").map((s) => s.trim()).filter(Boolean);
      if (v.list.length < 2) throw new Error("arrange needs items=a|b|c");
      let order = APT.shuffle(v.list.map((_, i) => i), v.list.length * 7 + v.list[0].length);
      if (order.every((x, i) => x === i)) order = order.slice(1).concat(order[0]);
      v.order = order;
      v.built = [];
      v.bad = -1;
    },
    draw(v) {
      const lines = v.lines === "yes", label = (i) => (lines ? String.fromCharCode(80 + v.order.indexOf(i)) + ": " : "");
      const tiles = v.order.map((i) => {
        const used = v.built.includes(i), cls = used ? "tile used" : i === v.bad ? "tile bad" : "tile";
        const tag = `<span class="${cls}" ${used ? "" : `data-hit="${i}" role="button" tabindex="0"`}>${esc(label(i) + v.list[i])}</span>`;
        return lines ? `<p>${tag}</p>` : tag;
      });
      const so = v.built.map((i) => esc((lines ? label(i).slice(0, 1) + " " : "") + (lines ? "" : v.list[i]))).join(lines ? " " : " ");
      const done = v.built.length === v.list.length;
      return (lines ? tiles.join("") : `<p>${tiles.join("")}</p>`) +
        `<p class="slot">${done ? "" : "so far: "}${so || "nothing yet: which piece can only come first?"}${done ? "  ✓" : ""}</p>`;
    },
    work(v) {
      const n = v.built.length, lines = v.lines === "yes";
      if (n === v.list.length) return [lines ? `the order is ${v.built.map((i) => String.fromCharCode(80 + v.order.indexOf(i))).join(" ")}: <b>${esc(v.built.map((i) => v.list[i]).join(" "))}</b>` : `<b>${esc(v.list.join(" "))}</b>`];
      if (v.bad >= 0) return [`not yet: "${esc(v.list[v.bad])}" needs something before it. Look for the piece the others lean on.`];
      return [n ? `good. Now find the piece that follows "${esc(v.list[v.built[n - 1]])}".` : `start with the piece that makes sense on its own and needs nothing before it`];
    },
    click(v, id) {
      const i = Number(id);
      if (i === v.built.length) { v.built.push(i); v.bad = -1; } else v.bad = i;
    },
  });

  // Messages between parties, one step at a time: a request and its reply, a login, a handshake.
  //   ```sim flow
  //   title=what happens when you look up a name
  //   parties=Browser|Resolver|Root server
  //   steps=Browser>Resolver: where is example.com? :: The browser asks its resolver.|Resolver>Root server: .com? :: ...|Resolver>>Browser: 93.184.216.34
  //   ```
  // "A>B: text" is a message, "A>>B: text" a reply (dashed), "A: text" something A does by itself.
  // After " :: " comes the explanation shown under the drawing for that step. Steps are split by |.
  const { svg } = APT;
  const STEP = /^\s*([^:>]+?)\s*(>>|>)\s*([^:>]+?)\s*:\s*(.*)$/, SELF = /^\s*([^:>]+?)\s*:\s*(.*)$/;
  APT.sim("flow", {
    title: "follow the messages, one step at a time",
    height: (v) => String(v.steps || "").split("|").filter((x) => x.trim()).length + 3,
    init(v) {
      v.who = String(v.parties || "").split("|").map((s) => s.trim()).filter(Boolean);
      if (v.who.length < 2) throw new Error("flow needs parties=A|B");
      v.list = String(v.steps || "").split("|").filter((x) => x.trim()).map((raw) => {
        const [main, ...why] = raw.split(" :: ");
        let m = main.match(STEP);
        if (m) return { from: m[1], to: m[3], reply: m[2] === ">>", text: m[4].trim(), why: why.join(" :: ").trim() };
        m = main.match(SELF);
        if (m) return { from: m[1], to: m[1], self: true, text: m[2].trim(), why: why.join(" :: ").trim() };
        throw new Error(`flow step "${raw}": write A>B: text, A>>B: text or A: text`);
      });
      for (const s of v.list) for (const p of [s.from, s.to]) if (!v.who.includes(p)) throw new Error(`flow step "${s.text}": no party called ${p}`);
      if (!v.list.length) throw new Error("flow needs steps=A>B: text|...");
      v.at = 1;
    },
    draw(v, t, W) {
      // the step numbers take the first 16px; the parties share the rest
      const n = v.who.length, NUM = 16, pad = Math.min(56, (W - NUM) / (n * 2)), gap = (W - NUM - 2 * pad) / Math.max(1, n - 1);
      const X = (p) => NUM + pad + v.who.indexOf(p) * gap, top = 56, bottom = top + v.list.length * 32;
      const room = Math.max(5, Math.floor(gap / 7.5));
      let out = "";
      // the parties and their lifelines
      v.who.forEach((p, i) => {
        const x = NUM + pad + i * gap, words = p.split(" "), half = Math.ceil(words.length / 2);
        const a = words.length > 1 && p.length > room ? words.slice(0, half).join(" ") : p, b = a === p ? "" : words.slice(half).join(" ");
        // a name near an edge is anchored to that edge, so it never runs out of the drawing
        const reach = Math.max(a.length, b.length) * 3.6, anchor = x + reach > W - 2 ? "end" : x - reach < 2 ? "start" : "middle";
        const tx = anchor === "end" ? Math.min(x + 8, W - 2) : anchor === "start" ? Math.max(x - 8, 2) : x;
        out += svg.text(tx, b ? 18 : 34, a, "t-blue t-small", anchor) + (b ? svg.text(tx, 34, b, "t-blue t-small", anchor) : "");
        out += svg.dashed(x, 44, x, bottom + 4, "s-grey");
      });
      v.list.forEach((s, i) => {
        if (i >= v.at) return;
        const y = top + i * 32, now = i === v.at - 1, cls = now ? "s-red" : s.reply ? "s-green" : "s-blue", tcls = now ? "t-red t-small" : "t-small";
        const x1 = X(s.from), x2 = X(s.to);
        out += svg.text(2, y + 13, String(i + 1), "t-orange t-small", "start");
        if (s.self) {
          const w = Math.min(W - 24, Math.max(60, s.text.length * 7 + 16)), left = Math.max(NUM + 2, Math.min(W - 4 - w, x1 - w / 2));
          out += svg.rect(left, y + 2, w, 24, cls, now ? "f-yellow" : "f-paper") + svg.text(left + w / 2, y + 19, s.text, tcls, "middle");
          return;
        }
        out += s.reply ? `<g class="dash">${svg.arrow(x1, y + 24, x2, y + 24, cls)}</g>` : svg.arrow(x1, y + 24, x2, y + 24, cls);
        const w = s.text.length * 7 + 8, mid = Math.max(NUM + w / 2 + 2, Math.min(W - w / 2 - 4, (x1 + x2) / 2));
        out += `<rect class="f-paper" x="${mid - w / 2}" y="${y + 4}" width="${w}" height="15"/>` + svg.text(mid, y + 16, s.text, tcls, "middle");
      });
      // stepping buttons
      const by = bottom + 22, done = v.at >= v.list.length;
      out += svg.hit("back", svg.text(12, by, "‹ back", v.at > 1 ? "t-blue" : "t-grey"));
      out += svg.hit("next", svg.text(W / 2, by, done ? "start again" : "next step ›", "t-blue", "middle"));
      out += svg.hit("all", svg.text(W - 12, by, "all steps", done ? "t-grey" : "t-blue", "end"));
      return out;
    },
    work(v) {
      const s = v.list[v.at - 1];
      const what = s.self ? `${APT.esc(s.from)}: ${APT.esc(s.text)}` : `${APT.esc(s.from)} to ${APT.esc(s.to)}: ${APT.esc(s.text)}`;
      return [`<b>step ${v.at} of ${v.list.length}</b>, ${what}${s.why ? ". " + APT.esc(s.why) : ""}`];
    },
    click(v, id) {
      const n = v.list.length;
      if (id === "next") v.at = v.at >= n ? 1 : v.at + 1;
      else if (id === "back") v.at = Math.max(1, v.at - 1);
      else if (id === "all") v.at = n;
    },
  });
})();
