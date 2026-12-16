id: lld-medium
part: Part V · LLD interview questions
num: D2
title: D2 · LLD: medium
heading: LLD interview questions: medium
level: Medium

The machine coding round. Each problem has the idea, working code, its cost, and the change the interviewer asks for next. Try it yourself for 30 minutes before you open the answer.

## More patterns

### Explain chain of responsibility with code. *
A request goes through a row of handlers. Each may answer, change it, or pass it on. It is how web middleware works.

```js middleware.js
class Pipeline {
  #steps = [];
  use(fn) {
    this.#steps.push(fn);
    return this;
  }
  run(request) {
    const call = (i) =>
      i < this.#steps.length ? this.#steps[i](request, () => call(i + 1)) : undefined;
    return call(0);
  }
}

const needLogin = (req, next) => (req.user ? next() : { status: 401 });
const timed = (req, next) => ({ ...next(), tookMs: 1 });
const hello = (req) => ({ status: 200, body: `Hello ${req.user}` });
```

```test
const p = new Pipeline().use(timed).use(needLogin).use(hello); assert.deepEqual(p.run({ user: "Ana" }), { status: 200, body: "Hello Ana", tookMs: 1 }); assert.deepEqual(p.run({}), { status: 401, tookMs: 1 }); assert.equal(new Pipeline().run({}), undefined);
```

Because each step **calls** the next, it can also act on the way back, as `timed` does. Other uses: approval levels, support tickets, the notes in an ATM.

### Explain the composite pattern with code. *
A group and a single thing are used in the same way. It fits every **tree**: folders, menus, teams.

```js composite.js
class File {
  constructor(name, bytes) {
    Object.assign(this, { name, bytes });
  }
  size() {
    return this.bytes;
  }
}
class Folder {
  #items = [];
  constructor(name) {
    this.name = name;
  }
  add(...items) {
    this.#items.push(...items);
    return this;
  }
  size() {
    return this.#items.reduce((sum, i) => sum + i.size(), 0);
  }
}
```

```test
const root = new Folder("/").add(new File("a", 10), new Folder("b").add(new File("c", 5), new Folder("empty"))); assert.equal(root.size(), 15);
```

The caller never asks "are you a file or a folder?". **Next:** asking size often? Keep it in each folder and update the parents on change.

### What is the memento pattern, and how does it differ from command for undo?
**Memento** saves a picture of the **state** and puts it back. **Command** saves the **action** and how to reverse it.

Memento is simple and always right, but costs memory for each step. Command is small, but every action needs a correct opposite, which is hard for things like "replace all". Many editors do both: commands, with a full picture every hundred steps.

### What is the mediator pattern?
Many objects that all talk to each other make n² links. A mediator stands in the middle, and everyone talks only to it. A chat room, or the tower at an airport: planes talk to the tower and not to each other.

**Observer** spreads news without caring who hears. A **mediator** knows the parts and decides. The danger is that it grows until it holds all the logic.

### What is the flyweight pattern?
When there are very many similar objects, **share** the part that is the same. A game with a million trees: picture and shape are shared per kind, only place and size are per tree.

```js trees.js
const kinds = new Map();
const kindOf = (name, picture) => {
  if (!kinds.has(name)) kinds.set(name, Object.freeze({ name, picture }));
  return kinds.get(name);
};
const plant = (x, y, name) => ({ x, y, kind: kindOf(name, `${name}.png`) });
```

```test
const a = plant(1, 1, "oak"), b = plant(2, 2, "oak"); assert.equal(a.kind, b.kind); assert.equal(kinds.size, 1);
```

The shared part must **never change**. Java's small `Integer` values and text constants work like this.

### What is the visitor pattern, and when is it worth it?
It adds a new **operation** to a set of classes without touching them. Each class has one method `accept(v)`, and the visitor has one method per class.

Worth it when the **classes are fixed** and operations keep coming: a syntax tree with print, check, optimise. If new classes keep coming, it is the wrong way round, as each forces a change in all visitors. In JavaScript a `switch` on a `type` field often does the same with less.

### What is the specification pattern?
Rules as small objects that can be joined with and, or, not.

```js spec.js
const and =
  (...rules) =>
  (x) =>
    rules.every((r) => r(x));
const or =
  (...rules) =>
  (x) =>
    rules.some((r) => r(x));
const not = (rule) => (x) => !rule(x);

const cheaperThan = (max) => (p) => p.price < max;
const inStock = (p) => p.stock > 0;
const brand = (name) => (p) => p.brand === name;

const wanted = and(inStock, cheaperThan(1000), not(brand("Acme")));
```

```test
const P = [{ price: 500, stock: 1, brand: "Zed" }, { price: 500, stock: 0, brand: "Zed" }, { price: 10, stock: 3, brand: "Acme" }]; assert.deepEqual(P.filter(wanted), [P[0]]); assert.equal(P.filter(or(brand("Acme"), inStock)).length, 2);
```

Good for product filters, who may see what, and discount conditions. It answers "how would you add a new filter?" before it is asked.

## Caches and limits

### Implement an LRU cache with a hash map and a linked list. *
The map finds the node at once. The doubly linked list keeps the order: newest at the front, oldest at the back. Two **dummy ends** remove all the special cases for an empty list.

```js lru.js
class LRUCache {
  #map = new Map();
  #head = {};
  #tail = {};

  constructor(capacity) {
    this.capacity = capacity;
    this.#head.next = this.#tail;
    this.#tail.prev = this.#head;
  }

  #remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  #addFirst(node) {
    node.next = this.#head.next;
    node.prev = this.#head;
    this.#head.next.prev = node;
    this.#head.next = node;
  }

  get(key) {
    const node = this.#map.get(key);
    if (!node) return undefined;
    this.#remove(node);
    this.#addFirst(node);
    return node.value;
  }

  set(key, value) {
    if (this.capacity <= 0) return;
    const old = this.#map.get(key);
    if (old) {
      old.value = value;
      this.get(key);
      return;
    }
    if (this.#map.size === this.capacity) {
      const last = this.#tail.prev;
      this.#remove(last);
      this.#map.delete(last.key); // this is why a node stores its key
    }
    const node = { key, value };
    this.#map.set(key, node);
    this.#addFirst(node);
  }
}
```

```test
const c = new LRUCache(2); c.set(1, 1); c.set(2, 2); assert.equal(c.get(1), 1); c.set(3, 3); assert.equal(c.get(2), undefined); c.set(1, 10); c.set(4, 4); assert.equal(c.get(3), undefined); assert.equal(c.get(1), 10); assert.equal(c.get(4), 4); const z = new LRUCache(0); z.set(1, 1); assert.equal(z.get(1), undefined);
```

**Cost:** O(1) for both, O(capacity) space. **Next:** many threads: even `get` changes the list, so a read lock is not enough. Split into 16 small caches by hash, each with its own lock.

### Implement an LFU cache with constant time for all actions. *
Keep one **group per use count**. Each group remembers its order, so within the same count the oldest goes first. Keep the smallest count in a variable.

```js lfu.js
class LFUCache {
  #items = new Map(); // key -> { value, count }
  #groups = new Map(); // count -> Set of keys, oldest first
  #least = 0;
  constructor(capacity) {
    this.capacity = capacity;
  }

  #touch(key, item) {
    const group = this.#groups.get(item.count);
    group.delete(key);
    if (!group.size) {
      this.#groups.delete(item.count);
      if (this.#least === item.count) this.#least++;
    }
    item.count++;
    this.#put(key, item.count);
  }

  #put(key, count) {
    if (!this.#groups.has(count)) this.#groups.set(count, new Set());
    this.#groups.get(count).add(key);
  }

  get(key) {
    const item = this.#items.get(key);
    if (!item) return undefined;
    this.#touch(key, item);
    return item.value;
  }

  set(key, value) {
    if (this.capacity <= 0) return;
    const item = this.#items.get(key);
    if (item) {
      item.value = value;
      this.#touch(key, item);
      return;
    }
    if (this.#items.size === this.capacity) {
      const group = this.#groups.get(this.#least),
        oldest = group.values().next().value;
      group.delete(oldest);
      if (!group.size) this.#groups.delete(this.#least);
      this.#items.delete(oldest);
    }
    this.#items.set(key, { value, count: 1 });
    this.#put(key, 1);
    this.#least = 1;
  }
}
```

```test
const c = new LFUCache(2); c.set(1, 1); c.set(2, 2); assert.equal(c.get(1), 1); c.set(3, 3); assert.equal(c.get(2), undefined); assert.equal(c.get(3), 3); c.set(4, 4); assert.equal(c.get(1), undefined); assert.equal(c.get(3), 3); assert.equal(c.get(4), 4);
```

Why may `#least` simply go up by one? The key we just used moved to the next count, so that group is never empty. **Next:** old favourites never leave: halve all counts from time to time.

### Implement a cache where entries expire (TTL). *
Remove in **two ways**: when someone asks for an old one (lazy), and by sweeping now and then, or entries nobody asks for stay for ever.

```js ttl-cache.js
class TtlCache {
  #map = new Map();
  constructor(now = Date.now) {
    this.now = now;
  }
  set(key, value, ttl) {
    this.#map.set(key, { value, until: this.now() + ttl });
  }
  get(key) {
    const e = this.#map.get(key);
    if (!e) return undefined;
    if (e.until <= this.now()) {
      this.#map.delete(key);
      return undefined;
    }
    return e.value;
  }
  sweep() {
    for (const [key, e] of this.#map) if (e.until <= this.now()) this.#map.delete(key);
    return this.#map.size;
  }
}
```

```test
let t = 0; const c = new TtlCache(() => t); c.set("a", 1, 10); c.set("b", 2, 20); t = 9; assert.equal(c.get("a"), 1); t = 10; assert.equal(c.get("a"), undefined); c.set("c", 3, 100); t = 50; assert.equal(c.sweep(), 1);
```

**Next:** a million entries make the sweep slow: look at a small random part each time (as Redis does), or keep a heap sorted by expiry.

### Implement a cache that loads each missing key only once. *
Fifty callers ask for the same missing key. Keep the **promise** and not the value: the first starts the work, the others wait for the same promise.

```js single-flight.js
class LoadingCache {
  #values = new Map();
  #running = new Map();
  constructor(load) {
    this.load = load;
  }

  async get(key) {
    if (this.#values.has(key)) return this.#values.get(key);
    if (!this.#running.has(key)) {
      const work = Promise.resolve(this.load(key))
        .then((v) => {
          this.#values.set(key, v);
          return v;
        })
        .finally(() => this.#running.delete(key)); // also after an error, so the next can try
      this.#running.set(key, work);
    }
    return this.#running.get(key);
  }
}
```

```test
let n = 0; const c = new LoadingCache(async (k) => { n++; await new Promise((r) => setTimeout(r, 5)); if (k === "bad" && n < 3) throw new Error("x"); return k + "!"; }); assert.deepEqual(await Promise.all([c.get("a"), c.get("a"), c.get("a")]), ["a!", "a!", "a!"]); assert.equal(n, 1); const r = await Promise.allSettled([c.get("bad"), c.get("bad")]); assert.ok(r.every((x) => x.status === "rejected")); assert.equal(n, 2); assert.equal(await c.get("bad"), "bad!");
```

This is the answer to a **cache stampede** inside one process. Saving an error for ever is the usual bug here.

### Implement a token bucket rate limiter. *
A bucket holds up to `capacity` tokens and refills at a steady rate. Each request takes one. You need no timer: work out the refill **when asked**.

```js token-bucket.js
class TokenBucket {
  #tokens;
  #last;
  constructor({ capacity, perSecond, now = Date.now }) {
    Object.assign(this, { capacity, perSecond, now });
    this.#tokens = capacity;
    this.#last = now();
  }
  take(n = 1) {
    const t = this.now();
    this.#tokens = Math.min(
      this.capacity,
      this.#tokens + ((t - this.#last) / 1000) * this.perSecond,
    );
    this.#last = t;
    if (this.#tokens < n)
      return {
        ok: false,
        retryMs: Math.ceil(((n - this.#tokens) / this.perSecond) * 1000),
      };
    this.#tokens -= n;
    return { ok: true };
  }
}

class Limiter {
  // one bucket per user
  #buckets = new Map();
  constructor(options) {
    this.options = options;
  }
  allow(user) {
    if (!this.#buckets.has(user)) this.#buckets.set(user, new TokenBucket(this.options));
    return this.#buckets.get(user).take().ok;
  }
}
```

```test
let t = 0; const b = new TokenBucket({ capacity: 2, perSecond: 1, now: () => t }); assert.ok(b.take().ok); assert.ok(b.take().ok); assert.deepEqual(b.take(), { ok: false, retryMs: 1000 }); t = 500; assert.equal(b.take().retryMs, 500); t = 1000; assert.ok(b.take().ok); t = 99999; b.take(); b.take(); assert.ok(!b.take().ok);
const l = new Limiter({ capacity: 1, perSecond: 1, now: () => t }); assert.ok(l.allow("a")); assert.ok(!l.allow("a")); assert.ok(l.allow("b"));
```

Two numbers per user, O(1). **Next:** remove buckets of users who went away (a full bucket can be deleted at any time). Several servers: the same sum in a Redis script, as in [L03](#l03).

### Implement a sliding window rate limiter. *
**Exact:** keep the time of each request. **Cheap:** keep two counts and weigh the last window by how much of it still counts.

```js sliding-window.js
class ExactWindow {
  #times = [];
  constructor(limit, ms) {
    Object.assign(this, { limit, ms });
  }
  allow(now) {
    while (this.#times.length && this.#times[0] <= now - this.ms) this.#times.shift();
    if (this.#times.length >= this.limit) return false;
    this.#times.push(now);
    return true;
  }
}

class CheapWindow {
  #window = 0;
  #count = 0;
  #before = 0;
  constructor(limit, ms) {
    Object.assign(this, { limit, ms });
  }
  allow(now) {
    const w = Math.floor(now / this.ms);
    if (w !== this.#window) {
      this.#before = w === this.#window + 1 ? this.#count : 0;
      this.#count = 0;
      this.#window = w;
    }
    const part = 1 - (now % this.ms) / this.ms; // how much of the last window still counts
    if (this.#before * part + this.#count >= this.limit) return false;
    this.#count++;
    return true;
  }
}
```

```test
const e = new ExactWindow(2, 100); assert.ok(e.allow(0)); assert.ok(e.allow(50)); assert.ok(!e.allow(99)); assert.ok(e.allow(100)); assert.ok(!e.allow(149)); assert.ok(e.allow(150));
const c = new CheapWindow(10, 100); for (let i = 0; i < 10; i++) assert.ok(c.allow(90)); assert.ok(!c.allow(95)); assert.ok(!c.allow(100)); let n = 0; for (let i = 0; i < 20; i++) n += c.allow(150); assert.equal(n, 5); assert.ok(c.allow(1000));
```

Exact needs memory for each request. Cheap needs **two numbers** and is wrong by very little in practice, which is why large systems use it.

### Implement consistent hashing with virtual nodes. *
Points on a ring in a sorted list. A key goes to the next point clockwise, found by binary search.

```js hash-ring.js
const hash = (text) => {
  // FNV-1a with a final mix
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
};

class HashRing {
  #points = []; // sorted [position, node]
  constructor(nodes = [], copies = 150) {
    this.copies = copies;
    nodes.forEach((n) => this.add(n));
  }
  add(node) {
    for (let i = 0; i < this.copies; i++) this.#points.push([hash(`${node}#${i}`), node]);
    this.#points.sort((a, b) => a[0] - b[0]);
  }
  remove(node) {
    this.#points = this.#points.filter((p) => p[1] !== node);
  }
  find(key) {
    if (!this.#points.length) return null;
    const h = hash(key);
    let lo = 0,
      hi = this.#points.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.#points[mid][0] < h) lo = mid + 1;
      else hi = mid;
    }
    return this.#points[lo % this.#points.length][1]; // past the end: back to the start
  }
}
```

```test
const r = new HashRing(["a", "b", "c", "d"]); const keys = Array.from({ length: 20000 }, (_, i) => "key" + i); const before = keys.map((k) => r.find(k)); const n = {}; before.forEach((x) => { n[x] = (n[x] ?? 0) + 1; }); for (const x of "abcd") assert.ok(n[x] > 3500 && n[x] < 6500, JSON.stringify(n)); r.add("e"); const after = keys.map((k) => r.find(k)); const moved = after.filter((x, i) => x !== before[i]); assert.ok(moved.every((x) => x === "e")); assert.ok(moved.length > 2500 && moved.length < 5500, String(moved.length)); r.remove("e"); assert.deepEqual(keys.map((k) => r.find(k)), before); assert.equal(new HashRing().find("x"), null);
```

With 4 nodes and one added, about **1 in 5** keys move, and all of them to the new node. **Next:** three copies: walk on until you have three **different** machines.

### Implement a Bloom filter.
Several hashes set bits. If any bit is missing, the item was **certainly** never added.

```js bloom.js
class BloomFilter {
  #bits;
  #m;
  #k;
  constructor(items, errorRate = 0.01) {
    this.#m = Math.ceil((-items * Math.log(errorRate)) / Math.LN2 ** 2);
    this.#k = Math.max(1, Math.round((this.#m / items) * Math.LN2));
    this.#bits = new Uint8Array(Math.ceil(this.#m / 8));
  }
  *#places(text) {
    // two hashes make all k
    let a = 2166136261,
      b = 5381;
    for (const ch of text) {
      const c = ch.codePointAt(0);
      a = Math.imul(a ^ c, 16777619);
      b = (Math.imul(b, 33) + c) | 0;
    }
    a = (a ^ (a >>> 15)) >>> 0;
    b = (b | 1) >>> 0;
    for (let i = 0; i < this.#k; i++) yield (a + i * b) % this.#m;
  }
  add(text) {
    for (const p of this.#places(text)) this.#bits[p >> 3] |= 1 << (p & 7);
  }
  mayHave(text) {
    for (const p of this.#places(text))
      if (!(this.#bits[p >> 3] & (1 << (p & 7)))) return false;
    return true;
  }
}
```

```test
const b = new BloomFilter(5000); for (let i = 0; i < 5000; i++) b.add("user" + i); for (let i = 0; i < 5000; i++) assert.ok(b.mayHave("user" + i)); let wrong = 0; for (let i = 0; i < 10000; i++) wrong += b.mayHave("other" + i); assert.ok(wrong < 400, String(wrong));
```

About 10 bits per item for 1% wrong yeses, whatever the item's length. You cannot delete, because a bit may belong to several items; use small counters instead of bits for that.

## Staying up, in code

### Implement a circuit breaker. *
Three states: **closed** (normal), **open** (refuse at once), **half-open** (let one test through).

```js circuit-breaker.js
class CircuitBreaker {
  state = "closed";
  #fails = 0;
  #openedAt = 0;
  #testing = false;

  constructor(fn, { maxFails = 3, waitMs = 1000, now = Date.now } = {}) {
    Object.assign(this, { fn, maxFails, waitMs, now });
  }

  async call(...args) {
    if (this.state === "open" && this.now() - this.#openedAt >= this.waitMs)
      this.state = "half-open";
    if (this.state === "open" || (this.state === "half-open" && this.#testing))
      throw new Error("Circuit is open");

    this.#testing = this.state === "half-open";
    try {
      const result = await this.fn(...args);
      this.state = "closed";
      this.#fails = 0;
      return result;
    } catch (e) {
      if (this.state === "half-open" || ++this.#fails >= this.maxFails) {
        this.state = "open";
        this.#openedAt = this.now();
      }
      throw e;
    } finally {
      this.#testing = false;
    }
  }
}
```

```test
let t = 0, bad = true, n = 0; const b = new CircuitBreaker(async () => { n++; if (bad) throw new Error("down"); return "ok"; }, { maxFails: 2, waitMs: 100, now: () => t }); const fails = (re) => assert.rejects(b.call(), re); await fails(/down/); await fails(/down/); assert.equal(b.state, "open"); await fails(/open/); assert.equal(n, 2); t = 100; await fails(/down/); assert.equal(b.state, "open"); t = 150; await fails(/open/); t = 200; bad = false; const r = await Promise.allSettled([b.call(), b.call()]); assert.deepEqual(r.map((x) => x.status), ["fulfilled", "rejected"]); assert.equal(b.state, "closed"); assert.equal(await b.call(), "ok");
```

**Next:** three failures in a row is easy to fool. Better: failures as a **share** of the last 20 calls. And do not count "404" as a failure: the service is fine.

### Implement retry with growing waits and randomness. *
```js retry.js
async function retry(
  fn,
  {
    tries = 3,
    baseMs = 100,
    maxMs = 5000,
    canRetry = () => true,
    random = Math.random,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  } = {},
) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (e) {
      if (attempt >= tries || !canRetry(e)) throw e;
      await sleep(random() * Math.min(maxMs, baseMs * 2 ** (attempt - 1)));
    }
  }
}
```

```test
const waits = []; const o = { tries: 4, baseMs: 100, maxMs: 250, random: () => 1, sleep: async (ms) => waits.push(ms) }; assert.equal(await retry(async (n) => { if (n < 4) throw new Error("no"); return n; }, o), 4); assert.deepEqual(waits, [100, 200, 250]); let n = 0; await assert.rejects(retry(async () => { n++; throw new Error("bad input"); }, { ...o, canRetry: (e) => e.message !== "bad input" })); assert.equal(n, 1);
```

The wait is **random between zero and the limit**, so a thousand clients do not come back at the same moment. Only for calls that are safe to repeat.

### Add a timeout to any async call, and stop the work.
`Promise.race` alone gives up waiting, but the work goes on. Pass a **signal** so it can really stop.

```js with-timeout.js
async function withTimeout(fn, ms) {
  const stop = new AbortController();
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => {
      stop.abort();
      reject(new Error(`Took longer than ${ms} ms`));
    }, ms);
  });
  try {
    return await Promise.race([fn(stop.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}
```

```test
let stopped = false; await assert.rejects(withTimeout((s) => new Promise(() => s.addEventListener("abort", () => { stopped = true; })), 10), /longer/); assert.ok(stopped); assert.equal(await withTimeout(async () => 5, 50), 5); await assert.rejects(withTimeout(async () => { throw new Error("own"); }, 50), /own/);
```

`fetch(url, { signal })` understands it directly. Clearing the timer matters: otherwise thousands of finished calls leave timers behind.

### Run many tasks, but at most N at the same time. *
A very common practical question. Start N **workers** that each take the next task until none are left.

```js pool.js
async function runLimited(tasks, limit) {
  const results = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const i = next++; // no await between reading and adding: safe
      results[i] = await tasks[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return results;
}
```

```test
let now = 0, most = 0; const tasks = Array.from({ length: 10 }, (_, i) => async () => { most = Math.max(most, ++now); await new Promise((r) => setTimeout(r, 5)); now--; return i * i; }); assert.deepEqual(await runLimited(tasks, 3), tasks.map((_, i) => i * i)); assert.equal(most, 3); assert.deepEqual(await runLimited([], 3), []);
```

Results keep the order of the tasks. **Next:** one fails: here everything stops. To go on, catch inside the worker and store the error.

## Many at once

### What is the difference between a mutex and a semaphore? *
A **mutex** lets one in, and the one who locked must unlock. A **semaphore** has N permits, and anyone may give one back.

Mutex: protect a balance. Semaphore: at most 10 connections. A semaphore with one permit looks like a mutex, but has no owner, so a wrong `release` by someone else goes unnoticed.

```js semaphore.js
class Semaphore {
  #free;
  #waiting = [];
  constructor(permits) {
    this.#free = permits;
  }
  async acquire() {
    if (this.#free > 0) {
      this.#free--;
      return;
    }
    await new Promise((go) => this.#waiting.push(go));
  }
  release() {
    const next = this.#waiting.shift();
    if (next) next();
    else this.#free++; // hand the permit straight to the next one
  }
  async with(fn) {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }
}
```

```test
const s = new Semaphore(1); let money = 100; const take = () => s.with(async () => { const m = money; await new Promise((r) => setTimeout(r, 1)); if (m >= 60) { money = m - 60; return true; } return false; }); assert.deepEqual(await Promise.all([take(), take()]), [true, false]); assert.equal(money, 40); await assert.rejects(s.with(async () => { throw new Error("x"); })); assert.equal(await s.with(async () => 1), 1);
```

Handing over directly keeps it **fair**: nobody who just arrived can jump the line.

### What is a deadlock, and how do you prevent it? *
Two threads each hold what the other needs. All four must be true at once: only one can hold it, holding while waiting, no taking away, and a circle of waiting. Break **one**:

- **Always lock in the same order**, for example the smaller account id first. This is the usual answer.
- Take all locks together or none.
- `tryLock` with a time limit: give up, release, try again.
- Best: need only one lock.

**Livelock:** both step aside again and again and nobody passes. **Starvation:** one never gets its turn. Randomness fixes the first, a fair queue the second.

### Implement a bounded blocking queue (producer and consumer). *
Producers wait when it is full, consumers wait when it is empty. The limit is what gives you **backpressure**.

```js blocking-queue.js
class BlockingQueue {
  #items = [];
  #takers = [];
  #putters = [];
  constructor(limit) {
    this.limit = limit;
  }

  async put(item) {
    if (this.#takers.length) {
      this.#takers.shift()(item);
      return;
    } // someone waits: give it directly
    if (this.#items.length < this.limit) {
      this.#items.push(item);
      return;
    }
    await new Promise((done) => this.#putters.push({ item, done }));
  }

  async take() {
    if (this.#items.length) {
      const item = this.#items.shift();
      const waiting = this.#putters.shift();
      if (waiting) {
        this.#items.push(waiting.item);
        waiting.done();
      }
      return item;
    }
    return new Promise((got) => this.#takers.push(got));
  }
}
```

```test
const q = new BlockingQueue(2), out = []; let put = 0; const producer = (async () => { for (let i = 0; i < 6; i++) { await q.put(i); put++; } })(); await new Promise((r) => setTimeout(r, 5)); assert.equal(put, 2); for (let i = 0; i < 6; i++) out.push(await q.take()); await producer; assert.deepEqual(out, [0, 1, 2, 3, 4, 5]); const t = q.take(); await q.put("x"); assert.equal(await t, "x");
```

In Java: a lock with two conditions, `notFull` and `notEmpty`, and **`while`**, not `if`, around each wait, because a thread can wake without reason.

### Implement a read-write lock.
Many may read together, a writer is alone. If readers keep coming, a writer could wait for ever, so **a waiting writer blocks new readers**.

```js rw-lock.js
class ReadWriteLock {
  #readers = 0;
  #writing = false;
  #queue = []; // { write, go }

  #next() {
    while (this.#queue.length) {
      const { write, go } = this.#queue[0];
      if (this.#writing || (write && this.#readers)) return;
      this.#queue.shift();
      if (write) this.#writing = true;
      else this.#readers++;
      go();
    }
  }
  #enter(write) {
    return new Promise((go) => {
      this.#queue.push({ write, go });
      this.#next();
    });
  }

  async read(fn) {
    await this.#enter(false);
    try {
      return await fn();
    } finally {
      this.#readers--;
      this.#next();
    }
  }
  async write(fn) {
    await this.#enter(true);
    try {
      return await fn();
    } finally {
      this.#writing = false;
      this.#next();
    }
  }
}
```

```test
const l = new ReadWriteLock(), log = []; const job = (n) => async () => { log.push(n + "+"); await new Promise((r) => setTimeout(r, 3)); log.push(n + "-"); }; await Promise.all([l.read(job("a")), l.read(job("b")), l.write(job("W")), l.read(job("c"))]); assert.deepEqual(log, ["a+", "b+", "a-", "b-", "W+", "W-", "c+", "c-"]);
```

First come, first served, with readers side by side. Worth it only when reads are many **and** long. For very short reads a plain lock is faster.

### Design a thread pool. *
- **Parts:** a queue with a limit, N workers that loop "take, run", and a handle for the result.
- **Size:** for calculation, about the number of cores. For waiting on others, cores × (1 + waiting time ÷ working time).
- **Queue full:** refuse, or let the caller run it itself, which slows the caller down. Never an endless queue.
- **A task throws:** catch it in the worker, put it in the handle. Otherwise the worker dies and the pool shrinks silently.
- **Closing:** take no more, finish what is there, then stop. `shutdownNow` interrupts.
- **Deadlock inside:** a task waits for another task in the same full pool. Use separate pools.

In JavaScript the same shape is the "at most N" question above.

### Design a connection pool. *
```js connection-pool.js
class Pool {
  #idle = [];
  #waiting = [];
  #count = 0;
  constructor({ create, isAlive = () => true, max = 5, waitMs = 1000 }) {
    Object.assign(this, { create, isAlive, max, waitMs });
  }

  async acquire() {
    while (this.#idle.length) {
      const c = this.#idle.pop();
      if (this.isAlive(c)) return c;
      this.#count--; // broken: throw away, maybe make a new one
    }
    if (this.#count < this.max) {
      this.#count++; // count it before the await, or two callers pass
      try {
        return await this.create();
      } catch (e) {
        this.#count--;
        throw e;
      }
    }
    return new Promise((got, fail) => {
      const w = {
        got,
        timer: setTimeout(() => {
          this.#waiting.splice(this.#waiting.indexOf(w), 1);
          fail(new Error("No connection free"));
        }, this.waitMs),
      };
      this.#waiting.push(w);
    });
  }

  release(c) {
    const w = this.#waiting.shift();
    if (!w) {
      this.#idle.push(c);
      return;
    }
    clearTimeout(w.timer);
    w.got(c);
  }

  async use(fn) {
    const c = await this.acquire();
    try {
      return await fn(c);
    } finally {
      this.release(c);
    }
  }
}
```

```test
let made = 0; const p = new Pool({ create: async () => ({ id: ++made, ok: true }), isAlive: (c) => c.ok, max: 2, waitMs: 10 }); const [a, b] = await Promise.all([p.acquire(), p.acquire()]); await assert.rejects(p.acquire(), /free/); const w = p.acquire(); p.release(a); assert.equal(await w, a); p.release(a); a.ok = false; assert.equal((await p.acquire()).id, 3); p.release(b); await assert.rejects(p.use(async () => { throw new Error("q"); }), /q/); assert.equal(await p.use(async (c) => c.id), 2);
```

`use()` is the important one: people **forget to give back**, and then the pool is empty after an hour. **Next:** close connections that are idle or old, and log who holds one for too long.

### Two threads print odd and even numbers in turn. How? *
The point is **waiting for your turn** without burning CPU. In Java: one lock, one flag, `while (notMyTurn) wait()`, print, flip, `notifyAll()`. In JavaScript the same with two semaphores that hand over to each other:

```js odd-even.js
class Turn {
  #open;
  #wait;
  constructor(open) {
    this.#open = open;
  }
  async take() {
    if (!this.#open)
      await new Promise((go) => {
        this.#wait = go;
      });
    this.#open = false;
  }
  give() {
    this.#open = true;
    this.#wait?.();
    this.#wait = null;
  }
}

async function printInTurn(max) {
  const out = [],
    odd = new Turn(true),
    even = new Turn(false);
  const run = async (from, mine, other) => {
    for (let n = from; n <= max; n += 2) {
      await mine.take();
      out.push(n);
      other.give();
    }
  };
  await Promise.all([run(1, odd, even), run(2, even, odd)]);
  return out;
}
```

```test
assert.deepEqual(await printInTurn(7), [1, 2, 3, 4, 5, 6, 7]); assert.deepEqual(await printInTurn(2), [1, 2]);
```

With three threads: three turns in a circle. The same answer solves "print FooBar", "ABC in order" and "FizzBuzz with four threads".

### What is compare-and-swap, and what is the ABA problem?
**CAS** is one step by the processor: "if the value is still 5, make it 6, and tell me if it worked". A counter without a lock: read, calculate, CAS, and try again if it failed.

**ABA:** you read A, someone changes it to B and back to A. Your CAS succeeds though things have changed, which breaks linked lists that reuse nodes. Fix: compare a **version number** too. It is the same idea as the `version` column in a database.

CAS is fast with few clashes. With many, everyone tries again and again, and a lock or split counters are better.

## Machine coding: parking, lifts, bookings

### Design a parking lot with floors, vehicle sizes and prices. *
**Ask:** can a small vehicle use a large spot? Prices by hour or day? One entrance or many?

**What varies:** how to choose a spot, how to price. Both are passed in.

```js parking-lot.js
const SIZE = { bike: 1, car: 2, truck: 3 };

class ParkingLot {
  #spots;
  #tickets = new Map();
  #plates = new Set();
  #next = 1;

  constructor(floors, { choose = nearest, price = hourly({ 1: 10, 2: 40, 3: 100 }) } = {}) {
    this.#spots = floors.flatMap((sizes, floor) =>
      sizes.map((size, i) => ({ id: `${floor}-${i}`, floor, size, taken: false })),
    );
    Object.assign(this, { choose, price });
  }

  enter(type, plate, now) {
    const size = SIZE[type];
    if (!size) throw new Error(`Unknown vehicle ${type}`);
    if (this.#plates.has(plate)) throw new Error("Already inside");
    const spot = this.choose(this.#spots.filter((s) => !s.taken && s.size >= size));
    if (!spot) throw new Error("No spot free");
    spot.taken = true;
    this.#plates.add(plate);
    const ticket = Object.freeze({
      id: this.#next++,
      plate,
      size,
      spotId: spot.id,
      from: now,
    });
    this.#tickets.set(ticket.id, { ticket, spot });
    return ticket;
  }

  leave(id, now) {
    const found = this.#tickets.get(id);
    if (!found) throw new Error("Unknown ticket");
    const { ticket, spot } = found;
    const fee = this.price(ticket, now);
    this.#tickets.delete(id);
    this.#plates.delete(ticket.plate);
    spot.taken = false;
    return fee;
  }
}

// smallest that fits, then lowest floor: keeps the large ones free for trucks
const nearest = (free) => free.sort((a, b) => a.size - b.size || a.floor - b.floor)[0];

const hourly = (rates) => (ticket, now) =>
  Math.max(1, Math.ceil((now - ticket.from) / 3_600_000)) * rates[ticket.size];
const dailyMax = (rule, max) => (ticket, now) => {
  const day = 86_400_000,
    days = Math.floor((now - ticket.from) / day),
    rest = (now - ticket.from) % day;
  return (
    days * max +
    (rest || !days ? Math.min(max, rule({ ...ticket, from: now - rest }, now)) : 0)
  );
};
```

```test
const H = 3_600_000; const p = new ParkingLot([[3, 1], [2]]); const b = p.enter("bike", "B1", 0); assert.equal(b.spotId, "0-1"); const c = p.enter("car", "C1", 0); assert.equal(c.spotId, "1-0"); assert.throws(() => p.enter("car", "C1", 0), /inside/); const c2 = p.enter("car", "C2", 0); assert.equal(c2.spotId, "0-0"); assert.throws(() => p.enter("truck", "T", 0), /free/); assert.equal(p.leave(c.id, 2.5 * H), 120); assert.throws(() => p.leave(c.id, 0)); p.enter("car", "C1", 0);
const r = dailyMax(hourly({ 2: 40 }), 300); const t = { size: 2, from: 0 }; assert.equal(r(t, 0), 40); assert.equal(r(t, 3 * H), 120); assert.equal(r(t, 20 * H), 300); assert.equal(r(t, 24 * H), 300); assert.equal(r(t, 26 * H), 380);
```

**Cost:** finding a spot is O(n) here. With a list of free spots per size it is O(1). **Next:** electric spots: give a spot a set of features and filter on them. Several gates: choosing and taking must be **one locked step**. State changes are in [L04](#l04).

### Design an elevator for one shaft. *
**Rule:** go on in one direction while someone there wants it, then turn. Like a disk arm. First come first served would send it up and down past everyone.

```js elevator.js
class Elevator {
  floor = 0;
  direction = 0; // 1 up, -1 down, 0 waiting
  #stops = new Set(); // floors pressed inside
  #calls = { 1: new Set(), "-1": new Set() }; // pressed outside, by direction
  opened = [];

  press(floor) {
    this.#stops.add(floor);
  }
  call(floor, direction) {
    this.#calls[direction].add(floor);
  }

  #wanted() {
    return [...this.#stops, ...this.#calls[1], ...this.#calls[-1]];
  }

  step() {
    const ahead = (d) => this.#wanted().some((f) => (f - this.floor) * d > 0);
    if (!this.#wanted().length) {
      this.direction = 0;
      return;
    }
    if (!this.direction)
      this.direction = ahead(1)
        ? 1
        : ahead(-1)
          ? -1
          : this.#calls[-1].has(this.floor)
            ? -1
            : 1;

    if (!ahead(this.direction) && !this.#stopsHere(this.direction)) this.direction *= -1;
    if (this.#stopsHere(this.direction)) {
      this.#stops.delete(this.floor);
      this.#calls[this.direction].delete(this.floor);
      this.opened.push(this.floor);
      return; // opening takes one step
    }
    if (ahead(this.direction)) this.floor += this.direction;
  }
  #stopsHere(d) {
    return this.#stops.has(this.floor) || this.#calls[d].has(this.floor);
  }
}
```

```test
const run = (e, n = 60) => { for (let i = 0; i < n; i++) e.step(); return e.opened; };
let e = new Elevator(); e.press(5); e.press(3); assert.deepEqual(run(e), [3, 5]); assert.equal(e.direction, 0); e.press(1); assert.deepEqual(run(e), [3, 5, 1]);
e = new Elevator(); e.press(5); e.call(3, -1); assert.deepEqual(run(e), [5, 3]);
e = new Elevator(); e.call(4, 1); e.call(2, 1); e.call(6, -1); assert.deepEqual(run(e), [2, 4, 6]);
e = new Elevator(); e.call(0, 1); assert.deepEqual(run(e), [0]);
```

The detail to point out: someone on floor 3 who wants to go **down** is not picked up on the way up. **Next:** several lifts, see the [hard chapter](#lld-hard). Too heavy: stop only for buttons inside. Fire: a state that ignores all calls and goes to the ground floor.

### Design movie seat booking where two people cannot get the same seat. *
Three states per seat: free, **held until a time**, sold. Check all seats first, then change all.

```js seat-booking.js
class Show {
  #seats = new Map();
  constructor(seats, { holdMs = 300_000, now = Date.now } = {}) {
    seats.forEach((s) => this.#seats.set(s, { state: "free" }));
    Object.assign(this, { holdMs, now });
  }

  #freeFor(seat, user) {
    const s = this.#seats.get(seat);
    if (!s) throw new Error(`No seat ${seat}`);
    return (
      s.state === "free" ||
      (s.state === "held" && (s.until <= this.now() || s.user === user))
    );
  }

  hold(user, seats) {
    // all or none
    if (!seats.every((s) => this.#freeFor(s, user))) return false;
    const until = this.now() + this.holdMs;
    seats.forEach((s) => this.#seats.set(s, { state: "held", user, until }));
    return true;
  }

  confirm(user, seats) {
    // after payment
    const mine = seats.every((s) => {
      const x = this.#seats.get(s);
      return x?.state === "held" && x.user === user && x.until > this.now();
    });
    if (!mine) return false; // caller gives the money back
    seats.forEach((s) => this.#seats.set(s, { state: "sold", user }));
    return true;
  }

  free() {
    return [...this.#seats.keys()].filter((s) => this.#freeFor(s, null));
  }
}
```

```test
let t = 0; const s = new Show(["A1", "A2", "A3"], { holdMs: 100, now: () => t }); assert.ok(s.hold("ana", ["A1", "A2"])); assert.ok(!s.hold("bo", ["A2", "A3"])); assert.deepEqual(s.free(), ["A3"]); assert.ok(!s.confirm("bo", ["A1"])); t = 100; assert.ok(!s.confirm("ana", ["A1", "A2"])); assert.ok(s.hold("bo", ["A2"])); assert.ok(s.confirm("bo", ["A2"])); t = 999; assert.ok(!s.hold("ana", ["A2"])); assert.deepEqual(s.free(), ["A1", "A3"]); assert.throws(() => s.hold("x", ["Z"]));
```

An old hold needs **no cleaning job**: it simply counts as free. There is no `await` between checking and taking, so in JavaScript it is safe. With threads: one lock per show. Over several servers: the SQL from the [HLD chapter](#hld-medium).

### Design a meeting room booking system. *
Two times overlap if **`a.start < b.end` and `b.start < a.end`**. Ending at 10 and starting at 10 is fine. Keep each room's bookings sorted, then only the neighbours matter.

```js rooms.js
class Rooms {
  #rooms = new Map(); // name -> { seats, bookings sorted by start }
  addRoom(name, seats) {
    this.#rooms.set(name, { name, seats, bookings: [] });
  }

  #place(list, start) {
    // first booking that starts at or after `start`
    let lo = 0,
      hi = list.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (list[m].start < start) lo = m + 1;
      else hi = m;
    }
    return lo;
  }
  #isFree(room, start, end) {
    const i = this.#place(room.bookings, start);
    return !(room.bookings[i]?.start < end) && !(room.bookings[i - 1]?.end > start);
  }

  book(start, end, people) {
    if (start >= end) throw new Error("It must end after it starts");
    const room = [...this.#rooms.values()]
      .filter((r) => r.seats >= people && this.#isFree(r, start, end))
      .sort((a, b) => a.seats - b.seats)[0]; // smallest that fits
    if (!room) return null;
    const booking = { room: room.name, start, end };
    room.bookings.splice(this.#place(room.bookings, start), 0, booking);
    return booking;
  }
  cancel(booking) {
    const list = this.#rooms.get(booking.room).bookings,
      i = list.indexOf(booking);
    if (i >= 0) list.splice(i, 1);
    return i >= 0;
  }
}
```

```test
const r = new Rooms(); r.addRoom("big", 10); r.addRoom("small", 4); assert.equal(r.book(9, 10, 3).room, "small"); assert.equal(r.book(10, 11, 3).room, "small"); const b = r.book(9, 11, 2); assert.equal(b.room, "big"); assert.equal(r.book(9, 10, 2), null); assert.equal(r.book(8, 9, 8).room, "big"); assert.ok(r.cancel(b)); assert.ok(!r.cancel(b)); assert.equal(r.book(8, 12, 2), null); assert.equal(r.book(9, 12, 2).room, "big"); assert.throws(() => r.book(5, 5, 1));
```

O(log n) to check a room. **Next:** repeating meetings: save the rule and test the coming dates. "How many rooms are needed at least?": sort starts and ends, count how many run together.

### Find common free time for a group of people. *
Put all busy times in one list, sort, join those that touch, and the **gaps** are the answer.

```js free-time.js
function freeTimes(calendars, { from, to, minutes }) {
  const busy = calendars.flat().sort((a, b) => a[0] - b[0]);
  const free = [];
  let end = from; // busy up to here
  for (const [s, e] of [...busy, [to, to]]) {
    const gapEnd = Math.min(s, to);
    if (gapEnd - end >= minutes) free.push([end, gapEnd]);
    end = Math.max(end, e);
  }
  return free;
}
```

```test
const a = [[540, 600], [660, 720]], b = [[590, 630], [800, 900]]; assert.deepEqual(freeTimes([a, b], { from: 540, to: 1020, minutes: 30 }), [[630, 660], [720, 800], [900, 1020]]); assert.deepEqual(freeTimes([], { from: 0, to: 60, minutes: 30 }), [[0, 60]]); assert.deepEqual(freeTimes([[[0, 2000]]], { from: 10, to: 60, minutes: 1 }), []);
```

O(n log n). The trap is a short meeting **inside** a long one: that is why `end` takes the larger of the two. Work in UTC and change to each person's time zone only for showing.

### Design a hotel booking system with room types. *
Guests book a **type**, and get a room number when they arrive. So count per type and night.

```js hotel.js
class Hotel {
  #total;
  #used = new Map();
  #bookings = new Map();
  #next = 1;
  constructor(total) {
    this.#total = total;
  } // { double: 2, suite: 1 }

  *#nights(from, to) {
    for (let d = from; d < to; d++) yield d;
  } // the leaving day is free
  #key(type, day) {
    return `${type}:${day}`;
  }

  free(type, from, to) {
    let most = 0; // rooms in use on the busiest night
    for (const d of this.#nights(from, to))
      most = Math.max(most, this.#used.get(this.#key(type, d)) ?? 0);
    return (this.#total[type] ?? 0) - most;
  }
  book(guest, type, from, to, rooms = 1) {
    if (from >= to) throw new Error("At least one night");
    if (this.free(type, from, to) < rooms) return null;
    this.#change(type, from, to, rooms);
    const id = this.#next++;
    this.#bookings.set(id, { guest, type, from, to, rooms });
    return id;
  }
  cancel(id) {
    const b = this.#bookings.get(id);
    if (!b) return false;
    this.#bookings.delete(id);
    this.#change(b.type, b.from, b.to, -b.rooms);
    return true;
  }
  #change(type, from, to, by) {
    for (const d of this.#nights(from, to))
      this.#used.set(this.#key(type, d), (this.#used.get(this.#key(type, d)) ?? 0) + by);
  }
}
```

```test
const h = new Hotel({ double: 2 }); const a = h.book("a", "double", 1, 4); assert.ok(h.book("b", "double", 3, 5)); assert.equal(h.book("c", "double", 2, 4), null); assert.ok(h.book("c", "double", 4, 6)); assert.equal(h.free("double", 1, 3), 1); assert.ok(h.cancel(a)); assert.ok(!h.cancel(a)); assert.equal(h.free("double", 1, 3), 2); assert.equal(h.free("suite", 1, 2), 0); assert.throws(() => h.book("x", "double", 3, 3));
```

**Next:** prices that change by day: a function per night, summed. Overbooking: `total × 1.05`. Cancelling rules: pass in "how much do I get back, how many days before".

### Design a taxi booking system (the classes behind Uber). *
```js taxi.js
const NEXT = {
  asked: ["matched", "cancelled"],
  matched: ["started", "cancelled"],
  started: ["ended"],
  ended: [],
  cancelled: [],
};
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

class Trip {
  state = "asked";
  driver = null;
  constructor(rider, from, to) {
    Object.assign(this, { rider, from, to });
  }
  go(state) {
    if (!NEXT[this.state].includes(state))
      throw new Error(`Cannot go from ${this.state} to ${state}`);
    this.state = state;
  }
}

class Dispatcher {
  #drivers = new Map();
  constructor({
    choose = (list, trip) =>
      list.sort((a, b) => distance(a.at, trip.from) - distance(b.at, trip.from))[0],
    fare = (trip) => Math.round(50 + 12 * distance(trip.from, trip.to)),
    maxKm = 5,
  } = {}) {
    Object.assign(this, { choose, fare, maxKm });
  }
  online(id, at) {
    this.#drivers.set(id, { id, at, free: true });
  }

  request(rider, from, to) {
    const trip = new Trip(rider, from, to);
    const near = [...this.#drivers.values()].filter(
      (d) => d.free && distance(d.at, from) <= this.maxKm,
    );
    const driver = this.choose(near, trip);
    if (!driver) {
      trip.go("cancelled");
      return trip;
    }
    driver.free = false;
    trip.driver = driver.id;
    trip.go("matched");
    return trip;
  }
  start(trip) {
    trip.go("started");
  }
  end(trip) {
    trip.go("ended");
    this.#release(trip, trip.to);
    return this.fare(trip);
  }
  cancel(trip) {
    trip.go("cancelled");
    this.#release(trip);
  }
  #release(trip, at) {
    const d = this.#drivers.get(trip.driver);
    d.free = true;
    if (at) d.at = at;
  }
}
```

```test
const d = new Dispatcher(); d.online("x", [0, 0]); d.online("y", [3, 0]); const t = d.request("r", [1, 0], [1, 10]); assert.equal(t.driver, "x"); const u = d.request("s", [1, 0], [0, 0]); assert.equal(u.driver, "y"); assert.equal(d.request("q", [1, 0], [0, 0]).state, "cancelled"); assert.throws(() => d.end(t)); d.start(t); assert.throws(() => d.cancel(t)); assert.equal(d.end(t), 170); d.cancel(u); assert.equal(d.request("q", [1, 9], [0, 0]).driver, "x");
```

Three places to change, as functions: **whom to choose, what it costs, how far to look**. The table of states stops every wrong step in one line. **Next:** a driver says no: keep whom you asked and take the next. Finding quickly: cells of a grid instead of all drivers.

### Design Splitwise: who owes whom. *
One number per pair of people is enough, with "A owes B" being minus "B owes A". How to split is passed in.

```js splitwise.js
const equal = (total, people) => {
  const each = Math.floor(total / people.length),
    rest = total - each * people.length;
  return people.map((p, i) => [p, each + (i < rest ? 1 : 0)]); // 100 ÷ 3 = 34, 33, 33
};
const exact = (shares) => (total) => {
  if (Object.values(shares).reduce((a, b) => a + b, 0) !== total)
    throw new Error("Shares do not add up");
  return Object.entries(shares);
};

class Splitwise {
  #net = new Map(); // person -> plus: gets money, minus: owes
  #add(p, x) {
    this.#net.set(p, (this.#net.get(p) ?? 0) + x);
  }

  spend(payer, total, people, split = equal) {
    const shares = split(total, people);
    this.#add(payer, total);
    for (const [person, share] of shares) this.#add(person, -share);
  }
  pay(from, to, amount) {
    this.#add(from, amount);
    this.#add(to, -amount);
  }
  balance(p) {
    return this.#net.get(p) ?? 0;
  }

  settle() {
    // the largest debtor pays the largest creditor
    const people = [...this.#net].map(([p, x]) => ({ p, x })),
      out = [];
    for (;;) {
      people.sort((a, b) => a.x - b.x);
      const low = people[0],
        high = people.at(-1);
      if (!low || !low.x) return out;
      const amount = Math.min(-low.x, high.x);
      out.push([low.p, high.p, amount]);
      low.x += amount;
      high.x -= amount;
    }
  }
}
```

```test
const s = new Splitwise(); s.spend("ana", 100, ["ana", "bo", "cy"]); assert.equal(s.balance("ana"), 66); s.spend("bo", 60, ["ana", "bo"], exact({ ana: 50, bo: 10 })); assert.equal(s.balance("bo"), 17); assert.deepEqual(s.settle(), [["cy", "bo", 17], ["cy", "ana", 16]]); s.pay("cy", "ana", 16); s.pay("cy", "bo", 17); assert.deepEqual(s.settle(), []); assert.throws(() => s.spend("a", 10, [], exact({ a: 9 }))); assert.equal(s.balance("cy"), 0);
```

At most **n − 1 payments**. The true minimum is a hard problem (splitting into groups that add up to zero) and only sensible for few people; that version is in the [hard chapter](#lld-hard). More in [L05](#l05).

## Machine coding: games

### Design Connect Four.
Only the **last piece** can make a win, so look only from there, in four directions, both ways.

```js connect-four.js
class ConnectFour {
  #cols;
  turn = 1;
  winner = 0;
  constructor(width = 7, height = 6) {
    Object.assign(this, { width, height });
    this.#cols = Array.from({ length: width }, () => []);
  }
  #at(c, r) {
    return this.#cols[c]?.[r];
  }

  drop(c) {
    if (this.winner) throw new Error("The game is over");
    const col = this.#cols[c];
    if (!col || col.length === this.height) throw new Error("You cannot play there");
    col.push(this.turn);
    const r = col.length - 1;
    const run = (dc, dr) => {
      let n = 0;
      while (this.#at(c + dc * (n + 1), r + dr * (n + 1)) === this.turn) n++;
      return n;
    };
    if (
      [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ].some(([a, b]) => 1 + run(a, b) + run(-a, -b) >= 4)
    )
      this.winner = this.turn;
    this.turn = 3 - this.turn;
    return this.winner;
  }
}
```

```test
let g = new ConnectFour(); for (const c of [0, 0, 1, 1, 2, 2]) assert.equal(g.drop(c), 0); assert.equal(g.drop(3), 1); assert.throws(() => g.drop(4)); g = new ConnectFour(); let w; for (const c of [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]) w = g.drop(c); assert.equal(w, 1); g = new ConnectFour(); for (let i = 0; i < 6; i++) g.drop(0); assert.throws(() => g.drop(0)); assert.throws(() => g.drop(9));
```

Each move O(1). The same trick works for five in a row.

### Design the Snake game. *
The body is a list of cells. Each step: add a new head, take away the tail unless it ate. A **set** tells at once if the head bites the body.

```js snake.js
const MOVE = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };

class SnakeGame {
  #body = [[0, 0]];
  #cells = new Set(["0,0"]);
  #food;
  score = 0;
  over = false;
  constructor(height, width, food) {
    Object.assign(this, { height, width });
    this.#food = [...food];
  }

  step(dir) {
    if (this.over) return -1;
    const [r, c] = this.#body[0],
      head = [r + MOVE[dir][0], c + MOVE[dir][1]];
    const eats = this.#food[0] && String(this.#food[0]) === String(head);
    if (eats) {
      this.#food.shift();
      this.score++;
    } else this.#cells.delete(String(this.#body.pop())); // the tail leaves first
    const out =
      head[0] < 0 || head[1] < 0 || head[0] >= this.height || head[1] >= this.width;
    if (out || this.#cells.has(String(head))) {
      this.over = true;
      return -1;
    }
    this.#body.unshift(head);
    this.#cells.add(String(head));
    return this.score;
  }
}
```

```test
const g = new SnakeGame(2, 3, [[1, 2], [0, 1]]); assert.deepEqual(["R", "D", "R", "U", "L", "U"].map((d) => g.step(d)), [0, 0, 1, 1, 2, -1]); assert.equal(g.step("R"), -1);
const h = new SnakeGame(2, 2, [[0, 1], [1, 1], [1, 0]]); assert.deepEqual(["R", "D", "L", "U"].map((d) => h.step(d)), [1, 2, 3, 3]);
```

**The order matters:** remove the tail before checking, as the head may move where the tail just was. `unshift` is O(n); for a very long snake use a circular buffer.

### Design Minesweeper.
Opening an empty cell opens all around it, again and again. Use a **stack** and not recursion, or a large board overflows.

```js minesweeper.js
class Minesweeper {
  #mines;
  #open = new Set();
  #flags = new Set();
  state = "playing";
  constructor(rows, cols, mines) {
    Object.assign(this, { rows, cols });
    this.#mines = new Set(mines.map(([r, c]) => r * cols + c));
  }

  *#around(i) {
    const r = Math.floor(i / this.cols),
      c = i % this.cols;
    for (let y = r - 1; y <= r + 1; y++)
      for (let x = c - 1; x <= c + 1; x++)
        if (y >= 0 && x >= 0 && y < this.rows && x < this.cols && (y !== r || x !== c))
          yield y * this.cols + x;
  }
  number(i) {
    return [...this.#around(i)].filter((n) => this.#mines.has(n)).length;
  }

  flag(r, c) {
    const i = r * this.cols + c;
    if (!this.#flags.delete(i) && !this.#open.has(i)) this.#flags.add(i);
  }

  open(r, c) {
    const start = r * this.cols + c;
    if (this.state !== "playing" || this.#flags.has(start)) return this.state;
    if (this.#mines.has(start)) return (this.state = "lost");
    const todo = [start];
    while (todo.length) {
      const i = todo.pop();
      if (this.#open.has(i) || this.#flags.has(i)) continue;
      this.#open.add(i);
      if (this.number(i) === 0) todo.push(...this.#around(i));
    }
    if (this.#open.size === this.rows * this.cols - this.#mines.size) this.state = "won";
    return this.state;
  }
  get opened() {
    return this.#open.size;
  }
}
```

```test
let g = new Minesweeper(3, 3, [[0, 0]]); assert.equal(g.number(4), 1); assert.equal(g.open(2, 2), "won"); assert.equal(g.opened, 8); g = new Minesweeper(3, 3, [[0, 0]]); g.flag(0, 0); assert.equal(g.open(0, 0), "playing"); g.flag(0, 0); assert.equal(g.open(0, 0), "lost"); g = new Minesweeper(1, 5, [[0, 2]]); g.open(0, 0); assert.equal(g.opened, 2);
g = new Minesweeper(300, 300, [[0, 0]]); assert.equal(g.open(299, 299), "won");
```

**Next:** the first click must never be a mine: place the mines **after** it.

### Design chess: pieces and their moves. *
Each kind of piece knows **how** it moves. Rook, bishop and queen only differ in directions, so they share one function.

```js chess-moves.js
const STRAIGHT = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  DIAGONAL = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
const JUMPS = [
  [1, 2],
  [2, 1],
  [-1, 2],
  [-2, 1],
  [1, -2],
  [2, -1],
  [-1, -2],
  [-2, -1],
];

class Board {
  #at = new Map(); // "r,c" -> { kind, white }
  static inside = (r, c) => r >= 0 && c >= 0 && r < 8 && c < 8;
  get(r, c) {
    return this.#at.get(`${r},${c}`);
  }
  put(r, c, kind, white) {
    this.#at.set(`${r},${c}`, { kind, white });
    return this;
  }

  #walk(r, c, white, directions, far) {
    const out = [];
    for (const [dr, dc] of directions)
      for (let i = 1; i <= far; i++) {
        const y = r + dr * i,
          x = c + dc * i;
        if (!Board.inside(y, x)) break;
        const other = this.get(y, x);
        if (!other || other.white !== white) out.push([y, x]);
        if (other) break; // cannot go through anyone
      }
    return out;
  }

  moves(r, c) {
    const piece = this.get(r, c);
    if (!piece) return [];
    const go = (dirs, far = 8) => this.#walk(r, c, piece.white, dirs, far);
    return {
      rook: () => go(STRAIGHT),
      bishop: () => go(DIAGONAL),
      queen: () => go([...STRAIGHT, ...DIAGONAL]),
      king: () => go([...STRAIGHT, ...DIAGONAL], 1),
      knight: () => go(JUMPS, 1),
      pawn: () => {
        const d = piece.white ? 1 : -1,
          out = [];
        if (Board.inside(r + d, c) && !this.get(r + d, c)) {
          out.push([r + d, c]);
          if (r === (piece.white ? 1 : 6) && !this.get(r + 2 * d, c))
            out.push([r + 2 * d, c]);
        }
        for (const x of [c - 1, c + 1]) {
          const o = this.get(r + d, x);
          if (o && o.white !== piece.white) out.push([r + d, x]);
        }
        return out;
      },
    }[piece.kind]();
  }
}
```

```test
const b = new Board().put(0, 0, "rook", true).put(0, 3, "pawn", false).put(2, 0, "pawn", true).put(1, 4, "pawn", true).put(2, 5, "knight", false); assert.deepEqual(b.moves(0, 0), [[1, 0], [0, 1], [0, 2], [0, 3]]); assert.deepEqual(b.moves(1, 4), [[2, 4], [3, 4], [2, 5]]); assert.equal(b.moves(2, 5).length, 8); assert.equal(new Board().put(3, 3, "queen", true).moves(3, 3).length, 27); assert.equal(new Board().put(0, 0, "king", true).moves(0, 0).length, 3); assert.deepEqual(b.moves(7, 7), []);
```

The full rules (check, mate, castling) are in the [hard chapter](#lld-hard). Say where they belong: in the **game**, not in the pieces, because they depend on the whole board and the past.

### Design Blackjack.
The only tricky part is the **ace**: 11, or 1 if that would be too much. Count all aces as 1, then add 10 once if it fits.

```js blackjack.js
const points = (rank) =>
  rank === "A" ? 1 : ["J", "Q", "K"].includes(rank) ? 10 : Number(rank);
const value = (hand) => {
  const sum = hand.reduce((s, r) => s + points(r), 0);
  return hand.includes("A") && sum + 10 <= 21 ? sum + 10 : sum;
};

class Round {
  constructor(deck) {
    this.deck = deck;
    this.player = [deck.pop(), deck.pop()];
    this.dealer = [deck.pop(), deck.pop()];
    this.result = null;
  }
  hit() {
    if (this.result) throw new Error("The round is over");
    this.player.push(this.deck.pop());
    if (value(this.player) > 21) this.result = "lost";
    return value(this.player);
  }
  stand() {
    if (this.result) throw new Error("The round is over");
    while (value(this.dealer) < 17) this.dealer.push(this.deck.pop());
    const p = value(this.player),
      d = value(this.dealer);
    this.result = d > 21 || p > d ? "won" : p === d ? "draw" : "lost";
    return this.result;
  }
}
```

```test
assert.equal(value(["A", "K"]), 21); assert.equal(value(["A", "A", "9"]), 21); assert.equal(value(["A", "K", "5"]), 16); const r = new Round(["10", "6", "10", "9", "10"]); assert.equal(value(r.player), 19); assert.equal(r.stand(), "won"); assert.equal(value(r.dealer), 26); assert.throws(() => r.hit()); const b = new Round(["K", "2", "3", "5", "10", "10"]); assert.equal(b.hit(), 22); assert.equal(b.result, "lost");
```

The computer's fixed rule ("draw until 17") is a strategy. A human player has the same interface: `decide(hand)`.

## Machine coding: everyday systems

### Design a text editor with undo and redo. *
Each edit is a **command** that remembers what it needs to reverse itself. A new edit clears the redo list.

```js editor.js
class Editor {
  text = "";
  #undo = [];
  #redo = [];

  #run(edit) {
    const { at, remove, insert } = edit;
    this.text = this.text.slice(0, at) + insert + this.text.slice(at + remove.length);
  }
  #back({ at, remove, insert }) {
    this.#run({ at, remove: insert, insert: remove });
  }

  insert(at, text) {
    this.#do({ at, remove: "", insert: text });
  }
  delete(at, length) {
    this.#do({ at, remove: this.text.slice(at, at + length), insert: "" });
  }
  #do(edit) {
    this.#run(edit);
    this.#undo.push(edit);
    this.#redo = [];
  }

  undo() {
    const e = this.#undo.pop();
    if (e) {
      this.#back(e);
      this.#redo.push(e);
    }
    return this.text;
  }
  redo() {
    const e = this.#redo.pop();
    if (e) {
      this.#run(e);
      this.#undo.push(e);
    }
    return this.text;
  }
}
```

```test
const e = new Editor(); e.insert(0, "hello"); e.insert(5, " world"); e.delete(0, 1); assert.equal(e.text, "ello world"); assert.equal(e.undo(), "hello world"); assert.equal(e.undo(), "hello"); assert.equal(e.redo(), "hello world"); e.insert(0, ">"); assert.equal(e.redo(), ">hello world"); e.undo(); e.undo(); e.undo(); assert.equal(e.undo(), "");
```

Insert and delete are **one kind of edit**, "replace this by that", so undo is just the same the other way round. **Next:** typing a word should undo at once: join edits that follow each other within a second. Very long text: a piece table, in the [hard chapter](#lld-hard).

### Design browser history: visit, back, forward.
One list and a position. Visiting cuts off everything after it.

```js history.js
class History {
  #pages;
  #i = 0;
  constructor(home) {
    this.#pages = [home];
  }
  visit(url) {
    this.#pages.length = this.#i + 1;
    this.#pages.push(url);
    this.#i++;
  }
  back(n = 1) {
    this.#i = Math.max(0, this.#i - n);
    return this.#pages[this.#i];
  }
  forward(n = 1) {
    this.#i = Math.min(this.#pages.length - 1, this.#i + n);
    return this.#pages[this.#i];
  }
}
```

```test
const h = new History("a"); h.visit("b"); h.visit("c"); assert.equal(h.back(), "b"); assert.equal(h.back(9), "a"); assert.equal(h.forward(), "b"); h.visit("d"); assert.equal(h.forward(5), "d"); assert.equal(h.back(2), "a");
```

All O(1). Two stacks work too, but then "back 5" is five moves.

### Design an in-memory file system. *
A tree. Every method begins the same way: **walk the path**. Write that once and the rest is short.

```js file-system.js
class FileSystem {
  #root = new Map(); // a folder is a Map, a file is text

  #parts(path) {
    return path.split("/").filter(Boolean);
  }
  #walk(parts, create = false) {
    let node = this.#root;
    for (const p of parts) {
      if (!(node instanceof Map)) throw new Error("Not a folder");
      if (!node.has(p)) {
        if (!create) throw new Error(`No such path: ${p}`);
        node.set(p, new Map());
      }
      node = node.get(p);
    }
    return node;
  }
  #split(path) {
    const parts = this.#parts(path),
      name = parts.pop();
    if (!name) throw new Error("Name missing");
    return [parts, name];
  }

  mkdir(path) {
    this.#walk(this.#parts(path), true);
  }
  ls(path) {
    const n = this.#walk(this.#parts(path));
    return n instanceof Map ? [...n.keys()].sort() : [this.#parts(path).at(-1)];
  }
  write(path, text) {
    const [dir, name] = this.#split(path),
      folder = this.#walk(dir, true);
    if (folder.get(name) instanceof Map) throw new Error("That is a folder");
    folder.set(name, text);
  }
  append(path, text) {
    let old = "";
    try {
      old = this.read(path);
    } catch {}
    this.write(path, old + text);
  }
  read(path) {
    const n = this.#walk(this.#parts(path));
    if (n instanceof Map) throw new Error("That is a folder");
    return n;
  }
  rm(path) {
    const [dir, name] = this.#split(path);
    if (!this.#walk(dir).delete(name)) throw new Error("No such path");
  }
  move(from, to) {
    if ((to + "/").startsWith(from + "/"))
      throw new Error("Cannot move a folder into itself");
    const [fd, fn] = this.#split(from),
      [td, tn] = this.#split(to),
      node = this.#walk([...fd, fn]);
    this.#walk(td, true).set(tn, node);
    this.#walk(fd).delete(fn);
  }
}
```

```test
const f = new FileSystem(); f.mkdir("/a/b"); f.write("/a/x.txt", "hi"); f.append("/a/x.txt", "!"); assert.equal(f.read("/a/x.txt"), "hi!"); assert.deepEqual(f.ls("/a"), ["b", "x.txt"]); assert.deepEqual(f.ls("/a/x.txt"), ["x.txt"]); f.move("/a/x.txt", "/c/y"); assert.equal(f.read("/c/y"), "hi!"); assert.throws(() => f.read("/a/x.txt")); assert.throws(() => f.move("/a", "/a/b/z")); assert.throws(() => f.read("/a")); assert.throws(() => f.write("/a", "x")); f.rm("/a"); assert.deepEqual(f.ls("/"), ["c"]); assert.throws(() => f.rm("/a"));
```

**Next:** rights and times: make the nodes objects. Size of a folder: the composite pattern. `find *.txt`: walk the tree with a filter passed in.

### Design a key-value store with transactions (begin, commit, rollback). *
Each open transaction is a **layer** of changes on top. Reading looks from the top down. Rollback throws the top away, commit pours it into the one below.

```js kv-transactions.js
const GONE = Symbol("deleted");

class Store {
  #layers = [new Map()];
  get #top() {
    return this.#layers.at(-1);
  }

  get(key) {
    for (let i = this.#layers.length - 1; i >= 0; i--)
      if (this.#layers[i].has(key)) {
        const v = this.#layers[i].get(key);
        return v === GONE ? undefined : v;
      }
    return undefined;
  }
  set(key, value) {
    this.#top.set(key, value);
  }
  delete(key) {
    if (this.#layers.length > 1) this.#top.set(key, GONE);
    else this.#top.delete(key);
  }

  begin() {
    this.#layers.push(new Map());
  }
  rollback() {
    if (this.#layers.length === 1) throw new Error("No transaction");
    this.#layers.pop();
  }
  commit() {
    if (this.#layers.length === 1) throw new Error("No transaction");
    for (const [k, v] of this.#layers.pop())
      if (v === GONE) this.delete(k);
      else this.set(k, v);
  }
}
```

```test
const s = new Store(); s.set("a", 1); s.begin(); s.set("a", 2); s.begin(); s.delete("a"); assert.equal(s.get("a"), undefined); s.rollback(); assert.equal(s.get("a"), 2); s.begin(); s.delete("a"); s.commit(); assert.equal(s.get("a"), undefined); s.commit(); assert.equal(s.get("a"), undefined); assert.throws(() => s.commit()); s.set("b", 0); s.begin(); assert.equal(s.get("b"), 0); s.rollback(); assert.throws(() => s.rollback());
```

Deleting needs a **marker**: "gone" is not the same as "not mentioned here". **Next:** count how many keys have a value, in O(1): keep a second map of counts, layered the same way. Several users at once: the [hard chapter](#lld-hard).

### Design a publish-subscribe system where each subscriber reads at its own speed. *
A simple emitter forgets. Here each topic is a **log**, and each subscriber has a position in it, as in Kafka.

```js topic-log.js
class Broker {
  #topics = new Map();
  #topic(name) {
    if (!this.#topics.has(name))
      this.#topics.set(name, { log: [], first: 0, at: new Map() });
    return this.#topics.get(name);
  }

  publish(topic, message) {
    const t = this.#topic(topic);
    t.log.push(message);
    return t.first + t.log.length - 1;
  }
  subscribe(topic, who, { fromStart = false } = {}) {
    const t = this.#topic(topic);
    if (!t.at.has(who)) t.at.set(who, fromStart ? t.first : t.first + t.log.length);
  }

  poll(topic, who, max = 10) {
    const t = this.#topic(topic);
    if (!t.at.has(who)) throw new Error("Subscribe first");
    const from = Math.max(t.at.get(who), t.first);
    return t.log
      .slice(from - t.first, from - t.first + max)
      .map((message, i) => ({ offset: from + i, message }));
  }
  ack(topic, who, offset) {
    const t = this.#topic(topic);
    t.at.set(who, Math.max(t.at.get(who), offset + 1));
  }

  clean(topic) {
    // forget what everyone has read
    const t = this.#topic(topic),
      least = Math.min(t.first + t.log.length, ...t.at.values());
    if (least > t.first) {
      t.log.splice(0, least - t.first);
      t.first = least;
    }
    return t.log.length;
  }
}
```

```test
const b = new Broker(); b.publish("t", "old"); b.subscribe("t", "a", { fromStart: true }); b.subscribe("t", "b"); b.publish("t", "m1"); b.publish("t", "m2"); assert.deepEqual(b.poll("t", "a").map((x) => x.message), ["old", "m1", "m2"]); assert.deepEqual(b.poll("t", "b", 1), [{ offset: 1, message: "m1" }]); assert.equal(b.poll("t", "b", 1)[0].offset, 1); b.ack("t", "b", 1); assert.equal(b.poll("t", "b")[0].message, "m2"); b.ack("t", "a", 2); assert.equal(b.clean("t"), 1); assert.equal(b.poll("t", "b")[0].offset, 2); assert.deepEqual(b.poll("t", "a"), []); assert.equal(b.publish("t", "m3"), 3);
```

Reading and **confirming** are two steps. Crash before confirming, and you get it again: at least once. A slow reader stops the cleaning, so real systems also delete by age.

### Design a task scheduler that runs tasks at a given time. *
A **heap** by time gives the next task at once. Waiting is for that one only, and a new earlier task resets the timer.

```js scheduler.js
class Heap {
  #a = [];
  constructor(less) {
    this.less = less;
  }
  get size() {
    return this.#a.length;
  }
  peek() {
    return this.#a[0];
  }
  push(x) {
    let i = this.#a.push(x) - 1;
    while (i && this.less(x, this.#a[(i - 1) >> 1])) {
      this.#a[i] = this.#a[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    this.#a[i] = x;
  }
  pop() {
    const top = this.#a[0],
      x = this.#a.pop();
    if (this.#a.length) {
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k + 1 < this.#a.length && this.less(this.#a[k + 1], this.#a[k])) k++;
        if (k >= this.#a.length || !this.less(this.#a[k], x)) break;
        this.#a[i] = this.#a[k];
        i = k;
      }
      this.#a[i] = x;
    }
    return top;
  }
}

class Scheduler {
  #heap = new Heap((a, b) => a.at < b.at || (a.at === b.at && a.id < b.id));
  #cancelled = new Set();
  #next = 1;

  schedule(fn, at, { every = 0 } = {}) {
    const id = this.#next++;
    this.#heap.push({ id, fn, at, every });
    return id;
  }
  cancel(id) {
    this.#cancelled.add(id);
  }

  runDue(now) {
    // call it from a timer
    while (this.#heap.size && this.#heap.peek().at <= now) {
      const task = this.#heap.pop();
      if (this.#cancelled.has(task.id)) {
        this.#cancelled.delete(task.id);
        continue;
      }
      if (task.every) this.#heap.push({ ...task, at: task.at + task.every });
      try {
        task.fn(task.at);
      } catch (e) {
        console.error(`task ${task.id}: ${e.message}`);
      }
    }
    return this.#heap.peek()?.at ?? null; // sleep until then
  }
}
```

```test
const s = new Scheduler(), log = []; s.schedule(() => log.push("b"), 20); s.schedule(() => log.push("a"), 10); const r = s.schedule((t) => log.push("r" + t), 5, { every: 10 }); const c = s.schedule(() => log.push("no"), 12); s.cancel(c); assert.equal(s.runDue(4), 5); s.runDue(20); assert.deepEqual(log, ["r5", "a", "r15", "b"]); s.cancel(r); assert.equal(s.runDue(100), null); assert.equal(log.length, 4);
const h = new Heap((a, b) => a < b), xs = Array.from({ length: 200 }, (_, i) => (i * 7919) % 211); xs.forEach((x) => h.push(x)); assert.deepEqual(xs.map(() => h.pop()), [...xs].sort((a, b) => a - b));
```

Adding O(log n). Repeating uses `task.at + every`, not `now + every`, or each run would be a bit later than the last. **Next:** millions of timers: a timing wheel, in the [hard chapter](#lld-hard).

### Run tasks that depend on each other, in the right order. *
Count for each task how many it waits for. Those with zero can run. When one ends, lower the others.

```js task-graph.js
async function runGraph(tasks) {
  // { name: { needs: [...], run } }
  const waiting = new Map(),
    after = new Map();
  for (const [name, { needs = [] }] of Object.entries(tasks)) {
    waiting.set(name, needs.length);
    for (const n of needs) {
      if (!tasks[n]) throw new Error(`${name} needs unknown task ${n}`);
      after.set(n, [...(after.get(n) ?? []), name]);
    }
  }
  const results = {};
  const start = async (name) => {
    results[name] = await tasks[name].run(results);
    const ready = (after.get(name) ?? []).filter((d) => {
      waiting.set(d, waiting.get(d) - 1);
      return waiting.get(d) === 0;
    });
    await Promise.all(ready.map(start));
  };
  await Promise.all([...waiting].filter(([, n]) => n === 0).map(([name]) => start(name)));
  const stuck = Object.keys(tasks).filter((t) => !(t in results));
  if (stuck.length) throw new Error(`These wait for each other: ${stuck.join(", ")}`);
  return results;
}
```

```test
const log = [], job = (n, ms = 1) => async () => { await new Promise((r) => setTimeout(r, ms)); log.push(n); return n; }; await runGraph({ deploy: { needs: ["test", "build"], run: job("deploy") }, build: { needs: ["install"], run: job("build", 8) }, test: { needs: ["install"], run: job("test") }, install: { run: job("install") } }); assert.deepEqual(log, ["install", "test", "build", "deploy"]); await assert.rejects(runGraph({ a: { needs: ["b"], run: job("a") }, b: { needs: ["a"], run: job("b") } }), /each other: a, b/); await assert.rejects(runGraph({ a: { needs: ["z"], run: job("a") } }), /unknown/);
```

Everything that can run together does. Tasks left at the end form a **circle**. Better still, look for circles before starting anything.

### Design a notification service with several channels. *
```js notifier.js
class Notifier {
  #channels = new Map();
  #prefs = new Map();
  #sent = new Set();

  register(name, send) {
    this.#channels.set(name, send);
    return this;
  }
  setPrefs(user, prefs) {
    this.#prefs.set(user, prefs);
  } // { channels: [...], quiet: [22, 7] }

  async notify({ id, user, text, urgent = false, hour }) {
    const { channels = [...this.#channels.keys()], quiet } = this.#prefs.get(user) ?? {};
    if (quiet && !urgent && this.#inside(hour, quiet)) return { later: true };

    const results = {};
    await Promise.all(
      channels.map(async (name) => {
        const key = `${id}:${user}:${name}`;
        if (this.#sent.has(key)) {
          results[name] = "already sent";
          return;
        }
        this.#sent.add(key); // before the await, so two calls cannot both send
        try {
          await this.#channels.get(name)(user, text);
          results[name] = "sent";
        } catch (e) {
          this.#sent.delete(key);
          results[name] = `failed: ${e.message}`;
        }
      }),
    );
    return results;
  }
  #inside(h, [from, to]) {
    return from < to ? h >= from && h < to : h >= from || h < to;
  } // 22 to 7 goes over midnight
}
```

```test
const got = []; let down = true; const n = new Notifier().register("email", async (u, t) => got.push(["email", u, t])).register("sms", async () => { if (down) throw new Error("down"); got.push(["sms"]); }); const m = { id: 1, user: "ana", text: "hi", hour: 12 }; assert.deepEqual(await n.notify(m), { email: "sent", sms: "failed: down" }); down = false; assert.deepEqual(await n.notify(m), { email: "already sent", sms: "sent" }); n.setPrefs("bo", { channels: ["email"], quiet: [22, 7] }); assert.deepEqual(await n.notify({ id: 2, user: "bo", text: "x", hour: 23 }), { later: true }); assert.deepEqual(await n.notify({ id: 2, user: "bo", text: "x", hour: 3, urgent: true }), { email: "sent" }); assert.equal(got.length, 3);
```

One broken channel never stops another. A new channel is one `register` call. **Next:** texts per language: a template class before this step. Too many: join into one "5 new comments".

### Design an order system with a state machine. *
```js order.js
class Order {
  state = "created";
  history = [];
  static #steps = {
    created: { pay: "paid", cancel: "cancelled" },
    paid: { ship: "shipped", cancel: "refunded" },
    shipped: { deliver: "delivered" },
    delivered: { return: "refunded" },
  };
  #listeners = [];
  onChange(fn) {
    this.#listeners.push(fn);
    return this;
  }

  do(action, at = Date.now()) {
    const next = Order.#steps[this.state]?.[action];
    if (!next) throw new Error(`Cannot ${action} an order that is ${this.state}`);
    const change = { from: this.state, to: next, action, at };
    this.state = next;
    this.history.push(change);
    this.#listeners.forEach((fn) => fn(change));
    return this;
  }
  get actions() {
    return Object.keys(Order.#steps[this.state] ?? {});
  }
}
```

```test
const seen = []; const o = new Order().onChange((c) => seen.push(c.to)); assert.deepEqual(o.actions, ["pay", "cancel"]); o.do("pay").do("ship"); assert.throws(() => o.do("cancel"), /shipped/); o.do("deliver").do("return"); assert.deepEqual(o.actions, []); assert.deepEqual(seen, ["paid", "shipped", "delivered", "refunded"]); assert.equal(o.history.length, 4);
```

**A table** shows the whole life at a glance, and `actions` tells the screen which buttons to show. Use state **classes** only when each state also has much behaviour of its own. **Next:** sending part of an order: then each **line** has a state, and the order's is worked out from them.

### Design an inventory system with reservations. *
Three numbers: what is there, what is held, and what can be sold (the difference). Holds end by themselves.

```js inventory.js
class Inventory {
  #stock = new Map();
  #holds = new Map();
  constructor({ holdMs = 600_000, now = Date.now } = {}) {
    Object.assign(this, { holdMs, now });
  }

  add(sku, qty) {
    this.#stock.set(sku, (this.#stock.get(sku) ?? 0) + qty);
  }
  #held(sku) {
    let sum = 0;
    for (const [id, h] of this.#holds) {
      if (h.until <= this.now()) this.#holds.delete(id);
      else sum += h.items[sku] ?? 0;
    }
    return sum;
  }
  available(sku) {
    return (this.#stock.get(sku) ?? 0) - this.#held(sku);
  }

  hold(orderId, items) {
    // all or nothing
    if (this.#holds.has(orderId)) return true; // asked twice: same answer
    const missing = Object.entries(items).filter(([sku, q]) => this.available(sku) < q);
    if (missing.length) return false;
    this.#holds.set(orderId, { items, until: this.now() + this.holdMs });
    return true;
  }
  release(orderId) {
    this.#holds.delete(orderId);
  }
  ship(orderId) {
    const h = this.#holds.get(orderId);
    if (!h || h.until <= this.now()) throw new Error("The hold is gone");
    this.#holds.delete(orderId);
    for (const [sku, q] of Object.entries(h.items))
      this.#stock.set(sku, this.#stock.get(sku) - q);
  }
}
```

```test
let t = 0; const i = new Inventory({ holdMs: 10, now: () => t }); i.add("pen", 5); i.add("cup", 1); assert.ok(i.hold("o1", { pen: 3, cup: 1 })); assert.ok(i.hold("o1", { pen: 3, cup: 1 })); assert.equal(i.available("pen"), 2); assert.ok(!i.hold("o2", { pen: 1, cup: 1 })); assert.equal(i.available("pen"), 2); t = 10; assert.equal(i.available("cup"), 1); assert.throws(() => i.ship("o1")); assert.ok(i.hold("o2", { pen: 5 })); i.ship("o2"); assert.equal(i.available("pen"), 0);
```

Summing all holds each time is O(holds). Keep a running sum per item when there are many. **Next:** several warehouses: stock per place, and a rule that chooses one (nearest, or all from one).

### Design an online auction.
```js auction.js
class Auction {
  #bids = [];
  closed = false;
  constructor({ start, step = 1, endsAt, extendMs = 0 }) {
    Object.assign(this, { start, step, endsAt, extendMs });
  }
  get best() {
    return this.#bids.at(-1) ?? null;
  }

  bid(user, amount, now) {
    if (this.closed || now >= this.endsAt) throw new Error("The auction is over");
    const least = this.best ? this.best.amount + this.step : this.start;
    if (amount < least) throw new Error(`Bid at least ${least}`);
    if (this.best?.user === user) throw new Error("You already lead");
    this.#bids.push({ user, amount, now });
    // against last-second bids
    if (this.endsAt - now < this.extendMs) this.endsAt = now + this.extendMs;
  }
  close(now) {
    if (now < this.endsAt) throw new Error("Still running");
    this.closed = true;
    return this.best;
  }
}
```

```test
const a = new Auction({ start: 100, step: 10, endsAt: 1000, extendMs: 50 }); assert.throws(() => a.bid("x", 99, 0)); a.bid("x", 100, 0); assert.throws(() => a.bid("x", 200, 1)); assert.throws(() => a.bid("y", 105, 1)); a.bid("y", 110, 990); assert.equal(a.endsAt, 1040); assert.throws(() => a.close(1000)); assert.equal(a.close(1040).user, "y"); assert.throws(() => a.bid("z", 999, 1041));
```

**Next:** automatic bids up to a maximum: the one with the highest maximum wins, at the second highest plus one step. Two bids at once: one queue per auction, so order is clear.

### Design a small Twitter: post, follow, and a feed of the newest 10. *
Each user's posts are already sorted by time. So merge the **tops** of those lists, as when merging sorted lists, and stop at ten.

```js mini-twitter.js
class Twitter {
  #posts = new Map();
  #follows = new Map();
  #time = 0;

  post(user, text) {
    if (!this.#posts.has(user)) this.#posts.set(user, []);
    this.#posts.get(user).push({ user, text, time: ++this.#time });
  }
  follow(a, b) {
    if (a !== b) this.#follows.set(a, (this.#follows.get(a) ?? new Set()).add(b));
  }
  unfollow(a, b) {
    this.#follows.get(a)?.delete(b);
  }

  feed(user, count = 10) {
    const lists = [user, ...(this.#follows.get(user) ?? [])]
      .map((u) => this.#posts.get(u) ?? [])
      .filter((l) => l.length);
    const at = lists.map((l) => l.length - 1),
      out = [];
    while (out.length < count) {
      let best = -1;
      lists.forEach((l, i) => {
        if (at[i] >= 0 && (best < 0 || l[at[i]].time > lists[best][at[best]].time))
          best = i;
      });
      if (best < 0) break;
      out.push(lists[best][at[best]--]);
    }
    return out;
  }
}
```

```test
const t = new Twitter(); t.post("a", "1"); t.post("b", "2"); t.post("a", "3"); t.follow("a", "b"); assert.deepEqual(t.feed("a").map((p) => p.text), ["3", "2", "1"]); t.post("b", "4"); assert.deepEqual(t.feed("a", 2).map((p) => p.text), ["4", "3"]); t.unfollow("a", "b"); assert.deepEqual(t.feed("a").map((p) => p.text), ["3", "1"]); assert.deepEqual(t.feed("zz"), []);
```

With a heap it is O(count × log(following)). For the version with millions of users see the [feed question](#hld-medium).

### Design a search inside documents (inverted index).
For each word: in which documents, and how often. Rare words count more.

```js search-index.js
class SearchIndex {
  #words = new Map();
  #docs = new Map();
  static split = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

  add(id, text) {
    this.remove(id);
    const words = SearchIndex.split(text);
    this.#docs.set(id, words);
    for (const w of words) {
      if (!this.#words.has(w)) this.#words.set(w, new Map());
      const docs = this.#words.get(w);
      docs.set(id, (docs.get(id) ?? 0) + 1);
    }
  }
  remove(id) {
    for (const w of this.#docs.get(id) ?? []) {
      const d = this.#words.get(w);
      d?.delete(id);
      if (d && !d.size) this.#words.delete(w);
    }
    this.#docs.delete(id);
  }
  search(query, limit = 10) {
    // all words must be there
    const lists = SearchIndex.split(query).map((w) => this.#words.get(w) ?? new Map());
    if (!lists.length) return [];
    lists.sort((a, b) => a.size - b.size); // start with the shortest
    const score = (id) =>
      lists.reduce(
        (s, d) =>
          s +
          (d.get(id) / this.#docs.get(id).length) * Math.log(1 + this.#docs.size / d.size),
        0,
      );
    return [...lists[0].keys()]
      .filter((id) => lists.every((d) => d.has(id)))
      .map((id) => [id, score(id)])
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([id]) => id);
  }
}
```

```test
const s = new SearchIndex(); s.add(1, "The red car and the red bike"); s.add(2, "A red house"); s.add(3, "Blue car"); assert.deepEqual(s.search("red"), [2, 1]); assert.deepEqual(s.search("RED car"), [1]); assert.deepEqual(s.search("green"), []); s.add(1, "green"); assert.deepEqual(s.search("red"), [2]); assert.deepEqual(s.search("green"), [1]); assert.deepEqual(s.search("!!"), []);
```

**Next:** exact phrases: store positions too. Typing mistakes: look up words at distance one. Word endings: cut them before saving **and** before searching, with the same function.

### Design a music playlist: next, previous, shuffle, repeat.
Never mix up the **list** and the **order of playing**. Shuffle changes only the order, so switching it off brings the old list back.

```js playlist.js
class Playlist {
  #songs;
  #order;
  #i = 0;
  repeat = "off"; // off, all, one
  constructor(songs, random = Math.random) {
    this.#songs = songs;
    this.random = random;
    this.#order = songs.map((_, i) => i);
  }
  get current() {
    return this.#songs[this.#order[this.#i]];
  }

  next() {
    if (this.repeat === "one") return this.current;
    if (this.#i + 1 < this.#order.length) this.#i++;
    else if (this.repeat === "all") this.#i = 0;
    else return null;
    return this.current;
  }
  previous() {
    if (this.#i) this.#i--;
    return this.current;
  }

  shuffle(on) {
    const playing = this.#order[this.#i];
    if (!on) {
      this.#order = this.#songs.map((_, i) => i);
      this.#i = playing;
      return;
    }
    const rest = this.#order.filter((x) => x !== playing);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    this.#order = [playing, ...rest]; // the song that plays goes on
    this.#i = 0;
  }
}
```

```test
const p = new Playlist(["a", "b", "c", "d"]); p.next(); p.shuffle(true); assert.equal(p.current, "b"); const heard = [p.current, p.next(), p.next(), p.next()]; assert.deepEqual([...heard].sort(), ["a", "b", "c", "d"]); assert.equal(p.next(), null); p.repeat = "all"; assert.equal(p.next(), "b"); p.shuffle(false); assert.equal(p.next(), "c"); p.repeat = "one"; assert.equal(p.next(), "c"); assert.equal(p.previous(), "b");
```

Real shuffling means **each song once** before any repeats. Picking a random song each time is the common mistake.

### Design a discount engine for an online shop. *
Rules change every week, so they are **data**: a condition, an effect, a priority, and whether it can be combined.

```js discount-engine.js
const CONDITIONS = {
  minTotal: (cart, v) => cart.total >= v,
  member: (cart, v) => cart.user.member === v,
  has: (cart, sku) => cart.items.some((i) => i.sku === sku),
};
const EFFECTS = {
  percent: (left, v) => Math.round((left * v) / 100),
  amount: (left, v) => Math.min(left, v),
};

function price(cart, rules) {
  const total = cart.items.reduce((s, i) => s + i.price * i.qty, 0),
    full = { ...cart, total };
  const fits = rules
    .filter((r) => Object.entries(r.when).every(([name, v]) => CONDITIONS[name](full, v)))
    .sort((a, b) => b.priority - a.priority);
  let left = total;
  const used = [];
  for (const r of fits) {
    if (r.alone && used.length) continue;
    const off = EFFECTS[r.type](left, r.value);
    left -= off;
    used.push({ name: r.name, off });
    if (r.alone) break;
  }
  return { total, toPay: left, used };
}
```

```test
const rules = [{ name: "10% for members", when: { member: true }, type: "percent", value: 10, priority: 1 }, { name: "100 off", when: { minTotal: 500 }, type: "amount", value: 100, priority: 5 }, { name: "half price pens", when: { has: "pen" }, type: "percent", value: 50, priority: 9, alone: true }]; const cart = (sku, price, member) => ({ user: { member }, items: [{ sku, price, qty: 1 }] }); assert.deepEqual(price(cart("bag", 600, true), rules), { total: 600, toPay: 450, used: [{ name: "100 off", off: 100 }, { name: "10% for members", off: 50 }] }); assert.equal(price(cart("pen", 600, true), rules).toPay, 300); assert.equal(price(cart("bag", 60, false), rules).toPay, 60);
```

It returns **which rules were used**, so the bill can show them and support can explain them. **Next:** "the best for the customer": try the combinations, as there are few rules. Limited uses: take one when the order is paid, with a hold as for stock.

### Generate unique, sortable ids (Snowflake). *
64 bits: time, machine, counter within the same millisecond. JavaScript needs `BigInt` for that.

```js snowflake.js
class Snowflake {
  #last = -1;
  #n = 0;
  constructor(machine, { epoch = Date.UTC(2024, 0, 1), now = Date.now } = {}) {
    if (machine < 0 || machine > 1023) throw new Error("Machine must be 0 to 1023");
    Object.assign(this, { machine, epoch, now });
  }
  next() {
    let t = this.now();
    if (t < this.#last) throw new Error("The clock went backwards");
    if (t === this.#last) {
      this.#n = (this.#n + 1) & 4095;
      // 4,096 used: wait for the next millisecond
      if (!this.#n) while (t === this.#last) t = this.now();
    } else this.#n = 0;
    this.#last = t;
    return (
      (BigInt(t - this.epoch) << 22n) | (BigInt(this.machine) << 12n) | BigInt(this.#n)
    );
  }
  static read(id, epoch = Date.UTC(2024, 0, 1)) {
    return {
      time: Number(id >> 22n) + epoch,
      machine: Number((id >> 12n) & 1023n),
      n: Number(id & 4095n),
    };
  }
}
```

```test
const s = new Snowflake(7); const ids = Array.from({ length: 10000 }, () => s.next()); assert.equal(new Set(ids).size, 10000); assert.ok(ids.every((x, i) => !i || x > ids[i - 1])); assert.equal(Snowflake.read(ids[0]).machine, 7); assert.ok(Math.abs(Snowflake.read(ids[0]).time - Date.now()) < 5000); let t = Date.UTC(2025, 0, 1); const b = new Snowflake(1, { now: () => t }); b.next(); t--; assert.throws(() => b.next()); assert.throws(() => new Snowflake(1024));
```

Send it to a browser as **text**: JavaScript numbers are only exact up to 2⁵³. **Next:** who gives out machine numbers? A lease in ZooKeeper or a database row, returned when the machine stops.

### Design a small dependency injection container.
```js container.js
class Container {
  #makers = new Map();
  #made = new Map();
  #busy = [];
  register(name, make, { single = true } = {}) {
    this.#makers.set(name, { make, single });
    return this;
  }

  get(name) {
    if (this.#made.has(name)) return this.#made.get(name);
    const entry = this.#makers.get(name);
    if (!entry) throw new Error(`Nothing is registered as ${name}`);
    if (this.#busy.includes(name))
      throw new Error(`Circle: ${[...this.#busy, name].join(" → ")}`);
    this.#busy.push(name);
    try {
      const object = entry.make(this);
      if (entry.single) this.#made.set(name, object);
      return object;
    } finally {
      this.#busy.pop();
    }
  }
}
```

```test
const c = new Container().register("config", () => ({ url: "db" })).register("db", (c) => ({ url: c.get("config").url })).register("id", () => ({}), { single: false }); assert.equal(c.get("db").url, "db"); assert.equal(c.get("db"), c.get("db")); assert.notEqual(c.get("id"), c.get("id")); assert.throws(() => c.get("x")); c.register("a", (c) => c.get("b")).register("b", (c) => c.get("a")); assert.throws(() => c.get("a"), /a → b → a/);
```

Things are made **when first needed**, and a circle is reported with its path. For tests, register a stand-in under the same name.

### Design a small board like Trello: lists, cards and moving them.
How do you keep the order when a card is moved between two others? Numbering all again changes every row. Instead give each card a **position number** and take the middle of its neighbours.

```js board.js
class KanbanBoard {
  #cards = new Map();
  #next = 1;
  cards(list) {
    return [...this.#cards.values()]
      .filter((c) => c.list === list)
      .sort((a, b) => a.pos - b.pos);
  }
  add(list, title) {
    const last = this.cards(list).at(-1);
    const c = { id: this.#next++, title, list, pos: (last?.pos ?? 0) + 1000 };
    this.#cards.set(c.id, c);
    return c.id;
  }

  move(id, list, index) {
    const card = this.#cards.get(id);
    if (!card) throw new Error("No such card");
    const others = this.cards(list).filter((c) => c !== card);
    const before = others[index - 1]?.pos ?? 0,
      after = others[index]?.pos ?? before + 2000;
    card.list = list;
    card.pos = (before + after) / 2;
    if (after - before < 1e-6)
      this.cards(list).forEach((c, i) => {
        c.pos = (i + 1) * 1000;
      }); // no room left: number again
  }
}
```

```test
const b = new KanbanBoard(); const [x, y, z] = ["x", "y", "z"].map((t) => b.add("todo", t)); const show = (l) => b.cards(l).map((c) => c.title).join(""); b.move(z, "todo", 0); assert.equal(show("todo"), "zxy"); b.move(z, "todo", 2); assert.equal(show("todo"), "xyz"); b.move(y, "done", 0); assert.equal(show("todo"), "xz"); assert.equal(show("done"), "y"); b.move(y, "todo", 1); for (let i = 0; i < 100; i++) { b.move(z, "todo", 1); assert.equal(show("todo"), "xzy"); b.move(y, "todo", 1); assert.equal(show("todo"), "xyz"); } assert.throws(() => b.move(99, "todo", 0));
```

One move changes **one row**. After about 30 moves into the same gap the numbers run out, so it renumbers then.

### Design a food order system: restaurant, menu, order, delivery.
Say the classes, then show the key decisions:

- `Restaurant` has a `Menu` of `Item`s with options. `Order` has `OrderLine`s with **copies** of name and price: tomorrow's price change must not alter today's bill.
- `Order` uses the state table from above: placed, accepted, cooking, ready, on the way, delivered. Only the restaurant may "accept", only the rider may "pick up": the table holds **who** next to **what**.
- `Assigner` chooses a rider. Passed in: nearest, or best rated.
- `Pricing` = items + delivery + tax − discounts, a list of small steps, so the bill can show each.
- Customer, restaurant and rider **listen** to changes (observer).

The question that separates people: "the restaurant has no more onions after I paid". A line can be changed while cooking, with the customer's yes, and the difference is paid back. So keep changes as a **history**, do not overwrite.
