// TCP, UDP and QUIC: a lost segment and how TCP resends it (or UDP does not), and what each handshake costs in round trips.
(() => {
  const { svg, fmt } = APT;
  const N = 8;

  // what happens to 8 segments when one of them (drop, 1..8; 0 = none) is lost
  function story(v) {
    const d = v.drop, tcp = v.proto === "TCP", acks = [];
    let next = 1;
    for (let i = 1; i <= N; i++) {
      if (i === d) { acks.push(null); continue; }
      if (i === next) next++;
      acks.push(next);   // cumulative: "I have everything before this number"
    }
    const dups = d ? N - d : 0;
    return { d, tcp, acks, dups, fast: dups >= 3 };
  }

  APT.sim("f02-loss", {
    title: "drop one segment and watch what the receiver gets",
    controls: {
      drop: { label: "lose segment", min: 0, max: 8, step: 1, v: 3 },
      proto: { label: "send it over", pick: ["TCP", "UDP"], v: "TCP" },
    },
    height: 5,
    draw(v, t, W) {
      const { d, tcp, acks } = story(v), lab = W < 420 ? 44 : 110, cw = (W - lab - 4) / N, X = (i) => lab + (i - 1) * cw;
      const rows = W < 420 ? ["sent", "got", "ACK", "resent", "app"] : ["sent", "arrived", "ACK sent", "resent", "app reads"];
      let s = "";
      rows.forEach((r, k) => { s += svg.text(2, 22 + k * 32, r, "t-grey t-small"); });
      const box = (i, y, txt, cls, fill, tcls = "t-small") => svg.rect(X(i) + 2, y, cw - 4, 22, cls, fill) + svg.text(X(i) + cw / 2, y + 16, txt, tcls, "middle");
      for (let i = 1; i <= N; i++) {
        s += box(i, 6, String(i), "s-ink", "f-paper");
        if (i === d) s += svg.text(X(i) + cw / 2, 56, "✗", "t-red", "middle");
        else s += box(i, 38, String(i), "s-ink", tcp && d && i > d ? "f-yellow" : "f-green");
        if (tcp && i !== d) {
          const dup = d && i > d;
          s += svg.text(X(i) + cw / 2, 86, String(acks[i - 1]), dup ? "t-red t-small" : "t-small", "middle");
        }
        if (tcp) s += box(i, 134, String(i), "s-ink", d && i >= d ? "f-yellow" : "f-green");
        else if (i !== d) s += box(i, 134, String(i), "s-ink", "f-green");
      }
      if (tcp && d) s += box(d, 102, String(d), "s-green", "f-green");
      if (!tcp) {
        s += svg.text(lab, 86, "none: UDP never confirms", "t-grey t-small");
        s += svg.text(lab, 118, "none", "t-grey t-small");
      } else if (!d) s += svg.text(lab, 118, "nothing to resend", "t-grey t-small");
      return s;
    },
    work(v) {
      const { d, tcp, dups, fast } = story(v);
      if (!d) return [tcp ? "Nothing was lost. Each ACK number says \"I have everything before this; send this one next\". The app reads all 8 in order." : "Nothing was lost, so UDP delivered all 8. It would not have noticed either way."];
      if (!tcp) return [
        `Segment ${d} is gone for good. UDP has no ACKs and no resend: the app gets the other ${N - 1}, as soon as each one arrives.`,
        "That is right for a video call or a game, where a late frame is useless anyway. The app decides what to do about gaps.",
      ];
      const lines = [
        `Segment ${d} is lost. Every segment after it still arrives, but the receiver can only ACK <b>${d}</b> again: "I still need ${d}". These red numbers are <b>duplicate ACKs</b>.`,
      ];
      if (fast) lines.push(`After 3 duplicate ACKs the sender resends ${d} at once (<b>fast retransmit</b>), about one round trip after the loss.`);
      else if (d === N) lines.push(`Nothing came after ${d}, so there are no duplicate ACKs. The sender waits for its <b>retransmission timer</b> (at least 200 ms, often 1 s) to run out, then resends ${d}. Losing the last segment is the slow case.`);
      else lines.push(`Only ${dups} duplicate ${dups === 1 ? "ACK" : "ACKs"}, fewer than 3, so the sender waits for its <b>retransmission timer</b> to run out before it resends ${d}. Slower than fast retransmit.`);
      if (d < N) lines.push(`Segments ${d + 1} to ${N} arrived but sit in the buffer (yellow): the app may only read bytes in order, so they wait for ${d}. That wait is <b>head-of-line blocking</b>.`);
      lines.push(`Once ${d} arrives the receiver ACKs <b>${N + 1}</b>, "I have everything", and the app reads all ${N} in order.`);
      return lines;
    },
  });

  // ---------- round trips before the first byte of the answer
  const SETUPS = [
    ["TCP + TLS 1.2", "TLS1.2", [["TCP", 1], ["TLS 1.2", 2], ["GET", 1]]],
    ["TCP + TLS 1.3", "TLS1.3", [["TCP", 1], ["TLS", 1], ["GET", 1]]],
    ["QUIC (HTTP/3)", "QUIC", [["QUIC", 1], ["GET", 1]]],
    ["QUIC 0-RTT", "0-RTT", [["GET", 1]]],
  ];
  APT.sim("f02-rtt", {
    title: "round trips before the first byte of a page arrives",
    controls: {
      rtt: { label: "round trip", min: 10, max: 300, step: 10, v: 100, unit: "ms" },
      dns: { label: "the name is", pick: ["cached", "looked up"], v: "cached" },
    },
    height: 5,
    draw(v, t, W) {
      const narrow = W < 420, lab = narrow ? 50 : 120, right = 60, most = 4 + (v.dns === "cached" ? 0 : 1);
      const unit = (W - lab - right - 4) / most;
      let s = "";
      SETUPS.forEach(([name, short, parts], k) => {
        const y = 10 + k * 32;
        const list = v.dns === "cached" ? parts : [["DNS", 1], ...parts];
        s += svg.text(0, y + 15, narrow ? short : name, "t-small");
        let x = lab, rt = 0;
        list.forEach(([p, n]) => {
          const w = n * unit, cls = p === "GET" ? "f-green" : p === "DNS" ? "f-grey" : "f-yellow";
          s += svg.rect(x, y, w - 2, 20, "s-ink", cls);
          if (w > p.length * 6 + 4) s += svg.text(x + w / 2, y + 15, p, "t-small", "middle");
          x += w; rt += n;
        });
        s += svg.text(W - 2, y + 15, `${fmt(rt * v.rtt)} ms`, "t-blue t-small", "end");
      });
      s += svg.text(lab, 150, narrow ? `a block = ${fmt(v.rtt)} ms` : `each block is one round trip of ${fmt(v.rtt)} ms; green is the request`, "t-grey t-small");
      return s;
    },
    work(v) {
      const extra = v.dns === "cached" ? 0 : 1, r = v.rtt;
      return [
        `TCP needs 1 round trip for its handshake. TLS 1.2 then needs 2 more, TLS 1.3 only 1. Only then can the request go out: <b>${4 + extra}</b> and <b>${3 + extra}</b> round trips before the first byte.`,
        `QUIC does its own handshake and TLS 1.3 in the same round trip: <b>${2 + extra}</b>. On a return visit, 0-RTT sends the request with the very first packet: <b>${1 + extra}</b>.`,
        `At ${fmt(r)} ms per round trip that is ${fmt((4 + extra) * r)} ms against ${fmt((2 + extra) * r)} ms. The further the user, the more every saved round trip is worth.`,
      ];
    },
  });
})();
