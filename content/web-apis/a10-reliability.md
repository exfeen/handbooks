title: Timeouts, Retries and Idempotency Keys

Networks fail in the worst possible way: a request can succeed on the server while its answer never arrives. Timeouts stop a client waiting forever, retries with backoff and jitter recover without stampeding the server, and idempotency keys make it safe to retry even a payment.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Timeout | How long a client waits before giving up on a request |
| Connect timeout | Limit on opening the connection (TCP and TLS handshakes) |
| Read (response) timeout | Limit on waiting for the answer once connected |
| Deadline | One total time budget for the whole operation, retries included |
| Unknown outcome | After a timeout the client cannot tell whether the server did the work |
| Retry | Sending the same request again after a failure |
| Exponential backoff | Waiting longer before each retry: 1 s, 2 s, 4 s, 8 s |
| Jitter | A random part in the wait, so clients do not retry in lockstep |
| Thundering herd | Many clients hitting a server at the same moment, often after an outage |
| Idempotent | Doing it twice has the same effect as doing it once (`GET`, `PUT`, `DELETE`) |
| `Idempotency-Key` | A client-chosen ID on a request, so the server can spot and replay repeats |
| At-least-once | Retry until confirmed: the work may happen more than once |
| Exactly-once effect | At-least-once delivery plus de-duplication on the server |
| `Retry-After` | Header saying how long to wait before retrying (with `429` or `503`) |
| Circuit breaker | Stops calling a failing service for a while, then tests it again |

> remember Words first: a **UUID** is a random 128-bit ID, like `7f3a9c1e-2b44-4d0e-9a51-8c6f0e3d2a17`, so unlikely to repeat that it can be made anywhere without asking a server. A **side effect** is a lasting change a request makes, like charging a card or sending an email. To **replay** a response is to send back a stored copy of the answer given the first time. A **dependency** is another service your code calls, like a payment provider or a database.

## Why a timeout tells you nothing

A request can fail at three points, and from the client's side they all look the same, "no answer":

1. The **request is lost** before it reaches the server. Nothing happened.
2. The **server crashes** while working. Part of the work may have happened.
3. The **response is lost** on the way back. **Everything happened.**

```sim flow
title=a payment that worked, but nobody heard
parties=App|API|Bank
steps=App>API: POST /payments 50 EUR :: The customer taps Pay on a phone in a moving train.|API>Bank: charge the card :: The API calls the payment provider.|Bank>>API: approved :: The money has moved.|API: saves the payment :: The order is marked paid in the database.|API>>App: 201 Created, lost :: The train enters a tunnel. The answer never arrives.|App: 10 s timeout fires :: The app stops waiting. It shows "something went wrong".|App: paid or not? :: The app cannot know. If the user taps Pay again without protection, the card is charged twice.
```

So a **timeout is an unknown outcome**, not a failure. Everything in this chapter follows from that. A system that treats "timed out" as "did not happen" will double-charge, double-send and double-book.

> trap A 500 is not proof either: a `500` or `502` usually means the request failed, but the server may have done part or all of the work before the error. Only a clear client error (`4xx`) tells you for sure that nothing was done.

### A mobile app sends `POST /orders` and gets no response within its 10 s timeout. What does it know?
level: easy
options: The order was not created | The order was created | Nothing for certain: the request or the response may have been lost | The server is down
answer: c
1. The request may have been lost before the server saw it: no order.
2. Or the server created the order and the response was lost: an order exists.
3. Both look the same to the app. That is why it needs a safe way to retry (an idempotency key) or to check (look up the order).

## Timeouts

Without a timeout, a client can wait for minutes on a server that will never answer, holding a connection, a thread and a user's patience. Many HTTP libraries wait a very long time by default, so set timeouts on every outgoing call.

| Timeout | Covers | Typical value |
| --- | --- | --- |
| Connect | DNS, TCP and TLS handshakes | 1 to 3 s: a healthy server accepts fast |
| Read / response | Waiting for the answer after connecting | Based on the endpoint's slowest normal time (p99) plus margin |
| Total deadline | The whole operation including retries | What the user (or the caller's own deadline) can afford |

```js timeouts with fetch in Node and browsers
// one overall limit for this call
const res = await fetch("https://api.example.com/orders/42", {
  signal: AbortSignal.timeout(3000),        // throws a TimeoutError after 3 s
});

// a deadline shared by several calls: pass the remaining time along
const deadline = Date.now() + 5000;
const left = () => Math.max(0, deadline - Date.now());
const user = await fetch(userUrl, { signal: AbortSignal.timeout(left()) });
const orders = await fetch(ordersUrl, { signal: AbortSignal.timeout(left()) });
```

Rules of thumb:

- **Inner calls get shorter timeouts than outer ones.** If the browser waits 10 s for your API, your API must not wait 30 s for the database.
- **Pass deadlines down**: when a caller has 2 s left, there is no point starting a 5 s query (gRPC does this with deadline propagation).
- **Cancel work when the client gives up**, where you can, so the server is not busy finishing answers nobody will read.

### Your API connects to a payment provider in 50 ms, but then the provider takes 40 s to answer because its database is slow. Which timeout should catch this?
level: easy
options: The read (response) timeout | The connect timeout | The DNS TTL | The TLS session timeout
answer: a
1. The connection was made quickly, so the connect timeout was satisfied.
2. The wait is for the answer on an open connection: that is the read, or response, timeout.
3. Set it from the provider's normal slowest time plus a margin, and treat a timeout as an unknown outcome.

## Retries, backoff and jitter

Many failures are brief: a server restarting, a dropped packet, a load balancer swapping instances. Retrying turns those into successes. But careless retries make outages worse, because every client multiplies its traffic exactly when the server is weakest.

**What to retry:**

| Retry | Do not retry |
| --- | --- |
| Connection errors and timeouts, **if the request is idempotent or has a key** | `400`, `401`, `403`, `404`, `409`, `422`: the same request fails the same way |
| `429 Too Many Requests`, after `Retry-After` | Anything after the overall deadline has passed |
| `502`, `503`, `504`, and often `500` | Non-idempotent requests without an idempotency key |

`GET`, `HEAD`, `PUT` and `DELETE` are idempotent by definition (see [methods](#a03)), so retrying them is safe. `POST` and `PATCH` are not, unless the server supports idempotency keys.

**How to wait:** use **exponential backoff** with a cap, and **jitter**:

```js retry with exponential backoff and full jitter
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RETRY = new Set([429, 500, 502, 503, 504]);

async function withRetry(send, { tries = 4, base = 200, cap = 5000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await send();
      if (!RETRY.has(res.status)) return res;           // success, or an error retrying will not fix
    } catch (err) {
      if (err.name !== "TimeoutError" && err.name !== "TypeError") throw err;   // fetch: network errors are TypeError
    }
    if (attempt + 1 >= tries) {
      if (res) return res;                               // hand back the last error response
      throw new Error(`gave up after ${tries} tries`);
    }
    const wait = Number(res?.headers.get("retry-after")) * 1000      // the server knows best
      || Math.random() * Math.min(cap, base * 2 ** attempt);         // full jitter: 0 to 200, 400, 800 ... ms
    await sleep(wait);
  }
}
```

Why both parts matter. Try it: a server restarts and every client retries.

```sim a10-backoff
jitter=none
clients=120
capacity=40
```

- **Backoff** gives the server room to recover: each wave of retries is smaller and further apart.
- **Jitter** breaks the lockstep. Without it, a thousand clients that failed at the same moment retry at the same moment, again and again (a **thundering herd**). "Full jitter", a random wait between 0 and the backoff value, spreads them out best.

> trap Retries multiply across layers: if the browser, the API and the service behind it each try 3 times, one user click can become 3 x 3 x 3 = 27 requests to the database during an outage. Retry at one layer (usually the one closest to the user or the failing call), and cap total retries with a **retry budget** (say, retries at most 10% of traffic).

### A client uses exponential backoff starting at 100 ms and doubling each time, without jitter. How long does it wait before its 4th retry (attempts counted from 0)?
level: medium
options: 400 ms | 300 ms | 1,600 ms | 800 ms
answer: d
check: 100 * 2 ** 3
1. The waits are 100 x 2^attempt: attempt 0 waits 100 ms, then 200, then 400.
2. The 4th retry is attempt 3: 100 x 2^3 = 800 ms.
3. With full jitter it would be a random time between 0 and 800 ms.

### After a 30-second outage, a service's traffic graph shows huge spikes 2, 6, 14 and 30 s after it comes back, and it falls over again. What is missing in the clients?
level: medium
options: A longer connect timeout | An idempotency key | Jitter in their retry delays | HTTP/2
answer: c
sim: a10-backoff jitter=none clients=300 capacity=40
1. Spikes at regular, doubling intervals mean the clients use exponential backoff and all wait the same times.
2. Every client that failed together retries together, so each wave hits the server at once.
3. Random jitter spreads the retries across each interval, so the load stays under capacity.

### Which response should a client **not** retry automatically?
level: easy
options: `503 Service Unavailable` | `429 Too Many Requests` with `Retry-After: 2` | `422 Unprocessable Content` | A connection reset on a `GET`
answer: c
1. `503`, `429` and network errors on an idempotent `GET` are usually temporary.
2. `422` says the request's content breaks the rules. Sending the same content again gives the same answer.
3. The client should fix the request (or show the error) instead.

### A browser retries 3 times, the API it calls retries 3 times, and the service behind the API retries 3 times against the database (each "3 times" meaning 3 attempts in total). During a database outage, how many database requests can one click cause?
level: hard
options: 9 | 27 | 3 | 81
answer: b
check: 3 ** 3
1. Each browser attempt reaches the API, which makes 3 attempts to the service.
2. Each of those makes 3 attempts to the database.
3. 3 x 3 x 3 = 27 database requests from one click, right when the database is struggling. Retry at one layer only.

## Idempotency keys

`POST /payments` is not idempotent: sending it twice makes two payments. An **idempotency key** makes it safe to retry anyway:

1. The client creates a unique key (a random UUID) **once per operation**, for example when the user starts checkout, and sends it in a header.
2. The server stores the key with the result of the first request.
3. If the same key arrives again, the server does **not** run the operation; it **replays** the stored response.

```http
POST /payments HTTP/1.1
Content-Type: application/json
Idempotency-Key: 7f3a9c1e-2b44-4d0e-9a51-8c6f0e3d2a17

{ "amount": 5000, "currency": "EUR", "source": "card_8812" }
```

Try losing the response with and without a key:

```sim a10-pay
key=no key
lost=response
timeouts=1
retries=2
```

This is how Stripe and most payment APIs work, and it is being standardised as the `Idempotency-Key` HTTP header.

How the server stores keys:

```sql
CREATE TABLE idempotency_keys (
  account_id    bigint      NOT NULL,
  key           text        NOT NULL,
  request_hash  text        NOT NULL,              -- to catch the same key with a different body
  status        text        NOT NULL,              -- 'started' or 'done'
  response_code int,
  response_body jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, key)                    -- one row per key per account: this stops races
);
```

```js routes/payments.js
import { createHash } from "node:crypto";

app.post("/payments", async (req, res) => {
  const key = req.get("Idempotency-Key");
  if (!key) return res.status(400).json({ title: "Send an Idempotency-Key header" });
  const hash = createHash("sha256").update(JSON.stringify(req.body)).digest("hex");
  const who = req.account.id;

  // claim the key; the primary key makes this safe even if two copies arrive together
  const claimed = await db.query(
    `INSERT INTO idempotency_keys (account_id, key, request_hash, status)
     VALUES ($1, $2, $3, 'started') ON CONFLICT DO NOTHING`, [who, key, hash]);

  if (claimed.rowCount === 0) {
    const old = await db.one(`SELECT * FROM idempotency_keys WHERE account_id = $1 AND key = $2`, [who, key]);
    if (old.request_hash !== hash) return res.status(422).json({ title: "This key was used for a different request" });
    if (old.status === "started") return res.status(409).json({ title: "The first request with this key is still running" });
    return res.status(old.response_code).json(old.response_body);     // replay the first answer
  }

  const payment = await bank.charge(req.body, { idempotencyKey: key });   // pass the key on to the provider too
  await db.query(
    `UPDATE idempotency_keys SET status = 'done', response_code = 201, response_body = $3
     WHERE account_id = $1 AND key = $2`, [who, key, payment]);
  res.status(201).json(payment);
});
```

The details interviewers ask about:

- **Races**: two copies of the same request arriving together. The unique key in the database lets only one claim it; the other sees `started` and gets `409` (or waits and then replays).
- **Same key, different body**: a client bug. Reject it (`422`) rather than replay an answer to a different question.
- **Crashes in the middle**: if the server dies after charging but before saving the result, the key is stuck at `started`. Passing the same key to the payment provider makes the provider de-duplicate the charge when the work is retried; local work should be in the same database transaction as the key's update.
- **Failures before any side effect** (validation errors, a refused card) can be stored and replayed too, or the key released so the client may try again; decide and document which.
- **Expiry**: keys are kept for a while (Stripe keeps them at least 24 hours) and then deleted. Retries must happen inside that window.
- **Scope**: keys are per account (or per user), so two customers cannot collide or read each other's replayed answers.

> trap A new key per attempt defeats the purpose: if the app generates a fresh UUID inside its retry loop, every retry looks like a new payment. Create the key once per user action (the checkout), store it with the pending order, and reuse it for every retry, even after an app restart.

### Where should a mobile app create the idempotency key for a payment?
level: medium
options: Inside the retry loop, a new one per attempt | On the server, after the payment succeeds | From the current time in seconds | Once when the user confirms the payment, saved and reused for every retry of that payment
answer: d
sim: a10-pay key=Idempotency-Key lost=response timeouts=2 retries=3
1. The key must be the same for every attempt of one payment, or the server cannot recognise the repeats.
2. A new key per attempt makes each retry look like a new payment.
3. Time-based keys collide for two different payments in the same second, and keys made on the server arrive too late to help.

### A retry arrives with the same `Idempotency-Key` as an earlier request, but the amount is different. What should the server do?
level: medium
options: Charge the new amount | Replay the first response | Reject it with an error such as `422`, because the key was reused for a different request | Ignore the key and process it normally
answer: c
1. The key promises "this is the same request as before". A different body breaks that promise.
2. Replaying the old answer would tell the client the new amount was charged, which is false.
3. Rejecting it surfaces the client's bug. The server detects it by storing a hash of the first request's body.

### Two copies of the same keyed request arrive 5 ms apart, while the first is still calling the bank. What stops a double charge?
level: hard
options: The database's unique constraint on the key: only one insert wins, the other sees the key in progress and gets `409` (or waits) | Nothing, they both run | A longer timeout | The `Retry-After` header
answer: a
1. Checking "does the key exist?" and then inserting it is two steps, and both copies could pass the check together.
2. Inserting with a unique primary key makes claiming the key one atomic step: exactly one succeeds.
3. The loser finds the key marked as started and answers `409`, or waits for the result and replays it.

## Exactly-once is a myth

Over an unreliable network, a sender can only choose between:

- **At-most-once**: send once, never retry. Nothing is duplicated, but some requests are lost.
- **At-least-once**: retry until confirmed. Nothing is lost, but some requests arrive more than once.

**Exactly-once delivery** cannot be guaranteed, because after a timeout the sender can never be sure whether the message arrived. What real systems build is an **exactly-once effect**: at-least-once delivery **plus** a receiver that de-duplicates (idempotency keys, unique constraints, "already processed" tables). Message queues that advertise "exactly once" do exactly this inside their own boundaries.

Where duplicates come from in practice, and the fix for each:

| Cause | Fix |
| --- | --- |
| User double-clicks "Pay" | Disable the button, and one idempotency key per checkout |
| App retries after a timeout | Same key on every retry |
| Load balancer or proxy retries | Idempotency keys on the server; turn off proxy retries for `POST` |
| Webhook or queue delivers twice | Store processed event IDs; ignore repeats |
| Two servers process the same job | A unique constraint on the job's ID |

### A message queue promises at-least-once delivery. How do you make sure each order email is sent only once?
level: medium
options: Switch to at-most-once and accept lost emails | Add a longer timeout | Record each message ID as processed (with a unique constraint) and skip any message ID already recorded | Send each email twice to be safe
answer: c
1. At-least-once means a message can arrive more than once, for example when a worker crashes before acknowledging it.
2. Recording the message ID in the same step as the work lets the consumer detect and skip repeats.
3. At-least-once delivery plus de-duplication gives an exactly-once effect.

## Circuit breakers

When a dependency is down, retrying every call still costs each caller a full timeout, ties up connections and threads, and keeps hammering the sick service. A **circuit breaker** sits in front of the dependency and stops calling it for a while:

| State | Behaviour | Moves on when |
| --- | --- | --- |
| Closed | Calls go through; failures are counted | Failures pass a limit (say 50% of the last 20 calls) |
| Open | Calls fail **at once**, without trying; use a fallback | A cool-down passes (say 30 s) |
| Half-open | A few trial calls go through | Trials succeed: closed. Any fails: open again |

```sim flow
title=a circuit breaker in front of a slow service
parties=Your API|Breaker|Recs service
steps=Your API>Breaker: get recommendations :: Normal traffic; the breaker is closed.|Breaker>Recs service: forwarded :: Calls go through while the service is healthy.|Recs service>>Breaker: timeout, timeout, timeout :: The service starts failing. The breaker counts the failures.|Breaker: opens :: Too many failures: for the next 30 s, no call is forwarded.|Your API>Breaker: get recommendations :: A user loads a page during the outage.|Breaker>>Your API: fails at once :: No 3 s timeout. The page shows "popular items" as a fallback.|Breaker: half-open after 30 s :: The breaker lets one trial request through.|Breaker>Recs service: trial request :: Is it back?|Recs service>>Breaker: 200 OK :: It is healthy again.|Breaker: closes :: Normal traffic resumes.
```

Circuit breakers turn a slow failure into a fast one, protect your own threads and connection pools, and give the failing service room to recover. They pair with **fallbacks** (cached data, a default, a reduced page) and with **bulkheads** (separate connection pools per dependency, so one slow service cannot use up all of them). Libraries: `opossum` in Node, Resilience4j in Java, Polly in .NET; service meshes like Envoy and Istio offer them without code.

### A circuit breaker opened 30 s ago and its cool-down has passed. What happens to the next call?
level: easy
options: It is refused, the breaker stays open forever | The breaker resets its counters and closes immediately | All waiting calls are sent at once | It goes through as a trial (half-open); success closes the breaker, failure opens it again
answer: d
1. Open means calls fail fast without being sent, but only for the cool-down.
2. After the cool-down the breaker is half-open and lets a few trial calls through.
3. If they succeed it closes; if they fail it opens again for another cool-down. This avoids a flood of traffic onto a service that just recovered.

## Interview questions

### What is an idempotency key, and how would you implement it on the server? *
level: hard
An idempotency key is a unique value the client sends (usually in an `Idempotency-Key` header) to say "this is one logical operation". If the request is repeated with the same key, the server returns the first result instead of doing the work again. It makes non-idempotent operations like `POST /payments` safe to retry.

Implementation:

1. **Client**: generate a UUID once per user action, persist it with the pending operation, and send it on every attempt.
2. **Server, claim**: insert `(account_id, key, request_hash, status='started')` with a unique constraint on `(account_id, key)`. The insert is the lock: exactly one request wins a race.
3. **Do the work**, passing the key downstream (payment providers accept their own idempotency keys), ideally in the same transaction as local writes.
4. **Store the result**: status `done`, response code and body.
5. **On a repeat**: same hash and `done`: replay the stored response. Same hash and `started`: `409` (or wait). Different hash: `422`.
6. **Expire** keys after a window (for example 24 hours or more) with a cleanup job.

Follow-ups to expect: crash between the side effect and saving the result (recovery via the downstream key or a reconciliation job), whether to store error responses, key scope per account, and storage choice (a database table with a unique index, or Redis with `SET NX` and a TTL, accepting Redis's weaker durability).

### How would you design a client's retry policy? *
level: medium
- **Retry only what can succeed later**: network errors, timeouts, `429`, `502`, `503`, `504` (often `500`). Never `400`, `401`, `403`, `404`, `409`, `422`.
- **Retry only what is safe**: idempotent methods (`GET`, `PUT`, `DELETE`), or `POST` with an idempotency key.
- **Exponential backoff with full jitter**: `sleep = random(0, min(cap, base x 2^attempt))`, for example base 100 to 200 ms, cap a few seconds.
- **Respect `Retry-After`** from the server.
- **Limit**: a maximum number of attempts (3 to 5) and an overall deadline; a retry budget so retries stay a small share of traffic.
- **One layer only**, to avoid multiplying retries through a call chain.
- **Log and measure** retries, because a rising retry rate is an early warning.

Mention why: retries fix brief failures, but synchronized or unlimited retries turn a small outage into a self-inflicted overload.

### A customer was charged twice. How would you find the cause and prevent it? *
level: medium
Likely causes:

1. **Double submit**: two clicks, two requests.
2. **Client retry after a timeout**, where the first request had actually succeeded.
3. **Infrastructure retry**: a proxy, load balancer or SDK retried a `POST`.
4. **Server-side retry** of a job or webhook that had already charged.

Investigate by matching the two charges in logs: request IDs, timestamps, client IP and app version, whether the second came seconds later (retry) or milliseconds later (double click).

Prevent it in layers:

- **Idempotency key per checkout**, created once on the client, reused on every retry, enforced on the server with a unique constraint and replayed responses.
- **Pass the key to the payment provider**, so even a server-side retry cannot charge twice.
- **Disable the button** after the first click (helps, but never the only defence).
- **Unique constraints** on business keys (one payment per order).
- **Reconciliation**: a daily job comparing your records with the provider's, flagging and refunding duplicates.

### Is exactly-once delivery possible?
level: hard
Not over an unreliable network. After sending a message and hearing nothing back, the sender cannot know whether it was received, so it must choose:

- don't resend: **at-most-once** (may lose messages);
- resend: **at-least-once** (may duplicate messages).

No amount of acknowledgements removes the last uncertainty (the two generals problem). What systems offer is an **exactly-once effect**: at-least-once delivery combined with an **idempotent receiver** that de-duplicates by an ID (idempotency keys, processed-message tables, unique constraints, transactional outboxes). Kafka's "exactly-once semantics" works this way, with idempotent producers and transactions, and only within Kafka; once a consumer touches an outside system, that system must de-duplicate too.

### What timeouts would you set on an outgoing HTTP call, and how do you choose them?
level: medium
- **Connect timeout**: short, around 1 to 3 s. A healthy server accepts connections in milliseconds; waiting longer only delays failure.
- **Read / response timeout**: from measurements, a bit above the dependency's normal p99 latency (if p99 is 400 ms, maybe 1 to 2 s), not from a guess.
- **Total deadline**: what the caller can afford, including retries. Each inner call gets less than its caller, and the remaining time is passed down.

And: never rely on library defaults, which can be minutes; treat a timeout as an **unknown outcome** for non-idempotent calls; and cancel the work on the server when the client goes away, where possible.

### Which HTTP methods are safe to retry, and why?
level: easy
**Idempotent** methods can be retried because repeating them leaves the server in the same state:

- `GET`, `HEAD`, `OPTIONS`: they only read (they are also **safe**: no side effects).
- `PUT`: "set this resource to this", so setting it twice gives the same result.
- `DELETE`: deleting twice leaves it deleted (the second may answer `404`, but the state is the same).

**Not idempotent**: `POST` (each one may create something new) and `PATCH` (an operation like "append" or "increment" applies again). They can be made safe to retry with an **idempotency key**.

Idempotent describes the effect on the server, not the response: a retried `DELETE` may return `404` instead of `204`, and that is fine.

### What is a circuit breaker and when would you use one?
level: medium
A circuit breaker wraps calls to a dependency and stops making them when the dependency is failing.

- **Closed**: calls pass; failures and timeouts are counted.
- **Open**: after too many failures, calls fail immediately for a cool-down period, without touching the dependency.
- **Half-open**: after the cool-down, a few trial calls go through; success closes the breaker, failure reopens it.

Use it for remote calls whose failure should not take your service down: it stops threads and connections piling up behind timeouts, gives the dependency room to recover instead of being hammered by retries, and lets you serve a **fallback** (cached or default data) quickly. Pair it with timeouts, limited retries (retries happen inside the closed state) and bulkheads.

### What is a thundering herd, and how do you prevent it?
level: medium
A thundering herd is many clients doing the same thing at the same moment: after an outage, all retrying together; when a popular cache entry expires, all missing and hitting the database together; at the top of each hour, all cron jobs starting together.

Prevention:

- **Jitter** on retries and on scheduled jobs, so they spread out.
- **Exponential backoff** and a retry limit, so each wave is smaller.
- **Rate limiting and load shedding** on the server (answer `429` or `503` with `Retry-After` early, rather than collapsing).
- For caches: **request coalescing** (one request refills a key while others wait), **stale-while-revalidate**, and random variation in TTLs so many keys do not expire together.
- **Gradual recovery**: bring traffic back slowly (circuit breakers' half-open state, slow-start in load balancers).
