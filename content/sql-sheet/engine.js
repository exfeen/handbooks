// MySQL on top of SQLite, for the "Run SQL" editor.
//
// Browsers can run SQLite (sql.js) but not MySQL, and this book teaches MySQL.
// translate() rewrites the MySQL-only parts of a script into SQLite's SQL, and
// FUNCTIONS holds MySQL's own functions, written in JavaScript.
//
// The same file runs in the page's worker and in .github/scripts/build_sql_sheet.mjs,
// which checks every answer in the book with it. It leaves one global, SqlEngine.
var SqlEngine = (() => {
  const UNITS = new Set("MICROSECOND SECOND MINUTE HOUR DAY WEEK MONTH QUARTER YEAR".split(" "));
  const NO_OPERAND = new Set(("SELECT DISTINCT WHERE AND OR NOT ON HAVING BY WHEN THEN ELSE CASE IN LIKE BETWEEN IS AS SET VALUES LIMIT OFFSET FROM " +
    "RETURNING UNION ALL INTERVAL WITH USING JOIN").split(" "));

  // ---------- words, strings and signs
  const TOKEN = /(\s+)|(--[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|('(?:''|\\[\s\S]|[^'\\])*')|("(?:""|\\[\s\S]|[^"\\])*")|(`[^`]*`)|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_\u0080-\uffff][\w$\u0080-\uffff]*)|(<=>|<>|!=|>=|<=|:=|&&|\|\||[\s\S])/g;
  const KINDS = [null, "space", "note", "str", "dq", "id", "num", "word", "sign"];
  function tokens(sql) {
    const out = [];
    TOKEN.lastIndex = 0;
    for (let m; (m = TOKEN.exec(sql)); ) {
      const k = KINDS[m.findIndex((x, i) => i && x !== undefined)];
      out.push({ k, s: m[0], up: k === "word" ? m[0].toUpperCase() : m[0] });
    }
    return out;
  }
  const real = (t) => t && t.k !== "space" && t.k !== "note";
  const after = (ts, i) => { do i++; while (i < ts.length && !real(ts[i])); return i; };
  const before = (ts, i) => { do i--; while (i >= 0 && !real(ts[i])); return i; };
  const make = (s, k = "word") => ({ k, s, up: s.toUpperCase() });
  const text = (ts) => ts.map((t) => t.s).join("");
  const unescape = (s) => s.replace(/\\([\s\S])/g, (_, c) => ({ n: "\n", t: "\t", r: "\r", 0: "\0", "%": "\\%", _: "\\_" })[c] ?? c);
  const quote = (s) => "'" + s.replace(/'/g, "''") + "'";

  /** Index of the bracket that closes the one at i. */
  function closing(ts, i) {
    for (let deep = 0; i < ts.length; i++) {
      if (ts[i].s === "(") deep++;
      else if (ts[i].s === ")" && !--deep) return i;
    }
    return ts.length;
  }
  /** Where the value that ends at i begins: a name, a number, a call or a bracket. */
  function valueStart(ts, i) {
    if (ts[i].s === ")") {
      for (let deep = 0; i >= 0; i--) {
        if (ts[i].s === ")") deep++;
        else if (ts[i].s === "(" && !--deep) break;
      }
      const p = before(ts, i);
      if (p >= 0 && ts[p].up === "OVER") return valueStart(ts, before(ts, p));   // LAG(d) OVER (...)
      if (p >= 0 && ts[p].k === "word" && !NO_OPERAND.has(ts[p].up)) i = p;
    }
    for (let p = before(ts, i); p >= 0 && ts[p].s === "."; p = before(ts, i)) i = before(ts, p);
    return i;
  }
  /** Split the tokens between two brackets at their top-level commas. */
  function parts(ts) {
    const out = [[]];
    let deep = 0;
    for (const t of ts) {
      if (t.s === "(") deep++;
      if (t.s === ")") deep--;
      if (t.s === "," && !deep) out.push([]); else out[out.length - 1].push(t);
    }
    return out;
  }

  function plainStrings(ts) {
    return ts.map((t, i) => {
      if (t.k === "note") return t.s[0] === "#" ? { ...t, s: "--" + t.s.slice(1) } : t;
      if (t.k === "str") return { ...t, s: quote(unescape(t.s.slice(1, -1).replace(/''/g, "'"))) };
      if (t.k !== "dq") return t;
      // "text" is a string in MySQL; after AS, or next to a dot, it is a name.
      const p = ts[before(ts, i)], n = ts[after(ts, i)];
      if ((p && (p.up === "AS" || p.s === ".")) || (n && n.s === ".")) return { ...t, k: "id" };
      return { k: "str", s: quote(unescape(t.s.slice(1, -1).replace(/""/g, '"'))), up: "" };
    });
  }

  const literals = (ts) => ts.filter((t, i) => !(t.k === "word" && (t.up === "DATE" || t.up === "TIMESTAMP") && ts[after(ts, i)]?.k === "str"));   // DATE '2024-01-01'

  // In a UNION, SELECT e.id ... ORDER BY id: SQLite wants the plain name spelled out.
  function nameColumns(ts) {
    const out = [];
    for (let i = 0; i < ts.length; i++) {
      out.push(ts[i]);
      if (ts[i].up !== "SELECT") continue;
      let end = i + 1, deep = 0;
      for (; end < ts.length; end++) {
        if (ts[end].s === "(") deep++;
        if (ts[end].s === ")" && --deep < 0) break;
        if (!deep && ts[end].up === "FROM") break;
      }
      parts(ts.slice(i + 1, end)).forEach((item, n) => {
        const w = item.filter((t) => real(t) && t.up !== "DISTINCT");
        if (n) out.push(make(",", "sign"));
        out.push(...item);
        if (w.length === 3 && w[1].s === "." && w[2].s !== "*") out.push(make(` AS ${w[2].s} `));
      });
      i = end - 1;
    }
    return out;
  }

  // d + INTERVAL 1 DAY  and  DATE_ADD(d, INTERVAL 1 DAY)  become  date_add(d, 1, 'DAY')
  function intervals(ts) {
    for (let i = ts.length - 1; i >= 0; i--) {
      if (ts[i].up !== "INTERVAL" || ts[i].k !== "word") continue;
      let from = after(ts, i), end = from, deep = 0, unit = null;
      for (; end < ts.length; end++) {
        if (ts[end].s === "(") deep++;
        if (ts[end].s === ")" && --deep < 0) break;
        if (!deep && ts[end].k === "word" && UNITS.has(ts[end].up)) { unit = ts[end].up; break; }
      }
      let amount = ts.slice(from, end);
      if (!unit) {                                   // INTERVAL '1 day'
        const m = ts[from] && ts[from].k === "str" && /^'\s*(-?\d+)\s+([a-z]+?)s?\s*'$/i.exec(ts[from].s);
        if (!m || !UNITS.has(m[2].toUpperCase())) continue;
        amount = [make(m[1], "num")]; unit = m[2].toUpperCase(); end = from;
      }
      const n = ts[after(ts, end)];
      if (n && (n.up === "PRECEDING" || n.up === "FOLLOWING")) throw unsupported("RANGE with INTERVAL", "Use ROWS BETWEEN 6 PRECEDING AND CURRENT ROW on one row per day instead.");
      const tail = [...amount, make(",", "sign"), make(quote(unit), "str")];
      const p = before(ts, i);
      if (p >= 0 && (ts[p].s === "+" || ts[p].s === "-")) {
        const last = before(ts, p), start = valueStart(ts, last);
        const left = ts.slice(start, last + 1);
        ts.splice(start, end - start + 1, make(ts[p].s === "+" ? "date_add" : "date_sub"), make("(", "sign"), ...left, make(",", "sign"), ...tail, make(")", "sign"));
        i = start + 1 + left.length;                  // what is on the left may hold another one
      } else ts.splice(i, end - i + 1, ...tail);
    }
    return ts;
  }

  const CASTS = { SIGNED: "INTEGER", UNSIGNED: "INTEGER", INT: "INTEGER", INTEGER: "INTEGER", DECIMAL: "REAL", FLOAT: "REAL", DOUBLE: "REAL", CHAR: "TEXT", VARCHAR: "TEXT", NCHAR: "TEXT" };
  const CALLS = { IF: "iif", LEFT: "left_", RIGHT: "right_", ISNULL: "isnull_", REPLACE: "replace" };

  function calls(ts) {
    for (let i = ts.length - 1; i >= 0; i--) {
      const t = ts[i];
      if (t.k !== "word") continue;
      const open = after(ts, i), call = ts[open] && ts[open].s === "(";
      if (t.up === "DIV") { ts[i] = { k: "sign", s: "/", up: "DIV" }; continue; }
      if (t.up === "RLIKE") { ts[i] = make("REGEXP"); continue; }
      const p = ts[before(ts, i)];
      if (t.up === "MOD" && p && (p.k === "num" || p.s === ")" || p.k === "id" || (p.k === "word" && !NO_OPERAND.has(p.up)))) { ts[i] = make("%", "sign"); continue; }
      if (t.up === "ISNULL" && !call) { ts[i] = { k: "id", s: "`" + t.s + "`", up: "" }; continue; }
      if (!call) continue;
      const shut = closing(ts, open);
      if (CALLS[t.up]) ts[i] = make(CALLS[t.up]);
      else if (t.up === "TIMESTAMPDIFF" || t.up === "TIMESTAMPADD") {
        const u = after(ts, open);
        ts[u] = make(quote(ts[u].s.toUpperCase()), "str");
      } else if (t.up === "EXTRACT") {
        const u = after(ts, open), f = after(ts, u);
        if (ts[f] && ts[f].up === "FROM") { ts[i] = make("extract_"); ts[u] = make(quote(ts[u].up), "str"); ts[f] = make(",", "sign"); }
      } else if (t.up === "CAST") {
        let as = -1;
        for (let j = open + 1, deep = 0; j < shut; j++) {
          if (ts[j].s === "(") deep++; else if (ts[j].s === ")") deep--;
          else if (!deep && ts[j].up === "AS") as = j;
        }
        if (as < 0) continue;
        const type = ts[after(ts, as)].up;
        if (type === "DATE" || type === "DATETIME") { ts.splice(as, shut - as); ts[i] = make(type.toLowerCase()); }
        else if (CASTS[type]) ts.splice(as + 1, shut - as - 1, make(" " + CASTS[type]));
      } else if (t.up === "COUNT") {
        const d = after(ts, open);
        if (!ts[d] || ts[d].up !== "DISTINCT") continue;
        const list = parts(ts.slice(d + 1, shut));
        if (list.length < 2) continue;
        const joined = list.flatMap((x, n) => [...(n ? [make("||char(31)||", "sign")] : [make(" ", "space")]), make("(", "sign"), ...x, make(")", "sign")]);
        ts.splice(d + 1, shut - d - 1, ...joined);
      } else if (t.up === "GROUP_CONCAT") {
        const inside = ts.slice(open + 1, shut);
        let deep = 0, order = -1, sep = -1;
        inside.forEach((x, n) => {
          if (x.s === "(") deep++; else if (x.s === ")") deep--;
          else if (!deep && x.up === "ORDER") order = n;
          else if (!deep && x.up === "SEPARATOR") sep = n;
        });
        const by = sep >= 0 ? inside[after(inside, sep)].s : "','";
        const value = inside.slice(0, order >= 0 ? order : sep >= 0 ? sep : inside.length);
        const sort = order >= 0 ? inside.slice(order, sep >= 0 ? sep : inside.length) : [];
        const one = value.filter(real)[0];
        if (one && one.up === "DISTINCT") {
          const made = [make("group_concat"), make("(", "sign"), ...value, ...sort, make(")", "sign")];
          ts.splice(i, shut - i + 1, ...(by === "','" ? made : [make("replace"), make("(", "sign"), ...made, make(`,',',${by})`, "sign")]));
        } else {
          const list = parts(value);
          const whole = list.length > 1 ? [make("concat"), make("(", "sign"), ...value, make(")", "sign")] : value;
          ts.splice(i, shut - i + 1, make("group_concat"), make("(", "sign"), ...whole, make(`,${by} `, "sign"), ...sort, make(")", "sign"));
        }
      }
    }
    return ts;
  }

  const SIGNS = { "&&": " AND ", "<=>": " IS " };
  function signs(ts) {
    return ts.map((t) => {
      if (t.k !== "sign") return t;
      if (t.s === "/" && t.up !== "DIV") return { ...t, s: "*1.0/" };   // 5 / 2 is 2.5 in MySQL
      return SIGNS[t.s] ? { ...t, s: SIGNS[t.s] } : t;
    });
  }

  // Types SQLite doesn't know, and text that compares without looking at capitals, as in MySQL.
  function createTable(ts) {
    const open = ts.findIndex((t) => t.s === "(");
    if (open < 0) return ts;
    const shut = closing(ts, open);
    const lines = parts(ts.slice(open + 1, shut)).map((line) => {
      const w = line.filter(real);
      if (!w.length) return null;
      if (["KEY", "INDEX", "FULLTEXT"].includes(w[0].up)) return null;
      if (w[0].up === "UNIQUE" && w[1] && ["KEY", "INDEX"].includes(w[1].up)) {
        return [make("UNIQUE "), ...line.slice(line.findIndex((t) => t.s === "("))];
      }
      if (["PRIMARY", "FOREIGN", "CONSTRAINT", "CHECK", "UNIQUE"].includes(w[0].up)) return line;
      const auto = line.findIndex((t) => t.up === "AUTO_INCREMENT");
      const at = line.indexOf(w[1]);
      if (at < 0) return line;
      const bracket = after(line, at), end = line[bracket] && line[bracket].s === "(" ? closing(line, bracket) : at;
      if (auto >= 0) return [w[0], make(w.some((t) => t.up === "PRIMARY") ? " INTEGER PRIMARY KEY AUTOINCREMENT" : " INTEGER")];
      if (w[1].up === "ENUM" || w[1].up === "SET") line.splice(at, end - at + 1, make("TEXT COLLATE NOCASE"));
      else if (/CHAR|TEXT/.test(w[1].up)) line.splice(end + 1, 0, make(" COLLATE NOCASE"));
      return line.filter((t) => t.up !== "UNSIGNED");
    }).filter(Boolean);
    return [...ts.slice(0, open + 1), ...lines.flatMap((l, n) => (n ? [make(",", "sign"), ...l] : l)), make(")", "sign")];
  }

  function unsupported(what, instead) {
    return Object.assign(new Error(`${what} works in MySQL, but not in this browser runner.${instead ? " " + instead : ""}`), { plain: true });
  }

  // ---------- two mistakes that MySQL refuses and SQLite lets through
  const AGGREGATES = new Set("COUNT SUM AVG MIN MAX GROUP_CONCAT STRING_AGG STDDEV VARIANCE".split(" "));
  const CONSTANTS = new Set("NULL TRUE FALSE CURRENT_DATE CURRENT_TIME CURRENT_TIMESTAMP".split(" "));
  const nameOf = (t) => t.s.replace(/`/g, "").toLowerCase();
  const isName = (t) => t && (t.k === "id" || (t.k === "word" && !CONSTANTS.has(t.up)));
  const columnOf = (w) => (w.length === 1 && isName(w[0]) ? nameOf(w[0]) : w.length === 3 && w[1].s === "." && w[2].s !== "*" ? nameOf(w[2]) : null);
  const aggregates = (w) => w.some((t, i) => AGGREGATES.has(t.up) && w[i + 1]?.s === "(" && !w.slice(0, i).some((x) => x.up === "SELECT") && w[closing(w, i + 1) + 1]?.up !== "OVER");

  /** names() -> { columns, keys }: every column name of the database, and [table, column] where one column is the primary key. */
  function check(all, names) {
    const ts = all.filter(real);
    ts.forEach((t, i) => {
      if (t.up !== "SELECT" || t.k !== "word") return;
      const at = {};
      let end = i + 1;
      for (let deep = 0; end < ts.length; end++) {
        if (ts[end].s === "(") deep++;
        else if (ts[end].s === ")" && --deep < 0) break;
        else if (!deep && ts[end].k === "word") {
          if (ts[end].up === "UNION") break;
          if (["FROM", "WHERE", "GROUP", "HAVING", "ORDER", "LIMIT"].includes(ts[end].up)) at[ts[end].up] ??= end;
        }
      }
      const part = (word, skip) => (at[word] ? ts.slice(at[word] + skip, Math.min(end, ...Object.values(at).filter((x) => x > at[word]))) : []);
      const items = parts(ts.slice(i + 1, at.FROM ?? Math.min(end, ...Object.values(at)))).map((w) => {
        if (w[0]?.up === "DISTINCT") w = w.slice(1);
        const n = w.length, as = n > 2 && w[n - 2].up === "AS", bare = !as && n > 1 && isName(w[n - 1]) && (isName(w[n - 2]) || w[n - 2].s === ")") && w[n - 1].up !== "END";
        return { alias: as || bare ? nameOf(w[n - 1]) : null, body: as ? w.slice(0, -2) : bare ? w.slice(0, -1) : w };
      });
      const where = part("WHERE", 1);
      for (const { alias } of items) {
        if (!alias || names().columns.has(alias) || ts.filter((x, j) => x.up === "AS" && ts[j + 1] && nameOf(ts[j + 1]) === alias).length !== 1) continue;
        if (where.some((x, j) => isName(x) && nameOf(x) === alias && where[j - 1]?.s !== "." && !["(", "."].includes(where[j + 1]?.s))) {
          throw Object.assign(new Error(`${alias} is a name you give in SELECT, but WHERE runs before SELECT, so it does not exist yet. Repeat the calculation in WHERE, or put this query into a WITH table and filter that.`), { plain: true });
        }
      }
      if (!at.GROUP && !items.some((x) => aggregates(x.body))) return;
      const by = at.GROUP ? parts(part("GROUP", 2)) : [], grouped = new Set(by.map(columnOf));
      const here = new Set(ts.slice(i, end).filter(isName).map(nameOf));
      if (names().keys.some(([table, c]) => grouped.has(c) && here.has(table))) return;   // the key decides every other column of its row
      items.forEach(({ alias, body }, n) => {
        const c = columnOf(body);
        if (c && !grouped.has(c) && !grouped.has(alias) && !by.some((w) => w.length === 1 && w[0].s === String(n + 1))) {
          throw Object.assign(new Error(`${c} is in SELECT, but not in GROUP BY and not inside COUNT, SUM, MIN or another aggregate. A group can hold many values of it, so the database can't know which one to show.`), { plain: true });
        }
      });
    });
  }

  /** One statement in MySQL's SQL -> SQLite's. "" means there is nothing to do. */
  function one(ts) {
    const w = ts.filter(real), first = w[0] && w[0].up, second = w[1] && w[1].up;
    if (!first) return "";
    const has = (a, b) => w.some((t, i) => t.up === a && (!b || (w[i + 1] && w[i + 1].up === b)));
    if (has("WITH", "ROLLUP")) throw unsupported("WITH ROLLUP", "Add the total with a second SELECT and UNION ALL.");
    if (first === "DELIMITER" || first === "CALL" || (first === "CREATE" && (has("PROCEDURE") || has("FUNCTION") || has("TRIGGER") || has("EVENT")))) throw unsupported("Code stored in the database (procedures, functions, triggers)");
    if (w.some((t) => t.s === "@")) throw unsupported("A variable such as @x", "Use a WITH table or a window function instead.");
    if (first === "UPDATE" && has("JOIN")) throw unsupported("UPDATE with a JOIN", "Use a subquery in SET and WHERE instead.");
    if (first === "DELETE" && second !== "FROM") throw unsupported("DELETE from a join", "Use DELETE FROM ... WHERE id IN (SELECT ...) instead.");
    if (first === "USE" || first === "SET" || (first === "CREATE" && second === "DATABASE")) return "";
    if (first === "START") return "BEGIN";
    if (first === "TRUNCATE") return "DELETE FROM " + w[w.length - 1].s;
    if (first === "SHOW" && second === "TABLES") return "SELECT name AS 'table' FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid";
    if (first === "SHOW" || (first === "EXPLAIN" && second !== "QUERY")) {
      if (first === "EXPLAIN") return "EXPLAIN QUERY PLAN " + one(ts.slice(ts.indexOf(w[0]) + 1));
      throw unsupported("SHOW " + (w[1] ? w[1].s : ""));
    }
    if (first === "DESCRIBE" || (first === "DESC" && w.length === 2)) return `SELECT name AS 'column', replace(type, ' COLLATE NOCASE', '') AS 'type' FROM pragma_table_info(${quote(w[1].s.replace(/`/g, ""))})`;
    ts = literals(plainStrings(ts));
    if (has("UNION")) ts = nameColumns(ts);
    if (first === "INSERT") {
      const ignore = ts.findIndex((t) => t.up === "IGNORE");
      if (second === "IGNORE") ts[ignore] = make("OR IGNORE");
      const on = ts.findIndex((t, i) => t.up === "ON" && ts[after(ts, i)] && ts[after(ts, i)].up === "DUPLICATE");
      if (on >= 0) {
        const update = ts.findIndex((t, i) => i > on && t.up === "UPDATE");
        ts.splice(on, update - on + 1, make("ON CONFLICT DO UPDATE SET"));
        for (let i = on + 1; i < ts.length; i++) {
          if (ts[i].up !== "VALUES") continue;
          const o = after(ts, i), c = closing(ts, o);
          ts.splice(i, c - i + 1, make("excluded."), ...ts.slice(o + 1, c));
        }
      }
    }
    if (first === "CREATE" && has("TABLE") && !has("SELECT")) ts = createTable(ts);
    return text(signs(calls(intervals(ts))));
  }

  /** A whole script -> [{ src, sql }], one per statement. */
  function translate(script) {
    const out = [];
    let cur = [];
    const push = () => {
      const src = text(cur).trim();
      if (cur.some(real)) out.push({ src, ts: cur });
      cur = [];
    };
    for (const t of tokens(script)) { if (t.s === ";" && t.k === "sign") push(); else cur.push(t); }
    push();
    return out;
  }

  // ---------- MySQL's functions
  const pad = (n, w = 2) => String(n).padStart(w, "0");
  const date = (x) => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(String(x));
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)));
    if (d.getUTCDate() !== +m[3]) return null;   // 30 February
    d.timed = m[4] !== undefined;
    return d;
  };
  const day = (d) => `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const clock = (d) => `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  const full = (d) => day(d) + " " + clock(d);
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MS = { SECOND: 1e3, MINUTE: 6e4, HOUR: 36e5, DAY: 864e5, WEEK: 6048e5 };
  const dayOfYear = (d) => Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5) + 1;
  const isoWeek = (d) => {
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 4 - (d.getUTCDay() || 7)));
    return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7);
  };
  const add = (x, n, unit, way) => {
    const d = date(x);
    if (!d) return null;
    const by = way * Number(n), months = { MONTH: 1, QUARTER: 3, YEAR: 12 }[unit];
    let r;
    if (months) {
      const m = d.getUTCMonth() + Math.round(by) * months;
      const last = new Date(Date.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate();
      r = new Date(Date.UTC(d.getUTCFullYear(), m, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()));
    } else r = new Date(d.getTime() + by * MS[unit]);
    return d.timed || ["SECOND", "MINUTE", "HOUR"].includes(unit) ? full(r) : day(r);
  };
  const diff = (unit, a, b) => {
    const x = date(a), y = date(b);
    if (!x || !y) return null;
    if (MS[unit]) return Math.trunc((y - x) / MS[unit]);
    const sign = y < x ? -1 : 1, [lo, hi] = y < x ? [y, x] : [x, y];
    let months = (hi.getUTCFullYear() - lo.getUTCFullYear()) * 12 + hi.getUTCMonth() - lo.getUTCMonth();
    if (hi.getUTCDate() < lo.getUTCDate() || (hi.getUTCDate() === lo.getUTCDate() && hi % 864e5 < lo % 864e5)) months--;
    return sign * Math.floor(months / { MONTH: 1, QUARTER: 3, YEAR: 12 }[unit]);
  };
  const piece = {
    YEAR: (d) => d.getUTCFullYear(), MONTH: (d) => d.getUTCMonth() + 1, DAY: (d) => d.getUTCDate(), QUARTER: (d) => Math.floor(d.getUTCMonth() / 3) + 1,
    HOUR: (d) => d.getUTCHours(), MINUTE: (d) => d.getUTCMinutes(), SECOND: (d) => d.getUTCSeconds(), WEEK: (d) => Math.floor((dayOfYear(d) + 6 - d.getUTCDay()) / 7),
  };
  const FORMAT = {
    Y: piece.YEAR, y: (d) => pad(d.getUTCFullYear() % 100), m: (d) => pad(piece.MONTH(d)), c: piece.MONTH, d: (d) => pad(d.getUTCDate()), e: piece.DAY,
    M: (d) => MONTHS[d.getUTCMonth()], b: (d) => MONTHS[d.getUTCMonth()].slice(0, 3), W: (d) => DAYS[d.getUTCDay()], a: (d) => DAYS[d.getUTCDay()].slice(0, 3),
    H: (d) => pad(d.getUTCHours()), k: (d) => d.getUTCHours(), h: (d) => pad(d.getUTCHours() % 12 || 12), i: (d) => pad(d.getUTCMinutes()), s: (d) => pad(d.getUTCSeconds()),
    S: (d) => pad(d.getUTCSeconds()), p: (d) => (d.getUTCHours() < 12 ? "AM" : "PM"), T: clock, j: (d) => pad(dayOfYear(d), 3), w: (d) => d.getUTCDay(), v: (d) => pad(isoWeek(d)), u: (d) => pad(isoWeek(d)),
  };
  const round = (x, n = 0) => {
    const v = Math.abs(Number(x)), shift = (a, b) => { const [m, e] = String(a).split("e"); return Number(m + "e" + (Number(e || 0) + b)); };
    const r = shift(Math.round(shift(Number(v.toPrecision(15)), Number(n))), -Number(n));
    return Number(x) < 0 ? -r : r;
  };
  const ofDate = (f) => (x) => { const d = date(x); return d ? f(d) : null; };
  const now = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4); };
  const today = () => day(now());
  const str = (x) => String(x);

  // Any of these given a NULL answers NULL.
  const FUNCTIONS = {
    year: ofDate(piece.YEAR), month: ofDate(piece.MONTH), day: ofDate(piece.DAY), dayofmonth: ofDate(piece.DAY), quarter: ofDate(piece.QUARTER), week: ofDate(piece.WEEK),
    hour: (x) => Number(/(\d{1,2}):\d{2}/.exec(x)?.[1] ?? 0), minute: (x) => Number(/\d{1,2}:(\d{2})/.exec(x)?.[1] ?? 0), second: (x) => Number(/\d{1,2}:\d{2}:(\d{2})/.exec(x)?.[1] ?? 0),
    dayofweek: ofDate((d) => d.getUTCDay() + 1), weekday: ofDate((d) => (d.getUTCDay() + 6) % 7), dayofyear: ofDate(dayOfYear), dayname: ofDate((d) => DAYS[d.getUTCDay()]),
    monthname: ofDate((d) => MONTHS[d.getUTCMonth()]), last_day: ofDate((d) => day(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)))),
    extract_: (u, x) => { const d = date(x); return d && piece[u] ? piece[u](d) : null; },
    datediff: (a, b) => { const x = date(a), y = date(b); return x && y ? Math.round((date(day(x)) - date(day(y))) / 864e5) : null; },
    timestampdiff: diff, timestampadd: (u, n, x) => add(x, n, u, 1), date_add: (x, n, u = "DAY") => add(x, n, u, 1), date_sub: (x, n, u = "DAY") => add(x, n, u, -1),
    adddate: (x, n, u = "DAY") => add(x, n, u, 1), subdate: (x, n, u = "DAY") => add(x, n, u, -1),
    date_format: (x, f) => { const d = date(x); return d ? str(f).replace(/%(.)/g, (_, c) => (FORMAT[c] ? FORMAT[c](d) : c)) : null; },
    now: () => full(now()), curdate: today, sysdate: () => full(now()), curtime: () => clock(now()),
    left_: (s, n) => str(s).slice(0, Math.max(0, n)), right_: (s, n) => (n > 0 ? str(s).slice(-n) : ""), char_length: (s) => [...str(s)].length, character_length: (s) => [...str(s)].length,
    length: (s) => new TextEncoder().encode(str(s)).length, ucase: (s) => str(s).toUpperCase(), lcase: (s) => str(s).toLowerCase(), reverse: (s) => [...str(s)].reverse().join(""),
    lpad: (s, n, p) => (str(s).length >= n ? str(s).slice(0, n) : str(p).repeat(n).slice(0, n - str(s).length) + str(s)), rpad: (s, n, p) => (str(s) + str(p).repeat(n)).slice(0, n),
    repeat: (s, n) => str(s).repeat(Math.max(0, n)), space: (n) => " ".repeat(Math.max(0, n)), locate: (a, b, from = 1) => str(b).toLowerCase().indexOf(str(a).toLowerCase(), from - 1) + 1,
    strcmp: (a, b) => { const x = str(a).toLowerCase(), y = str(b).toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; },
    substring_index: (s, d, n) => { const p = str(s).split(d); return (n > 0 ? p.slice(0, n) : p.slice(n)).join(d); },
    concat: (...x) => x.map(str).join(""), regexp: (p, s) => (new RegExp(p, "i").test(str(s)) ? 1 : 0), regexp_like: (s, p) => (new RegExp(p, "i").test(str(s)) ? 1 : 0),
    regexp_replace: (s, p, r) => str(s).replace(new RegExp(p, "gi"), r), regexp_substr: (s, p) => new RegExp(p, "i").exec(str(s))?.[0] ?? null,
    mod: (a, b) => (Number(b) ? Number(a) % Number(b) : null), greatest: (...x) => x.reduce((a, b) => (b > a ? b : a)), least: (...x) => x.reduce((a, b) => (b < a ? b : a)),
    round, truncate: (x, n) => Math.trunc(Number((Number(x) * 10 ** n).toPrecision(15))) / 10 ** n, pow: (a, b) => Number(a) ** Number(b), power: (a, b) => Number(a) ** Number(b), rand: () => Math.random(),
  };
  // These treat NULL as a value of its own.
  const WITH_NULLS = {
    isnull_: (x) => (x == null ? 1 : 0),
    field: (x, ...list) => (x == null ? 0 : list.findIndex((y) => y != null && str(y).toLowerCase() === str(x).toLowerCase()) + 1),
    concat_ws: (sep, ...x) => (sep == null ? null : x.filter((y) => y != null).map(str).join(sep)),
  };
  function addFunctions(define) {
    for (const [name, f] of Object.entries(FUNCTIONS)) define(name, (...x) => (x.some((y) => y == null) ? null : f(...x)));
    for (const [name, f] of Object.entries(WITH_NULLS)) define(name, f);
  }

  // ---------- running a script
  const HELP = [
    [/no such column: (.+)/, (m) => `There is no column called ${m[1]}. Check the spelling in the Tables tab, and the short name before the dot.`],
    [/no such table: (.+)/, (m) => `There is no table called ${m[1]}. The Tables tab lists the ones you can use.`],
    [/ambiguous column name: (.+)/, (m) => `Two tables have a column called ${m[1]}. Put the table's name and a dot in front of it.`],
    [/near "(.+?)": syntax error/, (m) => `The SQL stops making sense at "${m[1]}". Look just before it: a missing comma, bracket or keyword is the usual reason.`],
    [/incomplete input/, () => "The statement ends too early. Look for a bracket or a quote that is never closed."],
    [/misuse of aggregate/, () => "COUNT, SUM, AVG, MIN and MAX can't be used in WHERE. Put that condition in HAVING, after GROUP BY."],
    [/misuse of window function/, () => "A window function can't be used in WHERE. Compute it in a WITH table first, then filter that table."],
    [/no such function: (.+)/, (m) => `The runner has no function called ${m[1]}.`],
    [/do not have the same number of result columns/, () => "The SELECTs joined by UNION must have the same number of columns."],
    [/UNIQUE constraint failed: (.+)/, (m) => `${m[1]} must be different in every row, and this value is already there.`],
    [/NOT NULL constraint failed: (.+)/, (m) => `${m[1]} may not be empty (NULL).`],
    [/sub-select returns (\d+) columns - expected (\d+)/, (m) => `This inner SELECT gives ${m[1]} columns where ${m[2]} is expected.`],
  ];
  function explain(e) {
    const msg = String(e.message || e);
    if (e.plain) return { msg };
    for (const [re, say] of HELP) { const m = re.exec(msg); if (m) return { msg: say(m), raw: msg }; }
    return { msg };
  }

  /** Runs a script; db has query(sql) -> { cols, rows, changes }. Stops at the first error. */
  function run(db, script) {
    const results = [];
    let known = null;
    const names = () => {
      if (known) return known;
      const all = db.query("SELECT lower(m.name), lower(c.name), c.pk FROM sqlite_schema m, pragma_table_info(m.name) c").rows;
      const keys = all.filter((r) => r[2]);
      return (known = { columns: new Set(all.map((r) => r[1])), keys: keys.filter((r) => keys.filter((x) => x[0] === r[0]).length === 1) });
    };
    for (const { src, ts } of translate(script)) {
      try {
        if (ts.some((t) => t.up === "CREATE")) known = null;
        check(ts, names);
        const sql = one(ts);
        if (sql) results.push({ src, ...db.query(sql) });
      } catch (e) {
        return { results, error: { ...explain(e), src } };
      }
    }
    return { results, error: null };
  }

  /** Cells as text: a column with decimals shows the same number of them in every row. */
  function shown(rows) {
    const width = rows[0] ? rows[0].length : 0, places = [];
    for (let c = 0; c < width; c++) {
      places[c] = 0;
      for (const r of rows) if (typeof r[c] === "number" && !Number.isInteger(r[c])) places[c] = Math.max(places[c], Math.min(4, (String(Number(r[c].toFixed(4))).split(".")[1] || "").length));
    }
    return rows.map((r) => r.map((x, c) => (x == null ? "NULL" : typeof x === "number" && places[c] ? x.toFixed(places[c]) : String(x))));
  }

  const same = (a, b) => a === b || (a != null && b != null && (typeof a === "number" || typeof b === "number") && a !== "" && b !== "" && Math.abs(Number(a) - Number(b)) < 1e-6);
  const key = (r) => JSON.stringify(r.map((x) => (x == null ? null : x !== "" && !isNaN(x) ? Number(Number(x).toFixed(5)) : String(x))));
  /** Why two results differ, or "" when they are the same. */
  function differ(got, want, ordered) {
    if (!got) return "Your SQL shows no rows. The answer must be a SELECT.";
    if (got.cols.length !== want.cols.length) return `Your answer has ${got.cols.length} column${got.cols.length === 1 ? "" : "s"}; it should have ${want.cols.length}: ${want.cols.join(", ")}.`;
    const low = got.cols.map((c) => c.toLowerCase()), at = want.cols.map((c) => low.indexOf(c.toLowerCase()));
    const rows = at.every((i) => i >= 0) && new Set(at).size === at.length ? got.rows.map((r) => at.map((i) => r[i])) : got.rows;   // same names in another order is fine
    if (rows.length !== want.rows.length) return `Your answer has ${rows.length} row${rows.length === 1 ? "" : "s"}; it should have ${want.rows.length}.`;
    const inOrder = rows.every((r, i) => r.every((x, c) => same(x, want.rows[i][c])));
    if (inOrder) return "";
    const a = rows.map(key).sort(), b = want.rows.map(key).sort();
    if (a.every((x, i) => x === b[i])) return ordered ? "The rows are right, but in the wrong order. Check ORDER BY." : "";
    return "Some values are different.";
  }

  const lastRows = (r) => r.results.filter((x) => x.cols.length).pop() || null;

  /** Checks an answer on every set of tables. open() gives a fresh database. */
  function judge(open, sql, answer, setups, ordered) {
    const cases = [];
    for (const setup of setups) {
      const a = open(), b = open();
      try {
        run(a, setup); run(b, setup);
        const want = lastRows(run(b, answer)), mine = run(a, sql), got = lastRows(mine);
        const why = mine.error ? "" : differ(got, want, ordered);
        cases.push({ status: mine.error ? "error" : why ? "fail" : "pass", why, error: mine.error, got, want });
      } finally { a.close(); b.close(); }
      if (cases[cases.length - 1].error) break;
    }
    return cases;
  }

  return { translate, one, addFunctions, run, judge, differ, shown, lastRows };
})();
if (typeof module !== "undefined") module.exports = SqlEngine;
