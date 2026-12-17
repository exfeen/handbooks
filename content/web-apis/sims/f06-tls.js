// TLS: the checks a browser makes on a certificate chain, and why ECDHE keeps old recorded traffic safe after a key leaks.
(() => {
  const { svg } = APT;

  // which of the browser's checks pass, for the host visited and what was broken
  function verdict(v) {
    const b = v.break;
    const names = b === "other-name" ? ["shop.other.net"] : ["example.com", "*.example.com"];
    const match = (n) => n === v.visit || (n.startsWith("*.") && v.visit.endsWith(n.slice(1)) && !v.visit.slice(0, -n.length + 1).includes("."));
    const checks = [
      ["chain", !["unknown-ca", "self-signed", "no-intermediate"].includes(b)],
      ["name", names.some(match)],
      ["dates", b !== "expired"],
      ["revoked", b !== "revoked"],
    ];
    return { names, checks, ok: checks.every((c) => c[1]) };
  }
  const ERR = {
    chain: "NET::ERR_CERT_AUTHORITY_INVALID",
    name: "NET::ERR_CERT_COMMON_NAME_INVALID",
    dates: "NET::ERR_CERT_DATE_INVALID",
    revoked: "NET::ERR_CERT_REVOKED",
  };

  APT.sim("f06-chain", {
    title: "the browser checks a certificate chain",
    controls: {
      visit: { label: "you visit", pick: ["www.example.com", "example.com", "a.b.example.com"], v: "www.example.com" },
      break: { label: "break", pick: ["nothing", "expired", "other-name", "unknown-ca", "self-signed", "no-intermediate", "revoked"], v: "nothing" },
    },
    height: 7,
    draw(v, t, W) {
      const { names, checks, ok } = verdict(v), b = v.break, L = 4, w = W - 8, narrow = W < 420;
      const pass = Object.fromEntries(checks);
      const leafBad = !pass.name || !pass.dates || !pass.revoked || b === "self-signed";
      let s = svg.rect(L, 4, w, 48, leafBad ? "s-red" : "s-ink", leafBad ? "f-red" : "f-paper");
      s += svg.text(L + 8, 22, (narrow ? "" : "leaf: ") + names.join(", "), "t-small");
      const dates = b === "expired" ? "valid 1 Jul to 29 Sep 2026" : "valid 1 Oct to 30 Dec 2026";
      s += svg.text(L + 8, 42, b === "revoked" ? "revoked by its CA" : dates, b === "expired" || b === "revoked" ? "t-red t-small" : "t-grey t-small");
      s += svg.text(W - 12, 22, leafBad ? "✗" : "✓", leafBad ? "t-red" : "t-green", "end");
      const link = (y, txt, bad) => svg.arrow(30, y + 22, 30, y, bad ? "s-red" : "s-ink") + svg.text(42, y + 16, txt, bad ? "t-red t-small" : "t-grey t-small");
      if (b === "self-signed") {
        s += link(56, narrow ? "signed by: itself" : "signed by: itself, no CA vouches for it", true);
        s += svg.rect(L, 84, w, 24, "s-grey") + svg.text(L + 8, 101, "no intermediate", "t-grey t-small");
        s += svg.rect(L, 140, w, 24, "s-grey") + svg.text(L + 8, 157, "no root", "t-grey t-small");
      } else {
        s += link(56, "signed by", false);
        const gone = b === "no-intermediate";
        s += gone ? `<g class="dash">${svg.rect(L, 84, w, 24, "s-red")}</g>` : svg.rect(L, 84, w, 24, "s-ink", "f-paper");
        s += svg.text(L + 8, 101, gone ? "R11: not sent by the server" : "intermediate: R11", gone ? "t-red t-small" : "t-small");
        s += link(112, "signed by", gone);
        const unknown = b === "unknown-ca";
        s += svg.rect(L, 140, w, 24, unknown ? "s-red" : "s-green", unknown ? "f-red" : "f-green");
        s += svg.text(L + 8, 157, unknown ? (narrow ? "Acme Root: not trusted" : "root: Acme Internal Root, not in the trust store") : (narrow ? "ISRG Root X1: trusted" : "root: ISRG Root X1, in the trust store"), unknown ? "t-red t-small" : "t-green t-small");
      }
      if (ok) s += svg.text(L, 196, narrow ? "padlock: secure" : "padlock: the connection is secure", "t-green");
      else if (b === "no-intermediate" && pass.name && pass.dates) {
        s += svg.text(L, 190, narrow ? "Chrome: may fetch R11 and work" : "Chrome, Safari: may fetch R11 themselves and work", "t-orange t-small");
        s += svg.text(L, 214, narrow ? "curl, Node, apps: fail" : "curl, Node, Java, many apps: unable to get issuer", "t-red t-small");
      } else s += svg.text(L, 196, ERR[checks.find((c) => !c[1])[0]], narrow ? "t-red t-small" : "t-red");
      return s;
    },
    work(v) {
      const { names, checks, ok } = verdict(v), pass = Object.fromEntries(checks), mark = (x) => (x ? "✓" : "✗");
      const lines = [
        `${mark(pass.chain)} <b>chain</b>: ${pass.chain ? "each signature checks out up to a root in the browser's trust store" : v.break === "self-signed" ? "the certificate signed itself, so nobody the browser trusts vouches for it" : v.break === "unknown-ca" ? "the chain ends at a root the browser has never heard of" : "the server sent only its own certificate, so the chain to the root has a gap"}.`,
        `${mark(pass.name)} <b>name</b>: ${v.visit} ${pass.name ? "matches" : "does not match"} ${names.join(" or ")}${!pass.name && v.visit === "a.b.example.com" ? " (a * stands for exactly one label)" : ""}.`,
        `${mark(pass.dates)} <b>dates</b>: today, 17 Dec 2026, ${pass.dates ? "is" : "is not"} inside the validity period.`,
        `${mark(pass.revoked)} <b>revocation</b>: ${pass.revoked ? "not on the CA's list of revoked certificates" : "the CA revoked it, for example after its key leaked"}.`,
      ];
      lines.push(ok ? "Every check passes, so the browser goes on with the handshake." : "One failed check is enough: the browser stops and shows a full-page warning instead of the site.");
      return lines;
    },
  });

  // ---------- forward secrecy: recorded sessions, then the server's key leaks
  APT.sim("f06-secrecy", {
    title: "an attacker records sessions, then steals the server's key",
    controls: {
      kx: { label: "key exchange", pick: ["RSA", "ECDHE"], v: "RSA" },
      sessions: { label: "recorded sessions", min: 1, max: 8, step: 1, v: 5 },
      leak: { label: "the private key leaks later", pick: ["no", "yes"], v: "yes" },
    },
    height: 3,
    draw(v, t, W) {
      const n = v.sessions, cw = Math.min(80, (W - 8) / n), open = v.leak === "yes" && v.kx === "RSA";
      let s = svg.text(4, 18, W < 420 ? "saved months ago" : "traffic the attacker saved, months ago", "t-grey t-small");
      for (let i = 0; i < n; i++) {
        const x = 4 + i * cw;
        s += svg.rect(x + 2, 30, cw - 4, 26, open ? "s-red" : "s-green", open ? "f-red" : "f-green");
        s += svg.text(x + cw / 2, 48, open ? "read" : "safe", open ? "t-red t-small" : "t-green t-small", "middle");
      }
      s += svg.text(4, 84, v.leak === "yes" ? (open ? "with the key, every session opens" : "the key opens none of them") : "the key has not leaked", open ? "t-red t-small" : "t-small");
      return s;
    },
    work(v) {
      const lines = [];
      if (v.kx === "RSA") lines.push("<b>RSA key exchange</b> (allowed up to TLS 1.2): the browser picks the session key and sends it encrypted with the server's long-term public key. Whoever has the private key can unwrap every session key ever sent.");
      else lines.push("<b>ECDHE</b>: both sides make a fresh, throwaway key pair for each session and derive the session key from them. The long-term key only <b>signs</b> the exchange; it never protects the session key, and the throwaway keys are deleted.");
      if (v.leak === "no") lines.push("Nothing has leaked yet. The difference only shows the day the server's private key does.");
      else if (v.kx === "RSA") lines.push(`All <b>${v.sessions}</b> recorded sessions can now be decrypted: passwords, cookies, everything. "Record now, decrypt later" works.`);
      else lines.push(`All <b>${v.sessions}</b> recorded sessions stay unreadable: this is <b>forward secrecy</b>. The stolen key lets the attacker pretend to be the server in future, until the certificate is revoked, but not read the past.`);
      lines.push("TLS 1.3 removed RSA key exchange entirely: every TLS 1.3 connection has forward secrecy.");
      return lines;
    },
  });
})();
