// Test for the "Run SQL" editor of docs/db-sql.html.
//
// How to run:
//   1. python3 -m http.server 8000      (from the repo root)
//   2. open http://localhost:8000/docs/db-sql.html
//   3. paste this whole file into the browser console
//
// Submits every solution of the SQL Sheet (each must be accepted), then tries
// wrong answers, errors, changing data, MySQL functions, the buttons on the page
// and the layout. Saved answers and ticks are put back at the end. Prints one
// PASS/FAIL line per check.

(async () => {
  await document.fonts.ready;
  const results = [];
  const check = (name, cond, detail = "") => results.push([name, !!cond, String(detail)]);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (f, ms = 60000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(15)) { const x = f(); if (x) return x; } return null; };
  const saved = { ...localStorage };
  const page = await (await fetch(location.href)).text();
  const chapter = JSON.parse(page.match(/\/\*sheet:start\*\/([\s\S]*?),\/\*sheet:end\*\//)[1]);
  const problems = chapter.sections.flatMap((s) => s.blocks.filter((b) => b.t === "q"));

  const visible = () => $$(".rn-dlg .rn-pane").find((p) => !p.hidden);
  const type = (sql) => { const ta = $(".rn-dlg .rn-ta"); ta.value = sql; ta.dispatchEvent(new Event("input")); };
  const press = async (which, sql) => {
    if (sql != null) type(sql);
    $(".rn-" + which).click();
    await until(() => $(".rn-stop").hidden && !$(".rn-run").disabled);
    return visible().innerText;
  };

  // --- every solution
  check("91 problems in the sheet", problems.length === 91, problems.length);
  sheetRunner.open(problems[0].title);
  check("tables load", await until(() => /primary|key/.test($(".rn-dlg .rn-result").innerText) && $(".rn-dlg .rn-table")));
  let ways = 0;
  const failed = [];
  for (const p of problems) {
    sheetRunner.open(p.title);
    for (const w of p.approaches) {
      ways++;
      const said = await press("submit", w.sql);
      if (!/^Accepted/.test(said)) failed.push(`${p.title} > ${w.name}: ${said.slice(0, 160)}`);
    }
  }
  check(`all ${ways} solutions are accepted`, !failed.length, failed.join(" | "));
  check("accepted problems are ticked", /91\/91/.test($("aside nav").textContent), $("aside nav").textContent.slice(0, 60));

  // --- wrong answers and errors
  sheetRunner.open("Non-Referred Customers");
  check("the problem text is in the editor", /brought in by customer 2/.test(visible().innerText) && /Result wanted/.test(visible().innerText));
  let said = await press("run", "SELECT name FROM customers WHERE referred_by <> 2");
  check("Run says what is wrong", /Not the result wanted yet/.test(said) && /1 row; it should have 4/.test(said), said.slice(0, 90));
  said = await press("run", "SELECT name FROM customers WHERE referred_by IS NULL OR referred_by = 1");
  check("Run sees the result wanted", /This is the result wanted/.test(said));
  said = await press("submit");
  check("hidden tables catch it", /^Wrong answer/.test(said) && /not on the hidden/.test(said), said.slice(0, 90));
  $(".rn-dlg details summary").click();
  check("hidden tables can be shown", await until(() => /referred_by/.test($(".rn-dlg details div").innerText), 5000));
  said = await press("submit", "SELECT nme FROM customers");
  check("a wrong column name is explained", /no column called nme/.test(said), said.slice(0, 90));
  said = await press("run", "SELECT name FORM customers");
  check("a typing mistake is explained", /stops making sense/.test(said), said.slice(0, 90));
  said = await press("run", "SELECT COUNT(*) FROM customers WHERE COUNT(*) > 1");
  check("an aggregate in WHERE is explained", /HAVING/.test(said), said.slice(0, 90));

  sheetRunner.open("Find the First Device Logged In by Each Player");
  said = await press("run", "SELECT player_id, device_id, MIN(event_date) FROM activity GROUP BY player_id");
  check("a column missing from GROUP BY is refused, as in MySQL", /device_id is in SELECT, but not in GROUP BY/.test(said), said.slice(0, 120));
  said = await press("run", "SELECT player_id, games_played * 2 AS dbl FROM activity WHERE dbl > 2");
  check("a SELECT name used in WHERE is refused, as in MySQL", /WHERE runs before SELECT/.test(said), said.slice(0, 120));
  sheetRunner.open("Order Count per Customer");
  said = await press("run", "SELECT customer_id AS c, COUNT(*) FROM orders GROUP BY c; SELECT order_id, amount, COUNT(*) FROM orders GROUP BY order_id; SELECT customer_id, COUNT(*) FROM orders GROUP BY 1");
  check("correct groupings are not refused", !/^Error/.test(said), said.slice(0, 120));

  // --- scratchpad
  sheetRunner.close();
  check("the floating button says Run SQL", /Run SQL/.test($(".rn-fab").textContent) && !$(".rn-fab").hidden);
  $(".rn-fab").click();
  check("scratchpad shows the shop tables", await until(() => ["employees", "departments", "customers", "orders", "order_items", "products"].every((t) => visible().innerText.includes(t))));
  check("scratchpad has no Submit", $(".rn-submit").hidden);
  said = await press("run", "UPDATE employees SET salary = 1 WHERE emp_id <= 2; DELETE FROM orders; SELECT salary FROM employees WHERE emp_id = 1; SELECT COUNT(*) AS n FROM orders;");
  check("data can be changed", /2 rows changed/.test(said) && /8 rows changed/.test(said) && /\b0\b/.test(said), said.slice(0, 200));
  said = await press("run", "SELECT salary FROM employees WHERE emp_id = 1");
  check("the next run starts with fresh tables", /9200/.test(said), said);
  said = await press("run", "CREATE TABLE t (id INT AUTO_INCREMENT PRIMARY KEY, n VARCHAR(20) NOT NULL, KEY k (n)) ENGINE=InnoDB; INSERT INTO t (n) VALUES ('a'), (\"b\"); SELECT * FROM t;");
  check("own tables work", /2 rows/.test(said) && /2\s+b/.test(said), said);
  said = await press("run", "SELECT DATE_FORMAT('2024-03-05', '%W %e %M') AS d, DATEDIFF('2024-03-05', '2024-03-01') AS n, 5 / 2 AS h, YEAR('2024-03-05') AS y, IF(1 < 2, 'yes', 'no') AS i, ROUND(SQRT(2), 3) AS r, GROUP_CONCAT(name ORDER BY name SEPARATOR '+') AS g FROM employees WHERE emp_id < 4");
  check("MySQL functions work", /Tuesday 5 March/.test(said) && /\b4\b/.test(said) && /2\.5/.test(said) && /2024/.test(said) && /yes/.test(said) && /1\.414/.test(said) && /Ada\+Bruno\+Chen/.test(said), said);
  const stuck = press("run", "WITH RECURSIVE c AS (SELECT 1 AS n UNION ALL SELECT n + 1 FROM c) SELECT COUNT(*) FROM c");
  await sleep(300);
  check("a query without an end can be stopped", !$(".rn-stop").hidden);
  $(".rn-stop").click();
  check("Stop stops it", /^Stopped/.test(await stuck));
  said = await press("run", "SELECT 1 AS one");
  check("the editor works after Stop", /1 row/.test(said), said);

  // --- buttons on the page
  sheetRunner.close();
  const chapters = () => $$("aside nav > div > button:first-child");
  chapters()[0].click(); await sleep(150);
  $$("main .row-guide > button, main button").find((b) => b.textContent.includes("Choose rows and columns")).click(); await sleep(250);
  check("practice on every problem", $$(".card .rn-practice").length === 10, $$(".card .rn-practice").length);
  check("try on the examples", $$("main .slab .rn-try").length === 2, $$("main .slab .rn-try").length);
  $("main .slab .rn-try").click();
  check("try opens the example", /dept_id = 1 OR dept_id = 2/.test($(".rn-ta").value));
  check("and it runs", /Chen/.test(await press("run")));

  chapters().find((b) => /Predict the Output/.test(b.textContent)).click(); await sleep(150);
  $$("main .row-guide > button, main button").find((b) => /NULL/.test(b.textContent)).click(); await sleep(250);
  const guess = $$("main .slab .rn-try");
  check("try on predict-the-output boxes", guess.length > 1, guess.length);
  guess[0].click();
  check("they open with their own table", await until(() => /^t$/m.test(visible().innerText), 5000), visible().innerText.slice(0, 80));
  said = await press("run");
  check("and run", /row/.test(said) && !/^Error/.test(said), said.slice(0, 80));

  // --- layout
  const dlg = $(".rn-dlg").getBoundingClientRect();
  check("the editor is inside the window", dlg.left >= 0 && dlg.top >= 0 && dlg.right <= innerWidth + 1 && dlg.bottom <= innerHeight + 1, JSON.stringify(dlg));
  if (innerWidth <= 640) check("full screen on phones", dlg.width === innerWidth && dlg.height >= innerHeight - 1, `${dlg.width}x${dlg.height}`);
  check("the dialog does not scroll sideways", $(".rn-dlg").scrollWidth <= $(".rn-dlg").clientWidth);
  sheetRunner.close();
  check("the page does not scroll sideways", document.documentElement.scrollWidth <= innerWidth);

  for (const k of Object.keys(localStorage)) if (!(k in saved)) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v);
  const bad = results.filter((r) => !r[1]);
  console.log(results.map(([n, ok, d]) => `${ok ? "PASS" : "FAIL"}  ${n}${ok ? "" : "  -> " + d}`).join("\n") + `\n${results.length - bad.length}/${results.length} passed`);
  return bad.length ? bad.map((b) => `${b[0]}: ${b[2]}`) : `all ${results.length} passed`;
})();
