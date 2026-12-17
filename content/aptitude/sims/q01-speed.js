// Speed, Time and Distance: one trip, changing units, average speed, two movers, a changed speed.
(() => {
  const { svg, fmt, mixed, hm } = APT;

  // a small car, drawn at 0,0 (its front wheel at the right)
  const car = (cls = "s-blue", fill = "f-blue", flip = false) => {
    const body = svg.poly([[-34, -8], [-30, -18], [-14, -20], [-8, -10], [0, -9], [1, 0], [-36, 0]], cls, fill) +
      svg.circle(-27, 1, 4.5, cls, "f-paper") + svg.circle(-8, 1, 4.5, cls, "f-paper");
    return flip ? `<g transform="scale(-1 1)">${body}</g>` : body;
  };
  const road = (x1, x2, y) => svg.line(x1, y + 6, x2, y + 6, "s-grey");

  APT.sim("journey", {
    title: "one trip: distance = speed × time",
    controls: {
      speed: { label: "speed", min: 10, max: 120, step: 5, v: 60, unit: "km/h" },
      time: { label: "time", min: 0.5, max: 6, step: 0.5, v: 2, unit: "h" },
    },
    height: 4,
    play: 4,
    draw(v, t, W) {
      const x0 = 40, x1 = W - 24, y = 70, D = v.speed * v.time, k = (x1 - x0) / D;
      let out = road(x0, x1, y);
      // a tick at the end of every hour: each hour adds one more "speed" of distance
      for (let h = 1; h <= Math.floor(v.time + 1e-9); h++) {
        const x = x0 + v.speed * h * k;
        out += svg.line(x, y + 1, x, y + 12, "s-orange") + (k * v.speed > 34 || h === 1 ? svg.text(x, y + 30, `${h} h`, "t-orange t-small", "middle") : "");
      }
      out += svg.text(x0, y + 30, "0", "t-small t-grey", "middle");
      out += svg.span(x0, x1, 20, `${fmt(D)} km in ${hm(v.time)}`);
      const gone = D * t;
      out += svg.g(car(), x0 + gone * k, y);
      return out;
    },
    work(v, t) {
      const D = v.speed * v.time;
      return [
        `distance = speed × time = ${fmt(v.speed)} km/h × ${fmt(v.time)} h = <b>${fmt(D)} km</b>`,
        `each hour adds ${fmt(v.speed)} km: that is what "${fmt(v.speed)} km per hour" means`,
        `after ${hm(v.time * t)} the car has gone ${fmt(D * t)} km`,
      ];
    },
  });

  APT.sim("units", {
    title: "km/h and m/s are the same speed in two units",
    controls: { kmh: { label: "speed", min: 0, max: 144, step: 3.6, v: 72, unit: "km/h" } },
    height: 4,
    draw(v, t, W) {
      const x0 = 50, x1 = W - 30, k = (x1 - x0) / 144, x = x0 + v.kmh * k;
      let out = svg.line(x0, 40, x1, 40, "s-blue") + svg.line(x0, 96, x1, 96, "s-green");
      out += svg.text(x0 - 10, 45, "km/h", "t-blue t-small", "end") + svg.text(x0 - 10, 101, "m/s", "t-green t-small", "end");
      for (let s = 0; s <= 144; s += 36) {
        const sx = x0 + s * k;
        out += svg.line(sx, 34, sx, 46, "s-blue") + svg.text(sx, 28, String(s), "t-blue t-small", "middle");
        out += svg.line(sx, 90, sx, 102, "s-green") + svg.text(sx, 120, fmt(s / 3.6), "t-green t-small", "middle");
      }
      out += svg.dashed(x, 40, x, 96, "s-red") + svg.dot(x, 40, 5, "f-ink") + svg.dot(x, 96, 5, "f-ink");
      return out;
    },
    work(v) {
      return [
        `1 km = 1000 m and 1 hour = 3600 s, so 1 km/h = 1000/3600 m/s = 5/18 m/s`,
        `${fmt(v.kmh)} km/h × 5/18 = <b>${fmt(v.kmh / 3.6)} m/s</b>; back again: ${fmt(v.kmh / 3.6)} × 18/5 = ${fmt(v.kmh)} km/h`,
      ];
    },
  });

  APT.sim("average", {
    title: "there and back: why the average speed is not the middle",
    controls: {
      x: { label: "there at", min: 10, max: 100, step: 5, v: 40, unit: "km/h" },
      y: { label: "back at", min: 10, max: 100, step: 5, v: 60, unit: "km/h" },
      d: { label: "road", min: 30, max: 300, step: 30, v: 120, unit: "km" },
    },
    height: 5,
    play: 5,
    draw(v, t, W) {
      const x0 = 30, x1 = W - 30, t1 = v.d / v.x, t2 = v.d / v.y, T = t1 + t2, now = t * T;
      let out = road(x0, x1, 40) + svg.text(x0, 20, `there at ${fmt(v.x)} km/h, back at ${fmt(v.y)} km/h`, "t-grey t-small");
      const pos = now <= t1 ? (now / t1) : 1 - (now - t1) / t2;
      out += svg.g(car("s-blue", "f-blue", now > t1), x0 + 36 + pos * (x1 - x0 - 36), 40);
      // the time line: each leg drawn as long as it takes
      const k = (x1 - x0) / T, y = 104;
      out += svg.rect(x0, y - 12, t1 * k, 20, "s-blue", "f-blue") + svg.rect(x0 + t1 * k, y - 12, t2 * k, 20, "s-green", "f-green");
      out += svg.text(x0 + (t1 * k) / 2, y + 30, `there: ${hm(t1)}`, "t-blue t-small", "middle");
      out += svg.text(x0 + t1 * k + (t2 * k) / 2, y + 30, `back: ${hm(t2)}`, "t-green t-small", "middle");
      out += svg.line(x0 + now * k, y - 20, x0 + now * k, y + 14, "s-red");
      return out;
    },
    work(v) {
      const t1 = v.d / v.x, t2 = v.d / v.y, avg = (2 * v.d) / (t1 + t2);
      return [
        `time = ${fmt(v.d)}/${fmt(v.x)} + ${fmt(v.d)}/${fmt(v.y)} = ${fmt(t1)} h + ${fmt(t2)} h = ${fmt(t1 + t2)} h`,
        `average = total distance ÷ total time = ${fmt(2 * v.d)} ÷ ${fmt(t1 + t2)} = <b>${mixed(avg)} km/h</b>`,
        `same as 2xy/(x + y) = 2 × ${fmt(v.x)} × ${fmt(v.y)} / ${fmt(v.x + v.y)}, and not (x + y)/2 = ${fmt((v.x + v.y) / 2)}: longer is spent at the slower speed`,
      ];
    },
  });

  APT.sim("meet", {
    title: "two movers: add speeds when they close in head-on, subtract when one chases",
    controls: {
      gap: { label: "gap", min: 10, max: 500, step: 10, v: 300, unit: "km" },
      a: { label: "A", min: 5, max: 120, step: 5, v: 70, unit: "km/h" },
      b: { label: "B", min: 5, max: 120, step: 5, v: 80, unit: "km/h" },
      mode: { label: "they move", pick: ["head-on", "chase"], v: "head-on" },
    },
    height: 5,
    play: 4,
    draw(v, t, W) {
      const x0 = 50, x1 = W - 50, y = 72, head = v.mode === "head-on";
      const rel = head ? v.a + v.b : v.a - v.b, T = rel > 0 ? v.gap / rel : v.gap / v.a;
      const len = head ? v.gap : Math.max(v.gap, v.a * T, v.gap + v.b * T), k = (x1 - x0) / len, now = t * T;
      const ax = x0 + v.a * now * k, bx = head ? x0 + (v.gap - v.b * now) * k : x0 + (v.gap + v.b * now) * k;
      let out = road(x0 - 40, x1 + 40, y) + svg.span(x0, x0 + v.gap * k, 18, `${fmt(v.gap)} km apart at the start`);
      out += svg.g(car("s-blue", "f-blue") + svg.text(-18, -26, "A", "t-blue", "middle"), ax, y);
      out += svg.g((head ? car("s-red", "f-red", true) : car("s-red", "f-red")) + svg.text(head ? 18 : -18, -26, "B", "t-red", "middle"), bx, y);
      if (rel > 0 && t >= 1) out += svg.text((ax + bx) / 2, y + 40, head ? "they meet here" : "A catches B here", "t-green", "middle");
      return out;
    },
    work(v, t) {
      const head = v.mode === "head-on", rel = head ? v.a + v.b : v.a - v.b;
      if (rel <= 0) return [`relative speed = A - B = ${fmt(v.a)} - ${fmt(v.b)} = ${fmt(rel)} km/h`, `A is not faster, so the gap never closes`, `make A faster than B to see a catch`];
      const T = v.gap / rel;
      return [
        head ? `head-on, the gap shrinks by both speeds: ${fmt(v.a)} + ${fmt(v.b)} = ${fmt(rel)} km/h` : `same way, the gap shrinks by the difference: ${fmt(v.a)} - ${fmt(v.b)} = ${fmt(rel)} km/h`,
        `time = gap ÷ relative speed = ${fmt(v.gap)} ÷ ${fmt(rel)} = <b>${mixed(T)} h</b>` + (Number.isInteger(T) ? "" : ` (${hm(T)})`),
        `in that time A goes ${fmt(v.a * T)} km and B goes ${fmt(v.b * T)} km`,
      ];
    },
  });

  APT.sim("late", {
    title: "same road, new speed: the time changes by the upside-down fraction",
    controls: {
      frac: { label: "new speed is", pick: ["1/2", "2/3", "3/4", "4/5", "5/4", "4/3", "3/2"], v: "3/4" },
      diff: { label: "late or early by", min: 5, max: 60, step: 5, v: 20, unit: "min" },
    },
    height: 4,
    draw(v, t, W) {
      const [p, q] = String(v.frac).split("/").map(Number), ratio = q / p;   // new time = usual × q/p
      const usual = v.diff / Math.abs(ratio - 1), x0 = 90, x1 = W - 30, k = (x1 - x0) / (usual * Math.max(1, ratio));
      let out = svg.text(x0 - 10, 40, "usual", "t-grey t-small", "end") + svg.rect(x0, 26, usual * k, 20, "s-blue", "f-blue");
      out += svg.text(x0 - 10, 96, "new", "t-grey t-small", "end") + svg.rect(x0, 82, usual * ratio * k, 20, "s-green", "f-green");
      const a = x0 + Math.min(1, ratio) * usual * k, b = x0 + Math.max(1, ratio) * usual * k;
      out += svg.rect(a, ratio > 1 ? 82 : 26, b - a, 20, "s-red", "f-red");
      out += svg.text((a + b) / 2, 72, `${ratio > 1 ? "late" : "early"} by ${fmt(v.diff)} min`, "t-red t-small", "middle");
      out += svg.text(x0 + (usual * k) / 2, 20, `${mixed(usual)} min`, "t-blue t-small", "middle");
      return out;
    },
    work(v) {
      const [p, q] = String(v.frac).split("/").map(Number), ratio = q / p, usual = v.diff / Math.abs(ratio - 1);
      return [
        `the road is the same, so speed × time stays the same: speed × ${p}/${q} means time × ${q}/${p}`,
        `the difference is ${mixed(Math.abs(ratio - 1))} of the usual time = ${fmt(v.diff)} min, so usual time = ${fmt(v.diff)} ÷ ${mixed(Math.abs(ratio - 1))} = <b>${mixed(usual)} min</b>`,
      ];
    },
  });
})();
