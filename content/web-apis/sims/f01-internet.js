// The internet: a packet's TTL running down router by router, a home router's NAT table, and an address split by its prefix.
(() => {
  const { svg, fmt } = APT;

  // ---------- a packet crossing routers; each router takes 1 off the TTL and drops it at 0
  APT.sim("f01-hops", {
    title: "a packet crosses the routers: each one takes 1 off its TTL",
    controls: {
      hops: { label: "routers on the way", min: 2, max: 8, step: 1, v: 5 },
      ttl: { label: "TTL it starts with", min: 1, max: 10, step: 1, v: 8 },
    },
    height: 4,
    play: 4,
    draw(v, t, W) {
      const h = v.hops, drop = v.ttl <= h ? v.ttl : 0, end = drop || h + 1;
      const L = 22, R = W - 22, X = (i) => L + (i * (R - L)) / (h + 1), y = 64;
      let s = svg.line(L, y, R, y, "s-grey");
      for (let i = 0; i <= h + 1; i++) {
        const x = X(i), last = i === h + 1, dead = i === drop;
        if (i === 0 || last) s += svg.rect(x - 10, y - 9, 20, 18, "s-ink", "f-paper");
        else s += svg.circle(x, y, 9, dead ? "s-red" : "s-ink", dead ? "f-red" : "f-paper");
        if (i === 0 || last) s += svg.text(x, y + 30, i === 0 ? "you" : "server", "t-blue t-small", i === 0 ? "start" : "end");
        else s += svg.text(x, y + 5, String(i), dead ? "t-red t-small" : "t-small", "middle");
      }
      // where the packet is: out to `end`, then (if dropped) an error back to you
      const legs = drop ? 2 * end : end, pos = Math.min(1, t) * legs;
      let x, label, cls;
      if (pos <= end) {
        const i = Math.floor(Math.min(pos, end - 1e-9)), f = pos - i;
        x = APT.lerp(X(i), X(i + 1), Math.min(1, f));
        const passed = Math.min(i, h), left = v.ttl - passed;
        label = String(left);
        cls = "f-yellow";
      } else {
        const back = pos - end;
        x = APT.lerp(X(end), X(0), back / end);
        label = "!";
        cls = "f-red";
      }
      s += svg.g(svg.rect(-12, -9, 24, 18, "s-ink", cls) + svg.text(0, 5, label, "t-small", "middle"), x, y - 30);
      if (drop && pos >= end) s += svg.text(X(drop), 120, W < 420 ? "dropped" : `router ${drop}: TTL 0, dropped`, "t-red t-small", "middle");
      if (!drop && pos >= end) s += svg.text(R, 124, `arrived with TTL ${v.ttl - h}`, "t-green t-small", "end");
      return s;
    },
    work(v, t) {
      const h = v.hops, drop = v.ttl <= h ? v.ttl : 0;
      const lines = [`The packet leaves you with TTL <b>${v.ttl}</b>. Each of the ${h} routers takes 1 off before passing it on.`];
      if (drop) {
        lines.push(`Router ${drop} gets it with TTL 1, takes it to <b>0</b> and throws the packet away. It sends you an ICMP "time exceeded" message from its own address.`);
        lines.push(`That is how <b>traceroute</b> works: send with TTL 1, 2, 3 and so on, and each router that drops a packet tells you who it is.`);
      } else {
        lines.push(`It reaches the server with TTL ${v.ttl} - ${h} = <b>${v.ttl - h}</b>. A TTL must be at least routers + 1 to arrive.`);
        lines.push("Real systems start at 64 or 128, far more than the 10 to 30 routers a real path has. The TTL only stops packets that loop forever.");
      }
      return lines;
    },
  });

  // ---------- NAT: many private addresses share one public one, by port
  const PUB = "203.0.113.7";
  APT.sim("f01-nat", {
    title: "a home router's NAT table: many devices, one public address",
    controls: {
      devices: { label: "devices online", min: 1, max: 4, step: 1, v: 2 },
      inbound: { label: "then a packet arrives that is", pick: ["a reply", "unasked", "forwarded"], v: "a reply" },
    },
    height: (v) => v.devices + 3,
    draw(v, t, W) {
      // on a phone the shared parts of the addresses move up into the headings
      const narrow = W < 420, L = 6, R = W - 6, mid = W / 2;
      const inside = (i, port) => (narrow ? "." : "192.168.1.") + i + ":" + port, outside = (port) => (narrow ? ":" : PUB + ":") + port;
      const a1 = narrow ? 84 : mid - 70, a2 = narrow ? W - 64 : mid + 70;
      let s = svg.text(L, 20, narrow ? "192.168.1.x" : "inside (private)", "t-blue t-small") + svg.text(R, 20, narrow ? PUB : "outside (public)", "t-blue t-small", "end");
      if (!narrow) s += svg.text(mid, 20, "router", "t-grey t-small", "middle");
      for (let i = 0; i < v.devices; i++) {
        const y = 52 + i * 32;
        s += svg.text(L, y, inside(10 + i, 51000 + i * 7), "t-small");
        s += svg.arrow(a1, y - 5, a2, y - 5, "s-ink");
        s += svg.text(R, y, outside(40001 + i), "t-small", "end");
      }
      const y = 52 + v.devices * 32 + 32, k = Math.min(1, v.devices - 1);
      s += svg.dashed(L, y - 40, R, y - 40, "s-grey");
      if (v.inbound === "a reply") {
        s += svg.text(L, y, inside(10 + k, 51000 + k * 7), "t-green t-small");
        s += svg.arrow(narrow ? W - 96 : a2, y - 5, a1, y - 5, "s-green");
        s += svg.text(R, y, narrow ? `reply ${outside(40001 + k)}` : `reply to :${40001 + k}`, "t-green t-small", "end");
      } else if (v.inbound === "unasked") {
        s += svg.text(L, y, narrow ? "dropped" : "no entry: dropped", "t-red t-small");
        if (!narrow) s += svg.text(mid, y, "✗", "t-red", "middle");
        s += svg.text(R, y, narrow ? "stranger to :8080" : "from 198.51.100.9 to :8080", "t-red t-small", "end");
      } else {
        s += svg.text(L, y, narrow ? ".50:80" : "192.168.1.50:80", "t-blue t-small");
        s += svg.arrow(narrow ? W - 84 : a2, y - 5, a1, y - 5, "s-blue");
        s += svg.text(R, y, narrow ? "rule :8080" : "to :8080 (a rule)", "t-blue t-small", "end");
      }
      return s;
    },
    work(v) {
      const n = v.devices, k = Math.min(1, n - 1);
      const lines = [`${n} ${n === 1 ? "device sends" : "devices send"} from private addresses. The router rewrites each packet's source to its one public address <b>${PUB}</b> and a port of its own, and writes the pair in its table.`];
      if (v.inbound === "a reply") lines.push(`The server replies to ${PUB}:${40001 + k}. The router finds that port in its table and rewrites the packet back to 192.168.1.${10 + k}. Replies get in because a device inside asked first.`);
      else if (v.inbound === "unasked") lines.push("A stranger sends a packet nobody inside asked for. The table has no entry for port 8080, so the router has nowhere to send it and drops it. This is why a laptop at home cannot be reached from outside by default.");
      else lines.push("Port forwarding is a fixed entry you add yourself: anything arriving on port 8080 goes to 192.168.1.50 port 80. That is how you run a server at home behind NAT.");
      return lines;
    },
  });

  // ---------- an IPv4 address and its prefix: the network part and the host part
  const ip = (s) => s.split(".").reduce((a, b) => a * 256 + Number(b), 0);
  const dotted = (n) => [24, 16, 8, 0].map((sh) => Math.floor(n / 2 ** sh) % 256).join(".");
  APT.sim("f01-subnet", {
    title: "an address and its prefix: which bits name the network",
    controls: {
      addr: { label: "address", pick: ["192.168.37.130", "10.4.200.17", "172.20.5.9"], v: "192.168.37.130" },
      prefix: { label: "prefix /", min: 8, max: 30, step: 1, v: 24 },
    },
    height: 4,
    draw(v, t, W) {
      const n = ip(v.addr), p = v.prefix, g = 8, cw = (W - 16 - 3 * g) / 32, X = (i) => 8 + i * cw + Math.floor(i / 8) * g;
      const bits = [];
      for (let i = 31; i >= 0; i--) bits.push(Math.floor(n / 2 ** i) % 2);
      let s = svg.rect(X(0) - 2, 32, X(p - 1) + cw - X(0) + 4, 26, "s-blue", "f-blue");
      s += svg.rect(X(p) - 2, 32, X(31) + cw - X(p) + 4, 26, "s-orange", "f-yellow");
      v.addr.split(".").forEach((o, k) => { s += svg.text(X(k * 8) + 4 * cw, 20, o, "t-ink", "middle"); });
      bits.forEach((b, i) => { s += svg.text(X(i) + cw / 2, 50, String(b), "t-small", "middle"); });
      s += svg.text(8, 84, `network part: the first ${p} bits`, "t-blue t-small");
      s += svg.text(8, 112, `host part: the last ${32 - p} bits`, "t-orange t-small");
      return s;
    },
    work(v) {
      const n = ip(v.addr), p = v.prefix, size = 2 ** (32 - p), net = Math.floor(n / size) * size;
      const mask = 2 ** 32 - size;
      return [
        `Mask <b>${dotted(mask)}</b>: ones over the network part, zeros over the host part.`,
        `Network <b>${dotted(net)}/${p}</b>, from ${dotted(net)} to ${dotted(net + size - 1)}: ${fmt(size)} addresses.`,
        `The first (network address) and last (broadcast) are not given to devices, so <b>${fmt(size - 2)}</b> hosts fit: 2<sup>${32 - p}</sup> - 2.`,
        `Any address from ${dotted(net + 1)} to ${dotted(net + size - 2)} is on the same network and is reached directly; anything else goes to the router.`,
      ];
    },
  });
})();
