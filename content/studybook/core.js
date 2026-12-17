// The toolkit every simulation is written with: a list of simulations and hand-drawn SVG shapes.
// Only pure functions live here, in common.js and in each book's sims/, so test/studybook-sims-check.mjs
// can run every simulation in Node without a browser. page.js puts them on the page.
//
// A simulation:
//
//   APT.sim("journey", {
//     title: "One trip: distance = speed × time",
//     controls: {
//       speed: { label: "speed", min: 10, max: 120, step: 5, v: 60, unit: "km/h" },   // a slider
//       mode:  { label: "they move", pick: ["towards", "same way"], v: "towards" },    // buttons, one chosen
//     },
//     height: 5,           // the drawing's height in ruled lines (32px each), or (v) => lines, worked out again when a value changes
//     play: 4,             // optional: seconds; adds a play button and t runs from 0 to 1
//     init(v) {},          // optional: set up anything worked out from the starting values
//     draw(v, t, W) {},    // the drawing: SVG shapes in a box W wide and height * 32 tall
//     work(v, t) {},       // the working with the current numbers: an array of lines (HTML)
//     click(v, id) {},     // optional: a shape drawn with data-hit="id" was clicked; change v
//     html: true,          // optional: draw() gives HTML instead of SVG shapes
//   });
//
// v holds every control's value and every value set on the page (```sim journey / speed=72).
// A page can also set title=... to give the box its own title.
// Moving things: draw them at 0,0 and move them with APT.svg.g(shape, x, y), so their wobble stays put.
(function (root) {
  "use strict";
  const SIMS = {};
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const f = (n) => Math.round(n * 10) / 10;

  // ---------- numbers as people write them
  function fmt(n, places = 2) {
    if (typeof n !== "number" || !isFinite(n)) return String(n);
    const p = 10 ** places, r = Math.round(n * p) / p;
    return (Object.is(r, -0) ? 0 : r).toLocaleString("en-US", { maximumFractionDigits: places });
  }
  // 65.4545... -> "65 5/11"; whole numbers stay whole; anything else is rounded
  function mixed(n, maxDen = 60) {
    if (!isFinite(n)) return String(n);
    const sign = n < 0 ? "-" : "", a = Math.abs(n), whole = Math.floor(a + 1e-9), part = a - whole;
    if (part < 1e-9) return sign + whole.toLocaleString("en-US");
    for (let d = 2; d <= maxDen; d++) {
      const num = Math.round(part * d);
      if (num > 0 && num < d && Math.abs(part - num / d) < 1e-7) return sign + (whole ? whole + " " : "") + num + "/" + d;
    }
    return sign + fmt(a);
  }
  // 1.5 -> "1 h 30 min"
  function hm(hours) {
    let h = Math.floor(hours + 1e-9), m = Math.round((hours - h) * 60);
    if (m === 60) { h++; m = 0; }
    return [h ? h + " h" : "", m ? m + " min" : ""].filter(Boolean).join(" ") || "0 min";
  }
  const gcd = (a, b) => { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) [a, b] = [b, a % b]; return a; };
  const ratio = (...xs) => { const g = xs.reduce((a, b) => gcd(a, b)); return xs.map((x) => Math.round(x) / (g || 1)).join(" : "); };

  // ---------- hand-drawn shapes. Classes: s-ink s-red s-blue s-green s-brown s-orange s-grey (pencil),
  // f-yellow f-blue f-green f-red f-paper f-grey (fill), t-ink t-red t-blue t-green t-brown t-orange t-grey t-small (text)
  function wob(seed) { const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; }
  function stroke(x1, y1, x2, y2, seed) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const bend = wob(seed ?? x1 * 0.37 + y1 * 1.3 + x2 * 2.1 + y2 * 0.7) * Math.min(3, len * 0.03);
    const mx = (x1 + x2) / 2 - (dy / len) * bend, my = (y1 + y2) / 2 + (dx / len) * bend;
    return `M${f(x1)} ${f(y1)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}`;
  }
  const at = (extra) => (extra ? " " + extra : "");
  const svg = {
    line: (x1, y1, x2, y2, cls = "s-ink", extra) => `<path class="${cls}" d="${stroke(x1, y1, x2, y2)}"${at(extra)}/>`,
    dashed: (x1, y1, x2, y2, cls = "s-grey") => `<path class="${cls} dash" d="${stroke(x1, y1, x2, y2)}"/>`,
    // a closed shape through the points, each side drawn by hand
    poly(points, cls = "s-ink", fill, extra) {
      const p = points.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
      const sides = points.map(([x, y], i) => { const [x2, y2] = points[(i + 1) % points.length]; return stroke(x, y, x2, y2); }).join("");
      return (fill ? `<polygon class="${fill}" points="${p}"/>` : "") + `<path class="${cls}" d="${sides}"${at(extra)}/>`;
    },
    // an open line through the points
    path(points, cls = "s-ink") {
      return `<path class="${cls}" d="${points.map(([x, y], i) => (i ? stroke(points[i - 1][0], points[i - 1][1], x, y).replace(/^M[^Q]*/, "") : `M${f(x)} ${f(y)}`)).join("")}"/>`;
    },
    rect(x, y, w, h, cls = "s-ink", fill, extra) {
      return svg.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cls, fill, extra);
    },
    // a circle drawn by hand: a slightly uneven round line that overshoots where it started
    circle(cx, cy, r, cls = "s-ink", fill, extra) {
      const seed = cx * 0.13 + cy * 0.71 + r, pts = [];
      for (let a = 0; a <= 372; a += 12) {
        const rad = (a * Math.PI) / 180, rr = r * (1 + 0.014 * Math.sin(3 * rad + seed) + (a > 360 ? 0.03 : 0));
        pts.push(`${f(cx + rr * Math.cos(rad))} ${f(cy + rr * Math.sin(rad))}`);
      }
      return (fill ? `<circle class="${fill}" cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"/>` : "") + `<path class="${cls}" d="M${pts.join("L")}"${at(extra)}/>`;
    },
    dot: (x, y, r = 4, cls = "f-ink") => `<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`,
    text: (x, y, s, cls = "t-ink", anchor = "start") => `<text class="${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}">${esc(s)}</text>`,
    arrow(x1, y1, x2, y2, cls = "s-ink") {
      const a = Math.atan2(y2 - y1, x2 - x1), h = 9;
      return svg.line(x1, y1, x2, y2, cls) +
        `<path class="${cls}" d="M${f(x2 - h * Math.cos(a - 0.45))} ${f(y2 - h * Math.sin(a - 0.45))}L${f(x2)} ${f(y2)}L${f(x2 - h * Math.cos(a + 0.45))} ${f(y2 - h * Math.sin(a + 0.45))}"/>`;
    },
    // a measured gap: |<--- label --->|
    span(x1, x2, y, label, cls = "s-grey", tcls = "t-grey") {
      return svg.line(x1, y - 6, x1, y + 6, cls) + svg.line(x2, y - 6, x2, y + 6, cls) + svg.line(x1, y, x2, y, cls) +
        (label ? svg.text((x1 + x2) / 2, y - 8, label, tcls, "middle") : "");
    },
    // an arc on a circle; angles in degrees, clockwise from 12 o'clock
    arc(cx, cy, r, a1, a2, cls = "s-ink") {
      const p = (a) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
      const [x1, y1] = p(a1), [x2, y2] = p(a2);
      return `<path class="${cls}" d="M${f(x1)} ${f(y1)}A${f(r)} ${f(r)} 0 ${Math.abs(a2 - a1) % 360 > 180 ? 1 : 0} ${a2 > a1 ? 1 : 0} ${f(x2)} ${f(y2)}"/>`;
    },
    sector(cx, cy, r, a1, a2, fill = "f-yellow") {
      const p = (a) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
      const [x1, y1] = p(a1), [x2, y2] = p(a2);
      return `<path class="${fill}" d="M${f(cx)} ${f(cy)}L${f(x1)} ${f(y1)}A${f(r)} ${f(r)} 0 ${Math.abs(a2 - a1) % 360 > 180 ? 1 : 0} ${a2 > a1 ? 1 : 0} ${f(x2)} ${f(y2)}Z"/>`;
    },
    g: (inner, x = 0, y = 0, extra) => `<g transform="translate(${f(x)} ${f(y)})"${at(extra)}>${inner}</g>`,
    // anything drawn inside can be clicked: click(v, id) is called with this id
    hit: (id, inner) => `<g class="hit" data-hit="${esc(id)}" role="button" tabindex="0">${inner}</g>`,
  };

  // ---------- starting values: each control's own, then what the page sets
  function parseSet(text) {
    // the page writes the values as JSON; "a=1;b=2" still works for quick tests
    if (/^\s*\{/.test(text || "")) return Object.fromEntries(Object.entries(JSON.parse(text)).map(([k, x]) => [k, String(x)]));
    const out = {};
    for (const part of String(text || "").split(";")) {
      const at = part.indexOf("=");
      if (at > 0) out[part.slice(0, at).trim()] = part.slice(at + 1).trim();
    }
    return out;
  }
  function start(def, set = {}) {
    const v = {}, ctl = {};
    for (const [k, c] of Object.entries(def.controls || {})) {
      ctl[k] = { ...c };
      v[k] = c.v ?? (c.pick ? c.pick[0] : c.min);
    }
    for (const [k, raw] of Object.entries(set)) {
      const n = Number(raw), val = typeof raw === "string" && raw.trim() !== "" && !isNaN(n) ? n : raw;
      const c = ctl[k];
      if (c && c.pick && !c.pick.includes(val)) throw new Error(`${k}=${val}: pick one of ${c.pick.join(", ")}`);
      if (c && c.min != null) {
        if (typeof val !== "number") throw new Error(`${k}=${val}: a number`);
        if (val < c.min) c.min = val;
        if (val > c.max) c.max = val;
        const steps = (val - c.min) / c.step;
        if (Math.abs(steps - Math.round(steps)) > 1e-9) c.step = "any";
      }
      v[k] = val;
    }
    if (def.init) def.init(v);
    return { v, ctl };
  }

  root.APT = {
    sims: SIMS,
    sim(name, def) {
      if (SIMS[name]) throw new Error(`two simulations called ${name}`);
      SIMS[name] = def;
    },
    svg, esc, fmt, mixed, hm, gcd, ratio, parseSet, start,
    lerp: (a, b, t) => a + (b - a) * t,
    clamp: (x, lo, hi) => Math.max(lo, Math.min(hi, x)),
    // the same shuffle every time for the same seed
    shuffle(list, seed = 1) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor((wob(seed + i) + 0.5) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
