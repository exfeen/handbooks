// Basic auth and API keys: the Basic header is only base64, and what decides the damage when an API key leaks.
(() => {
  const { svg, esc } = APT;

  // base64 of plain ASCII text, as btoa() would give it
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function b64(text) {
    const bytes = [...text].map((c) => c.charCodeAt(0) & 255);
    let out = "";
    for (let i = 0; i < bytes.length; i += 3) {
      const [a, b, c] = [bytes[i], bytes[i + 1], bytes[i + 2]], n = (a << 16) | ((b || 0) << 8) | (c || 0);
      out += ABC[(n >> 18) & 63] + ABC[(n >> 12) & 63] + (b === undefined ? "=" : ABC[(n >> 6) & 63]) + (c === undefined ? "=" : ABC[n & 63]);
    }
    return out;
  }

  APT.sim("u02-basic", {
    title: "build a Basic auth header, then read it back",
    html: true,
    controls: {
      user: { label: "user", pick: ["alice", "bob"], v: "alice" },
      pass: { label: "password", pick: ["hunter2", "s3cret!", "open:sesame"], v: "hunter2" },
      wire: { label: "sent over", pick: ["HTTPS", "HTTP"], v: "HTTPS" },
    },
    draw(v) {
      const pair = `${v.user}:${v.pass}`, enc = b64(pair), grey = 'style="color:var(--ink-3)"';
      const safe = v.wire === "HTTPS";
      return `<p><span ${grey}>1. join:</span> <code>${esc(pair)}</code></p>` +
        `<p><span ${grey}>2. base64:</span> <code>${esc(enc)}</code></p>` +
        `<p><span ${grey}>3. header:</span> <code>Authorization: Basic ${esc(enc)}</code></p>` +
        `<p style="color:${safe ? "var(--green)" : "var(--accent)"}">${safe ? "on the Wi-Fi: encrypted bytes, unreadable" : "on the Wi-Fi: the header in plain text"}</p>` +
        `<p><span ${grey}>decode:</span> <code>${esc(enc)}</code> → <code>${esc(pair)}</code></p>`;
    },
    work(v) {
      const pair = `${v.user}:${v.pass}`;
      const lines = [`Base64 is a way to write bytes as letters, not a lock: there is no key, so anyone who sees <code>${esc(b64(pair))}</code> gets <code>${esc(pair)}</code> back in one step.`];
      lines.push(v.wire === "HTTPS" ? "Over HTTPS the whole request, header included, is encrypted on the way. It is still in plain sight in the server's own logs if they record headers." : "Over plain HTTP anyone on the same network, or any proxy on the way, reads the password. Basic auth is only acceptable over HTTPS.");
      if (v.pass.includes(":")) lines.push("The server splits at the <b>first</b> colon, so a colon in the password is fine, but a user name can never contain one.");
      return lines;
    },
  });

  // ---------- an API key leaks: what limits the damage
  APT.sim("u02-leak", {
    title: "an API key leaks: what decides the damage?",
    controls: {
      leak: { label: "leaked through", pick: ["git", "database"], v: "git" },
      store: { label: "server stores", pick: ["plain", "hash"], v: "hash" },
      prefix: { label: "key has a prefix", pick: ["sk_live_", "none"], v: "sk_live_" },
      scope: { label: "key's scope", pick: ["full", "read only"], v: "full" },
    },
    height: 6,
    outcome(v) {
      if (v.leak === "database") {
        return v.store === "hash"
          ? { keys: "0 usable", width: 0, window: "nothing to use", ok: true }
          : { keys: "all 12,000", width: 0.92, window: "until every key is rotated", ok: false };
      }
      return v.prefix === "none"
        ? { keys: "1", width: 0.8, window: "days (until someone notices)", ok: false }
        : { keys: "1", width: 0.06, window: "minutes (secret scanning)", ok: false };
    },
    draw(v, t, W) {
      const o = this.outcome(v), L = 10, R = W - 10, key = (v.prefix === "none" ? "" : v.prefix) + "Rk3v9QpXa2LmT8zW";
      let s = svg.text(L, 20, key.length * 8 > R - L ? key.slice(0, Math.floor((R - L) / 8) - 1) + "…" : key, "t-blue");
      // the timeline: leaked, then (maybe) found and revoked
      const y = 70, x0 = L + 10, x1 = x0 + o.width * (R - L - 20);
      s += svg.line(L, y, R, y, "s-grey") + svg.dot(x0, y, 5, "f-ink") + svg.text(x0, y - 14, "leaked", "t-ink t-small", "start");
      if (o.width > 0) {
        s += svg.rect(x0, y - 8, x1 - x0, 16, "s-red", "f-red");
        s += svg.dot(x1, y, 5, "f-ink") + svg.text(x1, y + 26, "revoked", "t-ink t-small", o.width > 0.5 ? "end" : "start");
      }
      s += svg.text(L, 118, `open for: ${o.window}`, o.ok ? "t-green t-small" : "t-red t-small");
      s += svg.text(L, 146, `keys an attacker can use: ${o.keys}`, o.ok ? "t-green t-small" : "t-red t-small");
      const can = o.ok ? [] : v.scope === "full" ? ["read", "write", "delete"] : ["read"];
      s += svg.text(L, 174, "they can:", "t-grey t-small");
      ["read", "write", "delete"].forEach((a, i) => {
        const x = L + 74 + i * Math.min(80, (R - L - 74) / 3), yes = can.includes(a);
        s += svg.text(x, 174, (yes ? "✓ " : "✗ ") + a, yes ? "t-red t-small" : "t-green t-small");
      });
      return s;
    },
    work(v) {
      const o = this.outcome(v), lines = [];
      if (v.leak === "database") {
        lines.push(v.store === "hash"
          ? "A copy of the database holds only SHA-256 hashes. A long random key cannot be guessed back from its hash, so the dump gives the attacker nothing to call the API with."
          : "A copy of the database holds the keys themselves: every customer's key works for the attacker until each one is rotated. Store only a hash, like a password.");
      } else {
        lines.push(v.store === "hash" ? "Hashing on the server does not help here: the raw key leaked from the code, not from the database." : "The raw key leaked from the code, so how the server stores keys does not matter for this leak.");
        lines.push(v.prefix === "none" ? "With no recognisable prefix, scanners cannot tell the key from any other random string, so it sits in public until a person spots it." : "The <code>sk_live_</code> prefix lets GitHub secret scanning (and its push protection) spot the key, and many providers revoke it within minutes.");
      }
      if (!o.ok) lines.push(v.scope === "full" ? "A full-access key lets the attacker change and delete data, not just read it. Give each key the least scope its job needs." : "A read-only key limits the damage to reading. Least privilege turned a disaster into a bad day.");
      return lines;
    },
  });
})();
