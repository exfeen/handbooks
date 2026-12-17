// CORS: set up a cross-origin request and the API's response headers, then watch the preflight and the browser decide.
(() => {
  const { svg, esc } = APT;
  const ORIGIN = "https://app.example.com";

  function decide(v) {
    const creds = v.creds === "include";
    const extra = [];   // request headers that are not on the safe list
    if (v.type === "json") extra.push("content-type");
    if (v.auth === "yes") extra.push("authorization");
    const simpleMethod = v.method === "GET" || v.method === "POST";
    const preflight = !simpleMethod || extra.length > 0;
    const why = [];
    if (!simpleMethod) why.push(`${v.method} is not GET, HEAD or POST`);
    if (v.type === "json") why.push("Content-Type: application/json is not one of the three simple types");
    if (v.auth === "yes") why.push("Authorization is not a safelisted header");

    // the check every response must pass: the origin, then credentials
    const originCheck = () => {
      if (v.acao === "unset") return "the response has no Access-Control-Allow-Origin header";
      if (v.acao === "other") return "Access-Control-Allow-Origin names https://other.example.com, not your origin";
      if (v.acao === "*" && creds) return "Access-Control-Allow-Origin is *, which is not allowed when credentials are included";
      if (creds && v.acac !== "true") return "credentials were included, so the response must also say Access-Control-Allow-Credentials: true";
      return "";
    };
    let fail = "", stage = "";
    if (preflight) {
      fail = originCheck();
      if (!fail && !simpleMethod) {
        const list = v.acam === "unset" ? [] : v.acam.split(",");
        if (v.acam === "*" && creds) fail = `Access-Control-Allow-Methods: * is read as a method literally called * when credentials are included, so ${v.method} is not allowed`;
        else if (v.acam !== "*" && !list.includes(v.method)) fail = v.acam === "unset" ? `the preflight answer has no Access-Control-Allow-Methods, so ${v.method} is not allowed` : `Access-Control-Allow-Methods does not list ${v.method}`;
      }
      if (!fail) {
        const allowed = v.acah === "unset" ? [] : v.acah.toLowerCase().split(",");
        const missing = extra.filter((h) => !(allowed.includes(h) || (v.acah === "*" && !creds && h !== "authorization")));
        if (missing.length) fail = `Access-Control-Allow-Headers does not allow ${missing.join(" and ")}` + (v.acah === "*" && missing.includes("authorization") ? " (the * never covers Authorization)" : v.acah === "*" ? " (with credentials, * means nothing)" : "");
      }
      if (fail) stage = "preflight";
    }
    if (!fail) { fail = originCheck(); if (fail) stage = "response"; }
    return { creds, extra, preflight, why, fail, stage, sent: !(stage === "preflight") };
  }

  APT.sim("s02-check", {
    title: "a request from app.example.com to api.example.com",
    controls: {
      method: { label: "method", pick: ["GET", "POST", "PUT", "DELETE"], v: "PUT" },
      type: { label: "body", pick: ["none", "form", "json"], v: "json" },
      auth: { label: "Authorization header", pick: ["no", "yes"], v: "no" },
      creds: { label: "credentials", pick: ["omit", "include"], v: "omit" },
      acao: { label: "Allow-Origin", pick: ["unset", "*", "exact", "other"], v: "exact" },
      acam: { label: "Allow-Methods", pick: ["unset", "GET,POST,PUT", "*"], v: "GET,POST,PUT" },
      acah: { label: "Allow-Headers", pick: ["unset", "Content-Type", "Content-Type,Authorization", "*"], v: "unset" },
      acac: { label: "Allow-Credentials", pick: ["unset", "true"], v: "unset" },
    },
    height: 7,
    draw(v, t, W) {
      const r = decide(v), xb = W < 420 ? 36 : 70, xs = W - xb;
      let s = svg.text(xb, 20, "browser", "t-blue t-small", "middle") + svg.text(xs, 20, "API", "t-blue t-small", "middle");
      s += svg.dashed(xb, 28, xb, 220, "s-grey") + svg.dashed(xs, 28, xs, 220, "s-grey");
      const label = (y, text, cls) => {
        const w = text.length * 6.6 + 8, mid = (xb + xs) / 2;
        return `<rect class="f-paper" x="${(mid - w / 2).toFixed(1)}" y="${y - 13}" width="${w.toFixed(1)}" height="16"/>` + svg.text(mid, y, text, cls, "middle");
      };
      const msg = (y, text, reply, cls) => (reply ? `<g class="dash">${svg.arrow(xs, y + 8, xb, y + 8, cls)}</g>` : svg.arrow(xb, y + 8, xs, y + 8, cls)) + label(y, text, cls.replace("s-", "t-") + " t-small");
      const note = (y, text, ok) => svg.rect(4, y - 16, W - 8, 24, ok ? "s-green" : "s-red", ok ? "f-green" : "f-red") + svg.text(W / 2, y + 1, text, ok ? "t-green t-small" : "t-red t-small", "middle");
      if (r.preflight) {
        s += msg(48, "OPTIONS (preflight)", false, "s-blue");
        s += msg(80, "204 No Content", true, "s-green");
        s += note(118, r.stage === "preflight" ? "preflight failed" : "preflight passed", r.stage !== "preflight");
      } else s += label(84, "simple request: no preflight", "t-grey t-small");
      if (r.sent) {
        s += msg(144, `${v.method} /items`, false, "s-blue");
        s += msg(176, "200 + data", true, "s-green");
        s += note(214, r.fail ? "JS gets a TypeError" : "JS reads the response", !r.fail);
      } else {
        s += label(160, `${v.method} never sent`, "t-red t-small");
        s += note(214, "JS gets a TypeError", false);
      }
      return s;
    },
    work(v) {
      const r = decide(v), lines = [];
      lines.push(r.preflight ? `<b>Preflight needed</b>: ${esc(r.why.join("; "))}. The browser first sends OPTIONS with Origin: ${ORIGIN}, Access-Control-Request-Method: ${v.method}${r.extra.length ? ", Access-Control-Request-Headers: " + r.extra.join(",") : ""}.` :
        `<b>Simple request</b>: ${v.method}${v.type === "none" ? "" : " with a form body"} and only safelisted headers, so it goes straight out with Origin: ${ORIGIN}.`);
      if (r.creds) lines.push("credentials: include, so cookies for api.example.com go with the real request (never with the preflight).");
      if (!r.fail) lines.push("<b>Allowed</b>: every check passed, so the browser gives the response to your JavaScript.");
      else if (r.stage === "preflight") lines.push(`<b>Blocked at the preflight</b>: ${esc(r.fail)}. The real request is never sent, so nothing changes on the server.`);
      else lines.push(`<b>Blocked at the response</b>: ${esc(r.fail)}. Note the request <b>was</b> sent and the server ran it; the browser only hid the answer from your script.`);
      return lines;
    },
  });
})();
