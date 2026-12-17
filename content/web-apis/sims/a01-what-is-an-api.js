// What an API is: a pretend weather API where the request decides the response, and a JSON checker.
(() => {
  const { esc } = APT;
  const C = { green: "var(--green)", red: "var(--accent)", grey: "var(--ink-3)", blue: "var(--topic)" };
  const sp = (n) => "&nbsp;".repeat(n);
  // one line of code on a ruled line; long lines wrap by themselves
  const code = (s, colour, indent = 0) => `<p>${sp(indent)}<code${colour ? ` style="color:${colour}"` : ""}>${esc(s)}</code></p>`;
  const note = (s, colour = C.grey) => `<p style="color:${colour}">${s}</p>`;

  // ---------- a pretend weather API
  const CITIES = {
    Oslo: { c: 4, wind: 5.2, sky: "cloudy" },
    Pune: { c: 31, wind: 3.1, sky: "sunny" },
    Lima: { c: 19, wind: 4, sky: "fog" },
  };
  function weather(v) {
    const query = `city=${v.city}&units=${v.units}`;
    if (v.key === "missing" || v.key === "wrong") {
      return { status: "401 Unauthorized", ok: false, query, body: [["error", v.key === "missing" ? "an API key is required" : "this API key is not valid"]] };
    }
    const w = CITIES[v.city];
    if (!w) return { status: "404 Not Found", ok: false, query, body: [["error", `no city called ${v.city}`]] };
    const metric = v.units === "metric";
    return {
      status: "200 OK", ok: true, query,
      body: [["city", v.city], ["temp", metric ? w.c : Math.round(w.c * 9 / 5 + 32)], ["unit", metric ? "C" : "F"],
        ["wind", metric ? w.wind : Math.round(w.wind * 22.37) / 10], ["windUnit", metric ? "m/s" : "mph"], ["sky", w.sky]],
    };
  }
  const jsonValue = (x) => (typeof x === "number" ? String(x) : JSON.stringify(x));

  APT.sim("a01-weather", {
    title: "change the request, watch the response change",
    html: true,
    controls: {
      city: { label: "city", pick: ["Oslo", "Pune", "Lima", "Atlantis"], v: "Oslo" },
      units: { label: "units", pick: ["metric", "imperial"], v: "metric" },
      key: { label: "API key", pick: ["valid", "missing", "wrong"], v: "valid" },
    },
    draw(v, t, W) {
      const r = weather(v);
      let out = note("the request your app sends", C.blue);
      // on a phone, put each part of the query string on its own line
      if (W < 440) out += code("GET /v1/weather") + code(`?city=${v.city}`, "", 4) + code(`&units=${v.units}`, "", 4);
      else out += code(`GET /v1/weather?${r.query}`);
      out += code("Host: api.weather.example");
      out += v.key === "missing" ? note("(no key header sent)") : code(`X-Api-Key: ${v.key === "valid" ? "k_demo_7f3a" : "k_oops"}`);
      out += note("the response the server sends back", C.blue);
      out += code(`HTTP/1.1 ${r.status}`, r.ok ? C.green : C.red);
      out += code(`Content-Type: application/json`);
      out += code("{");
      r.body.forEach(([k, x], i) => { out += code(`"${k}": ${jsonValue(x)}${i < r.body.length - 1 ? "," : ""}`, "", 4); });
      out += code("}");
      return out;
    },
    work(v) {
      const r = weather(v);
      if (v.key !== "valid") return [`The server checks <b>who is asking</b> before anything else. With the key ${v.key}, it refuses with <b>401</b> and never looks at the city.`, "The request was fine in shape; it just lacked proof of who sent it."];
      if (!r.ok) return [`The key is good, but the city is not in the server's data, so it answers <b>404 Not Found</b> with a small JSON error body.`, "Same endpoint, same shape of request: only the data you asked for is missing."];
      return [`<b>200 OK</b>: the city and units you put in the query string came back as data. Change <b>units</b> and only the numbers and unit names change.`,
        "The app never sees the server's code or database: only this agreed request and this agreed response. That agreement is the API."];
    },
  });

  // ---------- is this valid JSON?
  const MISTAKES = {
    none: { lines: ['{', '"id": 42,', '"name": "Asha",', '"active": true,', '"tags": ["admin", "beta"],', '"address": { "city": "Pune" }', '}'], bad: -1 },
    comma: { lines: ['{', '"id": 42,', '"name": "Asha",', '"active": true,', '}'], bad: 3, why: "JSON allows no comma after the last item in an object or array. JavaScript does; JSON does not." },
    quotes: { lines: ['{', '"id": 42,', "'name': 'Asha'", '}'], bad: 2, why: "Strings and keys in JSON must use double quotes. Single quotes are a JavaScript habit." },
    key: { lines: ['{', 'id: 42,', '"name": "Asha"', '}'], bad: 1, why: "Every key must be a string in double quotes. A bare key is fine in a JavaScript object, not in JSON." },
    comment: { lines: ['{', '"id": 42, // the user', '"name": "Asha"', '}'], bad: 1, why: "JSON has no comments at all. Put notes in the docs, or in a field like \"_note\" if you must." },
    date: { lines: ['{', '"id": 42,', '"joined": 2026-03-01', '}'], bad: 2, why: "JSON has no date type. Send dates as strings in ISO 8601 form: \"2026-03-01T09:30:00Z\"." },
  };
  const TYPE = (x) => (Array.isArray(x) ? "array" : typeof x === "object" ? "object" : typeof x);

  APT.sim("a01-json", {
    title: "break the JSON and see what a parser says",
    html: true,
    controls: { mistake: { label: "mistake", pick: Object.keys(MISTAKES), v: "none" } },
    draw(v) {
      const m = MISTAKES[v.mistake] || MISTAKES.none;
      return m.lines.map((l, i) => code(l, i === m.bad ? C.red : "", i && i < m.lines.length - 1 ? 4 : 0)).join("");
    },
    work(v) {
      const m = MISTAKES[v.mistake] || MISTAKES.none;
      let parsed, ok = true;
      try { parsed = JSON.parse(m.lines.join("\n")); } catch (e) { ok = false; }
      if (ok) {
        const types = Object.entries(parsed).map(([k, x]) => `${esc(k)} is ${TYPE(x) === "object" ? "an object" : TYPE(x) === "array" ? "an array" : "a " + TYPE(x)}`).join(", ");
        return [`<b>Valid JSON.</b> JSON.parse turns it into a JavaScript object: ${types}.`, "JSON has only six kinds of value: string, number, boolean, array, object and the empty value. Pick a mistake to break it."];
      }
      return [`<b>JSON.parse throws a SyntaxError</b> on the red line, and the whole document is rejected, not just that line.`, esc(m.why)];
    },
  });
})();
