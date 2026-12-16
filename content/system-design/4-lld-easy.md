id: lld-easy
part: Part V · LLD interview questions
num: D1
title: D1 · LLD: easy
heading: LLD interview questions: easy
level: Easy

Object-oriented basics, SOLID, the patterns that come up again and again, and the small problems of a first machine coding round. All code is plain JavaScript and has been run. The ideas are the same in Java, Python or C++.

## The round itself

### What happens in a low-level design round, and what is judged? *
You get a small problem such as a parking lot and 45 to 90 minutes. You are judged on:

- **Does it run?** A small working thing beats a large unfinished one.
- **Can it change?** The interviewer adds a rule near the end. How many places must you touch?
- **Are the names clear?** A reader should understand it without comments.
- **Edge cases:** full, empty, twice, at the same moment.

The usual way to fail is ten empty classes and no working main path.

### What steps do you follow for any LLD problem? *
1. **Ask** (5 min): which actions, which rules, one thread or many, in memory?
2. **List the nouns and verbs.** Nouns become classes, verbs become methods.
3. **Find what varies:** prices, payment types, ways to choose. Each goes behind an interface.
4. **Find the states:** can this thing only do some actions at some times?
5. **Write the main path** from start to end and run it.
6. **Edge cases and errors.**
7. **Say what you left out:** saving, many threads, limits.

Say your plan aloud before typing. The full method is in [L01](#l01).

### How do you find the classes in a problem statement?
"A **customer** parks a **vehicle** in a free **spot**, gets a **ticket** and pays when leaving."

- Nouns with their own data **and** behaviour: classes (`ParkingLot`, `Spot`, `Ticket`).
- Nouns that are just a value: a field (plate number, colour).
- Verbs: methods, on the class that **has the data** for it. `lot.park()` and not `vehicle.park()`, since only the lot knows what is free.

A class with only getters is a plain record. A class with fifteen methods is two or three classes.

### How much should you write down as a diagram?
Boxes with the class name, the two or three main fields and methods, and lines between them. Three to five minutes.

```draw
 ParkingLot ──has many──▶ Floor ──has many──▶ Spot
     │                                         ▲
     ├──uses───▶ PricingRule (interface)       │ refers to
     └──gives──▶ **Ticket** ───────────────────────┘
```

Perfect UML arrows earn nothing. What counts is that the interviewer can follow **who owns what** and **where things can be swapped**.

## Object-oriented basics

### Explain the four pillars of object-oriented programming. *
- **Encapsulation:** data and the rules for it live together, and outsiders cannot break them. `account.withdraw(50)` checks the balance; nobody sets `balance` directly.
- **Abstraction:** show what it does and hide how. `payment.charge(500)` whatever the bank.
- **Inheritance:** a class takes over the behaviour of another. A `SavingsAccount` is an `Account`.
- **Polymorphism:** the same call does different things by the object. `shape.area()` works for a circle and a square.

The one that matters most in design rounds is **polymorphism**, since it replaces long `if` chains.

### Show encapsulation in code. Why not just use public fields? *
With a public field any code can make the balance negative, and you will never find which. With one way in, the rule is in **one place**.

```js account.js
class Account {
  #balance = 0; // nobody outside can touch it

  get balance() {
    return this.#balance;
  }

  deposit(amount) {
    if (!Number.isInteger(amount) || amount <= 0)
      throw new Error("Amount must be a positive whole number");
    this.#balance += amount;
  }

  withdraw(amount) {
    if (amount > this.#balance) throw new Error("Not enough money");
    this.#balance -= amount;
  }
}
```

```test
const a = new Account(); a.deposit(100); a.withdraw(30);
assert.equal(a.balance, 70);
assert.throws(() => a.withdraw(71)); assert.throws(() => a.deposit(-5)); assert.throws(() => { a.balance = 9; });
```

Amounts are whole numbers in the smallest unit (paise or cents), because `0.1 + 0.2` is not `0.3`.

### What is the difference between an abstract class and an interface? *
An **interface** is a promise: "I can do these things". It has no state, and a class can have many. An **abstract class** is a half-finished class: it can hold fields and shared code, and a class can have only one.

Use an interface when unrelated things can do the same (`Printable`: invoice, photo). Use an abstract class when they are the same kind of thing and **share code**. In JavaScript an interface is simply "has these methods"; a comment or TypeScript type writes it down.

### Why do people say "prefer composition over inheritance"? *
Inheritance fixes the choice when you write the class and only goes one way. A duck that flies and swims, a robot duck that does not fly, a plane that flies: the tree soon fits nothing.

With composition an object **has** behaviours and they can be swapped.

```js duck.js
const fly = { move: (name) => `${name} flies` };
const roll = { move: (name) => `${name} rolls on wheels` };

class Duck {
  constructor(name, mover) {
    this.name = name;
    this.mover = mover;
  }
  move() {
    return this.mover.move(this.name);
  }
}

const real = new Duck("Mallard", fly);
const toy = new Duck("Toy", roll);
toy.mover = fly; // can even change while running
```

```test
assert.equal(real.move(), "Mallard flies"); assert.equal(toy.move(), "Toy flies");
```

Use inheritance only for a true "is a" that will stay true, and keep it one level deep.

### What is the difference between association, aggregation and composition?
- **Association:** they know each other. A teacher and a student.
- **Aggregation:** has, but does not own. A team has players; without the team they still exist.
- **Composition:** owns. An order has lines; delete the order and the lines go too.

The practical question is "**who deletes it?**" That decides where objects are created, and in a database whether deleting cascades.

### What is the difference between overloading and overriding?
**Overriding:** a child class gives its own version of a parent's method. It is chosen **while running**, by the real object. **Overloading:** several methods with the same name and different parameters. It is chosen **when compiling**.

JavaScript and Python have no overloading; the last definition wins. Use default values, an options object, or different names such as `fromJson` and `fromFile`.

### What are coupling and cohesion? *
**Coupling:** how much one class needs to know about another. Want it **low**. **Cohesion:** how well the things inside a class belong together. Want it **high**.

Test for coupling: if I change the inside of this class, how many files break? Test for cohesion: can I say what it does in one sentence without "and"?

`Order` that calculates its total, sends email and writes to SQL has low cohesion and is coupled to the mail server and the database.

### What is an immutable object, and why use one?
Its values never change after creation. To "change" it you make a new one.

```js money.js
class Money {
  constructor(amount, currency) {
    this.amount = amount;
    this.currency = currency;
    Object.freeze(this);
  }
  plus(other) {
    if (other.currency !== this.currency) throw new Error("Different currencies");
    return new Money(this.amount + other.amount, this.currency);
  }
}
```

```test
const x = new Money(500, "INR"), y = x.plus(new Money(250, "INR"));
assert.equal(y.amount, 750); assert.equal(x.amount, 500);
assert.throws(() => { x.amount = 1; }); assert.throws(() => x.plus(new Money(1, "USD")));
```

You can share it between threads, use it as a key, and pass it around without fear. Good for money, dates, positions. Not for things with a life of their own, such as an order.

### What is the difference between an entity and a value object?
An **entity** has an identity that stays the same while its data changes: user 42 is still user 42 after changing name. Compare by **id**.

A **value object** is only its values: ₹500 is ₹500. Compare by **content**, and make it immutable.

Getting this right removes many bugs: an address on an order should be a **copy** (a value), or changing your address today changes where last year's parcel went.

### Shallow copy or deep copy: what is the difference?
A **shallow** copy makes a new outer object, but inner ones are shared. A **deep** copy copies everything.

```js copies.js
const original = { name: "Ana", tags: ["a"] };
const shallow = { ...original };
const deep = structuredClone(original);
original.tags.push("b");
```

```test
assert.deepEqual(shallow.tags, ["a", "b"]); assert.deepEqual([...deep.tags], ["a"]);
```

In design rounds this appears as "returning an inner list": if `getItems()` returns the real array, callers can change it. Return a copy.

## SOLID, one by one

### What is SOLID, in one line each? *
- **S**ingle responsibility: one reason to change.
- **O**pen/closed: add behaviour by adding code, not by editing old code.
- **L**iskov substitution: a child must work wherever the parent does.
- **I**nterface segregation: small interfaces, so nobody must write methods they do not need.
- **D**ependency inversion: depend on an interface, not on a concrete class.

They all aim at one thing: a change should touch **few places**. They are advice, not law. Three lines do not need five classes.

### Show the single responsibility principle with an example. *
**Before:** `Invoice` works out the total, makes a PDF and saves itself. Finance, design and the database team all have reasons to change it.

```js invoice.js
class Invoice {
  constructor(lines) {
    this.lines = lines;
  }
  total() {
    return this.lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  }
}

class InvoicePrinter {
  print(invoice) {
    return (
      invoice.lines.map((l) => `${l.name} x${l.qty}`).join("\n") +
      `\nTotal ${invoice.total()}`
    );
  }
}

class InvoiceStore {
  #rows = new Map();
  save(id, invoice) {
    this.#rows.set(id, invoice);
  }
  find(id) {
    return this.#rows.get(id);
  }
}
```

```test
const inv = new Invoice([{ name: "Pen", qty: 2, price: 10 }, { name: "Book", qty: 1, price: 90 }]);
assert.equal(inv.total(), 110); assert.equal(new InvoicePrinter().print(inv), "Pen x2\nBook x1\nTotal 110");
const st = new InvoiceStore(); st.save(1, inv); assert.equal(st.find(1), inv);
```

"One responsibility" does not mean "one method". It means one **group of people** who ask for changes.

### Show the open/closed principle with an example. *
Each new discount here would mean editing `if (type === "festival") … else if …`. Instead each rule is its own small object, and the checkout never changes.

```js discounts.js
const festival = { apply: (total) => total * 0.9 };
const flat50 = { apply: (total) => Math.max(0, total - 50) };
const none = { apply: (total) => total };

class Checkout {
  constructor(discount = none) {
    this.discount = discount;
  }
  pay(total) {
    return this.discount.apply(total);
  }
}
```

```test
assert.equal(new Checkout(festival).pay(1000), 900); assert.equal(new Checkout(flat50).pay(30), 0); assert.equal(new Checkout().pay(10), 10);
```

Do not prepare for every possible change. Do it where you have **already seen** a second variant, or the question says there will be more.

### What breaks the Liskov substitution principle? *
The classic: `Square extends Rectangle`. Code that sets width to 5 and height to 4 expects area 20. With a square it gets 16, so a square **cannot stand in** for a rectangle.

```js shapes.js
// both are shapes, neither is the other
class Rectangle {
  constructor(w, h) {
    this.w = w;
    this.h = h;
  }
  area() {
    return this.w * this.h;
  }
}
class Square {
  constructor(side) {
    this.side = side;
  }
  area() {
    return this.side ** 2;
  }
}
const totalArea = (shapes) => shapes.reduce((sum, s) => sum + s.area(), 0);
```

```test
assert.equal(totalArea([new Rectangle(5, 4), new Square(3)]), 29);
```

Signs of breaking it: a child method that throws "not supported", does nothing, or needs `if (x instanceof Child)` in the caller. `Penguin extends Bird` with a `fly()` that throws is the same mistake.

### What is interface segregation? Give an example.
A `Machine` with `print`, `scan` and `fax` forces a simple printer to write a `fax()` that throws. Split it: `Printer`, `Scanner`, `Fax`. A large device offers all three, the simple one only the first.

The caller gains too: a function that only prints asks for a `Printer`, so it can be tested with a three-line stand-in.

### What are dependency inversion and dependency injection? *
**Inversion** is the principle: the order logic should depend on "something that can send a message" and not on `GmailClient`. **Injection** is how: pass it in from outside instead of creating it inside.

```js orders.js
class OrderService {
  constructor(store, notifier) {
    // given, not created here
    this.store = store;
    this.notifier = notifier;
  }
  place(order) {
    this.store.save(order);
    this.notifier.send(order.user, `Order ${order.id} placed`);
  }
}
```

```test
const sent = [], saved = [];
new OrderService({ save: (o) => saved.push(o) }, { send: (u, t) => sent.push([u, t]) }).place({ id: 7, user: "ana" });
assert.deepEqual(sent, [["ana", "Order 7 placed"]]); assert.equal(saved.length, 1);
```

The test above needs no database and no mail server. That is the quickest way to show why it matters. You do not need a framework for it.

### What do DRY, KISS and YAGNI mean, and can they disagree?
- **DRY:** one fact in one place.
- **KISS:** the simplest thing that works.
- **YAGNI:** do not build what nobody asked for.

They do disagree. Two functions that look alike today but change for **different reasons** should stay apart: joining them too early gives one function with five flags. A good rule is to join at the **third** time.

## Patterns you must know

### What are design patterns, and which ones come up most? *
Named solutions for problems that keep coming back. In interviews these cover most cases:

| Pattern | Use it when |
| **Strategy** | There are several ways to do one step: price, sort, pay |
| **State** | What is allowed depends on the state: vending machine, order |
| **Observer** | Many want to know when something happens |
| **Factory** | Which class to create is decided at run time |
| **Singleton** | There must be exactly one |
| **Decorator** | Add extras around an object, in any mix |
| **Command** | Actions that can be undone, queued or logged |

Start from the **problem**. "I will use a factory, a builder and a visitor" before knowing the needs is a warning sign.

### Explain the strategy pattern with code. *
One step, several ways to do it, chosen from outside.

```js payment.js
const card = { pay: (amount) => `card: ${amount}` };
const upi = { pay: (amount) => `upi: ${amount}` };
const methods = { card, upi };

class Cart {
  #total = 0;
  add(price) {
    this.#total += price;
    return this;
  }
  checkout(method) {
    const strategy = methods[method];
    if (!strategy) throw new Error(`Unknown method ${method}`);
    return strategy.pay(this.#total);
  }
}
```

```test
assert.equal(new Cart().add(100).add(20).checkout("upi"), "upi: 120"); assert.throws(() => new Cart().checkout("gold"));
```

A new way to pay is one more entry in `methods`. In JavaScript a strategy is often just a **function**. Say so, it shows you know why the pattern exists.

### Explain the observer pattern with code. *
The sender does not know who is listening. It only says "this happened".

```js events.js
class Emitter {
  #listeners = new Map();

  on(event, fn) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(fn);
    return () => this.#listeners.get(event).delete(fn); // call it to stop listening
  }

  emit(event, data) {
    for (const fn of [...(this.#listeners.get(event) ?? [])]) {
      try {
        fn(data);
      } catch (e) {
        console.error(`listener failed: ${e.message}`);
      }
    }
  }
}
```

```test
const em = new Emitter(), got = []; const off = em.on("x", (d) => got.push(d));
em.emit("x", 1); off(); em.emit("x", 2); em.emit("none"); assert.deepEqual(got, [1]);
const ce = console.error; console.error = () => {}; em.on("y", () => { throw new Error("bad"); }); em.on("y", (d) => got.push(d)); em.emit("y", 3); console.error = ce; assert.deepEqual(got, [1, 3]);
```

Three details that get marks: a way to **unsubscribe** (otherwise memory leaks), one bad listener does not stop the rest, and we loop over a **copy** because a listener may remove itself.

### Explain the singleton pattern, and why people dislike it. *
Exactly one object exists: a config, a logger, a connection pool.

```js config.js
class Config {
  static #only;
  static get() {
    return (this.#only ??= new Config());
  }
  values = new Map();
}
```

```test
Config.get().values.set("a", 1); assert.equal(Config.get().values.get("a"), 1); assert.equal(Config.get(), Config.get());
```

People dislike it because it is a **global variable** with a nicer name: it hides what a class needs, and one test changes it for the next. Better: create one object at the start and **pass it in**. In Java, also mention that two threads can both see "not created yet" and make two; use an enum or a holder class.

### Explain the factory pattern. *
It puts the "which class do I create?" decision in one place.

```js vehicles.js
class Bike {
  spots = 1;
}
class Car {
  spots = 2;
}
class Truck {
  spots = 4;
}

const types = { bike: Bike, car: Car, truck: Truck };

function createVehicle(type, plate) {
  const Type = types[type];
  if (!Type) throw new Error(`Unknown vehicle ${type}`);
  return Object.assign(new Type(), { plate });
}
```

```test
const v = createVehicle("truck", "KA01"); assert.ok(v instanceof Truck); assert.equal(v.spots, 4); assert.equal(v.plate, "KA01"); assert.throws(() => createVehicle("boat"));
```

- **Simple factory:** the function above.
- **Factory method:** a child class decides what is created.
- **Abstract factory:** creates a whole matching family: dark button and dark menu.

### Explain the builder pattern. When is it better than a constructor?
When there are many optional parts, `new Pizza("L", true, false, null, true)` says nothing. A builder names each step and checks at the end.

```js query-builder.js
class Query {
  #table;
  #where = [];
  #limit;
  static from(table) {
    const q = new Query();
    q.#table = table;
    return q;
  }
  where(text) {
    this.#where.push(text);
    return this;
  }
  limit(n) {
    this.#limit = n;
    return this;
  }
  build() {
    let sql = `SELECT * FROM ${this.#table}`;
    if (this.#where.length) sql += ` WHERE ${this.#where.join(" AND ")}`;
    if (this.#limit) sql += ` LIMIT ${this.#limit}`;
    return sql;
  }
}
```

```test
assert.equal(Query.from("users").where("age > 18").where("city = 'Pune'").limit(5).build(), "SELECT * FROM users WHERE age > 18 AND city = 'Pune' LIMIT 5");
assert.equal(Query.from("t").build(), "SELECT * FROM t");
```

In JavaScript and Python an options object often does the same with less code. Use a builder when steps have an order or the result must be checked as a whole.

### Explain the decorator pattern with code. *
Wrap an object to add something, keeping the same interface. Wraps can be stacked in any mix.

```js coffee.js
class Coffee {
  cost() {
    return 50;
  }
  name() {
    return "coffee";
  }
}

const withExtra = (extra, price) => (drink) => ({
  cost: () => drink.cost() + price,
  name: () => `${drink.name()} + ${extra}`,
});
const milk = withExtra("milk", 10);
const sugar = withExtra("sugar", 5);

const order = sugar(milk(milk(new Coffee())));
```

```test
assert.equal(order.cost(), 75); assert.equal(order.name(), "coffee + milk + milk + sugar");
```

With inheritance you would need `CoffeeWithMilkAndSugar` and every other mix. Real uses: logging, caching and retry around a service, without touching the service.

### Explain the adapter pattern.
It makes something with the wrong shape fit the one you need, like a travel plug.

```js adapter.js
// what our code expects:  send(to, text)
// what the outside library offers:
class OutsideSms {
  push(payload) {
    return `sent ${payload.body} to ${payload.number}`;
  }
}

class SmsAdapter {
  constructor(client) {
    this.client = client;
  }
  send(to, text) {
    return this.client.push({ number: to, body: text });
  }
}
```

```test
assert.equal(new SmsAdapter(new OutsideSms()).send("99", "hi"), "sent hi to 99");
```

Put one around **every outside service**. When you change the provider you write a new adapter, and nothing else moves.

### What is the difference between adapter, facade, proxy and decorator?
All wrap something. The reason is different:

| | Interface | Why |
| Adapter | **Changes** it | Make two things fit |
| Facade | **Simpler**, over many parts | Hide a complicated system |
| Proxy | Same | **Control** access: rights, caching, load later |
| Decorator | Same | **Add** behaviour, can be stacked |

Example: `video.convert("a.mp4")` in front of twenty codec classes is a facade.

### Explain the state pattern. How does it differ from strategy? *
The object behaves differently by state, and each state knows **what comes next**.

```js door.js
const closed = { open: () => open, close: () => closed, lock: () => locked };
const open = {
  open: () => open,
  close: () => closed,
  lock: () => {
    throw new Error("Close it first");
  },
};
const locked = {
  open: () => {
    throw new Error("It is locked");
  },
  close: () => locked,
  lock: () => locked,
  unlock: () => closed,
};

class Door {
  #state = closed;
  do(action) {
    const step = this.#state[action];
    if (!step) throw new Error(`Cannot ${action} now`);
    this.#state = step();
    return this;
  }
  get isOpen() {
    return this.#state === open;
  }
}
```

```test
const d = new Door(); d.do("open"); assert.ok(d.isOpen); assert.throws(() => d.do("lock")); d.do("close").do("lock"); assert.throws(() => d.do("open")); d.do("unlock").do("open"); assert.ok(d.isOpen); assert.throws(() => d.do("unlock"));
```

**Strategy:** chosen from outside, and it stays. **State:** changes itself while running. If you see the same `if (status === …)` in three methods, you want state.

### Explain the command pattern. Where is it useful? *
An action becomes an **object** with "do" and "undo". Then you can keep it, repeat it, queue it or write it down.

```js light.js
class Remote {
  #done = [];
  press(command) {
    command.do();
    this.#done.push(command);
  }
  undo() {
    this.#done.pop()?.undo();
  }
}

const light = { on: false };
const turnOn = {
  do: () => {
    light.on = true;
  },
  undo: () => {
    light.on = false;
  },
};
```

```test
const r = new Remote(); r.press(turnOn); assert.equal(light.on, true); r.undo(); assert.equal(light.on, false); r.undo();
```

Uses: undo in an editor, a job queue, buttons set by the user, replay after a crash. The text editor with undo is in the [medium chapter](#lld-medium).

### Explain the template method pattern.
A parent class fixes the **order of steps**, the children fill some in.

```js report.js
class Report {
  make(rows) {
    return [this.head(), ...rows.map((r) => this.row(r)), this.foot(rows)]
      .filter(Boolean)
      .join("\n");
  }
  head() {
    return "";
  }
  row(r) {
    throw new Error("row() is missing");
  }
  foot() {
    return "";
  }
}
class CsvReport extends Report {
  head() {
    return "name,age";
  }
  row(r) {
    return `${r.name},${r.age}`;
  }
}
```

```test
assert.equal(new CsvReport().make([{ name: "Ana", age: 3 }]), "name,age\nAna,3"); assert.throws(() => new Report().make([{}]));
```

It is strategy by inheritance. With one changing step, pass a function. With several that belong together and a fixed order, this reads better.

### What is the iterator pattern?
A way to walk through a collection without knowing how it is stored. In JavaScript it is built in: give an object `[Symbol.iterator]` and `for…of` works.

```js range.js
class Range {
  constructor(from, to) {
    this.from = from;
    this.to = to;
  }
  *[Symbol.iterator]() {
    for (let i = this.from; i <= this.to; i++) yield i;
  }
}
```

```test
assert.deepEqual([...new Range(2, 5)], [2, 3, 4, 5]); assert.deepEqual([...new Range(3, 2)], []);
```

It is **lazy**: values are made only when asked for. That lets you walk a file of 50 GB or an endless list.

### What is the repository pattern?
A class that looks like a collection of objects and hides the database: `orders.find(7)`, `orders.save(order)`.

In a design round, write an in-memory one with a `Map`. The rest of your code does not know, and you can say "in production this is SQL behind the same two methods". Keep methods in business words (`findUnpaid()`), not `query(sql)`, or the hiding is gone.

## Small design problems

### Design a stack that also returns its minimum in constant time. *
Keep, with each value, the smallest one **up to there**.

```js min-stack.js
class MinStack {
  #items = []; // [value, smallest so far]
  push(x) {
    this.#items.push([x, Math.min(x, this.min() ?? x)]);
  }
  pop() {
    return this.#items.pop()?.[0];
  }
  top() {
    return this.#items.at(-1)?.[0];
  }
  min() {
    return this.#items.at(-1)?.[1];
  }
}
```

```test
const s = new MinStack(); [5, 3, 7, 3, 1].forEach((x) => s.push(x)); assert.equal(s.min(), 1); s.pop(); assert.equal(s.min(), 3); s.pop(); s.pop(); assert.equal(s.min(), 3); s.pop(); assert.equal(s.min(), 5); s.pop(); assert.equal(s.min(), undefined); assert.equal(s.pop(), undefined);
```

All methods O(1), O(n) space. **Next question:** use less space: push to a second stack only when the new value is smaller **or equal**. Forgetting "equal" breaks `3, 3, pop`.

### Build a queue using two stacks.
New items go in one stack. To take one out, use the other; when it is empty, pour everything over, which turns the order round.

```js two-stack-queue.js
class Queue {
  #in = [];
  #out = [];
  push(x) {
    this.#in.push(x);
  }
  shift() {
    if (!this.#out.length) while (this.#in.length) this.#out.push(this.#in.pop());
    return this.#out.pop();
  }
  get size() {
    return this.#in.length + this.#out.length;
  }
}
```

```test
const q = new Queue(); q.push(1); q.push(2); assert.equal(q.shift(), 1); q.push(3); assert.equal(q.shift(), 2); assert.equal(q.shift(), 3); assert.equal(q.shift(), undefined); assert.equal(q.size, 0);
```

One `shift` can cost O(n), but each item is moved only once, so it is **O(1) on average**.

### Design a circular buffer with a fixed size.
An array and two numbers. The place wraps round with `%`, so nothing ever moves.

```js ring-buffer.js
class RingBuffer {
  #slots;
  #start = 0;
  #size = 0;
  constructor(capacity) {
    this.#slots = new Array(capacity);
  }
  push(x) {
    // full: replaces the oldest
    const cap = this.#slots.length;
    this.#slots[(this.#start + this.#size) % cap] = x;
    if (this.#size < cap) this.#size++;
    else this.#start = (this.#start + 1) % cap;
  }
  shift() {
    if (!this.#size) return undefined;
    const x = this.#slots[this.#start];
    this.#slots[this.#start] = undefined;
    this.#start = (this.#start + 1) % this.#slots.length;
    this.#size--;
    return x;
  }
  toArray() {
    return Array.from(
      { length: this.#size },
      (_, i) => this.#slots[(this.#start + i) % this.#slots.length],
    );
  }
}
```

```test
const b = new RingBuffer(3); [1, 2, 3, 4].forEach((x) => b.push(x)); assert.deepEqual(b.toArray(), [2, 3, 4]); assert.equal(b.shift(), 2); b.push(5); b.push(6); assert.deepEqual(b.toArray(), [4, 5, 6]); b.shift(); b.shift(); b.shift(); assert.equal(b.shift(), undefined);
```

Used for "the last 1,000 log lines" and for sound and video. Ask: when full, should it **replace, refuse or wait**?

### Design a hash map from scratch. *
An array of lists. The hash chooses the list, and the list is short as long as the array grows in time.

```js hash-map.js
class HashMap {
  #buckets = Array.from({ length: 8 }, () => []);
  size = 0;

  #bucket(key) {
    let h = 0;
    for (const ch of String(key)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return this.#buckets[h % this.#buckets.length];
  }

  set(key, value) {
    const entry = this.#bucket(key).find((e) => e[0] === key);
    if (entry) {
      entry[1] = value;
      return;
    }
    this.#bucket(key).push([key, value]);
    if (++this.size > this.#buckets.length * 0.75) this.#grow();
  }

  get(key) {
    return this.#bucket(key).find((e) => e[0] === key)?.[1];
  }

  delete(key) {
    const list = this.#bucket(key),
      i = list.findIndex((e) => e[0] === key);
    if (i < 0) return false;
    list.splice(i, 1);
    this.size--;
    return true;
  }

  #grow() {
    const all = this.#buckets.flat();
    this.#buckets = Array.from({ length: this.#buckets.length * 2 }, () => []);
    for (const entry of all) this.#bucket(entry[0]).push(entry);
  }
}
```

```test
const m = new HashMap(); for (let i = 0; i < 500; i++) m.set("k" + i, i); assert.equal(m.size, 500); for (let i = 0; i < 500; i++) assert.equal(m.get("k" + i), i); m.set("k1", "new"); assert.equal(m.size, 500); assert.equal(m.get("k1"), "new"); assert.ok(m.delete("k1")); assert.ok(!m.delete("k1")); assert.equal(m.get("k1"), undefined); assert.equal(m.size, 499);
```

O(1) on average, O(n) if all keys land in one list. Growing costs O(n) but rarely, so it averages out. Java turns long lists into trees, so the worst case is O(log n).

### Design a cache that forgets the least recently used item (LRU). *
JavaScript's `Map` remembers the order of adding. Take a key out and put it back, and it becomes the newest.

```js lru-simple.js
class LRU {
  #map = new Map();
  constructor(capacity) {
    this.capacity = capacity;
  }
  get(key) {
    if (!this.#map.has(key)) return undefined;
    const value = this.#map.get(key);
    this.#map.delete(key);
    this.#map.set(key, value); // now the newest
    return value;
  }
  set(key, value) {
    this.#map.delete(key);
    this.#map.set(key, value);
    if (this.#map.size > this.capacity) this.#map.delete(this.#map.keys().next().value);
  }
}
```

```test
const c = new LRU(2); c.set("a", 1); c.set("b", 2); c.get("a"); c.set("c", 3); assert.equal(c.get("b"), undefined); assert.equal(c.get("a"), 1); assert.equal(c.get("c"), 3); c.set("a", 9); c.set("d", 4); assert.equal(c.get("c"), undefined); assert.equal(c.get("a"), 9);
```

Both O(1). Many interviewers then say "**without the help of Map's order**": a hash map plus a doubly linked list. That version is in the [medium chapter](#lld-medium).

### Design a hit counter: how many hits in the last 5 minutes?
One slot per second, 300 slots, used again and again. Memory stays the same however many hits there are.

```js hit-counter.js
class HitCounter {
  #times = new Array(300).fill(0);
  #counts = new Array(300).fill(0);
  hit(second) {
    const i = second % 300;
    if (this.#times[i] !== second) {
      this.#times[i] = second;
      this.#counts[i] = 0;
    }
    this.#counts[i]++;
  }
  count(second) {
    return this.#counts.reduce(
      (sum, c, i) => (second - this.#times[i] < 300 ? sum + c : sum),
      0,
    );
  }
}
```

```test
const h = new HitCounter(); h.hit(1); h.hit(1); h.hit(300); assert.equal(h.count(300), 3); assert.equal(h.count(301), 1); h.hit(301); assert.equal(h.count(301), 2); assert.equal(h.count(700), 0);
```

A queue of times also works, but with a million hits a second it holds 300 million numbers.

### Design a logger with levels and several outputs. *
Two things vary: **where** it goes and **how** it looks. Both are passed in.

```js logger.js
const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

class Logger {
  constructor({
    level = "info",
    outputs = [console.log],
    format = (e) => `[${e.level}] ${e.text}`,
  } = {}) {
    Object.assign(this, { level, outputs, format });
  }
  log(level, text) {
    if (LEVELS[level] < LEVELS[this.level]) return;
    const line = this.format({ level, text, time: Date.now() });
    for (const write of this.outputs) write(line);
  }
  debug(t) {
    this.log("debug", t);
  }
  info(t) {
    this.log("info", t);
  }
  warn(t) {
    this.log("warn", t);
  }
  error(t) {
    this.log("error", t);
  }
}
```

```test
const a = [], b = []; const lg = new Logger({ level: "warn", outputs: [(l) => a.push(l), (l) => b.push(l)] }); lg.info("no"); lg.error("yes"); assert.deepEqual(a, ["[error] yes"]); assert.deepEqual(a, b);
```

**Next:** writing to disk must not slow the app: put lines in a buffer and write in the background, with a limit. On `error`, write at once. Different levels per output: give each output its own level.

### Design Tic-Tac-Toe for an N × N board. *
Checking the whole board after each move is O(n²). Instead keep a **sum per row, column and diagonal**: X adds 1, O takes 1 away. A sum of n or −n is a win.

```js tic-tac-toe.js
class TicTacToe {
  #n;
  #rows;
  #cols;
  #diag = 0;
  #anti = 0;
  #taken = new Set();
  turn = "X";
  winner = null;

  constructor(n = 3) {
    this.#n = n;
    this.#rows = new Array(n).fill(0);
    this.#cols = new Array(n).fill(0);
  }

  play(row, col) {
    const n = this.#n,
      cell = row * n + col;
    if (this.winner) throw new Error("The game is over");
    if (row < 0 || col < 0 || row >= n || col >= n) throw new Error("Outside the board");
    if (this.#taken.has(cell)) throw new Error("Already taken");
    this.#taken.add(cell);

    const v = this.turn === "X" ? 1 : -1;
    this.#rows[row] += v;
    this.#cols[col] += v;
    if (row === col) this.#diag += v;
    if (row + col === n - 1) this.#anti += v;

    const won = [this.#rows[row], this.#cols[col], this.#diag, this.#anti].includes(v * n);
    if (won) this.winner = this.turn;
    else if (this.#taken.size === n * n) this.winner = "draw";
    this.turn = this.turn === "X" ? "O" : "X";
    return this.winner;
  }
}
```

```test
let g = new TicTacToe(); g.play(0, 2); g.play(0, 0); g.play(1, 1); assert.throws(() => g.play(1, 1)); g.play(0, 1); assert.equal(g.play(2, 0), "X"); assert.throws(() => g.play(2, 2));
g = new TicTacToe(); let last; for (const [r, c] of [[0, 0], [0, 1], [0, 2], [1, 1], [1, 0], [1, 2], [2, 1], [2, 0], [2, 2]]) last = g.play(r, c); assert.equal(last, "draw"); assert.throws(() => new TicTacToe().play(3, 0));
```

Each move O(1). **Next:** "K in a row on a large board": count outwards from the last move in four directions. "A computer player": put `nextMove(board)` behind a player interface.

### Design Snakes and Ladders. *
A snake and a ladder are the same thing: "**land here, go there**". One map holds both. The dice is passed in, so the game can be tested.

```js snakes-ladders.js
class SnakesAndLadders {
  constructor({
    size = 100,
    jumps = {},
    players,
    roll = () => 1 + Math.floor(Math.random() * 6),
  }) {
    Object.assign(this, { size, jumps, players, roll });
    this.at = new Map(players.map((p) => [p, 0]));
    this.next = 0;
    this.winner = null;
  }
  turn() {
    if (this.winner) throw new Error("The game is over");
    const player = this.players[this.next];
    const target = this.at.get(player) + this.roll();
    if (target <= this.size) this.at.set(player, this.jumps[target] ?? target); // too far: stay
    if (this.at.get(player) === this.size) this.winner = player;
    this.next = (this.next + 1) % this.players.length;
    return [player, this.at.get(player)];
  }
}
```

```test
const dice = [2, 3, 4, 6, 5, 2, 1]; const g = new SnakesAndLadders({ size: 10, jumps: { 2: 6, 9: 1 }, players: ["a", "b"], roll: () => dice.shift() });
assert.deepEqual(g.turn(), ["a", 6]); assert.deepEqual(g.turn(), ["b", 3]); assert.deepEqual(g.turn(), ["a", 10]); assert.equal(g.winner, "a"); assert.throws(() => g.turn());
```

**Next:** two dice, another turn after a six, three sixes cancel: all are small changes in `turn()`. Check when building that no jump starts at the end, and that jumps make no endless chain.

### Design a deck of cards with shuffle and deal.
The **shuffle** is the test. Sorting by random numbers in a comparison is uneven. Use **Fisher-Yates**: go from the end and swap each card with a random one before or at it.

```js cards.js
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

class Deck {
  #cards = SUITS.flatMap((s) => RANKS.map((r) => r + s));
  get left() {
    return this.#cards.length;
  }
  shuffle(random = Math.random) {
    for (let i = this.#cards.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [this.#cards[i], this.#cards[j]] = [this.#cards[j], this.#cards[i]];
    }
    return this;
  }
  deal(n) {
    if (n > this.left) throw new Error("Not enough cards");
    return this.#cards.splice(-n, n);
  }
}
```

```test
const d = new Deck().shuffle(); const hand = [...d.deal(5), ...d.deal(47)]; assert.equal(new Set(hand).size, 52); assert.equal(d.left, 0); assert.throws(() => d.deal(1));
```

For real money use a secure random source. Different games share the deck and have their own rules for the value of a hand.

### Design a traffic light.
A fixed circle of states, each with its time. The time comes from outside, so a test does not have to wait.

```js traffic-light.js
class TrafficLight {
  #steps;
  #i = 0;
  #left;
  constructor(
    steps = [
      ["green", 30],
      ["yellow", 5],
      ["red", 35],
    ],
  ) {
    this.#steps = steps;
    this.#left = steps[0][1];
  }
  get colour() {
    return this.#steps[this.#i][0];
  }
  tick(seconds = 1) {
    this.#left -= seconds;
    while (this.#left <= 0) {
      this.#i = (this.#i + 1) % this.#steps.length;
      this.#left += this.#steps[this.#i][1];
    }
    return this.colour;
  }
}
```

```test
const t = new TrafficLight(); assert.equal(t.colour, "green"); assert.equal(t.tick(30), "yellow"); assert.equal(t.tick(5), "red"); assert.equal(t.tick(35), "green"); assert.equal(t.tick(70), "green"); assert.equal(t.tick(34), "yellow");
```

**Next:** a crossing needs **one** controller for both roads: never two greens. Make the steps "north green, east red" as one, so a wrong mix cannot even be written. An ambulance: a step put in between.

### Design a library system: borrow and return books. *
The key idea: a **book** (title, author) is not a **copy** (the thing on the shelf). Five copies of one book are five objects.

```js library.js
class Library {
  #copies = new Map(); // copyId -> { isbn, borrower, due }
  #loans = new Map(); // member -> Set of copyIds
  static MAX = 3;
  static DAYS = 14;
  static FINE = 5;

  addCopy(copyId, isbn) {
    this.#copies.set(copyId, { isbn, borrower: null, due: null });
  }

  borrow(member, isbn, today) {
    const loans = this.#loans.get(member) ?? new Set();
    if (loans.size >= Library.MAX) throw new Error("Limit reached");
    const found = [...this.#copies].find(([, c]) => c.isbn === isbn && !c.borrower);
    if (!found) throw new Error("No copy free");
    const [id, copy] = found;
    Object.assign(copy, { borrower: member, due: today + Library.DAYS });
    this.#loans.set(member, loans.add(id));
    return id;
  }

  giveBack(copyId, today) {
    // returns the fine
    const copy = this.#copies.get(copyId);
    if (!copy?.borrower) throw new Error("This copy is not on loan");
    const fine = Math.max(0, today - copy.due) * Library.FINE;
    this.#loans.get(copy.borrower).delete(copyId);
    Object.assign(copy, { borrower: null, due: null });
    return fine;
  }
}
```

```test
const l = new Library(); l.addCopy("c1", "A"); l.addCopy("c2", "A"); const one = l.borrow("ana", "A", 0); l.borrow("bo", "A", 0); assert.throws(() => l.borrow("cy", "A", 0)); assert.equal(l.giveBack(one, 14), 0); assert.throws(() => l.giveBack(one, 15)); assert.equal(l.borrow("cy", "A", 1), one); assert.equal(l.giveBack(one, 18), 15);
for (let i = 0; i < 4; i++) l.addCopy("x" + i, "X" + i); for (let i = 0; i < 3; i++) l.borrow("dee", "X" + i, 0); assert.throws(() => l.borrow("dee", "X3", 0));
```

**Next:** waiting list per book: when a copy comes back, hold it three days for the first in line. Fines that differ by member: pass in a fine rule. Finding a free copy quickly: keep a list of free copies per ISBN.

### Design a simple ATM. *
Two parts: **states** (no card, card in, logged in) and **giving out notes**.

```js atm.js
class Atm {
  #card = null;
  #ok = false;
  #tries = 0;
  constructor(bank, notes) {
    this.bank = bank;
    this.notes = notes;
  } // notes: { 500: 10, 100: 20 }

  insert(card) {
    if (this.#card) throw new Error("A card is already in");
    this.#card = card;
  }

  pin(code) {
    if (!this.#card) throw new Error("Insert a card");
    this.#ok = this.bank.checkPin(this.#card, code);
    if (!this.#ok && ++this.#tries >= 3) {
      this.eject();
      throw new Error("Card blocked");
    }
    return this.#ok;
  }

  withdraw(amount) {
    if (!this.#ok) throw new Error("Enter your PIN");
    const out = this.#pick(amount); // can we give it? ask before taking the money
    this.bank.debit(this.#card, amount); // throws if there is not enough
    for (const [note, n] of Object.entries(out)) this.notes[note] -= n;
    return out;
  }

  #pick(amount) {
    const out = {};
    for (const note of Object.keys(this.notes)
      .map(Number)
      .sort((a, b) => b - a)) {
      const n = Math.min(Math.floor(amount / note), this.notes[note]);
      if (n) {
        out[note] = n;
        amount -= n * note;
      }
    }
    if (amount) throw new Error("Cannot give this amount");
    return out;
  }

  eject() {
    this.#card = null;
    this.#ok = false;
    this.#tries = 0;
  }
}
```

```test
const bank = { money: 2000, checkPin: (c, p) => p === "1234", debit(c, a) { if (a > this.money) throw new Error("Not enough"); this.money -= a; } };
const atm = new Atm(bank, { 500: 2, 100: 5 }); assert.throws(() => atm.withdraw(100)); atm.insert("c"); assert.equal(atm.pin("0"), false); assert.ok(atm.pin("1234")); assert.deepEqual(atm.withdraw(1200), { 500: 2, 100: 2 }); assert.equal(bank.money, 800); assert.deepEqual(atm.notes, { 500: 0, 100: 3 }); assert.throws(() => atm.withdraw(500)); assert.equal(bank.money, 800); atm.eject(); assert.throws(() => atm.withdraw(100));
atm.insert("c"); atm.pin("1"); atm.pin("1"); assert.throws(() => atm.pin("1")); assert.throws(() => atm.pin("1234"));
```

- **Largest first** works for 100, 200, 500. With odd notes it can fail: 60 from {50, 20, 20, 20}. Then you need a small search.
- **Order matters:** money taken but no notes came out? Keep a record and give it back automatically.
- Real tries are counted at the **bank**, or you just go to the next machine.

### Design a vending machine. *
A clear case for **states**: waiting, has money, giving out. Here the state is simply "how much money is inside" and "what was chosen".

```js vending-machine.js
class VendingMachine {
  #slots = new Map();
  #paid = 0;

  fill(code, name, price, count) {
    this.#slots.set(code, { name, price, count });
  }

  insert(coin) {
    if (![1, 2, 5, 10, 20].includes(coin)) throw new Error("Coin not accepted");
    this.#paid += coin;
  }

  choose(code) {
    const slot = this.#slots.get(code);
    if (!slot) throw new Error("No such code");
    if (!slot.count) throw new Error("Sold out");
    if (this.#paid < slot.price) throw new Error(`Add ${slot.price - this.#paid}`);
    slot.count--;
    const change = this.#paid - slot.price;
    this.#paid = 0;
    return { item: slot.name, change };
  }

  cancel() {
    const back = this.#paid;
    this.#paid = 0;
    return back;
  }
}
```

```test
const v = new VendingMachine(); v.fill("A1", "chips", 15, 1); assert.throws(() => v.choose("A1"), /Add 15/); v.insert(20); assert.deepEqual(v.choose("A1"), { item: "chips", change: 5 }); v.insert(5); assert.throws(() => v.choose("A1"), /Sold out/); assert.equal(v.cancel(), 5); assert.throws(() => v.insert(3)); assert.throws(() => v.choose("Z"));
```

**When do you need state classes?** When there are more: card payment waiting, door open for service, out of order. Then each state gets its own object, as in [L04](#l04). **Next:** what if there are no coins for change? Check it **before** giving the item.

### Design a URL shortener as a class. *
```js shortener.js
const LETTERS = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

class Shortener {
  #byCode = new Map();
  #byUrl = new Map();
  #next = 1;

  shorten(url) {
    new URL(url); // throws if it is not an address
    if (this.#byUrl.has(url)) return this.#byUrl.get(url);
    let code = "";
    for (let n = this.#next++; n > 0; n = Math.floor(n / 62)) code = LETTERS[n % 62] + code;
    this.#byCode.set(code, url);
    this.#byUrl.set(url, code);
    return code;
  }
  resolve(code) {
    return this.#byCode.get(code) ?? null;
  }
}
```

```test
const s = new Shortener(); const c = s.shorten("https://a.com/x"); assert.equal(c, "1"); assert.equal(s.shorten("https://a.com/x"), c); for (let i = 0; i < 70; i++) s.shorten("https://a.com/" + i); assert.equal(s.shorten("https://b.com"), "1a"); assert.equal(s.resolve("1a"), "https://b.com"); assert.equal(s.resolve("zz"), null); assert.throws(() => s.shorten("nope"));
```

Codes that count up are easy to guess. Start from a large number and mix the bits, or use random codes and check for repeats. For the system around it see [S13](#s13).

### Design a parking lot, the simple version. *
```js parking-lot-simple.js
class ParkingLot {
  #free;
  #tickets = new Map();
  #nextId = 1;

  constructor(spots, ratePerHour) {
    // spots: { bike: 2, car: 1 }
    this.#free = Object.fromEntries(
      Object.entries(spots).map(([type, n]) => [
        type,
        Array.from({ length: n }, (_, i) => `${type}-${i + 1}`),
      ]),
    );
    this.rate = ratePerHour;
  }

  enter(type, plate, now) {
    const spot = this.#free[type]?.shift();
    if (!spot) throw new Error(`No ${type} spot free`);
    const ticket = { id: this.#nextId++, type, plate, spot, from: now };
    this.#tickets.set(ticket.id, ticket);
    return ticket;
  }

  leave(id, now) {
    const t = this.#tickets.get(id);
    if (!t) throw new Error("Unknown ticket");
    this.#tickets.delete(id);
    this.#free[t.type].push(t.spot);
    return Math.max(1, Math.ceil((now - t.from) / 3_600_000)) * this.rate[t.type];
  }
}
```

```test
const H = 3_600_000, p = new ParkingLot({ bike: 1, car: 1 }, { bike: 10, car: 40 }); const t = p.enter("car", "KA1", 0); assert.equal(t.spot, "car-1"); assert.throws(() => p.enter("car", "KA2", 0)); p.enter("bike", "B", 0); assert.equal(p.leave(t.id, 2 * H + 1), 120); assert.throws(() => p.leave(t.id, 5 * H)); assert.equal(p.leave(p.enter("car", "KA2", 0).id, 5), 40); assert.throws(() => p.enter("bus", "x", 0));
```

Both actions are O(1), because we keep a **list of free spots** instead of searching. The complete one, with floors, sizes and price rules, is in the [medium chapter](#lld-medium) and [L04](#l04).

### Design a to-do list with filters and sorting.
```js todo.js
class TodoList {
  #tasks = new Map();
  #next = 1;
  add(title, { due = null, priority = 3 } = {}) {
    if (!title.trim()) throw new Error("Give it a title");
    const id = this.#next++;
    this.#tasks.set(id, { id, title: title.trim(), due, priority, done: false });
    return id;
  }
  update(id, change) {
    const task = this.#tasks.get(id);
    if (!task) throw new Error("No such task");
    this.#tasks.set(id, { ...task, ...change, id });
  }
  remove(id) {
    return this.#tasks.delete(id);
  }
  list({ where = () => true, by = (a, b) => a.priority - b.priority || a.id - b.id } = {}) {
    return [...this.#tasks.values()].filter(where).sort(by);
  }
}
```

```test
const t = new TodoList(); const a = t.add("pay", { priority: 2 }), b = t.add("call", { priority: 1 }); t.add("sleep"); assert.deepEqual(t.list().map((x) => x.title), ["call", "pay", "sleep"]); t.update(b, { done: true, id: 99 }); assert.deepEqual(t.list({ where: (x) => !x.done }).map((x) => x.id), [a, 3]); assert.ok(t.remove(a)); assert.throws(() => t.update(a, {})); assert.throws(() => t.add("  "));
```

Filter and order are **functions passed in**, so "due today" or "by date" needs no change here. Note that `id` cannot be overwritten. **Next:** undo: keep the old version of a task before each change.

### Design a phone book with search by the first letters.
A **trie**: each letter is one step down. Finding a prefix costs its length, not the number of contacts.

```js trie.js
class PhoneBook {
  #root = { next: new Map(), people: [] };
  add(name, phone) {
    let node = this.#root;
    for (const ch of name.toLowerCase()) {
      if (!node.next.has(ch)) node.next.set(ch, { next: new Map(), people: [] });
      node = node.next.get(ch);
    }
    node.people.push({ name, phone });
  }
  find(prefix, limit = 10) {
    let node = this.#root;
    for (const ch of prefix.toLowerCase()) if (!(node = node.next.get(ch))) return [];
    const out = [],
      walk = (n) => {
        for (const p of n.people) if (out.length < limit) out.push(p);
        for (const ch of [...n.next.keys()].sort())
          if (out.length < limit) walk(n.next.get(ch));
      };
    walk(node);
    return out;
  }
}
```

```test
const b = new PhoneBook(); [["Anna", 1], ["Ana", 2], ["Anil", 3], ["Bo", 4], ["Ana", 5]].forEach((x) => b.add(...x)); assert.deepEqual(b.find("an").map((p) => p.phone), [2, 5, 3, 1]); assert.deepEqual(b.find("x"), []); assert.equal(b.find("", 2).length, 2); assert.equal(b.find("ANNA")[0].phone, 1);
```

For a few thousand contacts a sorted list with binary search is simpler and just as fast. Say that first, then build the trie if they want it.

### Design a class that limits how often a function can run: debounce and throttle.
**Debounce:** run only after things have been quiet for a while (search box). **Throttle:** run at most once per period (scrolling).

```js limit-calls.js
const debounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};

const throttle = (fn, ms, now = Date.now) => {
  let last = -Infinity;
  return (...args) => {
    if (now() - last >= ms) {
      last = now();
      fn(...args);
    }
  };
};
```

```test
let d = 0; const deb = debounce((x) => { d = x; }, 10); deb(1); deb(2); deb(3); assert.equal(d, 0); await new Promise((r) => setTimeout(r, 30)); assert.equal(d, 3);
let time = 0, calls = 0; const th = throttle(() => calls++, 100, () => time); th(); th(); time = 99; th(); time = 100; th(); assert.equal(calls, 2);
```

This throttle drops the last call in a burst. If the **final** value matters, such as a slider, also run once at the end.

### Design a shopping cart. *
```js cart.js
class ShoppingCart {
  #lines = new Map(); // sku -> { price, qty }

  add(sku, price, qty = 1) {
    if (!Number.isInteger(qty) || qty < 1) throw new Error("Quantity must be at least 1");
    const line = this.#lines.get(sku);
    this.#lines.set(sku, { price, qty: (line?.qty ?? 0) + qty });
  }
  setQty(sku, qty) {
    const line = this.#lines.get(sku);
    if (!line) throw new Error("Not in the cart");
    if (qty <= 0) this.#lines.delete(sku);
    else line.qty = qty;
  }
  total(rules = []) {
    const lines = [...this.#lines].map(([sku, l]) => ({ sku, ...l }));
    const sum = lines.reduce((s, l) => s + l.price * l.qty, 0);
    const off = rules.reduce((s, rule) => s + rule(lines, sum), 0);
    return Math.max(0, sum - off);
  }
}

const percentOff =
  (p, from = 0) =>
  (_, sum) =>
    sum >= from ? Math.round((sum * p) / 100) : 0;
const buyTwoGetOne = (sku) => (lines) => {
  const l = lines.find((x) => x.sku === sku);
  return l ? Math.floor(l.qty / 3) * l.price : 0;
};
```

```test
const c = new ShoppingCart(); c.add("pen", 10, 2); c.add("pen", 10, 2); c.add("bag", 500); assert.equal(c.total(), 540); assert.equal(c.total([buyTwoGetOne("pen")]), 530); assert.equal(c.total([percentOff(10, 500), buyTwoGetOne("pen")]), 476); c.setQty("bag", 0); assert.equal(c.total(), 40); assert.throws(() => c.setQty("bag", 1)); assert.throws(() => c.add("x", 1, 0));
```

Discounts are **functions**: each looks at the cart and returns what it takes off. The cart never learns about them. **Next:** can discounts be combined? Is the second one worked out on the reduced price? Ask, as the answer is a business rule.

## Quick checks

### What is thread safety, and how do you make a class safe? *
A class is thread safe if it stays right when many threads use it at once. The classic break is **check, then act**:

```draw
 thread 1: is seat 5 free? **yes** ────────────────▶ take it
 thread 2:       is seat 5 free? yes ──────────▶ take it     two owners
```

In order of preference: **share nothing**; share only things that never change; use ready-made safe classes (a concurrent map, an atomic counter); then a lock around check **and** act together.

JavaScript runs one piece at a time, so plain code is safe, **but each `await` is a gap** in which others run. More in [L02](#l02).

### How do you handle errors in a design round?
- **The caller did something wrong** (no such ticket): throw at once with a clear message.
- **A normal result** (cache miss, lot full): return `null` or a result object, if callers expect it. Choose one way and keep it.
- **Never** swallow an error silently.
- Check **everything first**, then change. An error half-way through must not leave half the work done.

Own error classes are worth it when the caller reacts differently: `NotEnoughMoney` shows another screen than `CardBlocked`.

### Why should you pass in time and randomness?
`Date.now()` and `Math.random()` inside a class make it impossible to test "a ticket after 25 hours" or "the player rolls a six".

Pass them as an argument or in the constructor, with a useful default: `constructor(now = Date.now)`. Tests then move the clock by changing a number. Most of the code in this chapter does it, and interviewers notice.

### When should you use an enum or constant instead of text?
When there is a **fixed set**: states, types, directions. `status = "payed"` is a typing mistake that no one notices; `Status.PAYED` fails at once.

```js status.js
const Status = Object.freeze({ PENDING: "pending", PAID: "paid", SHIPPED: "shipped" });
const NEXT = { pending: ["paid"], paid: ["shipped"], shipped: [] };
const canMove = (from, to) => NEXT[from].includes(to);
```

```test
assert.ok(canMove(Status.PENDING, Status.PAID)); assert.ok(!canMove(Status.PAID, Status.PENDING)); assert.throws(() => { Status.X = 1; });
```

The little table of allowed steps is worth more than the constants: it is the **whole life of an order** in three lines.

### How do you test your solution in the interview without a test framework?
Write three to five lines at the bottom that use your class as a person would, and print the results. Then **one wrong use**: leave twice, take from an empty one.

Do it after the main path, not at the end. Running it early finds the silly error while there is time, and it shows how you work. If you can, use a fixed clock or dice so the output is the same each time.

### What makes code in a design round look senior?
- Small methods with names from the problem: `lot.leave(ticket)`.
- Rules in **one** place, not checked in three.
- Data that cannot be wrong, rather than checks everywhere.
- Things that vary are passed in. Things that do not are **not** made flexible.
- Saying what you did not do, and why.

And less code. If an object literal does the job, do not write an abstract class, an interface and a factory around it.
