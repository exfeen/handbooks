// Mark-as-done for the DSA Sheet chapter.
// Adds a tick box to every topic heading and practice problem in the sheet,
// and done counts to the sidebar. Progress is saved in this browser
// (localStorage). The app itself is not changed: this script only watches
// the page and decorates what the app renders.
(() => {
  const manifestEl = document.getElementById("sheet-manifest");
  if (!manifestEl) return;
  const sections = JSON.parse(manifestEl.textContent);
  const STORE = "dsa-python-handbook:sheet-done";
  const CHAPTER_NUM = "00";

  let done = {};
  try { done = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { done = {}; }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(done)); } catch {} };

  // Titles renamed after release: keep ticks saved under the old name.
  const RENAMED = [
    ["sheet-maths|h|Big numbers in Python (no overflow)", "sheet-maths|h|Big numbers in Python never overflow"],
    ["sheet-recursion|drill|Sum of first N numbers (recursive)", "sheet-recursion|drill|Recursive sum of first N numbers"],
    ["sheet-recursion|drill|Factorial (recursive)", "sheet-recursion|drill|Recursive factorial"],
    ["sheet-recursion|drill|Sum of array elements (recursive)", "sheet-recursion|drill|Recursive sum of array elements"],
    ["sheet-recursion|drill|Reverse a string (recursive)", "sheet-recursion|drill|Recursive string reversal"],
    ["sheet-recursion|drill|Palindrome string (recursive)", "sheet-recursion|drill|Recursive palindrome check"],
    ["sheet-recursion|drill|Prime check (recursive)", "sheet-recursion|drill|Recursive prime check"],
    ["sheet-recursion|drill|Reverse an array (recursive)", "sheet-recursion|drill|Recursive array reversal"],
    ["sheet-recursion|drill|Sorted array check (recursive)", "sheet-recursion|drill|Recursive sorted array check"],
    ["sheet-recursion|drill|Sum of digits (recursive)", "sheet-recursion|drill|Recursive sum of digits"],
    ["sheet-arrays-medium|drill|Majority element (more than n/2)", "sheet-arrays-medium|drill|Majority element over n/2"],
    ["sheet-arrays-hard|drill|Majority element (more than n/3)", "sheet-arrays-hard|drill|Majority elements over n/3"],
  ];
  let moved = false;
  for (const [from, to] of RENAMED) {
    if (done[from]) { done[to] = true; delete done[from]; moved = true; }
  }
  if (moved) save();

  const keyOf = (sectionId, item) => `${sectionId}|${item.k}|${item.x}`;
  const byTitle = new Map(sections.map((s) => [s.title, s]));
  const plain = (s) => s.replace(/\*\*|\*|`/g, "").trim();
  const sectionCount = (s) => s.items.filter((it) => done[keyOf(s.id, it)]).length;

  function tick(sectionId, item) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sheet-tick";
    b.dataset.key = keyOf(sectionId, item);
    b.setAttribute("role", "checkbox");
    b.setAttribute("aria-label", `Mark "${plain(item.x)}" as done`);
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const k = b.dataset.key;
      if (done[k]) delete done[k]; else done[k] = true;
      save();
      schedule();
    });
    return b;
  }

  function placeTick(el, sectionId, item, keep) {
    let b = el.querySelector(":scope > .sheet-tick");
    if (!b) { b = tick(sectionId, item); el.prepend(b); }
    const k = keyOf(sectionId, item);
    if (b.dataset.key !== k) {           // the app reused this element for another item
      b.dataset.key = k;
      b.setAttribute("aria-label", `Mark "${plain(item.x)}" as done`);
    }
    keep.add(b);
    const on = !!done[b.dataset.key];
    if (b.getAttribute("aria-checked") !== String(on)) b.setAttribute("aria-checked", String(on));
    el.classList.toggle("sheet-done", on);
  }

  function setCount(host, text, cls) {
    let c = host.querySelector(":scope > .sheet-count");
    if (!c) { c = document.createElement("span"); host.append(c); }
    const want = "sheet-count " + (cls || "");
    if (c.className !== want) c.className = want;
    if (c.textContent !== text) c.textContent = text;
    return c;
  }

  // Text of an element without our own additions.
  const ownText = (el) => [...el.childNodes].filter((n) => !(n.classList && (n.classList.contains("sheet-tick") || n.classList.contains("sheet-count")))).map((n) => n.textContent).join("").trim();

  function decorate() {
    const main = document.querySelector("main");
    const aside = document.querySelector("aside");

    // Sidebar: counts on the sheet chapter and each of its sections.
    if (aside) {
      for (const group of aside.querySelectorAll("nav > div")) {
        const chBtn = group.querySelector(":scope > button");
        if (!chBtn || chBtn.firstElementChild?.textContent.trim() !== CHAPTER_NUM) continue;
        const total = sections.reduce((n, s) => n + s.items.length, 0);
        const got = sections.reduce((n, s) => n + sectionCount(s), 0);
        setCount(chBtn, `${got}/${total}`, "sheet-count-chapter");
        for (const btn of group.querySelectorAll(".nav-sec")) {
          const s = byTitle.get(ownText(btn));
          if (s) setCount(btn, `${sectionCount(s)}/${s.items.length}`);
        }
      }
    }
    if (!main) return;
    const keep = new Set();
    decorateMain(main, keep);
    // Remove marks left on elements the app has since reused for other content.
    for (const b of main.querySelectorAll(".sheet-tick")) {
      if (!keep.has(b)) { b.parentElement.classList.remove("sheet-done"); b.remove(); }
    }
    for (const c of main.querySelectorAll(".sheet-count")) if (!keep.has(c)) c.remove();
    for (const b of main.querySelectorAll(".sheet-overview-item")) if (!b.querySelector(":scope > .sheet-count")) b.classList.remove("sheet-overview-item");
  }

  function decorateMain(main, keep) {
    const heading = main.querySelector("h2");
    const title = heading ? ownText(heading) : "";
    const inSheet = main.textContent.includes("DSA Sheet") || title === "DSA Sheet";
    if (!inSheet) return;

    // Chapter overview: counts next to each section.
    if (title === "DSA Sheet") {
      for (const btn of main.querySelectorAll("button")) {
        const t = btn.firstElementChild;
        const s = t && byTitle.get(ownText(t));
        if (!s) continue;
        // The count sits beside the title (not inside it) so the title's pencil
        // stroke runs under the words only. Orange once started, green when complete.
        const got = sectionCount(s);
        const state = got === 0 ? "" : got === s.items.length ? " sheet-count-full" : " sheet-count-some";
        btn.classList.add("sheet-overview-item");
        keep.add(setCount(btn, `${got}/${s.items.length} done`, "sheet-count-inline" + state));
      }
      return;
    }

    // A sheet section: tick boxes on topics and problems.
    const s = byTitle.get(title);
    if (!s) return;
    const topics = new Map(s.items.filter((i) => i.k === "h").map((i) => [plain(i.x), i]));
    const problems = new Map(s.items.filter((i) => i.k === "drill").map((i) => [plain(i.x), i]));
    for (const h of main.querySelectorAll("h3")) {
      const it = topics.get(ownText(h));
      if (it) placeTick(h, s.id, it, keep);
    }
    for (const h of main.querySelectorAll(".drill h4")) {
      const it = problems.get(ownText(h));
      if (it) placeTick(h, s.id, it, keep);
    }
  }

  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; observer.disconnect(); decorate(); observe(); }, 0);
  }
  const observer = new MutationObserver(schedule);
  const observe = () => {
    const root = document.getElementById("root");
    if (root) observer.observe(root, { childList: true, subtree: true, characterData: true });
  };

  const style = document.createElement("style");
  style.textContent = `
    #root main button.sheet-tick{display:inline-block;vertical-align:top;width:26px;height:32px;margin:0 6px 0 -2px;padding:0;border:0;cursor:pointer;
      background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235E5A51' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5.2 6.1c4.6-.5 9.1-.4 13.6.2.4 4 .3 8 .1 11.9-4.5.4-9.1.3-13.6-.1-.4-4-.4-8-.1-12z'/%3E%3C/svg%3E") center 4px/22px no-repeat !important;
      -webkit-tap-highlight-color:transparent;outline:none}
    #root main button.sheet-tick[aria-checked="true"]{
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5.2 6.1c4.6-.5 9.1-.4 13.6.2.4 4 .3 8 .1 11.9-4.5.4-9.1.3-13.6-.1-.4-4-.4-8-.1-12z' stroke='%235E5A51' stroke-width='1.5'/%3E%3Cpath d='M7.6 12.4c1.3 1.2 2.4 2.5 3.3 3.9 2.2-4.2 5-7.8 8.6-11.2' stroke='%23B23A26' stroke-width='2'/%3E%3C/svg%3E") !important}
    .sheet-count{margin-left:8px;font-size:14px;color:#5E5A51;white-space:nowrap}
    .sheet-count-chapter{margin-left:auto;padding-left:8px}
    .sheet-count-inline{font-size:15px}
    .sheet-count-some{color:#A8481A}
    .sheet-count-full{color:#2E6B3F}
    #root main button.sheet-overview-item{display:grid!important;grid-template-columns:auto 1fr;align-items:start}
    #root main button.sheet-overview-item>.sheet-count{grid-column:2;grid-row:1;line-height:32px}
    #root main button.sheet-overview-item>div:nth-child(2){grid-column:1/-1;grid-row:2}
    #root main button.sheet-overview-item>div:first-child{grid-column:1;grid-row:1;width:fit-content;max-width:100%;
      color:#1F4E8C!important;font-weight:400!important;font-size:18.5px!important;
      background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 32' preserveAspectRatio='none'%3E%3Cpath d='M1 30 C 20 27.5, 45 32, 70 29.5 S 95 30, 99 28.5' fill='none' stroke='%23E0662F' stroke-width='2.4' stroke-linecap='round' vector-effect='non-scaling-stroke'/%3E%3C/svg%3E") 0 0/100% var(--line,32px) repeat-y!important}
    @media (max-width:640px){
      #root main button.sheet-overview-item>.sheet-count{grid-column:1;grid-row:2;margin-left:0}
      #root main button.sheet-overview-item>div:nth-child(2){grid-row:3}
    }
  `;
  document.head.append(style);

  // Lets the practice runner tick a problem when a submission is accepted.
  // Returns true when the mark is new.
  window.sheetMarkDone = (key) => {
    if (done[key]) return false;
    done[key] = true;
    save();
    schedule();
    return true;
  };

  observe();
  schedule();
})();
