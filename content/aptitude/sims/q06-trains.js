// Trains, Boats and Streams: a train passing a pole, a platform or a walking man, two trains
// passing each other, and a boat going down and up a river.
(() => {
  const { svg, fmt, mixed } = APT;
  const ms = (kmh) => (kmh * 5) / 18;
  const nice = (x) => (Math.abs(x - Math.round(x)) < 1e-6 ? fmt(x) : mixed(x));

  // a train drawn at 0,0 with its front at x = 0, running to the right (or to the left when flipped)
  function train(len, cls = "s-blue", fill = "f-blue", flip = false) {
    let out = svg.poly([[-len, -22], [-9, -22], [0, -12], [0, -2], [-len, -2]], cls, fill);
    for (let x = -len + 34; x < -10; x += 34) out += svg.line(x, -22, x, -2, cls);
    for (let x = -len + 8; x < -4; x += Math.max(14, len / 6)) out += svg.circle(x, 1, 3, cls, "f-paper");
    return flip ? `<g transform="scale(-1 1)">${out}</g>` : out;
  }
  const man = (cls = "s-red") => svg.circle(0, -27, 4, cls, "f-paper") + svg.line(0, -23, 0, -11, cls) +
    svg.line(0, -11, -4, 0, cls) + svg.line(0, -11, 4, 0, cls) + svg.line(-5, -19, 5, -18, cls);

  // ---------- a train passing a pole, a platform or a man
  function pass(v) {
    const vt = ms(v.speed), m = v.obj === "man" ? ms(v.man) * (v.dir === "towards" ? -1 : 1) : 0;
    const P = v.obj === "platform" ? v.plat : 0, rel = vt - m, D = v.len + P, T = D / rel;
    return { vt, m, P, rel, D, T };
  }

  APT.sim("q06-train", {
    title: "a train passing something: how far does its front have to go?",
    controls: {
      len: { label: "train", min: 50, max: 500, step: 10, v: 150, unit: "m" },
      speed: { label: "speed", min: 18, max: 144, step: 1, v: 54, unit: "km/h" },
      obj: { label: "it passes", pick: ["pole", "platform", "man"], v: "pole" },
      plat: { label: "platform", min: 50, max: 600, step: 10, v: 300, unit: "m" },
      man: { label: "the man walks at", min: 2, max: 15, step: 1, v: 5, unit: "km/h" },
      dir: { label: "he walks", pick: ["towards", "same-way"], v: "towards" },
    },
    height: 5,
    play: 5,
    draw(v, t, W) {
      const s = pass(v), now = t * s.T, front = s.vt * now, xmin = -v.len, xmax = Math.max(s.vt * s.T, s.P, 1);
      const k = (W - 32) / (xmax - xmin), X = (x) => 16 + (x - xmin) * k, y = 118;
      let out = svg.line(16, y, W - 16, y, "s-grey");
      if (v.obj === "platform") out += svg.rect(X(0), y - 8, s.P * k, 12, "s-grey", "f-grey") + svg.text((X(0) + X(s.P)) / 2, y + 26, `platform ${fmt(s.P)} m`, "t-grey t-small", "middle");
      else if (v.obj === "pole") out += svg.line(X(0), y - 58, X(0), y, "s-red") + svg.text(X(0), y + 26, "pole", "t-red t-small", "middle");
      else out += svg.g(man(), X(s.m * now), y) + svg.text(X(s.m * now), y + 26, "man", "t-red t-small", "middle");
      out += svg.g(train(v.len * k), X(front), y - 6);
      if (v.obj === "man") {
        const tail = front - v.len, at = s.m * now;   // the gap between the back end and the man closes at the relative speed
        out += svg.span(X(tail), X(Math.max(at, tail + 0.001)), 28, `still to pass him: ${fmt(at - tail, 1)} m`);
      } else out += svg.span(X(0), X(Math.max(front, 0.001)), 28, `the front has gone ${fmt(front, 1)} m`);
      out += svg.dashed(X(0), 34, X(0), y, "s-grey");
      return out;
    },
    work(v) {
      const s = pass(v), what = v.obj === "pole"
        ? `to pass a pole the train moves its own length: ${fmt(v.len)} m (the pole has no length)`
        : v.obj === "platform"
          ? `to clear the platform the front goes the train's length plus the platform's: ${fmt(v.len)} + ${fmt(s.P)} = ${fmt(s.D)} m`
          : `a man is a pole that moves: the train still has to pass its own length, ${fmt(v.len)} m, but at the speed relative to him`;
      const speed = v.obj !== "man"
        ? `speed = ${fmt(v.speed)} km/h × 5/18 = ${nice(s.vt)} m/s`
        : v.dir === "towards"
          ? `towards each other the speeds add: ${fmt(v.speed)} + ${fmt(v.man)} = ${fmt(v.speed + v.man)} km/h = ${nice(s.rel)} m/s`
          : `the same way, only the difference counts: ${fmt(v.speed)} - ${fmt(v.man)} = ${fmt(v.speed - v.man)} km/h = ${nice(s.rel)} m/s`;
      return [what, speed, `time = ${fmt(s.D)} ÷ ${nice(s.rel)} = <b>${nice(s.T)} s</b>`];
    },
  });

  // ---------- two trains passing each other
  function cross(v) {
    const a = ms(v.s1), b = ms(v.s2) * (v.mode === "opposite" ? -1 : 1), rel = a - b, D = v.l1 + v.l2;
    return { a, b, rel, D, T: rel > 0 ? D / rel : 0 };
  }

  APT.sim("q06-cross", {
    title: "two trains passing: together they must clear both lengths",
    controls: {
      l1: { label: "train A", min: 50, max: 400, step: 10, v: 120, unit: "m" },
      s1: { label: "at", min: 18, max: 144, step: 1, v: 50, unit: "km/h" },
      l2: { label: "train B", min: 50, max: 400, step: 10, v: 180, unit: "m" },
      s2: { label: "at", min: 18, max: 144, step: 1, v: 40, unit: "km/h" },
      mode: { label: "they run", pick: ["opposite", "same-way"], v: "opposite" },
    },
    height: 5,
    play: 5,
    draw(v, t, W) {
      const s = cross(v), now = t * s.T;
      // A's front starts where B's back end is (same way) or where B's front is (opposite)
      const aF = s.a * now, bS = s.b * now;   // B covers bS .. bS + l2 (its front is the right end when it runs the same way)
      const xs = [-v.l1, 0, v.l2, s.a * s.T, s.b * s.T, s.b * s.T + v.l2], xmin = Math.min(...xs), xmax = Math.max(...xs);
      const k = (W - 32) / (xmax - xmin), X = (x) => 16 + (x - xmin) * k;
      let out = svg.line(16, 70, W - 16, 70, "s-grey") + svg.line(16, 124, W - 16, 124, "s-grey");
      out += svg.g(train(v.l1 * k), X(aF), 64) + svg.text(X(aF - v.l1 / 2), 34, `A ${fmt(v.l1)} m`, "t-blue t-small", "middle");
      out += v.mode === "opposite"
        ? svg.g(train(v.l2 * k, "s-green", "f-green", true), X(bS), 118)
        : svg.g(train(v.l2 * k, "s-green", "f-green"), X(bS + v.l2), 118);
      out += svg.text(X(bS + v.l2 / 2), 150, `B ${fmt(v.l2)} m`, "t-green t-small", "middle");
      if (s.rel <= 0) out += svg.text(W / 2, 96, "A is not faster: it never gets past", "t-red t-small", "middle");
      return out;
    },
    work(v) {
      const s = cross(v), rel = v.mode === "opposite" ? v.s1 + v.s2 : v.s1 - v.s2;
      const one = v.mode === "opposite"
        ? `opposite directions: the speeds add, ${fmt(v.s1)} + ${fmt(v.s2)} = ${fmt(rel)} km/h = ${nice(ms(rel))} m/s`
        : `the same direction: only the difference counts, ${fmt(v.s1)} - ${fmt(v.s2)} = ${fmt(rel)} km/h` + (rel > 0 ? ` = ${nice(ms(rel))} m/s` : "");
      const two = (v.mode === "opposite" ? `from the moment the fronts meet until the back ends part` : `from A's front reaching B's back until A's back passes B's front`) +
        `, the gap changes by both lengths: ${fmt(v.l1)} + ${fmt(v.l2)} = ${fmt(s.D)} m`;
      return [one, two, s.rel > 0 ? `time = ${fmt(s.D)} ÷ ${nice(s.rel)} = <b>${nice(s.T)} s</b>` : `A is not faster than B, so it never gets past`];
    },
  });

  // ---------- a boat on a river
  APT.sim("q06-boat", {
    title: "a boat on a river: the stream helps one way and holds back the other",
    controls: {
      u: { label: "boat in still water", min: 2, max: 30, step: 1, v: 10, unit: "km/h" },
      v: { label: "stream", min: 0, max: 10, step: 1, v: 2, unit: "km/h" },
      d: { label: "A to B", min: 1, max: 60, step: 1, v: 48, unit: "km" },
    },
    height: 6,
    play: 6,
    draw(v, t, W) {
      const D = v.u + v.v, U = v.u - v.v, t1 = v.d / D, t2 = U > 0 ? v.d / U : 0, T = t1 + t2, now = t * T;
      const x0 = 34, x1 = W - 34, back = now > t1, pos = back ? 1 - (now - t1) / t2 : now / t1;
      let out = svg.rect(16, 40, W - 32, 52, "s-blue", "f-blue");
      out += svg.text(x0, 30, "A", "t-ink", "middle") + svg.text(x1, 30, "B", "t-ink", "middle") + svg.text(W / 2, 30, `${fmt(v.d)} km`, "t-grey t-small", "middle");
      if (v.v > 0) for (let x = 40 + ((t * 300) % 60); x < W - 40; x += 60) out += svg.g(svg.arrow(0, 0, 18, 0, "s-blue"), x, 84);
      const hull = svg.poly([[-16, -6], [16, -6], [10, 4], [-10, 4]], "s-brown", "f-paper") + svg.line(0, -6, 0, -18, "s-brown") + svg.poly([[0, -18], [9, -9], [0, -9]], "s-brown", "f-yellow");
      out += svg.g(back ? `<g transform="scale(-1 1)">${hull}</g>` : hull, x0 + pos * (x1 - x0), 64);
      // speeds as bars: the stream added going down, taken away going up
      const bx = 64, sp = (W - bx - 100) / Math.max(12, v.u + v.v);
      out += svg.text(16, 124, "down", "t-small t-grey") + svg.rect(bx, 112, v.u * sp, 14, "s-blue", "f-blue");
      if (v.v) out += svg.rect(bx + v.u * sp, 112, v.v * sp, 14, "s-green", "f-green");
      out += svg.text(bx + D * sp + 8, 124, `${fmt(D)} km/h`, "t-green t-small");
      out += svg.text(16, 152, "up", "t-small t-grey") + svg.rect(bx, 140, Math.max(0, U) * sp, 14, "s-blue", "f-blue");
      if (v.v) out += svg.rect(bx + Math.max(0, U) * sp, 140, Math.min(v.v, v.u) * sp, 14, "s-red", "f-red");
      out += svg.text(bx + v.u * sp + 8, 152, U > 0 ? `${fmt(U)} km/h` : "cannot go up", "t-red t-small");
      out += svg.text(16, 180, back ? `going back up: ${fmt(now - t1, 1)} of ${nice(t2)} h` : `going down: ${fmt(now, 1)} of ${nice(t1)} h`, "t-ink t-small");
      return out;
    },
    work(v) {
      const D = v.u + v.v, U = v.u - v.v;
      if (U <= 0) return [`downstream: ${fmt(v.u)} + ${fmt(v.v)} = <b>${fmt(D)} km/h</b>. Upstream: ${fmt(v.u)} - ${fmt(v.v)} = ${fmt(U)} km/h`, `the stream is at least as fast as the boat, so the boat cannot get back up`, `make the boat faster than the stream to see the round trip`];
      return [
        `downstream the stream carries the boat: ${fmt(v.u)} + ${fmt(v.v)} = <b>${fmt(D)} km/h</b>; upstream it holds it back: ${fmt(v.u)} - ${fmt(v.v)} = <b>${fmt(U)} km/h</b>`,
        `${fmt(v.d)} km down takes ${fmt(v.d)} ÷ ${fmt(D)} = ${nice(v.d / D)} h, and back up ${fmt(v.d)} ÷ ${fmt(U)} = ${nice(v.d / U)} h: <b>${nice(v.d / D + v.d / U)} h</b> in all`,
        `the other way round: still water = (${fmt(D)} + ${fmt(U)}) ÷ 2 = ${fmt(v.u)}, stream = (${fmt(D)} - ${fmt(U)}) ÷ 2 = ${fmt(v.v)}`,
      ];
    },
  });
})();
