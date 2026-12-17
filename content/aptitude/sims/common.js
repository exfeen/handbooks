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
})();
