id: lld-hard
part: Part V · LLD interview questions
num: D3
title: D3 · LLD: hard
heading: LLD interview questions: hard
level: Hard

The engines inside the products: an order book, a spreadsheet, a small database, a text editor that two people share. These are asked in senior rounds, often as "build the core, then let us talk about threads". Every solution is short enough to write in an hour.

## Threads, deeper

### What does "happens before" mean, and why is a flag without `volatile` a bug? *
Each processor core has its own cache, and compilers change the order of steps when one thread cannot notice. So a thread may **never see** another thread's `done = true`, or see it before the data it guards.

**Happens before** is the promise that everything one thread did is visible to another. You get it from: unlocking and then locking the same lock, writing and then reading a `volatile`, starting a thread, and joining it.

`volatile` gives visibility, **not** safety for `count++`, which is read, add, write. Use an atomic number for that.

### What is wrong with double-checked locking? *
"If null, lock, if still null, create." It looks right. But creating is three steps: get memory, fill it, set the pointer. The last two may swap, and another thread then sees a pointer to a **half-filled object** in the first check, without any lock.

Fix: make the field `volatile`. Better: let the language do it, with a static holder class or an enum in Java, `sync.Once` in Go, a module in JavaScript or Python. The best answer is usually "create it at start-up and pass it in".

### Lock striping, copy on write, lock-free: when do you use which?
- **Striping:** split the data in 16 parts with a lock each. Different keys rarely meet. Good for maps and caches. Whole-map actions such as `size` get harder.
- **Copy on write:** writers make a new copy and swap the pointer. Readers need no lock at all. Good when changes are rare: listeners, config, routes.
- **Lock-free (CAS):** no one can block others, not even a paused thread. For counters and queues. Hard to get right, so use the library's.

Start with one lock and **measure**. Most locks are free most of the time, and a wrong clever one costs weeks.

### What is the actor model, and how does it compare with locks?
Each actor has its own data and a mailbox, and handles **one message at a time**. No one else touches its data, so there is nothing to lock.

```js actor.js
class Actor {
  #mail = Promise.resolve();
  constructor(state, handlers) {
    this.state = state;
    this.handlers = handlers;
  }
  send(name, ...args) {
    const answer = this.#mail.then(() => this.handlers[name](this.state, ...args));
    this.#mail = answer.catch(() => {}); // one failure does not stop the mailbox
    return answer;
  }
}

const account = new Actor(
  { balance: 100 },
  {
    withdraw: async (s, amount) => {
      if (s.balance < amount) throw new Error("Not enough money");
      await new Promise((r) => setTimeout(r, 1)); // even with a gap in the middle
      s.balance -= amount;
      return s.balance;
    },
  },
);
```

```test
const r = await Promise.allSettled([account.send("withdraw", 70), account.send("withdraw", 70), account.send("withdraw", 30)]); assert.deepEqual(r.map((x) => x.status), ["fulfilled", "rejected", "fulfilled"]); assert.equal(account.state.balance, 0);
```

One actor per account or game or document works very well. Things over **two** actors (a transfer) need a small protocol, like a saga. And a mailbox needs a limit.

### Why can adding threads make a program slower?
- **Switching** between more threads than cores costs time and empties caches.
- **Waiting for the same lock:** with 10% of the work under one lock, more cores never give more than 10 times the speed (Amdahl's law).
- **False sharing:** two counters side by side in memory sit in one cache line, so two cores take it from each other all the time though they share nothing. Space between them helps.
- **The bottleneck is elsewhere:** 200 threads wait for a database that can do 20 things at once.

So measure where the time goes first. For calculation: about one thread per core. For waiting: async or light threads.

### How do you find a deadlock while a program runs?
Draw who waits for whom. A **circle** is a deadlock. Databases do exactly this and end one of the transactions.

```js deadlock.js
class LockTable {
  #owner = new Map();
  #waits = new Map(); // lock -> who has it, who -> lock it wants

  acquire(who, lock) {
    const owner = this.#owner.get(lock);
    if (!owner || owner === who) {
      this.#owner.set(lock, who);
      this.#waits.delete(who);
      return "got it";
    }
    this.#waits.set(who, lock);
    const path = [who];
    for (let next = owner; next; next = this.#owner.get(this.#waits.get(next))) {
      path.push(next);
      if (next === who) {
        this.#waits.delete(who);
        throw new Error(`Deadlock: ${path.join(" → ")}`);
      }
    }
    return "waiting";
  }
  releaseAll(who) {
    for (const [l, o] of this.#owner) if (o === who) this.#owner.delete(l);
    this.#waits.delete(who);
  }
}
```

```test
const t = new LockTable(); t.acquire("A", 1); t.acquire("B", 2); t.acquire("C", 3); assert.equal(t.acquire("A", 2), "waiting"); assert.equal(t.acquire("B", 3), "waiting"); assert.throws(() => t.acquire("C", 1), /C → A → B → C/); t.releaseAll("C"); assert.equal(t.acquire("B", 3), "got it");
```

The one who is ended must **try again**, so a transaction must be safe to repeat. In Java, `jstack` prints such circles.

## Engines

### Design the matching engine of a stock exchange. *
**Rule:** best price first, then first come, first served. A new order trades against the other side while prices fit. What is left waits in the book.

```js order-book.js
class OrderBook {
  // price -> Map(orderId -> order), in order of arrival
  #sides = { buy: new Map(), sell: new Map() };
  #orders = new Map();

  #best(side) {
    const prices = [...this.#sides[side].keys()];
    return prices.length
      ? side === "buy"
        ? Math.max(...prices)
        : Math.min(...prices)
      : null;
  }

  place({ id, side, price, qty }) {
    if (this.#orders.has(id)) throw new Error("This id is used");
    const other = side === "buy" ? "sell" : "buy",
      trades = [];
    const fits = (p) => (side === "buy" ? p <= price : p >= price);

    for (
      let p = this.#best(other);
      qty > 0 && p !== null && fits(p);
      p = this.#best(other)
    ) {
      const level = this.#sides[other].get(p);
      for (const maker of level.values()) {
        const n = Math.min(qty, maker.qty);
        // at the price of the one who waited
        trades.push({ price: p, qty: n, maker: maker.id, taker: id });
        qty -= n;
        maker.qty -= n;
        if (!maker.qty) {
          level.delete(maker.id);
          this.#orders.delete(maker.id);
        }
        if (!qty) break;
      }
      if (!level.size) this.#sides[other].delete(p);
    }
    if (qty) {
      const levels = this.#sides[side],
        order = { id, side, price, qty };
      if (!levels.has(price)) levels.set(price, new Map());
      levels.get(price).set(id, order);
      this.#orders.set(id, order);
    }
    return trades;
  }

  cancel(id) {
    const o = this.#orders.get(id);
    if (!o) return false;
    const level = this.#sides[o.side].get(o.price);
    level.delete(id);
    if (!level.size) this.#sides[o.side].delete(o.price);
    return this.#orders.delete(id);
  }
  top() {
    return { buy: this.#best("buy"), sell: this.#best("sell") };
  }
}
```

```test
const b = new OrderBook(); b.place({ id: 1, side: "sell", price: 101, qty: 5 }); b.place({ id: 2, side: "sell", price: 100, qty: 5 }); b.place({ id: 3, side: "sell", price: 100, qty: 5 }); assert.deepEqual(b.place({ id: 4, side: "buy", price: 100, qty: 7 }), [{ price: 100, qty: 5, maker: 2, taker: 4 }, { price: 100, qty: 2, maker: 3, taker: 4 }]); assert.deepEqual(b.top(), { buy: null, sell: 100 }); assert.ok(b.cancel(3)); assert.ok(!b.cancel(3)); assert.deepEqual(b.place({ id: 5, side: "buy", price: 102, qty: 9 }), [{ price: 101, qty: 5, maker: 1, taker: 5 }]); assert.deepEqual(b.top(), { buy: 102, sell: null }); assert.throws(() => b.place({ id: 5, side: "buy", price: 1, qty: 1 }));
```

**Cost:** cancelling is O(1), which matters as most orders are cancelled. Finding the best price scans the prices here. Use a sorted tree, or an array by price step, for O(log n) or O(1). Prices are **whole numbers** of the smallest step. **Next:** market order: price infinite, and what is left is dropped. "All or nothing": count what is there before you start.

### Design a spreadsheet where cells use other cells. *
Two directions of links: a cell knows what it **needs**, and who needs **it**. When one changes, recalculate those that depend on it, in the right order. Refuse circles.

```js spreadsheet.js
class Spreadsheet {
  #cells = new Map(); // name -> { terms, needs, value }
  #users = new Map(); // name -> cells that use it

  static #parse(raw) {
    // "=A1 + 10" gives [{ cell: "A1" }, 10]
    if (typeof raw !== "string" || !raw.startsWith("=")) return null;
    return raw
      .slice(1)
      .split("+")
      .map((t) => t.trim())
      .map((t) => (/^[A-Z]+\d+$/.test(t) ? { cell: t } : Number(t)));
  }
  get(name) {
    return this.#cells.get(name)?.value ?? 0;
  }

  set(name, raw) {
    const terms = Spreadsheet.#parse(raw),
      needs = new Set((terms ?? []).filter((t) => t.cell).map((t) => t.cell));
    const order = this.#order(name);
    const circle = order.find((c) => needs.has(c));
    if (circle) throw new Error(`Circle through ${circle}`);

    for (const n of this.#cells.get(name)?.needs ?? []) this.#users.get(n).delete(name);
    for (const n of needs) this.#users.set(n, (this.#users.get(n) ?? new Set()).add(name));
    this.#cells.set(name, { terms, needs, value: raw });
    for (const c of order) {
      const cell = this.#cells.get(c);
      if (cell.terms)
        cell.value = cell.terms.reduce(
          (sum, t) => sum + (t.cell ? this.get(t.cell) : t),
          0,
        );
    }
    return order.length; // how many were recalculated
  }

  #order(name) {
    // the cell, then everyone after it, in order
    const seen = new Set(),
      out = [];
    const visit = (c) => {
      if (seen.has(c)) return;
      seen.add(c);
      for (const u of this.#users.get(c) ?? []) visit(u);
      out.push(c);
    };
    visit(name);
    return out.reverse();
  }
}
```

```test
const s = new Spreadsheet(); s.set("A1", 2); s.set("B1", "=A1+A1"); s.set("C1", "=A1 + B1 + 10"); assert.equal(s.get("C1"), 16); assert.equal(s.set("A1", 5), 3); assert.equal(s.get("C1"), 25); assert.throws(() => s.set("A1", "=C1"), /Circle/); assert.throws(() => s.set("Z1", "=Z1"), /Circle/); assert.equal(s.get("A1"), 5); s.set("B1", 1); assert.equal(s.get("C1"), 16); assert.equal(s.set("A1", 0), 2); assert.equal(s.get("C1"), 11); s.set("D1", "=E1+1"); s.set("E1", 4); assert.equal(s.get("D1"), 5); s.set("T1", "hi"); assert.equal(s.get("T1"), "hi");
```

**Only what depends on the change** is worked out, each once, even if it is reached two ways. That is the whole trick. **Next:** real formulas: plug in the expression parser below. `SUM(A1:A9999)`: keep ranges as one link, not 9,999.

### Design an in-memory database with transactions that do not block readers (MVCC). *
Keep **all versions** of a value with the number of the commit that wrote them. A transaction reads as of its start. At commit: if someone wrote the same key meanwhile, it fails.

```js mvcc.js
class MvccStore {
  #versions = new Map();
  #commits = 0;
  #active = new Set(); // key -> [{ at, value }] old to new

  begin() {
    const tx = { start: this.#commits, writes: new Map() };
    this.#active.add(tx);
    return {
      get: (key) => (tx.writes.has(key) ? tx.writes.get(key) : this.#read(key, tx.start)),
      set: (key, value) => {
        tx.writes.set(key, value);
      },
      rollback: () => {
        this.#active.delete(tx);
      },
      commit: () => {
        if (!this.#active.delete(tx)) throw new Error("This transaction has ended");
        for (const key of tx.writes.keys())
          if ((this.#versions.get(key)?.at(-1)?.at ?? 0) > tx.start)
            throw new Error(`Conflict on ${key}, try again`);
        if (!tx.writes.size) return;
        const at = ++this.#commits;
        for (const [key, value] of tx.writes) {
          if (!this.#versions.has(key)) this.#versions.set(key, []);
          this.#versions.get(key).push({ at, value });
        }
      },
    };
  }
  #read(key, at) {
    return this.#versions.get(key)?.findLast((v) => v.at <= at)?.value;
  }

  vacuum() {
    // drop versions nobody can see any more
    const oldest = Math.min(this.#commits, ...[...this.#active].map((t) => t.start));
    let dropped = 0;
    for (const list of this.#versions.values()) {
      const keep = list.findLastIndex((v) => v.at <= oldest);
      if (keep > 0) dropped += list.splice(0, keep).length;
    }
    return dropped;
  }
}
```

```test
const db = new MvccStore(); let t = db.begin(); t.set("a", 1); assert.equal(t.get("a"), 1); t.commit(); const reader = db.begin(), w1 = db.begin(), w2 = db.begin(); w1.set("a", 2); w2.set("a", 3); w1.commit(); assert.equal(reader.get("a"), 1); assert.throws(() => w2.commit(), /Conflict/); assert.equal(db.begin().get("a"), 2); const x = new MvccStore(); for (let i = 0; i < 5; i++) { const q = x.begin(); q.set("k", i); q.commit(); } const old = x.begin(); const n = x.begin(); n.set("k", 9); n.commit(); assert.equal(x.vacuum(), 4); assert.equal(old.get("k"), 4); old.rollback(); assert.equal(x.vacuum(), 1); assert.equal(x.begin().get("k"), 9);
```

This is **snapshot isolation**, what Postgres calls repeatable read. It lets **write skew** through: two transactions read both keys, and each writes the other one. To be fully serializable, also remember what was **read** and check that at commit. A long-running transaction stops the cleaning, which is a real problem in Postgres too.

### Design a key-value store that survives a crash (a small LSM tree). *
Write to a **log** first, then to memory. When memory is full, write it out sorted. Reading goes from newest to oldest. Merging throws old versions away.

```js lsm.js
const DELETED = null;

class LsmStore {
  #memory = new Map();
  constructor(disk = { log: [], tables: [] }, limit = 3) {
    this.disk = disk;
    this.limit = limit;
    for (const [k, v] of disk.log) this.#memory.set(k, v); // after a crash: play the log again
  }

  set(key, value) {
    this.disk.log.push([key, value]); // 1. safe on disk
    this.#memory.set(key, value); // 2. quick to read
    if (this.#memory.size >= this.limit) this.#flush();
  }
  delete(key) {
    this.set(key, DELETED);
  }

  get(key) {
    if (this.#memory.has(key)) return this.#memory.get(key) ?? undefined;
    for (let i = this.disk.tables.length - 1; i >= 0; i--) {
      // newest first
      const found = LsmStore.#search(this.disk.tables[i], key);
      if (found) return found[1] ?? undefined;
    }
    return undefined;
  }
  static #search(table, key) {
    let lo = 0,
      hi = table.length - 1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      if (table[m][0] === key) return table[m];
      if (table[m][0] < key) lo = m + 1;
      else hi = m - 1;
    }
    return null;
  }
  #flush() {
    this.disk.tables.push([...this.#memory].sort(([a], [b]) => (a < b ? -1 : 1)));
    this.#memory = new Map();
    this.disk.log.length = 0; // only after the table is safe
  }
  compact() {
    // all tables into one
    const all = new Map(this.disk.tables.flat()); // later tables win
    this.disk.tables = [
      [...all].filter(([, v]) => v !== DELETED).sort(([a], [b]) => (a < b ? -1 : 1)),
    ];
  }
}
```

```test
let s = new LsmStore(); for (const [k, v] of [["b", 1], ["a", 2], ["c", 3], ["a", 4]]) s.set(k, v); assert.equal(s.get("a"), 4); assert.equal(s.disk.tables.length, 1); s = new LsmStore(s.disk); assert.equal(s.get("a"), 4); assert.equal(s.get("b"), 1); s.delete("b"); assert.equal(s.get("b"), undefined); s.set("z", 1); assert.equal(s.disk.tables.length, 2); s.compact(); assert.equal(s.disk.tables.length, 1); assert.equal(s.disk.tables[0].length, 3); assert.equal(s.get("b"), undefined); assert.equal(s.get("a"), 4); assert.equal(new LsmStore(s.disk).get("z"), 1);
```

A deletion is a **written marker**. It may only disappear when merged with the oldest table, or an old value comes back to life. **Next:** a Bloom filter per table; levels, so that a merge touches only part; a checksum on each log line, as the last one may be half-written.

### Design a timer for millions of timeouts (timing wheel). *
A heap costs O(log n) for each. A wheel of slots costs **O(1)**: put the timer in slot `(now + delay) % size`, with a count of rounds still to wait.

```js timing-wheel.js
class TimingWheel {
  #slots;
  #now = 0;
  #where = new Map();
  #next = 1;
  constructor(size = 64) {
    this.#slots = Array.from({ length: size }, () => new Map());
  }

  add(fn, ticks) {
    ticks = Math.max(1, ticks);
    const n = this.#slots.length,
      slot = this.#slots[(this.#now + ticks) % n],
      id = this.#next++;
    slot.set(id, { fn, rounds: Math.floor((ticks - 1) / n) });
    this.#where.set(id, slot);
    return id;
  }
  cancel(id) {
    this.#where.get(id)?.delete(id);
    return this.#where.delete(id);
  }

  tick() {
    this.#now++;
    const slot = this.#slots[this.#now % this.#slots.length];
    for (const [id, timer] of [...slot]) {
      if (timer.rounds-- > 0) continue;
      this.cancel(id);
      timer.fn();
    }
  }
}
```

```test
const w = new TimingWheel(8), log = []; let t = 0; for (const d of [1, 7, 8, 9, 16, 17, 40]) w.add(() => log.push([d, t]), d); const c = w.add(() => log.push("no"), 5); assert.ok(w.cancel(c)); assert.ok(!w.cancel(c)); for (t = 1; t <= 45; t++) w.tick(); assert.deepEqual(log, [1, 7, 8, 9, 16, 17, 40].map((d) => [d, d]));
```

Most timeouts are **cancelled** (the answer came), so cheap cancelling matters most. Kafka and network libraries use it. The price is precision: never finer than one tick. **Next:** long times: several wheels, like the seconds, minutes and hours of a clock.

### Design a parser and calculator for expressions such as `2 * (3 + x)`. *
One function per strength: adding calls multiplying, which calls the basic parts. The way the functions call each other **is** the order of calculation.

```js expression.js
function compile(text) {
  const tokens = text.match(/\d+(?:\.\d+)?|[a-z]\w*|[-+*\/^()]|\S/gi) ?? [];
  let i = 0;
  const eat = (...ops) => (ops.includes(tokens[i]) ? tokens[i++] : null);

  const sum = () => {
    let left = product();
    for (let op; (op = eat("+", "-"));) {
      const a = left,
        b = product();
      left = op === "+" ? (v) => a(v) + b(v) : (v) => a(v) - b(v);
    }
    return left;
  };
  const product = () => {
    let left = sign();
    for (let op; (op = eat("*", "/"));) {
      const a = left,
        b = sign();
      left = op === "*" ? (v) => a(v) * b(v) : (v) => a(v) / b(v);
    }
    return left;
  };
  const sign = () => {
    if (eat("-")) {
      const a = sign();
      return (v) => -a(v);
    }
    return power();
  };
  const power = () => {
    const a = atom();
    if (!eat("^")) return a;
    const b = sign();
    return (v) => a(v) ** b(v);
  }; // from the right
  const atom = () => {
    if (eat("(")) {
      const inside = sum();
      if (!eat(")")) throw new Error("Missing )");
      return inside;
    }
    const t = tokens[i++];
    if (/^\d/.test(t)) return () => Number(t);
    if (/^[a-z]/i.test(t ?? ""))
      return (v) => {
        if (!(t in v)) throw new Error(`Unknown name ${t}`);
        return v[t];
      };
    throw new Error(`Did not expect ${t ?? "the end"}`);
  };

  const result = sum();
  if (i < tokens.length) throw new Error(`Did not expect ${tokens[i]}`);
  return (values = {}) => result(values);
}
```

```test
const v = (t, x) => compile(t)(x); assert.equal(v("2*(3+x)", { x: 4 }), 14); assert.equal(v("10-4-3"), 3); assert.equal(v("2+3*4^2"), 50); assert.equal(v("2^3^2"), 512); assert.equal(v("-2^2"), -4); assert.equal(v("8/4/2"), 1); assert.equal(v("2*-3"), -6); assert.equal(v("2^-1"), 0.5); for (const bad of ["2+", "(1", "1 2", "", "3 $ 4"]) assert.throws(() => compile(bad)); assert.throws(() => v("y"));
```

It returns a **function**, so a formula used for a million rows is read only once. Never use `eval` on what a user typed. For a question with numbers and `+ - * /` only, two stacks are also fine.

### Design a workflow engine: steps, retries, and undo when one fails (saga). *
Save after **every step**. Then a restart can look up where it was and go on.

```js saga.js
class Workflow {
  constructor(steps, store = new Map()) {
    this.steps = steps;
    this.store = store;
  } // { name, run, undo }

  async run(id, input) {
    const s = this.store.get(id) ?? { status: "running", done: [], results: {}, input };
    const save = () => this.store.set(id, structuredClone(s));
    save();

    if (s.status === "running") {
      for (const step of this.steps.slice(s.done.length)) {
        try {
          s.results[step.name] = await this.#try(
            () =>
              step.run({ id: `${id}:${step.name}`, input: s.input, results: s.results }),
            step.tries ?? 3,
          );
          s.done.push(step.name);
          save();
        } catch (e) {
          Object.assign(s, { status: "undoing", error: e.message });
          save();
          break;
        }
      }
    }
    while (s.status === "undoing" && s.done.length) {
      const step = this.steps.find((x) => x.name === s.done.at(-1));
      await this.#try(
        () => step.undo?.({ id: `${id}:${step.name}:undo`, results: s.results }),
        10,
      ); // must work in the end
      s.done.pop();
      save();
    }
    s.status = s.status === "undoing" || s.status === "undone" ? "undone" : "finished";
    save();
    return s;
  }
  async #try(fn, tries) {
    for (let n = 1; ; n++) {
      try {
        return await fn();
      } catch (e) {
        if (n >= tries) throw e;
      }
    }
  }
}
```

```test
const log = []; let payFails = 1; const steps = [{ name: "seat", run: async () => { log.push("seat"); return 12; }, undo: async ({ results }) => log.push("free " + results.seat) }, { name: "pay", run: async () => { if (payFails-- > 0) throw new Error("bank"); log.push("pay"); }, undo: async () => log.push("refund") }, { name: "mail", tries: 1, run: async ({ input }) => { if (input.bad) throw new Error("mail"); log.push("mail"); } }]; let w = new Workflow(steps); assert.equal((await w.run("a", {})).status, "finished"); assert.deepEqual(log, ["seat", "pay", "mail"]); log.length = 0; const r = await w.run("b", { bad: true }); assert.equal(r.status, "undone"); assert.equal(r.error, "mail"); assert.deepEqual(log, ["seat", "pay", "refund", "free 12"]); log.length = 0; w = new Workflow(steps, new Map([["c", { status: "running", done: ["seat"], results: { seat: 5 }, input: {} }]])); await w.run("c"); assert.deepEqual(log, ["pay", "mail"]); assert.equal((await w.run("c")).status, "finished"); assert.equal(log.length, 2);
```

Each step gets a fixed **id** to use as an idempotency key: after a crash between "done" and "saved", it runs again. **Next:** steps that take days: the worker stops, and an event or timer wakes it. Two workers with the same id: a lease with a fencing number.

### Design an event-sourced bank account.
The truth is the list of what happened. The state is worked out by going through it.

```js event-sourcing.js
const apply = (s, e) =>
  ({
    opened: () => ({ open: true, balance: 0 }),
    deposited: () => ({ ...s, balance: s.balance + e.amount }),
    withdrawn: () => ({ ...s, balance: s.balance - e.amount }),
    closed: () => ({ ...s, open: false }),
  })[e.type]();

class EventStore {
  #streams = new Map();
  load(id) {
    return this.#streams.get(id) ?? [];
  }
  append(id, events, expected) {
    // expected: how many I had seen
    const s = this.load(id);
    if (s.length !== expected) throw new Error("Someone was faster, try again");
    this.#streams.set(id, [...s, ...events]);
  }
}

class Accounts {
  constructor(store) {
    this.store = store;
  }
  #state(id, upTo) {
    const events = this.store.load(id).slice(0, upTo);
    return { s: events.reduce(apply, { open: false, balance: 0 }), n: events.length };
  }
  #decide(id, rule) {
    const { s, n } = this.#state(id);
    this.store.append(id, [rule(s)], n);
  }

  open(id) {
    this.#decide(id, (s) => {
      if (s.open) throw new Error("Already open");
      return { type: "opened" };
    });
  }
  deposit(id, amount) {
    this.#decide(id, (s) => {
      if (!s.open) throw new Error("Not open");
      return { type: "deposited", amount };
    });
  }
  withdraw(id, amount) {
    this.#decide(id, (s) => {
      if (!s.open || s.balance < amount) throw new Error("Not possible");
      return { type: "withdrawn", amount };
    });
  }
  balance(id, afterEvents) {
    return this.#state(id, afterEvents).s.balance;
  }
}
```

```test
const st = new EventStore(), a = new Accounts(st); a.open(1); a.deposit(1, 100); a.withdraw(1, 30); assert.equal(a.balance(1), 70); assert.equal(a.balance(1, 2), 100); assert.throws(() => a.withdraw(1, 71)); assert.throws(() => a.open(1)); assert.throws(() => a.deposit(2, 5)); assert.throws(() => st.append(1, [{ type: "deposited", amount: 1 }], 1), /faster/); assert.equal(st.load(1).length, 3);
```

**Deciding** (may I?) and **applying** (what is it now?) are separate. `apply` has no checks, because what happened has happened. The expected number is optimistic locking. Snapshots every hundred events keep loading fast.

## Text and documents

### How does an editor hold a very large text (piece table)? *
Inserting in the middle of a 100 MB string copies it all. A **piece table** never changes text: the original stays, new text is only added at the end of a second one, and a list of **pieces** says what to show in which order.

```js piece-table.js
class PieceTable {
  #added = "";
  #pieces; // { from: "old" | "new", at, length }
  constructor(text) {
    this.old = text;
    this.#pieces = text ? [{ from: "old", at: 0, length: text.length }] : [];
  }
  #text(p) {
    return (p.from === "old" ? this.old : this.#added).slice(p.at, p.at + p.length);
  }
  toString() {
    return this.#pieces.map((p) => this.#text(p)).join("");
  }
  get pieces() {
    return this.#pieces.length;
  }

  #cut(pos) {
    // makes a border at pos, returns its index
    let i = 0;
    for (; i < this.#pieces.length; i++) {
      const p = this.#pieces[i];
      if (pos === 0) return i;
      if (pos < p.length) {
        this.#pieces.splice(
          i,
          1,
          { ...p, length: pos },
          { ...p, at: p.at + pos, length: p.length - pos },
        );
        return i + 1;
      }
      pos -= p.length;
    }
    if (pos > 0) throw new Error("Behind the end");
    return i;
  }
  insert(pos, text) {
    const i = this.#cut(pos),
      before = this.#pieces[i - 1];
    if (before?.from === "new" && before.at + before.length === this.#added.length)
      before.length += text.length; // typing on
    else
      this.#pieces.splice(i, 0, {
        from: "new",
        at: this.#added.length,
        length: text.length,
      });
    this.#added += text;
  }
  delete(pos, length) {
    const a = this.#cut(pos),
      b = this.#cut(pos + length);
    this.#pieces.splice(a, b - a);
  }
}
```

```test
const t = new PieceTable("hello world"); t.insert(5, ","); t.insert(6, " dear"); assert.equal(String(t), "hello, dear world"); assert.equal(t.pieces, 3); t.delete(3, 10); assert.equal(String(t), "helorld".slice(0, 3) + "hello, dear world".slice(13)); let s = "abc", p = new PieceTable("abc"), seed = 7; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n; for (let k = 0; k < 400; k++) { const at = rnd(s.length + 1); if (rnd(3)) { const w = "xyz".slice(0, 1 + rnd(3)); s = s.slice(0, at) + w + s.slice(at); p.insert(at, w); } else { const n = rnd(s.length - at + 1); s = s.slice(0, at) + s.slice(at + n); p.delete(at, n); } assert.equal(String(p), s); } assert.throws(() => p.insert(99999, "x"));
```

Undo is keeping the old **list of pieces**, since no text is ever lost. VS Code puts the pieces in a tree, so that finding a place is O(log n). Other choice: a **gap buffer**, simple and fast while typing in one place.

### Two people type at once: write the core of operational transform. *
Both start from the same text and send one edit. Before applying the other's edit, **shift its position** by what mine did.

```js transform.js
const apply = (text, op) =>
  op.insert !== undefined
    ? text.slice(0, op.at) + op.insert + text.slice(op.at)
    : text.slice(0, op.at) + text.slice(op.at + 1); // deletes one letter

// change `op` so that it can run after `other`; `first` decides equal places
function transform(op, other, first) {
  const at = op.at;
  if (other.insert !== undefined) {
    const before =
      other.at < at || (other.at === at && (op.insert === undefined || !first));
    return before ? { ...op, at: at + other.insert.length } : op;
  }
  if (other.at < at) return { ...op, at: at - 1 };
  if (other.at === at && op.insert === undefined) return null; // both deleted the same letter
  return op;
}
```

```test
const ops = (t) => { const o = []; for (let i = 0; i <= t.length; i++) { o.push({ at: i, insert: "X" }, { at: i, insert: "YZ" }); if (i < t.length) o.push({ at: i }); } return o; }; const go = (t, o) => (o ? apply(t, o) : t); const text = "abc"; for (const a of ops(text)) for (const b of ops(text)) assert.equal(go(apply(text, a), transform(b, a, false)), go(apply(text, b), transform(a, b, true)), JSON.stringify([a, b]));
assert.equal(apply(apply("ac", { at: 1, insert: "b" }), transform({ at: 2, insert: "d" }, { at: 1, insert: "b" }, false)), "abcd");
```

The test that matters: for **every** pair of edits, "a then b" and "b then a" give the same text. Two inserts at one place need a fixed rule for who comes first, such as the smaller user id. With a server that puts everything in order, this pair rule is all you need.

### Write a small CRDT for shared text.
Each letter has an id `(counter, user)` and says **after which** it was typed. Deleting only hides it. Any order of arrival then gives the same text.

```js text-crdt.js
class SharedText {
  #letters = [{ id: "0@", hidden: true }];
  #clock = 0;
  #waiting = [];
  constructor(user) {
    this.user = user;
  }

  static #newer(a, b) {
    // larger counter first, then user
    const [x, u] = a.split("@"),
      [y, w] = b.split("@");
    return Number(x) - Number(y) || (u < w ? -1 : u > w ? 1 : 0);
  }
  get text() {
    return this.#letters
      .filter((l) => !l.hidden)
      .map((l) => l.letter)
      .join("");
  }
  #visible(i) {
    return this.#letters.filter((l) => !l.hidden)[i];
  }

  insert(pos, letter) {
    return this.receive({
      type: "insert",
      id: `${this.#clock + 1}@${this.user}`,
      after: pos ? this.#visible(pos - 1).id : "0@",
      letter,
    });
  }
  delete(pos) {
    return this.receive({ type: "delete", id: this.#visible(pos).id });
  }

  receive(op) {
    if (!this.#apply(op))
      this.#waiting.push(op); // came before the letter it needs
    else
      for (let more = true; more;) {
        const n = this.#waiting.length;
        this.#waiting = this.#waiting.filter((o) => !this.#apply(o));
        more = this.#waiting.length < n;
      }
    return op;
  }
  #apply(op) {
    const find = (id) => this.#letters.findIndex((l) => l.id === id);
    if (op.type === "delete") {
      const i = find(op.id);
      if (i < 0) return false;
      this.#letters[i].hidden = true;
      return true;
    }
    if (find(op.id) >= 0) return true; // seen already
    let i = find(op.after);
    if (i < 0) return false;
    i++;
    while (i < this.#letters.length && SharedText.#newer(this.#letters[i].id, op.id) > 0)
      i++; // skip newer ones typed here
    this.#letters.splice(i, 0, { id: op.id, letter: op.letter, hidden: false });
    this.#clock = Math.max(this.#clock, Number(op.id.split("@")[0]));
    return true;
  }
}
```

```test
const a = new SharedText("a"), b = new SharedText("b"); const ops = [a.insert(0, "H"), a.insert(1, "i")]; b.receive(ops[1]); assert.equal(b.text, ""); b.receive(ops[0]); assert.equal(b.text, "Hi"); const x = a.insert(2, "!"), y = b.insert(2, "?"), z = b.delete(0); a.receive(z); a.receive(y); a.receive(y); b.receive(x); assert.equal(a.text, b.text); assert.equal(a.text.length, 3);
let seed = 3; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n; for (let round = 0; round < 40; round++) { const us = ["a", "b", "c"].map((u) => new SharedText(u)), all = [], got = us.map(() => new Set()); for (let k = 0; k < 40; k++) { const i = rnd(3), u = us[i]; if (rnd(2) && all.length) { const j = rnd(all.length); u.receive(all[j]); got[i].add(j); } else { const n = u.text.length; const op = n && rnd(4) === 0 ? u.delete(rnd(n)) : u.insert(rnd(n + 1), String.fromCharCode(97 + rnd(26))); all.push(op); got[i].add(all.length - 1); } } us.forEach((u, i) => all.forEach((o, j) => { if (!got[i].has(j)) u.receive(o); })); assert.equal(us[0].text, us[1].text); assert.equal(us[1].text, us[2].text); }
```

Works offline and without a server that decides. The price is an id per letter and hidden letters that stay. Real libraries (Yjs, Automerge) put runs of letters together, which makes it small.

### Write a diff of two texts, like git shows.
The longest common part stays. Everything else is removed or added.

```js diff.js
function diff(a, b) {
  const n = a.length,
    m = b.length;
  // longest common part from i, j on
  const same = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      same[i][j] =
        a[i] === b[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);

  const out = [];
  let i = 0,
    j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) {
      out.push("  " + a[i]);
      i++;
      j++;
    } else if (j === m || (i < n && same[i + 1][j] >= same[i][j + 1]))
      out.push("- " + a[i++]);
    else out.push("+ " + b[j++]);
  }
  return out;
}
```

```test
assert.deepEqual(diff(["a", "b", "c"], ["a", "x", "c", "d"]), ["  a", "- b", "+ x", "  c", "+ d"]); assert.deepEqual(diff([], ["a"]), ["+ a"]); assert.deepEqual(diff(["a"], []), ["- a"]); assert.deepEqual(diff([], []), []);
```

O(n × m) time and space. Cut off equal lines at the start and end first, which removes most of the work. Git uses Myers' algorithm: O(n × changes), so small changes in large files are fast.

### Design a small version of git.
Everything is stored under the **hash of its content**. A commit points to a picture of all files and to its parent. A branch is just a name for a commit.

```js mini-git.js
const crypto = require("crypto");

class Repo {
  #objects = new Map();
  branches = new Map();
  head = "main";

  #save(object) {
    const text = JSON.stringify(object),
      hash = crypto.createHash("sha256").update(text).digest("hex").slice(0, 12);
    this.#objects.set(hash, object);
    return hash;
  }
  read(hash) {
    return this.#objects.get(hash);
  }
  get size() {
    return this.#objects.size;
  }

  commit(files, message) {
    // { path: text }
    const tree = Object.fromEntries(
      Object.keys(files)
        .sort()
        .map((p) => [p, this.#save({ text: files[p] })]),
    );
    const hash = this.#save({
      tree: this.#save(tree),
      message,
      parent: this.branches.get(this.head) ?? null,
    });
    this.branches.set(this.head, hash);
    return hash;
  }
  branch(name) {
    this.branches.set(name, this.branches.get(this.head));
  }
  checkout(name) {
    if (!this.branches.has(name)) throw new Error("No such branch");
    this.head = name;
    return this.files(this.branches.get(name));
  }
  files(commit) {
    return Object.fromEntries(
      Object.entries(this.read(this.read(commit).tree)).map(([p, h]) => [
        p,
        this.read(h).text,
      ]),
    );
  }

  *log(commit = this.branches.get(this.head)) {
    while (commit) {
      const c = this.read(commit);
      yield { hash: commit, message: c.message };
      commit = c.parent;
    }
  }
  base(a, b) {
    // where two branches split
    const seen = new Set([...this.log(this.branches.get(a))].map((c) => c.hash));
    return [...this.log(this.branches.get(b))].find((c) => seen.has(c.hash))?.hash ?? null;
  }
}
```

```test
const r = new Repo(); const c1 = r.commit({ a: "1", b: "2" }, "first"); const n = r.size; r.commit({ a: "1", b: "3" }, "second"); assert.equal(r.size, n + 3); r.branch("dev"); r.checkout("dev"); r.commit({ a: "9", b: "3" }, "dev work"); assert.deepEqual(r.checkout("main"), { a: "1", b: "3" }); r.commit({ a: "1" }, "third"); assert.equal(r.base("main", "dev"), [...r.log()][1].hash); assert.deepEqual([...r.log()].map((c) => c.message), ["third", "second", "first"]); assert.deepEqual(r.files(c1), { a: "1", b: "2" }); assert.throws(() => r.checkout("x"));
```

A file that did not change is **stored once**, and a commit cannot be altered without changing all hashes after it. **Merge** needs three versions: base, mine, theirs. Changed only on one side: take that. Both: conflict.

## Data structures to build

### Design a leaderboard with rank in O(log n), without Redis. *
Scores have a limit, say 0 to 10,000. Count players per score in a **Fenwick tree**. "How many are above me?" is then a sum over a range.

```js leaderboard.js
class Leaderboard {
  #score = new Map();
  #tree;
  constructor(max = 10_000) {
    this.max = max;
    this.#tree = new Array(max + 2).fill(0);
  }
  #add(score, by) {
    for (let i = score + 1; i < this.#tree.length; i += i & -i) this.#tree[i] += by;
  }
  #upTo(score) {
    let sum = 0;
    for (let i = score + 1; i > 0; i -= i & -i) sum += this.#tree[i];
    return sum;
  }

  set(player, score) {
    if (!Number.isInteger(score) || score < 0 || score > this.max)
      throw new Error("Score out of range");
    if (this.#score.has(player)) this.#add(this.#score.get(player), -1);
    this.#score.set(player, score);
    this.#add(score, 1);
  }
  rank(player) {
    const s = this.#score.get(player);
    return s === undefined ? null : this.#score.size - this.#upTo(s) + 1;
  }
}
```

```test
const l = new Leaderboard(100); l.set("a", 50); l.set("b", 70); l.set("c", 50); assert.equal(l.rank("b"), 1); assert.equal(l.rank("a"), 2); assert.equal(l.rank("c"), 2); l.set("a", 100); assert.equal(l.rank("a"), 1); assert.equal(l.rank("c"), 3); assert.equal(l.rank("z"), null); assert.throws(() => l.set("a", 101)); const m = new Leaderboard(), s = {}; for (let i = 0; i < 500; i++) { const p = "p" + ((i * 37) % 200), v = (i * 7919) % 10001; m.set(p, v); s[p] = v; } for (const p in s) assert.equal(m.rank(p), 1 + Object.values(s).filter((x) => x > s[p]).length);
```

Memory depends on the range of scores, not on the players. The same trick works for a hundred million people over many machines: each counts per score, and the counts add up. For scores without a limit use a skip list, next.

### Write a skip list, the structure behind Redis sorted sets.
A sorted linked list with **fast lanes** above. Each item gets a random height: half have 2 levels, a quarter have 3. Searching jumps along the top lane and goes down.

```js skip-list.js
class SkipList {
  #head = { key: -Infinity, next: [null] };
  size = 0;
  constructor(random = Math.random) {
    this.random = random;
  }

  #before(key) {
    // per level: the last node smaller than key
    const path = [];
    let node = this.#head;
    for (let i = this.#head.next.length - 1; i >= 0; i--) {
      while (node.next[i] && node.next[i].key < key) node = node.next[i];
      path[i] = node;
    }
    return path;
  }
  get(key) {
    const n = this.#before(key)[0].next[0];
    return n?.key === key ? n.value : undefined;
  }

  set(key, value) {
    const path = this.#before(key),
      found = path[0].next[0];
    if (found?.key === key) {
      found.value = value;
      return;
    }
    let height = 1;
    while (height < 32 && this.random() < 0.5) height++;
    const node = { key, value, next: [] };
    for (let i = 0; i < height; i++) {
      if (!path[i]) {
        this.#head.next[i] = null;
        path[i] = this.#head;
      }
      node.next[i] = path[i].next[i];
      path[i].next[i] = node;
    }
    this.size++;
  }
  delete(key) {
    const path = this.#before(key),
      node = path[0].next[0];
    if (node?.key !== key) return false;
    node.next.forEach((n, i) => {
      path[i].next[i] = n;
    });
    this.size--;
    return true;
  }
  *range(from, to) {
    for (let n = this.#before(from)[0].next[0]; n && n.key <= to; n = n.next[0])
      yield [n.key, n.value];
  }
}
```

```test
const s = new SkipList(), m = new Map(); for (let i = 0; i < 2000; i++) { const k = (i * 7919) % 1009; if (i % 3) { s.set(k, i); m.set(k, i); } else { assert.equal(s.delete(k), m.delete(k)); } } assert.equal(s.size, m.size); for (let k = 0; k < 1009; k++) assert.equal(s.get(k), m.get(k)); assert.deepEqual([...s.range(100, 200)], [...m].filter(([k]) => k >= 100 && k <= 200).sort((a, b) => a[0] - b[0]));
```

O(log n) on average without turning anything around as in a balanced tree, and threads can change different parts. For ranks, each jump also stores **how many it skips**.

### Find the top K items in an endless stream with little memory.
**Count-min sketch** for counts in fixed space, plus a small list of the best so far.

```js top-k.js
class TopK {
  #rows;
  #best = new Map();
  constructor(k, { width = 2048, depth = 4 } = {}) {
    Object.assign(this, { k, width });
    this.#rows = Array.from({ length: depth }, () => new Uint32Array(width));
  }
  #slot(text, row) {
    let h = 2166136261 ^ (row * 0x9e3779b9);
    for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    h ^= h >>> 15;
    return (Math.imul(h, 0x2c1b3c6d) >>> 0) % this.width;
  }
  add(item) {
    let count = Infinity;
    this.#rows.forEach((r, i) => {
      count = Math.min(count, ++r[this.#slot(item, i)]);
    }); // smallest = least disturbed
    this.#best.set(item, count);
    if (this.#best.size > this.k) {
      let low = null;
      for (const [x, c] of this.#best) if (low === null || c < this.#best.get(low)) low = x;
      this.#best.delete(low);
    }
  }
  top() {
    return [...this.#best].sort((a, b) => b[1] - a[1]);
  }
}
```

```test
const t = new TopK(3); for (let i = 0; i < 20000; i++) { t.add("rare" + (i % 5000)); if (i % 10 === 0) t.add("a"); if (i % 20 === 0) t.add("b"); if (i % 40 === 0) t.add("c"); } const top = t.top(); assert.deepEqual(top.map((x) => x[0]), ["a", "b", "c"]); assert.ok(top[0][1] >= 2000 && top[0][1] < 2100, String(top[0][1]));
```

Counts can be too high, never too low. With a larger k use a heap instead of searching for the lowest. For "the last hour" keep one sketch per minute and add them.

### Design autocomplete that returns the most used words first.
Store in each node of the trie its **best few**, so an answer is a walk of some letters and no search below.

```js autocomplete.js
class Autocomplete {
  #root = { next: new Map(), best: [] };
  #count = new Map();
  constructor(k = 3) {
    this.k = k;
  }

  use(phrase, times = 1) {
    const count = (this.#count.get(phrase) ?? 0) + times;
    this.#count.set(phrase, count);
    let node = this.#root;
    for (const ch of phrase) {
      if (!node.next.has(ch)) node.next.set(ch, { next: new Map(), best: [] });
      node = node.next.get(ch);
      node.best = [...node.best.filter((p) => p !== phrase), phrase]
        .sort((a, b) => this.#count.get(b) - this.#count.get(a) || (a < b ? -1 : 1))
        .slice(0, this.k);
    }
  }
  suggest(prefix) {
    let node = this.#root;
    for (const ch of prefix) if (!(node = node.next.get(ch))) return [];
    return node.best;
  }
}
```

```test
const a = new Autocomplete(2); a.use("cat", 5); a.use("car", 3); a.use("cart", 9); assert.deepEqual(a.suggest("ca"), ["cart", "cat"]); a.use("car", 10); assert.deepEqual(a.suggest("ca"), ["car", "cart"]); assert.deepEqual(a.suggest("cat"), ["cat"]); assert.deepEqual(a.suggest("x"), []);
```

It is right as long as counts only **grow**. If they may fall, one that was pushed out could deserve to come back, so rebuild now and then. Asking costs O(length of the prefix).

### Design a memory allocator: allocate and free blocks.
Keep free blocks sorted by place. Take the first that fits, and on freeing **join with the neighbours**, or memory breaks into small useless pieces.

```js allocator.js
class Allocator {
  #free;
  #used = new Map();
  constructor(size) {
    this.#free = [{ at: 0, size }];
  }

  allocate(size) {
    const i = this.#free.findIndex((b) => b.size >= size);
    if (i < 0) return -1;
    const b = this.#free[i],
      at = b.at;
    if (b.size === size) this.#free.splice(i, 1);
    else {
      b.at += size;
      b.size -= size;
    }
    this.#used.set(at, size);
    return at;
  }
  release(at) {
    const size = this.#used.get(at);
    if (size === undefined) throw new Error("Not allocated here");
    this.#used.delete(at);
    let i = this.#free.findIndex((b) => b.at > at);
    if (i < 0) i = this.#free.length;
    this.#free.splice(i, 0, { at, size });
    for (const k of [i, i - 1]) {
      // join with the next, then with the one before
      const a = this.#free[k],
        b = this.#free[k + 1];
      if (a && b && a.at + a.size === b.at) {
        a.size += b.size;
        this.#free.splice(k + 1, 1);
      }
    }
  }
  get largest() {
    return Math.max(0, ...this.#free.map((b) => b.size));
  }
}
```

```test
const m = new Allocator(100); const a = m.allocate(30), b = m.allocate(30), c = m.allocate(40); assert.equal(m.allocate(1), -1); m.release(a); m.release(c); assert.equal(m.largest, 40); assert.equal(m.allocate(50), -1); m.release(b); assert.equal(m.largest, 100); assert.throws(() => m.release(b)); assert.equal(m.allocate(100), 0);
```

In the middle of the test 70 are free, but not 50 in one piece: that is **fragmentation**. Real allocators keep lists per size (8, 16, 32 …), which is O(1) and wastes a little inside each block.

## Building the tools themselves

### Write your own Promise. *
Three rules: it settles **once**, callbacks always run **later**, and `then` returns a new promise that follows the result.

```js my-promise.js
class MyPromise {
  #state = "pending";
  #value;
  #waiting = [];

  constructor(run) {
    let called = false;
    const once = (fn) => (v) => {
      if (!called) {
        called = true;
        fn(v);
      }
    };
    const fail = once((e) => this.#settle("rejected", e)),
      ok = once((v) => this.#follow(v));
    try {
      run(ok, fail);
    } catch (e) {
      fail(e);
    }
  }
  #follow(v) {
    if (v === this)
      return this.#settle("rejected", new TypeError("A promise cannot wait for itself"));
    if (v !== null && (typeof v === "object" || typeof v === "function")) {
      let called = false;
      const once = (fn) => (x) => {
        if (!called) {
          called = true;
          fn(x);
        }
      };
      try {
        const then = v.then;
        if (typeof then === "function")
          return void then.call(
            v,
            once((x) => this.#follow(x)),
            once((e) => this.#settle("rejected", e)),
          );
      } catch (e) {
        return void once((x) => this.#settle("rejected", x))(e);
      }
    }
    this.#settle("fulfilled", v);
  }
  #settle(state, value) {
    this.#state = state;
    this.#value = value;
    this.#waiting.splice(0).forEach((fn) => queueMicrotask(fn));
  }

  then(onOk, onFail) {
    return new MyPromise((resolve, reject) => {
      const go = () => {
        const fn = this.#state === "fulfilled" ? onOk : onFail;
        if (typeof fn !== "function")
          return this.#state === "fulfilled" ? resolve(this.#value) : reject(this.#value);
        try {
          resolve(fn(this.#value));
        } catch (e) {
          reject(e);
        }
      };
      if (this.#state === "pending") this.#waiting.push(go);
      else queueMicrotask(go);
    });
  }
  catch(fn) {
    return this.then(undefined, fn);
  }

  static all(list) {
    return new MyPromise((resolve, reject) => {
      const out = new Array(list.length);
      let left = list.length;
      if (!left) resolve(out);
      list.forEach((p, i) =>
        new MyPromise((r) => r(p)).then((v) => {
          out[i] = v;
          if (!--left) resolve(out);
        }, reject),
      );
    });
  }
}
```

```test
const log = []; const p = new MyPromise((r) => { r(1); r(2); throw new Error("ignored"); }); p.then((v) => log.push(v)); log.push("first"); await null; await null; assert.deepEqual(log, ["first", 1]); assert.equal(await new MyPromise((r) => setTimeout(() => r(5), 1)).then((x) => x + 1).then((x) => new MyPromise((r) => r(x * 2))), 12); assert.equal(await new MyPromise(() => { throw new Error("a"); }).then(() => 1).catch((e) => e.message + "!"), "a!"); assert.deepEqual(await MyPromise.all([1, new MyPromise((r) => setTimeout(() => r(2), 2)), Promise.resolve(3)]), [1, 2, 3]); assert.deepEqual(await MyPromise.all([]), []); await assert.rejects(Promise.resolve(MyPromise.all([1, new MyPromise((_, n) => n(new Error("z")))])), /z/); assert.equal(await new MyPromise((_, n) => n("bad")).then(1).then(null, (e) => e), "bad");
```

People forget: an error thrown **inside** a callback must reject the next promise, and a value that is itself a promise must be waited for.

### Design an HTTP router with paths such as `/users/:id`. *
A tree by path parts. At each step try the fixed name first, then `:name`, then `*`. The time depends on the length of the path and not on the number of routes.

```js router.js
class Router {
  #root = { fixed: new Map(), param: null, rest: null, handlers: {} };

  add(method, path, handler) {
    let node = this.#root;
    const names = [];
    for (const part of path.split("/").filter(Boolean)) {
      const make = () => ({ fixed: new Map(), param: null, rest: null, handlers: {} });
      if (part.startsWith(":")) {
        names.push(part.slice(1));
        node = node.param ??= make();
      } else if (part === "*") {
        names.push("rest");
        node = node.rest ??= make();
        break;
      } else {
        if (!node.fixed.has(part)) node.fixed.set(part, make());
        node = node.fixed.get(part);
      }
    }
    if (node.handlers[method]) throw new Error(`Twice: ${method} ${path}`);
    node.handlers[method] = { handler, names };
    return this;
  }

  find(method, path) {
    const parts = path.split("?")[0].split("/").filter(Boolean).map(decodeURIComponent);
    let wrongMethod = false;
    const walk = (node, i, values) => {
      if (i === parts.length && Object.keys(node.handlers).length) {
        const hit = node.handlers[method];
        if (hit)
          return {
            handler: hit.handler,
            params: Object.fromEntries(hit.names.map((n, k) => [n, values[k]])),
          };
        wrongMethod = true;
      }
      if (i < parts.length) {
        const fixed = node.fixed.get(parts[i]);
        const found =
          (fixed && walk(fixed, i + 1, values)) ||
          (node.param && walk(node.param, i + 1, [...values, parts[i]]));
        if (found) return found;
      }
      return node.rest && i < parts.length
        ? walk(node.rest, parts.length, [...values, parts.slice(i).join("/")])
        : null;
    };
    return walk(this.#root, 0, []) ?? { status: wrongMethod ? 405 : 404 };
  }
}
```

```test
const r = new Router().add("GET", "/users/me", "me").add("GET", "/users/:id", "user").add("GET", "/users/:uid/posts/:pid", "post").add("DELETE", "/users/:id", "del").add("GET", "/files/*", "file").add("GET", "/", "home"); assert.deepEqual(r.find("GET", "/users/me"), { handler: "me", params: {} }); assert.deepEqual(r.find("GET", "/users/7?x=1"), { handler: "user", params: { id: "7" } }); assert.deepEqual(r.find("GET", "/users/me/posts/a%20b").params, { uid: "me", pid: "a b" }); assert.equal(r.find("DELETE", "/users/9").params.id, "9"); assert.deepEqual(r.find("POST", "/users/9"), { status: 405 }); assert.deepEqual(r.find("GET", "/nope"), { status: 404 }); assert.equal(r.find("GET", "/files/a/b.txt").params.rest, "a/b.txt"); assert.equal(r.find("GET", "/").handler, "home"); assert.throws(() => r.add("GET", "/users/:x", "again"));
```

Look at `/users/me/posts/…`: the fixed `me` leads nowhere, so it **goes back** and tries `:uid`. A router that does not go back gives 404 there.

### Read a cron line and find the next time it runs. *
Turn each field into a **set** of numbers. Then go forwards, and jump by the largest unit that does not fit: month, day, hour, minute.

```js cron.js
const FIELDS = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 6],
]; // minute, hour, day, month, weekday

function parseCron(line) {
  const parts = line.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error("A cron line has 5 parts");
  const sets = parts.map((part, f) => {
    const [min, max] = FIELDS[f],
      out = new Set();
    for (const piece of part.split(",")) {
      const m = piece.match(/^(?:\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/);
      if (!m) throw new Error(`Cannot read ${piece}`);
      const step = Number(m[3] ?? 1),
        from = Number(m[1] ?? min),
        to = m[2] ? Number(m[2]) : m[1] && !m[3] ? from : max;
      if (from < min || to > max || from > to || !step)
        throw new Error(`Out of range: ${piece}`);
      for (let v = from; v <= to; v += step) out.add(v);
    }
    return out;
  });
  const anyDay = parts[2] === "*",
    anyWeekday = parts[4] === "*";
  const dayFits = (d) => {
    const a = sets[2].has(d.getUTCDate()),
      b = sets[4].has(d.getUTCDay());
    return anyDay ? b : anyWeekday ? a : a || b; // both given: either is enough
  };

  return (after) => {
    const d = new Date(after);
    d.setUTCSeconds(0, 0);
    d.setUTCMinutes(d.getUTCMinutes() + 1);
    const end = d.getUTCFullYear() + 9;
    while (d.getUTCFullYear() < end) {
      if (!sets[3].has(d.getUTCMonth() + 1)) {
        d.setUTCMonth(d.getUTCMonth() + 1, 1);
        d.setUTCHours(0, 0);
      } else if (!dayFits(d)) {
        d.setUTCDate(d.getUTCDate() + 1);
        d.setUTCHours(0, 0);
      } else if (!sets[1].has(d.getUTCHours())) d.setUTCHours(d.getUTCHours() + 1, 0);
      else if (!sets[0].has(d.getUTCMinutes())) d.setUTCMinutes(d.getUTCMinutes() + 1);
      else return d;
    }
    return null; // for example 30 February
  };
}
```

```test
const n = (c, t) => parseCron(c)(t)?.toISOString().slice(0, 16) ?? null; assert.equal(n("*/15 * * * *", "2026-01-01T10:07:30Z"), "2026-01-01T10:15"); assert.equal(n("0 9 * * 1-5", "2026-01-02T09:00:00Z"), "2026-01-05T09:00"); assert.equal(n("0 0 29 2 *", "2026-01-01T00:00:00Z"), "2028-02-29T00:00"); assert.equal(n("0 0 30 2 *", "2026-01-01T00:00:00Z"), null); assert.equal(n("30 8 1,15 * *", "2026-01-31T00:00:00Z"), "2026-02-01T08:30"); assert.equal(n("0 0 13 * 5", "2026-01-01T00:00:00Z"), "2026-01-02T00:00"); assert.equal(n("5/20 * * * *", "2026-01-01T00:06:00Z"), "2026-01-01T00:25"); for (const bad of ["* * * *", "60 * * * *", "a * * * *", "5-1 * * * *", "*/0 * * * *"]) assert.throws(() => parseCron(bad));
```

**Next:** time zones: work in local time, then change to UTC. When clocks jump ahead, 02:30 does not exist that day; when they go back, it comes twice. Say which you choose: usually "run once".

### Design a rule that shares a queue fairly between customers. *
One customer adds a million jobs. With one queue everyone waits behind them. Give each a queue and take **one from each in turn**.

```js fair-queue.js
class FairQueue {
  #queues = new Map();
  #running = new Map();
  #turn = [];
  constructor({ maxEach = Infinity, weight = () => 1 } = {}) {
    Object.assign(this, { maxEach, weight });
  }

  add(customer, job) {
    if (!this.#queues.has(customer)) {
      this.#queues.set(customer, []);
      this.#turn.push({ customer, left: this.weight(customer) });
    }
    this.#queues.get(customer).push(job);
  }
  take() {
    for (let i = 0, n = this.#turn.length; i < n; i++) {
      const t = this.#turn[0],
        q = this.#queues.get(t.customer),
        busy = this.#running.get(t.customer) ?? 0;
      if (q.length && busy < this.maxEach) {
        const job = q.shift();
        this.#running.set(t.customer, busy + 1);
        if (!q.length) {
          this.#queues.delete(t.customer);
          this.#turn.shift();
        } else if (--t.left <= 0) {
          t.left = this.weight(t.customer);
          this.#turn.push(this.#turn.shift());
        }
        return { customer: t.customer, job };
      }
      this.#turn.push(this.#turn.shift());
    }
    return null;
  }
  done(customer) {
    this.#running.set(customer, this.#running.get(customer) - 1);
  }
}
```

```test
const q = new FairQueue(); for (let i = 0; i < 5; i++) q.add("big", "B" + i); q.add("small", "S0"); q.add("small", "S1"); assert.deepEqual([1, 2, 3, 4, 5].map(() => q.take().job), ["B0", "S0", "B1", "S1", "B2"]); const w = new FairQueue({ weight: (c) => (c === "gold" ? 2 : 1) }); for (let i = 0; i < 4; i++) { w.add("gold", "g"); w.add("x", "x"); } assert.equal([1, 2, 3, 4, 5, 6].map(() => w.take().job).join(""), "ggxggx"); const m = new FairQueue({ maxEach: 1 }); m.add("a", 1); m.add("a", 2); assert.equal(m.take().job, 1); assert.equal(m.take(), null); m.done("a"); assert.equal(m.take().job, 2); assert.equal(m.take(), null);
```

A small customer now waits for **one** job of the big one, not for a million. `weight` gives paying customers more. `maxEach` stops one from using all workers.

### Deliver webhooks: signed, in order, with retries.
One queue **per customer**, so that a dead server only delays itself. Wait longer after each failure, and stop after some days.

```js webhooks.js
const crypto = require("crypto");

const sign = (secret, time, body) =>
  crypto.createHmac("sha256", secret).update(`${time}.${body}`).digest("hex");

function verify(secret, { time, signature, body }, now, maxAgeMs = 300_000) {
  const mine = Buffer.from(sign(secret, time, body)),
    theirs = Buffer.from(String(signature));
  return (
    Math.abs(now - time) <= maxAgeMs &&
    mine.length === theirs.length &&
    crypto.timingSafeEqual(mine, theirs)
  );
}

class WebhookSender {
  #queues = new Map();
  constructor(post, { waits = [1000, 10_000, 60_000] } = {}) {
    Object.assign(this, { post, waits });
    this.dead = [];
  }

  add(customer, event) {
    if (!this.#queues.has(customer.id))
      this.#queues.set(customer.id, { customer, events: [], tries: 0, from: 0 });
    this.#queues.get(customer.id).events.push(event);
  }
  async run(now) {
    // called again and again
    await Promise.all(
      [...this.#queues.values()].map(async (q) => {
        while (q.events.length && q.from <= now) {
          const body = JSON.stringify(q.events[0]);
          try {
            await this.post(q.customer.url, {
              time: now,
              signature: sign(q.customer.secret, now, body),
              body,
            });
            q.tries = 0;
          } catch {
            if (q.tries < this.waits.length) {
              q.from = now + this.waits[q.tries++];
              return;
            } // keep the order: wait with all
            this.dead.push(q.events[0]);
            q.tries = 0;
          }
          q.events.shift();
        }
      }),
    );
  }
}
```

```test
const got = []; let down = true; const s = new WebhookSender(async (url, m) => { if (url === "bad" && down) throw new Error("500"); got.push([url, JSON.parse(m.body).id, verify("k", m, m.time)]); }, { waits: [10, 20] }); s.add({ id: 1, url: "bad", secret: "k" }, { id: "e1" }); s.add({ id: 1, url: "bad", secret: "k" }, { id: "e2" }); s.add({ id: 2, url: "ok", secret: "k" }, { id: "e3" }); await s.run(0); assert.deepEqual(got, [["ok", "e3", true]]); await s.run(5); await s.run(10); down = false; await s.run(29); assert.equal(got.length, 1); await s.run(30); assert.deepEqual(got.slice(1), [["bad", "e1", true], ["bad", "e2", true]]);
const m = { time: 0, body: "{}", signature: sign("k", 0, "{}") }; assert.ok(verify("k", m, 1000)); assert.ok(!verify("x", m, 0)); assert.ok(!verify("k", { ...m, body: "{ }" }, 0)); assert.ok(!verify("k", m, 999_999)); assert.ok(!verify("k", { ...m, signature: "ab" }, 0));
```

The **time is inside the signature**, so nobody can send an old message again. Compare in constant time, or an attacker can guess it letter by letter. Strict order has a price: one bad event stops those behind it. Many providers choose no order and send a number instead.

### Count events per minute when they arrive late (windows and watermarks).
```js windows.js
class WindowCounter {
  #open = new Map();
  #newest = -Infinity;
  late = 0;
  constructor({ size, allowed, emit }) {
    Object.assign(this, { size, allowed, emit });
  }

  add(key, time) {
    const start = Math.floor(time / this.size) * this.size;
    if (start + this.size <= this.#newest - this.allowed) {
      this.late++;
      return;
    } // this window is closed
    if (!this.#open.has(start)) this.#open.set(start, new Map());
    const counts = this.#open.get(start);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    this.#newest = Math.max(this.#newest, time);
    this.#close(this.#newest - this.allowed);
  }
  #close(watermark) {
    for (const start of [...this.#open.keys()].sort((a, b) => a - b)) {
      if (start + this.size > watermark) break;
      this.emit({ start, counts: Object.fromEntries(this.#open.get(start)) });
      this.#open.delete(start);
    }
  }
  flush() {
    this.#close(Infinity);
  }
}
```

```test
const out = []; const w = new WindowCounter({ size: 60, allowed: 10, emit: (x) => out.push(x) }); w.add("a", 5); w.add("a", 61); w.add("b", 59); assert.equal(out.length, 0); w.add("a", 70); assert.deepEqual(out, [{ start: 0, counts: { a: 1, b: 1 } }]); w.add("a", 30); assert.equal(w.late, 1); w.flush(); assert.deepEqual(out[1], { start: 60, counts: { a: 2 } });
```

The event at 59 came after the one at 61 and is still counted. The one at 30 came too late. Count late ones and watch that number: it tells you if `allowed` is too small. A quiet stream never closes its window, so a timer must also push the watermark on.

## Products, the hard version

### Design the control of several elevators. *
Give each call to the lift that would **cost the least**, and let each then work as in the single one. The cost is passed in.

```js dispatcher.js
class Lift {
  constructor(id, floor = 0) {
    Object.assign(this, { id, floor, direction: 0, stops: new Set(), broken: false });
  }

  costOf(floor, direction) {
    // floors to travel until it gets there
    const d = Math.abs(floor - this.floor);
    if (!this.direction || !this.stops.size) return d;
    const ahead = (floor - this.floor) * this.direction >= 0;
    if (ahead && direction === this.direction) return d + this.stops.size; // on the way
    const end =
      this.direction > 0
        ? Math.max(...this.stops, this.floor)
        : Math.min(...this.stops, this.floor);
    // first to the end, then back
    return Math.abs(end - this.floor) + Math.abs(end - floor) + this.stops.size;
  }
  step() {
    if (this.broken || !this.stops.size) {
      this.direction = 0;
      return;
    }
    if (this.stops.delete(this.floor)) return; // doors open
    if (
      !this.direction ||
      ![...this.stops].some((f) => (f - this.floor) * this.direction > 0)
    )
      this.direction =
        [...this.stops].some((f) => f > this.floor) && this.direction !== 1 ? 1 : -1;
    this.floor += this.direction;
  }
}

class Building {
  constructor(lifts, cost = (lift, floor, dir) => lift.costOf(floor, dir)) {
    Object.assign(this, { lifts, cost });
  }
  call(floor, direction) {
    const working = this.lifts.filter((l) => !l.broken);
    if (!working.length) throw new Error("No lift works");
    const best = working.reduce((a, b) =>
      this.cost(b, floor, direction) < this.cost(a, floor, direction) ? b : a,
    );
    best.stops.add(floor);
    return best.id;
  }
  breakDown(id) {
    // give its work to the others
    const lift = this.lifts.find((l) => l.id === id),
      work = [...lift.stops];
    lift.broken = true;
    lift.stops.clear();
    return work.map((f) => this.call(f, 1));
  }
}
```

```test
const a = new Lift("a", 0), b = new Lift("b", 10), B = new Building([a, b]); assert.equal(B.call(8, -1), "b"); assert.equal(B.call(2, 1), "a"); for (let i = 0; i < 20; i++) { a.step(); b.step(); } assert.deepEqual([a.floor, b.floor, a.stops.size, b.stops.size], [2, 8, 0, 0]); a.stops.add(9); a.step(); assert.equal(a.direction, 1); assert.equal(B.call(5, 1), "a"); assert.equal(B.call(1, 1), "b"); for (let i = 0; i < 40; i++) { a.step(); b.step(); } assert.equal(a.floor, 9); assert.equal(b.floor, 1); a.stops.add(3); assert.deepEqual(B.breakDown("a"), ["b"]); b.broken = true; assert.throws(() => B.call(1, 1));
```

**What people compare:** average wait, longest wait, energy. "Least cost" can let one floor wait for ever, so raise the weight of old calls. **In the morning** everyone goes up from the ground: send free lifts there. If people choose their floor **outside**, put those with the same floor together.

### Chess: is the king in check, and is it mate? *
**In check:** does any enemy piece attack the king's field? **Allowed moves:** try each, and drop those after which my own king is in check. None left: mate if in check, otherwise a draw.

```js chess.js
const DIRS = {
  rook: [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  bishop: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  knight: [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ],
};
DIRS.queen = DIRS.king = [...DIRS.rook, ...DIRS.bishop];
const KIND = { r: "rook", b: "bishop", n: "knight", q: "queen", k: "king", p: "pawn" };
const inside = (r, c) => r >= 0 && c >= 0 && r < 8 && c < 8;
const isWhite = (p) => p === p.toUpperCase();

class Chess {
  constructor(rows) {
    this.b = rows.map((r) => [...r]);
  } // capital letters are white, "." is empty
  *pieces(white) {
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++)
        if (this.b[r][c] !== "." && isWhite(this.b[r][c]) === white) yield [r, c];
  }

  *reach(r, c, attacks = false) {
    // where a piece can go, kings aside
    const p = this.b[r][c],
      white = isWhite(p),
      kind = KIND[p.toLowerCase()];
    if (kind === "pawn") {
      const d = white ? -1 : 1;
      for (const x of [c - 1, c + 1])
        if (
          inside(r + d, x) &&
          (attacks || (this.b[r + d][x] !== "." && isWhite(this.b[r + d][x]) !== white))
        )
          yield [r + d, x];
      if (attacks || !inside(r + d, c) || this.b[r + d][c] !== ".") return;
      yield [r + d, c];
      if (r === (white ? 6 : 1) && this.b[r + 2 * d][c] === ".") yield [r + 2 * d, c];
      return;
    }
    const far = kind === "king" || kind === "knight" ? 1 : 8;
    for (const [dr, dc] of DIRS[kind])
      for (let i = 1; i <= far; i++) {
        const y = r + dr * i,
          x = c + dc * i;
        if (!inside(y, x)) break;
        if (this.b[y][x] === ".") {
          yield [y, x];
          continue;
        }
        if (isWhite(this.b[y][x]) !== white) yield [y, x];
        break;
      }
  }
  inCheck(white) {
    const king = [...this.pieces(white)].find(
      ([r, c]) => this.b[r][c].toLowerCase() === "k",
    );
    return [...this.pieces(!white)].some(([r, c]) =>
      [...this.reach(r, c, true)].some(([y, x]) => y === king[0] && x === king[1]),
    );
  }
  legal(white) {
    const out = [];
    for (const [r, c] of [...this.pieces(white)])
      for (const [y, x] of [...this.reach(r, c)]) {
        const taken = this.b[y][x];
        this.b[y][x] = this.b[r][c];
        this.b[r][c] = "."; // try
        if (!this.inCheck(white)) out.push([r, c, y, x]);
        this.b[r][c] = this.b[y][x];
        this.b[y][x] = taken; // take back
      }
    return out;
  }
  status(white) {
    return this.legal(white).length
      ? this.inCheck(white)
        ? "check"
        : "playing"
      : this.inCheck(white)
        ? "mate"
        : "draw";
  }
}
```

```test
const start = ["rnbqkbnr", "pppppppp", "........", "........", "........", "........", "PPPPPPPP", "RNBQKBNR"]; assert.equal(new Chess(start).legal(true).length, 20); assert.equal(new Chess(["rnb.kbnr", "pppp.ppp", "........", "....p...", "......Pq", ".....P..", "PPPPP..P", "RNBQKBNR"]).status(true), "mate"); assert.equal(new Chess([".......k", ".....Q..", "......K.", "........", "........", "........", "........", "........"]).status(false), "draw"); const pin = new Chess(["....r..k", "........", "........", "........", "........", "........", "....R...", "....K..."]); assert.ok(pin.legal(true).filter((m) => m[0] === 6).every((m) => m[3] === 4)); assert.equal(pin.status(true), "playing"); assert.equal(new Chess(["....r..k", "........", "........", "........", "........", "........", "........", "....K..."]).status(true), "check");
```

Trying a move and looking is short and covers **pinned** pieces by itself. Castling, taking "in passing" and the 50-move rule need the **past**, so the game keeps the list of moves. The test of 20 moves from the start is a well-known check; after three half-moves it is 8,902.

### Splitwise: settle all debts with the fewest payments.
Largest to largest is at most n − 1. To do better, find **groups that add up to zero**: each group of size k needs k − 1 payments. So: fewest payments = people − most groups.

```js fewest-payments.js
function fewestPayments(balances) {
  // { ana: 50, bo: -50, … }
  const people = Object.values(balances).filter((x) => x !== 0),
    n = people.length;
  if (n > 20) throw new Error("Too many people for the exact answer");
  const sum = new Array(1 << n).fill(0),
    groups = new Array(1 << n).fill(0);
  for (let set = 1; set < 1 << n; set++) {
    const low = 31 - Math.clz32(set & -set);
    sum[set] = sum[set & (set - 1)] + people[low];
    for (let i = 0; i < n; i++)
      if (set & (1 << i)) groups[set] = Math.max(groups[set], groups[set ^ (1 << i)]);
    if (sum[set] === 0) groups[set]++; // one more group is complete
  }
  if (sum.at(-1)) throw new Error("Balances must add up to zero");
  return n - groups.at(-1);
}
```

```test
assert.equal(fewestPayments({ a: 10, b: -10, c: 5, d: -5 }), 2); assert.equal(fewestPayments({ a: 50, b: 30, c: -40, d: -40 }), 3); assert.equal(fewestPayments({ a: 5, b: 5, c: -10, d: 7, e: -7, f: 0 }), 3); assert.equal(fewestPayments({}), 0); assert.throws(() => fewestPayments({ a: 1 }));
```

O(2ⁿ × n), so good for about 20 people. The problem is NP-hard. In the product the simple way is enough, and people prefer to pay **friends they know** over saving one payment.

### Design a route finder for a map with live traffic.
Dijkstra with a **guess** of what is left (A*). As long as the guess is never too high, the answer is right, and it looks at far fewer places.

```js route.js
class RoadMap {
  #roads = new Map();
  #at = new Map();
  place(name, x, y) {
    this.#at.set(name, [x, y]);
    this.#roads.set(name, new Map());
  }
  road(a, b, km, kmh) {
    for (const [p, q] of [
      [a, b],
      [b, a],
    ])
      this.#roads.get(p).set(q, { km, kmh, now: kmh });
  }
  traffic(a, b, kmh) {
    this.#roads.get(a).get(b).now = kmh;
  } // one direction, 0 = closed

  route(from, to, { guess = true, top = 120 } = {}) {
    const [tx, ty] = this.#at.get(to),
      left = (p) => {
        const [x, y] = this.#at.get(p);
        return guess ? Math.hypot(tx - x, ty - y) / top : 0;
      };
    const time = new Map([[from, 0]]),
      before = new Map(),
      done = new Set(),
      open = new Set([from]);
    while (open.size) {
      let p = null;
      for (const q of open)
        // a heap in real life
        if (p === null || time.get(q) + left(q) < time.get(p) + left(p)) p = q;
      open.delete(p);
      if (p === to) {
        const path = [to];
        while (before.has(path[0])) path.unshift(before.get(path[0]));
        return { path, minutes: Math.round(time.get(to) * 60), looked: done.size };
      }
      done.add(p);
      for (const [q, r] of this.#roads.get(p)) {
        const t = time.get(p) + r.km / r.now;
        if (!done.has(q) && r.now > 0 && t < (time.get(q) ?? Infinity)) {
          time.set(q, t);
          before.set(q, p);
          open.add(q);
        }
      }
    }
    return null;
  }
}
```

```test
const m = new RoadMap(); m.place("A", 0, 0); m.place("B", 10, 0); m.place("C", 20, 0); m.place("D", 10, 10); m.road("A", "B", 10, 60); m.road("B", "C", 10, 60); m.road("A", "D", 15, 60); m.road("D", "C", 15, 60); assert.deepEqual(m.route("A", "C").path, ["A", "B", "C"]); m.traffic("B", "C", 10); assert.deepEqual(m.route("A", "C").path, ["A", "D", "C"]); assert.equal(m.route("A", "C").minutes, 30); assert.deepEqual(m.route("C", "A").path, ["C", "B", "A"]); m.traffic("D", "C", 0); m.traffic("B", "C", 0); assert.equal(m.route("A", "C"), null);
const g = new RoadMap(); for (let x = 0; x < 15; x++) for (let y = 0; y < 15; y++) g.place(`${x},${y}`, x, y); for (let x = 0; x < 15; x++) for (let y = 0; y < 15; y++) { if (x < 14) g.road(`${x},${y}`, `${x + 1},${y}`, 1 + ((x * y) % 3), 60); if (y < 14) g.road(`${x},${y}`, `${x},${y + 1}`, 1 + ((x + y) % 2), 60); } const a = g.route("2,7", "9,7"), d = g.route("2,7", "9,7", { guess: false }); assert.equal(a.minutes, d.minutes); assert.ok(a.looked < d.looked);
```

The guess is "straight line at the highest speed allowed", which can never be too long. For a whole country this is still too slow, so short cuts are prepared in advance: see [Google Maps](#hld-hard).

### Design an in-memory table with indexes and a small query language.
```js table.js
class Table {
  #rows = new Map();
  #indexes = new Map();
  #next = 1;
  constructor(columns) {
    this.columns = columns;
  } // { name: "string", age: "number" }

  createIndex(column) {
    const index = new Map();
    this.#indexes.set(column, index);
    for (const [id, row] of this.#rows) this.#link(index, row[column], id);
  }
  #link(index, value, id) {
    if (!index.has(value)) index.set(value, new Set());
    index.get(value).add(id);
  }

  insert(row) {
    for (const [c, type] of Object.entries(this.columns))
      if (typeof row[c] !== type) throw new Error(`${c} must be a ${type}`);
    const id = this.#next++;
    this.#rows.set(id, { id, ...row });
    for (const [c, index] of this.#indexes) this.#link(index, row[c], id);
    return id;
  }
  delete(id) {
    const row = this.#rows.get(id);
    if (!row) return false;
    for (const [c, index] of this.#indexes) index.get(row[c]).delete(id);
    return this.#rows.delete(id);
  }

  select({ where = [], orderBy, limit = Infinity } = {}) {
    // where: [["city", "=", "Pune"], ["age", ">", 30]]
    const test = {
      "=": (a, b) => a === b,
      ">": (a, b) => a > b,
      "<": (a, b) => a < b,
      "!=": (a, b) => a !== b,
    };
    const usable = where
      .filter(([c, op]) => op === "=" && this.#indexes.has(c))
      .map(([c, , v]) => this.#indexes.get(c).get(v) ?? new Set());
    const start = usable.sort((a, b) => a.size - b.size)[0]; // the index that leaves fewest
    const source = start
      ? [...start].map((id) => this.#rows.get(id))
      : [...this.#rows.values()];
    const found = source.filter((r) => where.every(([c, op, v]) => test[op](r[c], v)));
    if (orderBy)
      found.sort((a, b) =>
        a[orderBy] < b[orderBy] ? -1 : a[orderBy] > b[orderBy] ? 1 : 0,
      );
    return { rows: found.slice(0, limit), looked: source.length };
  }
}
```

```test
const t = new Table({ name: "string", city: "string", age: "number" }); for (let i = 0; i < 100; i++) t.insert({ name: "n" + i, city: i % 10 ? "Pune" : "Goa", age: i }); const q = { where: [["city", "=", "Goa"], ["age", ">", 50]], orderBy: "age", limit: 2 }; let r = t.select(q); assert.deepEqual(r.rows.map((x) => x.age), [60, 70]); assert.equal(r.looked, 100); t.createIndex("city"); r = t.select(q); assert.deepEqual(r.rows.map((x) => x.age), [60, 70]); assert.equal(r.looked, 10); assert.ok(t.delete(r.rows[0].id)); assert.ok(!t.delete(r.rows[0].id)); assert.deepEqual(t.select(q).rows.map((x) => x.age), [70, 80]); assert.throws(() => t.insert({ name: 1 })); assert.equal(t.select({ where: [["city", "=", "X"]] }).looked, 0);
```

`looked` shows what an index is worth: 10 rows instead of 100. Choosing the smallest index is a tiny **query planner**. **Next:** ranges need a sorted index (skip list or B-tree). Joins: build a hash map of the smaller table.

### Design a distributed lock client with fencing (and show why it is needed). *
```js fencing.js
class LockServer {
  #locks = new Map();
  #token = 0;
  constructor(now) {
    this.now = now;
  }
  acquire(name, owner, ttl) {
    const l = this.#locks.get(name);
    if (l && l.until > this.now() && l.owner !== owner) return null;
    this.#locks.set(name, { owner, until: this.now() + ttl });
    return ++this.#token; // only ever grows
  }
  release(name, owner) {
    if (this.#locks.get(name)?.owner === owner) this.#locks.delete(name);
  } // only my own
}

class SafeStorage {
  #highest = 0;
  value = null;
  write(value, token) {
    if (token < this.#highest)
      throw new Error(`Old lock ${token}, already saw ${this.#highest}`);
    this.#highest = token;
    this.value = value;
  }
}
```

```test
let t = 0; const s = new LockServer(() => t), disk = new SafeStorage(); const a = s.acquire("job", "A", 10); assert.equal(s.acquire("job", "B", 10), null); t = 11; const b = s.acquire("job", "B", 10); assert.ok(b > a); disk.write("from B", b); assert.throws(() => disk.write("from A, late", a), /Old lock/); assert.equal(disk.value, "from B"); s.release("job", "A"); assert.equal(s.acquire("job", "C", 10), null); s.release("job", "B"); assert.ok(s.acquire("job", "C", 10));
```

A was paused longer than its lock lasted and woke up **thinking it still had it**. No expiry time can prevent that. Only the storage can. Notice `release` too: without checking the owner, A would free B's lock.

### Design a cache that keeps working when the database is slow or down.
The three ideas from before, in one class. This is what you would really use.

```js resilient-cache.js
class ResilientCache {
  #map = new Map();
  #loading = new Map();
  constructor({ load, freshMs, staleMs, max = 1000, now = Date.now }) {
    Object.assign(this, { load, freshMs, staleMs, max, now });
  }

  async get(key) {
    const e = this.#map.get(key),
      age = e ? this.now() - e.at : Infinity;
    if (e) {
      this.#map.delete(key);
      this.#map.set(key, e);
    } // used just now
    if (age < this.freshMs) return e.value;
    const loading = this.#load(key);
    if (age < this.freshMs + this.staleMs) {
      loading.catch(() => {});
      return e.value;
    } // old, but at once
    return loading;
  }
  #load(key) {
    if (!this.#loading.has(key)) {
      this.#loading.set(
        key,
        (async () => {
          try {
            const value = await this.load(key);
            this.#map.delete(key);
            this.#map.set(key, { value, at: this.now() });
            if (this.#map.size > this.max) this.#map.delete(this.#map.keys().next().value);
            return value;
          } finally {
            this.#loading.delete(key);
          }
        })(),
      );
    }
    return this.#loading.get(key);
  }
}
```

```test
let t = 0, n = 0, down = false; const c = new ResilientCache({ freshMs: 10, staleMs: 100, max: 2, now: () => t, load: async (k) => { n++; await null; if (down) throw new Error("db"); return k + n; } }); const tick = () => new Promise((r) => setTimeout(r, 1)); assert.deepEqual(await Promise.all([c.get("a"), c.get("a")]), ["a1", "a1"]); t = 9; assert.equal(await c.get("a"), "a1"); assert.equal(n, 1); t = 10; assert.equal(await c.get("a"), "a1"); await tick(); assert.equal(await c.get("a"), "a2"); down = true; t = 50; assert.equal(await c.get("a"), "a2"); await tick(); assert.equal(await c.get("a"), "a2"); await tick(); t = 999; await assert.rejects(c.get("a"), /db/); down = false; await c.get("b"); await c.get("c"); await c.get("d"); const before = n; await c.get("c"); assert.equal(n, before);
```

When the database is down, users still get the old value for `staleMs`. That turns an outage into "a bit out of date". Caution: after each failure the next request tries again at once, so put a circuit breaker around `load`.

## Design judgement

### The interviewer changes a requirement in the middle. How do you react? *
That is the real test. Say three things: **what changes**, **what stays**, and where.

"Prices now depend on the day? Then only the price rule is new. Ticket and spot stay. I pass in the date, which I already have on the ticket."

If the design does **not** fit, say so and repair it: "I assumed one vehicle per spot. I change `taken` to a list." Forcing it in with an `if` in four places is what costs marks, not having guessed wrong.

### You inherit a 3,000-line class with no tests. How do you change it safely? *
1. **Pin down what it does now:** tests that record today's results, also the odd ones.
2. Find the **edges:** clock, database, network. Pass them in, with the old ones as default.
3. Take out one thing at a time, starting with **pure calculation**, as it is the easiest to test.
4. Small steps, each released alone. Never mix tidying with new behaviour in one change.
5. Stop when it is good enough for the change you need.

Rewriting from scratch loses all the small fixes nobody wrote down. Do it only for parts you can compare side by side.

### When is a design pattern the wrong choice?
- There is only **one** case and no sign of a second. A factory for one class is noise.
- The language already has it: a function is a strategy, a module is a singleton, `for…of` is an iterator.
- It moves the problem: twelve observers calling each other is harder to follow than four plain lines.

Test: can someone new answer "what happens when I press Pay?" by reading from top to bottom? If not, the pattern costs more than it gives. Being able to say "**here I would not use one**" is a strong sign.

### How would you turn your in-memory solution into a real service? *
1. **Saving:** repository classes instead of maps. What must change together goes in **one transaction**.
2. **Many at once:** replace "check, then set" by a conditional update or a unique key. The locks in memory do not help with two servers.
3. **API** with idempotency keys for everything that creates.
4. **Time:** holds that end are checked when reading, plus a cleaning job.
5. **Events** by an outbox for what others need to know.
6. **Watch:** how long, how many errors, and business numbers such as "seats held but not bought".

The classes in the middle, with the rules, stay as they are. That they can is the proof of a good design. See [L06](#l06).

### How do you review someone else's design in an interview?
Go from what matters to what does not:

1. **Is it right?** Two at once, half-way failures, empty and full.
2. **Who owns the data?** Can anyone change it from outside?
3. **What will change,** and how many places does that touch?
4. **Can it be tested** without a network and a clock?
5. Names and size of methods.

Say what is good first, and mean it. Ask before judging: "what happens if two people call this?" lets them find it. Say which things **must** be fixed and which are your taste.
