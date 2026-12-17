// Direction Sense: turning on the spot, a walk on a map with the shortest way back, and shadows.
(() => {
  const { svg, fmt } = APT;
  const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const NAME = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];
  const mod8 = (n) => ((n % 8) + 8) % 8;
  const at = (cx, cy, r, step) => [cx + r * Math.sin((step * Math.PI) / 4), cy - r * Math.cos((step * Math.PI) / 4)];
  function rose(cx, cy, R) {
    let out = svg.circle(cx, cy, R, "s-grey");
    DIRS.forEach((d, i) => {
      const [x, y] = at(cx, cy, R + 13, i), [x1, y1] = at(cx, cy, R - 5, i), [x2, y2] = at(cx, cy, R + 3, i);
      out += svg.line(x1, y1, x2, y2, "s-grey") + svg.text(x, y + 5, d, i === 0 ? "t-red t-small" : "t-grey t-small", "middle");
    });
    return out;
  }
  const button = (id, x, y, w, label, on) =>
    svg.hit(id, svg.rect(x, y, w, 30, on ? "s-red" : "s-grey", on ? "f-yellow" : "f-paper") + svg.text(x + w / 2, y + 20, label, "t-blue t-small", "middle"));

  // ---------- turning on the spot: right is clockwise, left anticlockwise
  const TURNS = { R90: "right 90°", L90: "left 90°", R45: "right 45°", L45: "left 45°", R180: "about turn" };
  const parseTurns = (s) => String(s || "").split(",").map((x) => x.trim().match(/^([RL])(\d+)$/)).filter(Boolean)
    .map((m) => (m[1] === "R" ? 1 : -1) * Math.round(Number(m[2]) / 45));
  const say = (k) => (k === 4 || k === -4 ? "about turn" : `${k > 0 ? "right" : "left"} ${Math.abs(k) * 45}°`);
  APT.sim("l13-turns", {
    title: "tap to turn: right is clockwise, left is anticlockwise",
    controls: { start: { label: "start facing", pick: DIRS, v: "N" } },
    height: 7,
    init(v) {
      v.list = parseTurns(v.turns);
    },
    draw(v, t, W) {
      const R = Math.max(50, Math.min(86, (W - 130) / 2 - 16)), cx = R + 22, cy = 112, s = DIRS.indexOf(v.start);
      let out = rose(cx, cy, R), h = s;
      out += svg.arrow(cx, cy, ...at(cx, cy, R * 0.5, s), "s-blue");
      v.list.forEach((k, i) => {
        h += k;
        if (i < v.list.length - 1) {
          const [x, y] = at(cx, cy, R * 0.62, h);
          out += svg.dashed(cx, cy, x, y, "s-grey") + svg.text(...at(cx, cy, R * 0.72, h), String(i + 1), "t-grey t-small", "middle");
        }
      });
      out += `<g class="thick">${svg.arrow(cx, cy, ...at(cx, cy, R * 0.8, h), "s-red")}</g>` + svg.dot(cx, cy, 4);
      const x0 = cx + R + 28, bw = Math.min(130, W - x0 - 6);
      [...Object.entries(TURNS), ["clear", "clear"]].forEach(([id, label], i) => { out += button(id, x0, 8 + i * 36, bw, label, false); });
      return out;
    },
    work(v) {
      const s = DIRS.indexOf(v.start);
      let h = s;
      const steps = v.list.map((k) => { h += k; return `${say(k)} (${k > 0 ? "+" : "-"}${Math.abs(k)}) → ${NAME[mod8(h)]}`; });
      const total = v.list.reduce((a, b) => a + b, 0);
      return [
        `start facing ${NAME[s]} (blue); count in steps of 45°: a right turn adds, a left turn takes away`,
        steps.length ? steps.join("; ") : "no turns yet: tap a button",
        `total ${total >= 0 ? "+" : ""}${total} step${Math.abs(total) === 1 ? "" : "s"}: from ${NAME[s]} round to <b>${NAME[mod8(s + total)]}</b> (red)`,
      ];
    },
    click(v, id) {
      if (id === "clear") v.list = [];
      else if (v.list.length < 8) v.list.push(parseTurns(id)[0]);
    },
  });

  // ---------- a walk on the map: two running totals and the shortest way back
  const STEP = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };
  const WORD = { N: "north", E: "east", S: "south", W: "west" };
  const parseLegs = (s) => String(s || "").split(",").map((x) => x.trim().match(/^([NESW])(\d+(?:\.\d+)?)$/)).filter(Boolean).map((m) => [m[1], Number(m[2])]);
  function where(dx, dy) {
    if (!dx && !dy) return "";
    if (!dx) return dy > 0 ? "north" : "south";
    if (!dy) return dx > 0 ? "east" : "west";
    return (dy > 0 ? "north" : "south") + "-" + (dx > 0 ? "east" : "west");
  }
  APT.sim("l13-walk", {
    title: "a walk on the map: keep an east total and a north total",
    height: 8,
    play: 5,
    init(v) {
      v.legs = parseLegs(v.path);
      v.unit = v.unit === "m" ? "m" : "km";
    },
    draw(v, t, W) {
      const pts = [[0, 0]];
      for (const [d, n] of v.legs) { const [x, y] = pts[pts.length - 1]; pts.push([x + STEP[d][0] * n, y + STEP[d][1] * n]); }
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const area = { x: 34, y: 24, w: W - 140, h: 200 };
      const k = Math.min(area.w / Math.max(1, maxX - minX), area.h / Math.max(1, maxY - minY), 40);
      const ox = area.x + (area.w - (maxX - minX) * k) / 2, oy = area.y + (area.h - (maxY - minY) * k) / 2;
      const X = (x) => ox + (x - minX) * k, Y = (y) => oy + (maxY - y) * k;
      let out = svg.arrow(12, 44, 12, 14, "s-red") + svg.text(12, 60, "N", "t-red t-small", "middle");
      if (k >= 12 && maxX - minX + maxY - minY <= 40) {
        for (let x = Math.ceil(minX); x <= maxX; x++) out += svg.line(X(x), Y(maxY) - 4, X(x), Y(minY) + 4, "s-grey", 'opacity="0.35"');
        for (let y = Math.ceil(minY); y <= maxY; y++) out += svg.line(X(minX) - 4, Y(y), X(maxX) + 4, Y(y), "s-grey", 'opacity="0.35"');
      }
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1], [c, d] = pts[i];
        out += svg.arrow(X(a), Y(b), X(c), Y(d), "s-blue");
        const len = Math.abs(c - a) + Math.abs(d - b);
        out += svg.text((X(a) + X(c)) / 2 + (a === c ? 8 : 0), (Y(b) + Y(d)) / 2 + (a === c ? 4 : -6), fmt(len), "t-blue t-small", a === c ? "start" : "middle");
      }
      const [ex, ey] = pts[pts.length - 1];
      if (ex || ey) out += svg.dashed(X(0), Y(0), X(ex), Y(ey), "s-red");
      out += svg.dot(X(0), Y(0), 5, "f-ink") + svg.text(X(0) - 8, Y(0) + 18, "start", "t-small", "end");
      // the walker, part way along the walk
      const total = v.legs.reduce((s, l) => s + l[1], 0);
      let left = total * t, wx = 0, wy = 0;
      for (const [d, n] of v.legs) { const m = Math.min(n, left); wx += STEP[d][0] * m; wy += STEP[d][1] * m; left -= m; }
      out += svg.circle(X(wx), Y(wy), 7, "s-red", "f-yellow");
      // the arrow pad
      const px = W - 70;
      for (const [d, dx, dy] of [["N", 0, 0], ["W", -32, 32], ["E", 32, 32], ["S", 0, 64]]) out += button(d, px + dx - 14, 8 + dy, 28, d, false);
      out += button("clear", px - 30, 120, 60, "clear", false);
      return out;
    },
    work(v) {
      const u = v.unit;
      if (!v.legs.length) return ["tap the arrows to walk one step at a time", "the walk will keep an east-west total and a north-south total", "and the shortest way back will be drawn in red"];
      const ew = v.legs.filter(([d]) => d === "E" || d === "W"), ns = v.legs.filter(([d]) => d === "N" || d === "S");
      const dx = ew.reduce((s, [d, n]) => s + (d === "E" ? n : -n), 0), dy = ns.reduce((s, [d, n]) => s + (d === "N" ? n : -n), 0);
      const terms = (list, plus) => (list.length ? list.map(([d, n], i) => (d === plus ? (i ? "+ " : "") : i ? "- " : "-") + fmt(n)).join(" ") : "0");
      const dist = Math.hypot(dx, dy), sq = dx * dx + dy * dy;
      return [
        `east-west: ${terms(ew, "E")} = ${fmt(Math.abs(dx))} ${u} ${dx ? (dx > 0 ? "east" : "west") : ""}; north-south: ${terms(ns, "N")} = ${fmt(Math.abs(dy))} ${u} ${dy ? (dy > 0 ? "north" : "south") : ""}`,
        dx && dy ? `shortest way back (red): √(${fmt(Math.abs(dx))}² + ${fmt(Math.abs(dy))}²) = √${fmt(sq)} = <b>${fmt(dist)} ${u}</b>` : `one total is 0, so the end is on a straight line from the start: <b>${fmt(dist)} ${u}</b>`,
        dist ? `the end is <b>${fmt(dist)} ${u} ${where(dx, dy)}</b> of the start` : `the walk ends back at the start`,
      ];
    },
    click(v, id) {
      if (id === "clear") { v.legs = []; return; }
      const last = v.legs[v.legs.length - 1];
      if (last && last[0] === id) last[1] += 1;
      else if (v.legs.length < 10) v.legs.push([id, 1]);
    },
  });

  // ---------- shadows: they point away from the sun
  const FACE = ["N", "E", "S", "W"], REL = ["in front of you", "to your right", "behind you", "to your left"];
  APT.sim("l13-shadow", {
    title: "shadows point away from the sun",
    controls: {
      time: { label: "time", pick: ["morning", "evening"], v: "morning" },
      face: { label: "facing", pick: FACE, v: "S" },
    },
    height: 7,
    draw(v, t, W) {
      const cx = W / 2, cy = 112, R = Math.min(92, W / 2 - 30), f = FACE.indexOf(v.face) * 2, sun = v.time === "morning" ? 2 : 6, shadow = mod8(sun + 4);
      let out = rose(cx, cy, R);
      const [sx, sy] = at(cx, cy, R - 18, sun);
      for (let i = 0; i < 8; i++) { const [a, b] = at(sx, sy, 14, i), [c, d] = at(sx, sy, 20, i); out += svg.line(a, b, c, d, "s-orange"); }
      out += svg.circle(sx, sy, 10, "s-orange", "f-yellow");
      const [hx, hy] = at(cx, cy, R * 0.75, shadow);
      out += `<g class="thick">${svg.line(cx, cy, hx, hy, "s-grey")}</g>` + svg.text(hx, hy - 10, "shadow", "t-grey t-small", "middle");
      out += svg.arrow(cx, cy, ...at(cx, cy, R * 0.55, f), "s-blue");
      for (const [k, label] of [[-1.5, "left"], [1.5, "right"]]) { const [x, y] = at(cx, cy, 36, f + k); out += svg.text(x, y + 5, label, "t-green t-small", "middle"); }
      out += svg.circle(cx, cy, 8, "s-ink", "f-paper");
      return out;
    },
    work(v) {
      const f = FACE.indexOf(v.face) * 2, sun = v.time === "morning" ? 2 : 6, shadow = mod8(sun + 4), rel = REL[mod8(shadow - f) / 2];
      return [
        `in the ${v.time} the sun is in the ${NAME[sun].toLowerCase()}, so every shadow points ${NAME[shadow].toLowerCase()}`,
        `facing ${NAME[f].toLowerCase()}: your right is ${NAME[mod8(f + 2)].toLowerCase()}, your left is ${NAME[mod8(f - 2)].toLowerCase()}, behind you is ${NAME[mod8(f + 4)].toLowerCase()}`,
        `so the shadow falls <b>${rel}</b>`,
      ];
    },
  });
})();
