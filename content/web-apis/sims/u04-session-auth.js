// Session authentication: a fixation attack with and without a new ID on login, a session store where
// devices are logged out one at a time or all at once, and how idle and absolute timeouts end a session.
(() => {
  const { svg, fmt } = APT;

  // ---------- session fixation: four steps, with or without regenerating the ID on login
  const FIX = [
    { act: "attacker gets sid=A7f3", from: 2, to: 0 },
    { act: "plants it in the victim", from: 0, to: 1 },
    { act: "victim logs in", from: 1, to: 2 },
    { act: "attacker sends sid=A7f3", from: 0, to: 2 },
  ];
  const stepOf = (v) => APT.clamp(Math.round(v.step), 1, 4);
  function fixState(v) {
    const s = stepOf(v), regen = v.regen === "yes";
    return {
      attacker: "sid=A7f3",
      victim: s < 2 ? "no cookie" : s >= 3 && regen ? "sid=Q9xk" : "sid=A7f3",
      store: s < 3 ? [["A7f3", "guest", ""]] : regen ? [["A7f3", "deleted", "x"], ["Q9xk", "victim", ""]] : [["A7f3", "victim", "!"]],
      won: s >= 4 && !regen,
    };
  }

  APT.sim("u04-fixation", {
    title: "session fixation: does the ID change at login?",
    controls: {
      regen: { label: "new session ID on login", pick: ["no", "yes"], v: "no" },
      step: { label: "step", min: 1, max: 4, step: 1, v: 1 },
    },
    height: 6,
    draw(v, t, W) {
      const st = fixState(v), bw = (W - 16) / 3, cx = (i) => 4 + bw / 2 + i * (bw + 4), small = bw < 110;
      const names = ["attacker", "victim", small ? "server" : "server store"];
      let s = "";
      names.forEach((n, i) => {
        s += svg.text(cx(i), 22, n, i === 0 ? "t-red" : "t-blue", "middle");
        s += svg.rect(cx(i) - bw / 2, 32, bw, 96, i === 0 ? "s-red" : "s-ink", "f-paper");
      });
      s += svg.text(cx(0), 54, st.attacker, "t-red t-small", "middle");
      s += svg.text(cx(1), 54, st.victim, st.victim === "sid=A7f3" ? "t-red t-small" : "t-ink t-small", "middle");
      st.store.forEach(([id, who, mark], i) => {
        const y = 54 + i * 32, cls = mark === "x" ? "t-grey t-small" : mark === "!" ? "t-red t-small" : "t-green t-small";
        s += svg.text(cx(2), y, `${id}: ${who}`, cls, "middle");
        if (mark === "x") s += svg.line(cx(2) - bw / 2 + 10, y - 5, cx(2) + bw / 2 - 10, y - 5, "s-grey");
      });
      const step = stepOf(v);
      if (step >= 4) s += svg.text(cx(0), 86, st.won ? "in as victim!" : "401, a guest", st.won ? "t-red t-small" : "t-green t-small", "middle");
      // the action of this step, drawn under the boxes
      const a = FIX[step - 1], x1 = cx(a.from), x2 = cx(a.to), dir = x2 > x1 ? 1 : -1;
      s += svg.arrow(x1 + dir * 10, 146, x2 - dir * 10, 146, step === 4 ? "s-red" : "s-blue");
      s += svg.text(W / 2, 182, `${step}. ${a.act}`, "t-ink t-small", "middle");
      return s;
    },
    work(v) {
      const regen = v.regen === "yes", step = stepOf(v);
      const say = [
        "The attacker visits the site without logging in. The server gives them an anonymous session, <b>sid=A7f3</b>, and the attacker writes the ID down.",
        "The attacker makes the victim's browser use the same ID: a link to a site that accepts <b>?sid=A7f3</b> in the URL, a cookie set from a sibling subdomain they control, or a moment at a shared computer.",
        regen
          ? "The victim logs in. The server <b>throws the old session away and issues a new ID</b>, Q9xk, in a fresh Set-Cookie. The ID the attacker knows now points at nothing."
          : "The victim logs in. The server writes <b>user: victim</b> into the session the browser already had, and keeps the ID A7f3, the one the attacker knows.",
        regen
          ? "The attacker sends sid=A7f3. That session was deleted at login, so the server treats them as a stranger: <b>the attack fails</b>."
          : "The attacker sends sid=A7f3 and the server looks it up: it belongs to the logged-in victim. <b>The attacker is in</b>, without ever knowing the password.",
      ];
      return [say[step - 1], step < 4 ? "Move the step slider on, then switch the new ID on login and replay it." : "The fix is one line at login: regenerate the session ID (in Express, req.session.regenerate)."];
    },
  });

  // ---------- one user's sessions in the store: log out one device, the others, or all
  const DEVICES = [["laptop (this one)", "s:9f2c", "Chrome, Pune"], ["phone", "s:41ab", "Safari, Pune"], ["unknown", "s:e07d", "Firefox, Berlin"]];
  APT.sim("u04-store", {
    title: "a session store: tap to end sessions",
    height: 6,
    init(v) { v.alive = [true, true, true]; v.last = ""; },
    draw(v, t, W) {
      const small = W < 420;
      let s = svg.text(8, 22, "device", "t-grey t-small") + svg.text(W * 0.5, 22, "session ID", "t-grey t-small", "middle");
      DEVICES.forEach(([name, id, where], i) => {
        const y = 54 + i * 32, on = v.alive[i];
        s += svg.text(8, y, small ? name.replace(" (this one)", " (you)") : `${name}, ${where}`, on ? (i === 2 ? "t-red t-small" : "t-ink t-small") : "t-grey t-small");
        s += svg.text(W * 0.5, y, id, on ? "t-ink t-small" : "t-grey t-small", "middle");
        if (!on) s += svg.line(W * 0.5 - 26, y - 5, W * 0.5 + 26, y - 5, "s-grey");
        s += on ? svg.hit(`out:${i}`, svg.text(W - 8, y, "log out", "t-blue t-small", "end")) : svg.text(W - 8, y, "401 next time", "t-grey t-small", "end");
      });
      s += svg.hit("others", svg.text(8, 150, "log out others", "t-blue t-small"));
      s += svg.hit("all", svg.text(W - 8, 150, "log out all", "t-blue t-small", "end"));
      s += svg.hit("reset", svg.text(W / 2, 182, "start again", "t-grey t-small", "middle"));
      return s;
    },
    work(v) {
      const n = v.alive.filter(Boolean).length;
      const keys = DEVICES.filter((_, i) => v.alive[i]).map((d) => d[1].slice(2));
      const out = [];
      if (v.last === "one") out.push("<b>DEL sess:&lt;id&gt;</b> for that one device: its next request carries an ID the store no longer has, so the server answers 401 and that device must log in again. The others are untouched.");
      else if (v.last === "others") out.push("Every session of this user except the current one is deleted. This is what a good site does after a <b>password change</b>, and what kicks out the unknown device in Berlin.");
      else if (v.last === "all") out.push("<b>Log out everywhere</b>: the server reads the user's set of session IDs and deletes every one. Nothing in any browser had to change: the cookies are now just useless strings.");
      else out.push("One user, three sessions: each device has its own session ID, and each ID is a row in the store. The device in Berlin is not one the user knows.");
      out.push(`The store now holds ${n} session${n === 1 ? "" : "s"} for user 42${n ? `: user:42:sessions = {${keys.join(", ")}}` : ""}. Revoking is instant because the server checks the store on every request.`);
      return out;
    },
    click(v, id) {
      if (id === "reset") { v.alive = [true, true, true]; v.last = ""; }
      else if (id === "all") { v.alive = [false, false, false]; v.last = "all"; }
      else if (id === "others") { v.alive = v.alive.map((a, i) => (i === 0 ? a : false)); v.last = "others"; }
      else if (id.startsWith("out:")) { v.alive[Number(id.slice(4))] = false; v.last = "one"; }
    },
  });

  // ---------- idle and absolute timeouts over one working day
  const PATTERNS = {
    steady: () => range(0, 600, 10),
    lunch: () => range(0, 600, 10).filter((m) => m < 240 || m >= 300),
    "tab-left-open": () => range(0, 90, 10).concat([480, 490, 500]),
  };
  function range(a, b, step) { const out = []; for (let m = a; m < b; m += step) out.push(m); return out; }
  function timeline(v) {
    const idle = v.idle, abs = v.absolute * 60, calls = PATTERNS[v.activity]();
    let start = 0, last = 0;
    const sessions = [], marks = [];
    for (const m of calls) {
      if (m === 0) { marks.push({ m, kind: "login" }); continue; }
      const idleOut = m - last > idle, absOut = m - start >= abs;
      if (idleOut || absOut) {
        sessions.push({ start, end: Math.min(last + idle, start + abs), why: idleOut ? "idle" : "absolute" });
        start = m;
        marks.push({ m, kind: "login" });
      } else marks.push({ m, kind: "ok" });
      last = m;
    }
    sessions.push({ start, end: Math.min(last + idle, start + abs, 600), why: "" });
    return { sessions, marks };
  }

  APT.sim("u04-timeout", {
    title: "idle and absolute timeouts over a 10 hour day",
    controls: {
      idle: { label: "idle timeout", min: 5, max: 120, step: 5, v: 30, unit: "min" },
      absolute: { label: "absolute timeout", min: 1, max: 12, step: 1, v: 8, unit: "h" },
      activity: { label: "the user", pick: ["steady", "lunch", "tab-left-open"], v: "lunch" },
    },
    height: 4,
    draw(v, t, W) {
      const { sessions, marks } = timeline(v), L = 12, R = W - 12, X = (m) => L + (Math.min(m, 600) / 600) * (R - L);
      let s = svg.line(L, 56, R, 56, "s-ink");
      for (let h = 0; h <= 10; h += W < 420 ? 5 : 2) s += svg.text(X(h * 60), 112, `${h} h`, "t-grey t-small", h === 0 ? "start" : h === 10 ? "end" : "middle");
      sessions.forEach((x) => { s += svg.rect(X(x.start), 70, Math.max(3, X(x.end) - X(x.start)), 10, "s-green", "f-green"); });
      for (const k of marks) s += k.kind === "login" ? svg.circle(X(k.m), 56, 5, "s-red", "f-red") : svg.dot(X(k.m), 56, 2.5, "f-ink");
      s += svg.text(L, 22, "• request", "t-ink t-small") + svg.text(R, 22, "o log in", "t-red t-small", "end");
      return s;
    },
    work(v) {
      const { sessions, marks } = timeline(v), logins = marks.filter((k) => k.kind === "login").length;
      const idle = sessions.filter((x) => x.why === "idle").length, abs = sessions.filter((x) => x.why === "absolute").length;
      const lines = [`The user typed their password <b>${logins} time${logins === 1 ? "" : "s"}</b> today. Each green bar is one session.`];
      if (idle) lines.push(`${idle} session${idle === 1 ? "" : "s"} ended because nothing happened for ${fmt(v.idle)} min (idle timeout): a laptop left open at lunch is not left logged in.`);
      if (abs) lines.push(`${abs} session${abs === 1 ? "" : "s"} hit the ${fmt(v.absolute)} h absolute limit even though the user was busy: a stolen session ID cannot be kept alive forever by using it.`);
      if (!idle && !abs) lines.push("No timeout fired: the user was never away longer than the idle timeout, and the day was shorter than the absolute limit.");
      lines.push("Short timeouts protect better and annoy more. Banks use a few minutes idle; most apps use 15 to 60 min idle and 8 to 24 h absolute.");
      return lines;
    },
  });
})();
