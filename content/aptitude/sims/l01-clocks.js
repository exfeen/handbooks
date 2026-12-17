// Clocks: the angle between the hands, the hands as they move, and a clock seen in a mirror.
(() => {
  const { svg, fmt, mixed } = APT;
  const time = (h, m) => `${h}:${String(Math.round(m)).padStart(2, "0")}`;

  function face(cx, cy, r, h, m, shade = true) {
    const hourA = (30 * (h % 12) + 0.5 * m) % 360, minA = (6 * m) % 360;
    let out = svg.circle(cx, cy, r, "s-ink", "f-paper");
    if (shade) {
      const a = Math.min(hourA, minA), b = Math.max(hourA, minA);
      out += b - a <= 180 ? svg.sector(cx, cy, r * 0.42, a, b, "f-yellow") : svg.sector(cx, cy, r * 0.42, b, a + 360, "f-yellow");
    }
    for (let i = 1; i <= 12; i++) {
      const a = (i * 30 * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
      out += svg.line(cx + s * r * 0.88, cy - c * r * 0.88, cx + s * r, cy - c * r, "s-grey");
      if (r > 60 || i % 3 === 0) out += svg.text(cx + s * r * 0.72, cy - c * r * 0.72 + 5, String(i), "t-grey t-small", "middle");
    }
    const hand = (a, len, cls) => svg.line(cx, cy, cx + Math.sin((a * Math.PI) / 180) * len, cy - Math.cos((a * Math.PI) / 180) * len, cls);
    return out + `<g class="thick">${hand(hourA, r * 0.5, "s-red")}</g>` + hand(minA, r * 0.8, "s-blue") + svg.dot(cx, cy, 3.5);
  }
  function angle(h, m) {
    const raw = Math.abs(30 * (h % 12) - 5.5 * m) % 360;
    return { raw, small: Math.min(raw, 360 - raw) };
  }
  // the time t of an hour after h:m
  function later(v, t) {
    let total = ((v.h % 12) * 60 + v.m + 60 * t) % 720;
    return { h: Math.floor(total / 60) || 12, m: total % 60 };
  }

  APT.sim("clock", {
    title: "the angle between the hands at any time",
    controls: {
      h: { label: "hour", min: 1, max: 12, step: 1, v: 3 },
      m: { label: "minutes", min: 0, max: 59, step: 1, v: 20 },
    },
    height: 7,
    play: 8,
    draw(v, t, W) {
      const now = later(v, t), r = 96, cx = Math.min(W / 2, r + 24), cy = 112;
      let out = face(cx, cy, r, now.h, now.m);
      if (W > 360) {
        const x = cx + r + 40, a = angle(now.h, now.m);
        out += svg.text(x, 60, time(now.h, now.m), "t-big");
        out += svg.text(x, 92, `hour hand at ${fmt((30 * (now.h % 12) + 0.5 * now.m) % 360)}°`, "t-red t-small");
        out += svg.text(x, 124, `minute hand at ${fmt(6 * now.m)}°`, "t-blue t-small");
        out += svg.text(x, 156, `between them: ${mixed(a.small)}°`, "t-ink t-small");
      }
      return out;
    },
    work(v, t) {
      const now = later(v, t), a = angle(now.h, now.m);
      return [
        `in one minute the minute hand turns 6° and the hour hand 0.5°, so the gap changes by 5.5° a minute`,
        `at ${time(now.h, now.m)}: |30 × ${now.h % 12} - 5.5 × ${fmt(now.m)}| = ${mixed(a.raw)}°` + (a.raw > 180 ? `, and the smaller side is 360 - ${mixed(a.raw)} = <b>${mixed(a.small)}°</b>` : ` = <b>${mixed(a.small)}°</b>`),
      ];
    },
  });

  APT.sim("mirror", {
    title: "a clock in a mirror: subtract from 11:60",
    controls: {
      h: { label: "hour", min: 1, max: 12, step: 1, v: 3 },
      m: { label: "minutes", min: 0, max: 59, step: 1, v: 20 },
    },
    height: 6,
    draw(v, t, W) {
      const r = Math.min(76, (W - 60) / 4), y = 96, gap = W / 2;
      const mm = (720 - (((v.h % 12) * 60 + v.m) % 720)) % 720, mh = Math.floor(mm / 60) || 12, mmin = mm % 60;
      let out = face(gap / 2, y, r, v.h, v.m, false) + face(gap + gap / 2, y, r, mh, mmin, false);
      out += svg.dashed(gap, 10, gap, y * 2 - 10, "s-grey");
      out += svg.text(gap / 2, y + r + 22, `real ${time(v.h, v.m)}`, "t-blue t-small", "middle");
      out += svg.text(gap + gap / 2, y + r + 22, `in the mirror ${time(mh, mmin)}`, "t-red t-small", "middle");
      return out;
    },
    work(v) {
      const mm = (720 - (((v.h % 12) * 60 + v.m) % 720)) % 720, mh = Math.floor(mm / 60) || 12, mmin = mm % 60;
      return [
        `a mirror flips left and right, so each hand points to 360° minus where it was`,
        `11:60 - ${time(v.h, v.m)} = <b>${time(mh, mmin)}</b> (use 23:60 for a 24-hour time, and 12:00 stays 12:00)`,
      ];
    },
  });
})();
