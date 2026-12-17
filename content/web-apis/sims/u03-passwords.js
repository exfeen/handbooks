// Passwords: what an attacker learns from a login form's messages and timing, and how throttling
// and a blocklist of common passwords decide how long online guessing takes.
(() => {
  const { svg, fmt } = APT;

  // ---------- the login (or reset) form, probed with four email addresses
  const PEOPLE = [["ana@x.io", true], ["bob@x.io", false], ["cy@x.io", true], ["dee@x.io", false]];
  function replies(v) {
    return PEOPLE.map(([email, exists], i) => {
      let text, ms;
      if (v.page === "login") {
        text = v.msgs === "generic" ? "Wrong email or password" : exists ? "Wrong password" : "No such user";
        ms = v.timing === "same" ? 238 + ((i * 7) % 9) : exists ? 241 + i : 3 + i;
      } else {
        text = v.msgs === "generic" ? "Link sent if it exists" : exists ? "Reset link sent" : "No account found";
        ms = v.timing === "same" ? 6 + ((i * 5) % 4) : exists ? 312 + i : 4 + i;
      }
      return { email, exists, text, ms };
    });
  }
  function learns(v) {
    const r = replies(v), byText = new Set(r.map((x) => x.text)).size > 1, byTime = Math.max(...r.map((x) => x.ms)) > 5 * Math.min(...r.map((x) => x.ms));
    return { r, byText, byTime };
  }

  APT.sim("u03-login", {
    title: "an attacker tries four emails: what do they learn?",
    controls: {
      page: { label: "page", pick: ["login", "reset"], v: "login" },
      msgs: { label: "messages", pick: ["specific", "generic"], v: "specific" },
      timing: { label: "response time", pick: ["leaks", "same"], v: "leaks" },
    },
    height: 6,
    draw(v, t, W) {
      const { r, byText, byTime } = learns(v), L = 6, R = W - 6;
      let s = svg.text(L, 20, "email", "t-grey t-small") + svg.text(L + 70, 20, "reply", "t-grey t-small") + svg.text(R, 20, "time", "t-grey t-small", "end");
      r.forEach((x, i) => {
        const y = 52 + i * 32, leak = byText || byTime;
        s += svg.text(L, y, x.email, leak && x.exists ? "t-red t-small" : "t-ink t-small");
        s += svg.text(L + 70, y, x.text, byText ? (x.exists ? "t-red t-small" : "t-ink t-small") : "t-ink t-small");
        s += svg.text(R, y, `${x.ms} ms`, byTime ? (x.exists ? "t-red t-small" : "t-ink t-small") : "t-ink t-small", "end");
      });
      const found = r.filter((x) => x.exists).map((x) => x.email.split("@")[0]).join(" and ");
      s += byText || byTime ? svg.text(L, 180, `learned: ${found} have accounts`, "t-red") : svg.text(L, 180, "learned: nothing", "t-green");
      return s;
    },
    work(v) {
      const { byText, byTime } = learns(v), lines = [];
      if (byText) lines.push("The <b>words</b> differ for accounts that exist, so the attacker can test a whole list of emails (user enumeration), then aim password guessing or phishing at the real ones.");
      if (byTime) lines.push(v.page === "login" ? "The <b>timing</b> differs: for an unknown email the server skips the slow password hash and answers in a few ms. Hash a dummy password for unknown users too." : "The <b>timing</b> differs: the server sends the email before it answers. Put the email on a queue and answer at once, the same way for everyone.");
      if (!byText && !byTime) lines.push("Same words and the same time for every email: the form gives nothing away. (The signup page can still say \"email taken\": protect it with rate limits, or send a mail instead.)");
      else if (byText !== byTime) lines.push(byText ? "Fixing only the timing is not enough: the words still give it away." : "Generic words are not enough on their own: the clock still tells.");
      return lines;
    },
  });

  // ---------- online guessing: how long until the attacker reaches your password?
  const RANK = { "top-100": 100, "top-10k": 10000, random: 1e20 };
  function rate(v) {
    const ip = { none: 18000, "per-IP": 20, "per-account": Infinity, both: 20 }[v.defence] * v.ips;
    const account = v.defence === "per-account" || v.defence === "both" ? 10 : Infinity;
    return Math.min(ip, account);
  }
  function said(hours) {
    if (hours > 1e6) return "never: millions of years";
    if (hours < 1 / 60) return `${fmt(hours * 3600, 0)} s`;
    if (hours < 1) return `${fmt(hours * 60, 0)} min`;
    if (hours < 48) return `${fmt(hours, 1)} hours`;
    if (hours < 24 * 730) return `${fmt(hours / 24, 0)} days`;
    return `${fmt(hours / 24 / 365, 0)} years`;
  }

  APT.sim("u03-guess", {
    title: "online guessing against one account",
    controls: {
      pw: { label: "the password is", pick: ["top-100", "top-10k", "random"], v: "top-10k" },
      defence: { label: "limit failed logins", pick: ["none", "per-IP", "per-account", "both"], v: "none" },
      ips: { label: "attacker's IP addresses", min: 1, max: 1000, step: 1, v: 50 },
    },
    height: 4,
    draw(v, t, W) {
      const per = rate(v), hours = RANK[v.pw] / per, L = 8, R = W - 8;
      // a log scale from 1 second to 100 years
      const lo = Math.log10(1 / 3600), hi = Math.log10(100 * 365 * 24);
      const X = (h) => L + ((Math.log10(Math.max(1 / 3600, Math.min(100 * 365 * 24, h))) - lo) / (hi - lo)) * (R - L);
      let s = svg.text(L, 20, `${fmt(per, 0)} guesses an hour`, "t-blue t-small");
      s += svg.rect(L, 36, Math.max(4, X(hours) - L), 20, hours < 24 * 30 ? "s-red" : "s-green", hours < 24 * 30 ? "f-red" : "f-green");
      s += svg.line(L, 64, R, 64, "s-grey");
      for (const [h, label] of [[1 / 3600, "1 s"], [1, "1 h"], [24 * 365, "1 yr"], [100 * 365 * 24, W >= 400 ? "100 yr" : ""]]) {
        s += svg.line(X(h), 60, X(h), 68, "s-grey") + svg.text(X(h), 84, label, "t-grey t-small", h < 1 / 60 ? "start" : h > 1e5 ? "end" : "middle");
      }
      s += svg.text(L, 116, `found after: ${said(hours)}`, hours < 24 * 30 ? "t-red" : "t-green");
      return s;
    },
    work(v) {
      const per = rate(v), lines = [];
      if (v.pw === "random") lines.push("A random password is on no list, so guessing from lists never reaches it. NIST's advice: block passwords found on breach and common-password lists at signup.");
      else lines.push(`The attacker tries the most common passwords first, so a password in the ${v.pw.replace("-", " ")} list is reached after at most ${fmt(RANK[v.pw])} guesses.`);
      if (v.defence === "none") lines.push("With no limit, guessing runs as fast as the server answers.");
      if (v.defence === "per-IP") lines.push(`A per-IP limit is beaten by spreading the guesses over ${fmt(v.ips)} addresses: try 1,000.`);
      if (v.defence === "per-account" || v.defence === "both") lines.push("Counting failures per account holds however many IPs there are. Slow down (wait longer after each failure) rather than lock the account outright, or an attacker can lock real users out on purpose.");
      lines.push(`${fmt(per, 0)} guesses an hour against this one account.`);
      return lines;
    },
  });
})();
