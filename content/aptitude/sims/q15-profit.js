// Profit and Loss: cost and selling price, marking up and discounting, a false weight, two items at one price.
(() => {
  const { svg, fmt, mixed } = APT;

  const nice = (x) => {
    if (Math.abs(x * 100 - Math.round(x * 100)) < 1e-6) return fmt(x);
    for (let d = 3; d <= 12; d++) if (Math.abs(x * d - Math.round(x * d)) < 0.002) return mixed(Math.round(x * d) / d);
    return fmt(x);
  };
  const rs = (x) => "Rs " + (Math.abs(x - Math.round(x)) < 0.005 ? fmt(x) : x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const box = (x, y, w, h, cls) => (Math.abs(w) > 0.2 && h > 0.2 ? `<rect class="${cls}" x="${fmt(Math.min(x, x + w), 1)}" y="${fmt(y, 1)}" width="${fmt(Math.abs(w), 1)}" height="${fmt(h, 1)}"/>` : "");
  // a labelled bar: name at the left, length from x0
  const bar = (x0, y, len, name, cls, fill, label) =>
    svg.text(x0 - 10, y + 5, name, cls.replace("s-", "t-"), "end") + svg.rect(x0, y - 11, Math.max(len, 1), 22, cls, fill) +
    (label ? svg.text(x0 + 8, y + 5, label, "t-ink t-small") : "");

  APT.sim("q15-cpsp", {
    title: "profit and loss are measured against the cost price",
    controls: {
      cp: { label: "cost price", min: 100, max: 2000, step: 50, v: 1200, unit: "Rs" },
      sp: { label: "selling price", min: 50, max: 3000, step: 50, v: 1500, unit: "Rs" },
    },
    height: 6,
    draw(v, t, W) {
      const x0 = 44, k = (W - x0 - 24) / Math.max(v.cp, v.sp), y1 = 44, y2 = 112, gain = v.sp >= v.cp;
      let out = bar(x0, y1, v.cp * k, "CP", "s-blue", "f-blue", rs(v.cp));
      // tens of per cent of the cost price, as ticks
      for (let i = 1; i < 10; i++) out += svg.line(x0 + v.cp * k * i / 10, y1 + 11, x0 + v.cp * k * i / 10, y1 + 18, "s-blue");
      out += bar(x0, y2, v.sp * k, "SP", "s-green", "f-paper", rs(v.sp));
      out += box(x0 + v.cp * k, y2 - 11, (v.sp - v.cp) * k, 22, gain ? "f-green" : "f-red");
      out += svg.dashed(x0 + v.cp * k, y1 + 11, x0 + v.cp * k, y2 + 24, "s-grey");
      const p = (Math.abs(v.sp - v.cp) / v.cp) * 100, mid = x0 + ((v.cp + v.sp) / 2) * k;
      if (v.sp !== v.cp) out += svg.text(APT.clamp(mid, 90, W - 90), y2 + 46, `${gain ? "profit" : "loss"} ${rs(Math.abs(v.sp - v.cp))} = ${nice(p)}% of CP`, gain ? "t-green t-small" : "t-red t-small", "middle");
      else out += svg.text(x0, y2 + 46, "no profit, no loss", "t-grey t-small");
      out += svg.text(x0, 16, "each blue tick is 10% of the cost price", "t-grey t-small");
      return out;
    },
    work(v) {
      const d = v.sp - v.cp, p = (Math.abs(d) / v.cp) * 100, word = d >= 0 ? "profit" : "loss";
      return [
        `${word} = ${d >= 0 ? "SP - CP" : "CP - SP"} = ${rs(Math.abs(d))}`,
        `${word} % = ${fmt(Math.abs(d))} ÷ ${fmt(v.cp)} × 100 = <b>${nice(p)}%</b>: always out of the cost price`,
        `so SP = CP × (1 ${d >= 0 ? "+" : "-"} ${nice(p)}/100) = ${fmt(v.cp)} × ${fmt(v.sp / v.cp, 4)} = ${fmt(v.sp)}`,
      ];
    },
  });

  APT.sim("q15-mark", {
    title: "mark up from the cost price, then discount from the marked price",
    controls: {
      cp: { label: "cost price", min: 100, max: 2000, step: 50, v: 1000, unit: "Rs" },
      m: { label: "mark up", min: 0, max: 100, step: 5, v: 40, unit: "%" },
      d: { label: "discount", min: 0, max: 60, step: 5, v: 20, unit: "%" },
      d2: { label: "second discount", min: 0, max: 50, step: 5, v: 0, unit: "%" },
    },
    height: 7,
    play: 3,
    draw(v, t, W) {
      const mp = v.cp * (1 + v.m / 100), sp = mp * (1 - v.d / 100) * (1 - v.d2 / 100);
      const x0 = 44, k = (W - x0 - 24) / Math.max(v.cp, mp), y1 = 40, y2 = 108, y3 = 176;
      const spNow = APT.lerp(mp, sp, t);
      let out = bar(x0, y1, v.cp * k, "CP", "s-blue", "f-blue", rs(v.cp));
      out += bar(x0, y2, mp * k, "MP", "s-orange", "f-paper", rs(mp)) + box(x0 + v.cp * k, y2 - 11, (mp - v.cp) * k, 22, "f-orange");
      out += bar(x0, y3, spNow * k, "SP", "s-green", "f-paper", rs(spNow));
      out += box(x0 + v.cp * k, y3 - 11, (spNow - v.cp) * k, 22, spNow >= v.cp ? "f-green" : "f-red");
      out += svg.dashed(x0 + v.cp * k, y1 + 11, x0 + v.cp * k, y3 + 14, "s-grey");
      if (mp - spNow > 0.5) out += svg.span(x0 + spNow * k, x0 + mp * k, y2 + 26, "") + svg.text(APT.clamp(x0 + ((spNow + mp) / 2) * k, 80, W - 80), y2 + 46, `discount ${rs(mp - spNow)}`, "t-red t-small", "middle");
      if (v.m > 0) out += svg.text(APT.clamp(x0 + ((v.cp + mp) / 2) * k, 60, W - 60), y1 - 18, `mark up ${rs(mp - v.cp)}`, "t-orange t-small", "middle");
      return out;
    },
    work(v) {
      const mp = v.cp * (1 + v.m / 100), sp = mp * (1 - v.d / 100) * (1 - v.d2 / 100), p = ((sp - v.cp) / v.cp) * 100;
      const cut = v.d2 ? `(1 - ${v.d}/100)(1 - ${v.d2}/100)` : `(1 - ${v.d}/100)`;
      return [
        `marked price = CP × (1 + ${v.m}/100) = ${fmt(v.cp)} × ${fmt(1 + v.m / 100)} = ${rs(mp)}`,
        `selling price = MP × ${cut} = ${rs(sp)}: the discount comes off the marked price`,
        `${p >= 0 ? "profit" : "loss"} = ${rs(Math.abs(sp - v.cp))} on a cost of ${rs(v.cp)}: <b>${nice(Math.abs(p))}% ${p >= 0 ? "profit" : "loss"}</b>`,
      ];
    },
  });

  APT.sim("q15-scale", {
    title: "a false weight: he charges for 1000 g and hands over less",
    controls: {
      w: { label: "really gives", min: 700, max: 1000, step: 10, v: 900, unit: "g" },
      m: { label: "price above cost", min: -20, max: 50, step: 5, v: 0, unit: "%" },
    },
    height: 7,
    draw(v, t, W) {
      // the scale, balanced: the weight says 1 kg but weighs only w grams
      const cx = Math.min(120, W / 2 - 30), top = 36, arm = 70;
      let out = svg.line(cx, top, cx, 132, "s-ink") + svg.line(cx - 22, 132, cx + 22, 132, "s-ink") + svg.line(cx - arm, top, cx + arm, top, "s-ink");
      for (const s of [-1, 1]) {
        const px = cx + s * arm;
        out += svg.line(px, top, px - 18, top + 40, "s-grey") + svg.line(px, top, px + 18, top + 40, "s-grey") + svg.line(px - 24, top + 40, px + 24, top + 40, "s-ink");
      }
      out += svg.rect(cx - arm - 14, top + 18, 28, 22, "s-ink", "f-grey") + svg.text(cx - arm, top + 34, "1kg", "t-ink t-small", "middle");
      out += svg.circle(cx + arm - 8, top + 32, 8, "s-brown", "f-yellow") + svg.circle(cx + arm + 7, top + 32, 8, "s-brown", "f-yellow") + svg.circle(cx + arm, top + 22, 8, "s-brown", "f-yellow");
      out += svg.text(cx - arm, top + 64, "says 1000 g", "t-grey t-small", "middle") + svg.text(cx + arm, top + 64, `really ${fmt(v.w)} g`, "t-brown t-small", "middle");
      // money: what he pays for and what he gets, at Rs 1 a gram
      const got = 1000 * (1 + v.m / 100), x0 = 64, k = (W - x0 - 24) / Math.max(got, 1000), y1 = 160, y2 = 198;
      out += bar(x0, y1, v.w * k, "pays", "s-blue", "f-blue", rs(v.w)) + bar(x0, y2, got * k, "gets", "s-green", "f-green", rs(got));
      return out;
    },
    work(v) {
      const got = 1000 * (1 + v.m / 100), p = ((got - v.w) / v.w) * 100;
      return [
        `say 1 g costs him Rs 1. He hands over ${fmt(v.w)} g, so his cost is ${rs(v.w)}`,
        `he charges for 1000 g ${v.m ? `at ${Math.abs(v.m)}% ${v.m > 0 ? "above" : "below"} cost` : "at cost price"}: ${rs(got)}`,
        `${p >= 0 ? "gain" : "loss"} = ${fmt(Math.abs(got - v.w))} ÷ ${fmt(v.w)} × 100 = <b>${nice(Math.abs(p))}%</b>: divide by what he really gave`,
      ];
    },
  });

  APT.sim("q15-pair", {
    title: "two items, one price: x% gain on one, x% loss on the other",
    controls: {
      sp: { label: "each sold for", min: 100, max: 10000, step: 100, v: 9900, unit: "Rs" },
      x: { label: "gain and loss", min: 5, max: 50, step: 5, v: 10, unit: "%" },
    },
    height: 6,
    draw(v, t, W) {
      const c1 = v.sp / (1 + v.x / 100), c2 = v.sp / (1 - v.x / 100), x0 = 44, k = (W - x0 - 24) / c2, y1 = 40, y2 = 112;
      let out = svg.text(x0, 16, "bars: cost. Green line: price", "t-grey t-small");
      out += bar(x0, y1, c1 * k, "1st", "s-blue", "f-blue", rs(c1)) + box(x0 + c1 * k, y1 - 11, (v.sp - c1) * k, 22, "f-green");
      out += bar(x0, y2, c2 * k, "2nd", "s-blue", "f-blue", rs(c2)) + box(x0 + v.sp * k, y2 - 11, (c2 - v.sp) * k, 22, "f-red");
      out += svg.line(x0 + v.sp * k, y1 - 22, x0 + v.sp * k, y2 + 22, "s-green");
      out += svg.text(x0, y2 + 44, `gain ${rs(v.sp - c1)}, loss ${rs(c2 - v.sp)}`, "t-ink t-small");
      out += svg.text(x0, y2 + 72, `the loss is bigger by ${rs(c2 - v.sp - (v.sp - c1))}`, "t-red t-small");
      return out;
    },
    work(v) {
      const c1 = v.sp / (1 + v.x / 100), c2 = v.sp / (1 - v.x / 100), loss = c1 + c2 - 2 * v.sp;
      return [
        `1st: CP = ${fmt(v.sp)} ÷ ${fmt(1 + v.x / 100)} = ${rs(c1)}. 2nd: CP = ${fmt(v.sp)} ÷ ${fmt(1 - v.x / 100)} = ${rs(c2)}`,
        `cost ${rs(c1 + c2)}, sold for ${rs(2 * v.sp)}: a loss of ${rs(loss)}`,
        `loss % = ${fmt(loss)} ÷ ${fmt(c1 + c2)} × 100 = <b>${nice((loss / (c1 + c2)) * 100)}%</b>, which is x²/100 = ${v.x}²/100: a loss, always`,
      ];
    },
  });
})();
