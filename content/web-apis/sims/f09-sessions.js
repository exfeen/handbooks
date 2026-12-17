// Sessions: where a session lives when there are several servers, and how idle and absolute timeouts end it.
(() => {
  const { svg, fmt } = APT;

  // ---------- three servers behind a load balancer
  const NAMES = ["A", "B", "C"];
  // 8 requests from one user; request 1 is the login, handled by A
  function route(v) {
    const out = [], dies = v.fail === "yes" ? 5 : Infinity;
    for (let k = 1; k <= 8; k++) {
      const alive = NAMES.filter((n) => !(n === "A" && k >= dies));
      let srv;
      if (v.store === "sticky" && alive.includes("A")) srv = "A";
      else srv = alive[(k - 1) % alive.length];
      const ok = k === 1 ? true : v.store === "Redis" ? true : srv === "A";
      out.push({ k, srv, ok, login: k === 1 });
    }
    return { out, dies };
  }

  APT.sim("f09-cluster", {
    title: "one user, three servers: does the session survive?",
    controls: {
      store: { label: "sessions are kept", pick: ["memory", "sticky", "Redis"], v: "memory" },
      fail: { label: "server A dies after request 4", pick: ["no", "yes"], v: "no" },
    },
    height: 7,
    draw(v, t, W) {
      const { out, dies } = route(v), dead = isFinite(dies), cw = Math.min(120, (W - 24) / 3);
      const X = (i) => W / 2 + (i - 1) * (cw + 8);
      let s = svg.rect(W / 2 - 70, 4, 140, 26, "s-ink", "f-paper") + svg.text(W / 2, 22, v.store === "sticky" ? "LB, sticky" : "LB, round-robin", "t-ink t-small", "middle");
      NAMES.forEach((n, i) => {
        const x = X(i), down = dead && n === "A";
        s += svg.arrow(W / 2 + (x - W / 2) * 0.25, 32, x, 66, down ? "s-grey" : "s-ink");
        s += svg.rect(x - cw / 2, 70, cw, 52, down ? "s-grey" : "s-ink", "f-paper") + svg.text(x, 90, "server " + n, down ? "t-grey t-small" : "t-blue t-small", "middle");
        if (v.store !== "Redis" && n === "A") s += svg.text(x, 112, cw > 84 ? (down ? "session lost" : "session a3f9") : down ? "lost" : "id a3f9", down ? "t-red t-small" : "t-green t-small", "middle");
        else s += svg.text(x, 112, v.store === "Redis" ? "no sessions" : "empty", "t-grey t-small", "middle");
        if (down) s += svg.line(x - cw / 2 + 6, 74, x + cw / 2 - 6, 118, "s-red") + svg.line(x - cw / 2 + 6, 118, x + cw / 2 - 6, 74, "s-red");
        if (v.store === "Redis") s += svg.line(x, 124, W / 2 + (x - W / 2) * 0.4, 134, down ? "s-grey" : "s-ink");
      });
      if (v.store === "Redis") s += svg.rect(W / 2 - 80, 136, 160, 22, "s-ink", "f-green") + svg.text(W / 2, 152, "Redis: session a3f9", "t-ink t-small", "middle");
      // the eight requests
      const L = 18, step = (W - 2 * L) / 7;
      out.forEach((r, i) => {
        const x = L + i * step, cls = r.ok ? "s-green" : "s-red", fill = r.ok ? "f-green" : "f-red";
        s += svg.circle(x, 182, 11, cls, fill) + svg.text(x, 187, String(r.k), "t-ink t-small", "middle");
        s += svg.text(x, 214, r.srv + (r.login ? "" : r.ok ? " ✓" : " ✗"), r.ok ? "t-green t-small" : "t-red t-small", "middle");
      });
      if (dead) { const x = L + 3.5 * step; s += svg.dashed(x, 166, x, 222, "s-red"); }
      return s;
    },
    work(v) {
      const { out } = route(v), bad = out.filter((r) => !r.ok).length;
      const lines = [`request 1 logs in on server A. Of the 7 requests after it, <b>${7 - bad}</b> found the session and <b>${bad}</b> looked logged out.`];
      if (v.store === "memory") lines.push("Each server keeps sessions in its own memory and the load balancer takes turns, so only requests that land on A know the user. This is the classic bug when an app goes from one server to several.");
      if (v.store === "sticky") lines.push(v.fail === "yes"
        ? "Sticky sessions sent every request to A, which worked until A died. Then B and C had never heard of the session: the user is logged out, and so is everyone else whose session lived on A."
        : "Sticky sessions: the load balancer pins this user to A (with a cookie or a hash of the IP), so every request works. Now make A die.");
      if (v.store === "Redis") lines.push("Every server reads sessions from one shared store, so any server can answer any request, and a server can die or be redeployed without logging anyone out. Redis itself must now stay up: run it with replicas.");
      return lines;
    },
  });

  // ---------- idle and absolute timeouts over one working day, 9:00 to 21:00
  const DAY = 720;
  const PATTERN = {
    steady: () => Array.from({ length: 73 }, (_, i) => i * 10),
    lunch: () => [...Array.from({ length: 43 }, (_, i) => i * 5), ...Array.from({ length: 52 }, (_, i) => 285 + i * 5)],
    away: () => [...Array.from({ length: 13 }, (_, i) => i * 5), ...Array.from({ length: 13 }, (_, i) => 360 + i * 5)],
  };
  function sessions(v) {
    const acts = PATTERN[v.day](), idle = v.idle, abs = v.absolute * 60, list = [];
    let cur = null;
    for (const at of acts) {
      if (cur) {
        const idleEnd = cur.last + idle, absEnd = cur.start + abs;
        if (at > idleEnd || at > absEnd) {
          cur.end = Math.min(idleEnd, absEnd);
          cur.why = idleEnd <= absEnd ? "idle" : "absolute";
          list.push(cur);
          cur = null;
        }
      }
      if (!cur) cur = { start: at, last: at };
      else cur.last = at;
    }
    cur.end = Math.min(cur.last + idle, cur.start + abs, DAY);
    cur.why = cur.end >= DAY ? "" : cur.last + idle <= cur.start + abs ? "idle" : "absolute";
    list.push(cur);
    return { acts, list };
  }
  const clock = (m) => `${Math.floor(9 + m / 60)}:${String(Math.round(m % 60)).padStart(2, "0")}`;

  APT.sim("f09-timeout", {
    title: "a working day: when does the session end?",
    controls: {
      idle: { label: "idle timeout", min: 5, max: 120, step: 5, v: 30, unit: "min" },
      absolute: { label: "absolute timeout", min: 1, max: 12, step: 1, v: 8, unit: "h" },
      day: { label: "the user's day", pick: ["steady", "lunch", "away"], v: "lunch" },
    },
    height: 4,
    draw(v, t, W) {
      const { acts, list } = sessions(v), L = 12, R = W - 12, X = (m) => L + (Math.min(m, DAY) / DAY) * (R - L);
      let s = svg.text(L, 20, "requests", "t-grey t-small");
      for (const a of acts) s += svg.line(X(a), 30, X(a), 44, "s-blue");
      let said = -Infinity;
      list.forEach((x) => {
        s += svg.rect(X(x.start), 54, Math.max(3, X(x.end) - X(x.start)), 16, "s-green", "f-green");
        if (!x.why) return;
        s += svg.line(X(x.end), 48, X(x.end), 76, "s-red");
        // one word under each end, unless the last one is too close
        if (X(x.end) - said > 30) { s += svg.text(APT.clamp(X(x.end), L + 10, R - 10), 92, x.why === "idle" ? "idle" : "abs", "t-red t-small", "middle"); said = X(x.end); }
      });
      s += svg.line(L, 104, R, 104, "s-ink");
      for (let h = 0; h <= 12; h += 3) s += svg.text(X(h * 60), 122, clock(h * 60), "t-grey t-small", h === 0 ? "start" : h === 12 ? "end" : "middle");
      return s;
    },
    work(v) {
      const { list } = sessions(v), idle = list.filter((x) => x.why === "idle").length, abs = list.filter((x) => x.why === "absolute").length;
      const lines = [`The user had to log in <b>${list.length}</b> time${list.length === 1 ? "" : "s"}. ` +
        (idle ? `The idle timeout ended ${idle} session${idle === 1 ? "" : "s"} (a pause longer than ${fmt(v.idle)} min). ` : "") +
        (abs ? `The absolute timeout ended ${abs} (no session lives past ${fmt(v.absolute)} h, however busy the user is).` : "")];
      const spans = list.slice(0, 5).map((x) => `${clock(x.start)} to ${clock(x.end)}${x.why ? ` (${x.why})` : ""}`);
      lines.push("sessions: " + spans.join(", ") + (list.length > 5 ? `, and ${list.length - 5} more` : ""));
      lines.push("Idle catches a computer left unlocked; absolute caps how long a stolen session ID stays useful. Common choices: 15 to 30 min idle (2 to 5 for banking) and 4 to 8 h absolute.");
      return lines;
    },
  });
})();
