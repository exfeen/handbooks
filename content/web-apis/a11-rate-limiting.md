title: Rate Limiting and Quotas

An API that anyone can call as often as they like will sooner or later be flattened by one buggy script, one scraper or one attacker. Rate limiting decides how many requests each caller may make in a stretch of time, refuses the rest with `429 Too Many Requests`, and tells the caller when to come back.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Rate limit | At most N requests per caller per stretch of time, like 100 per minute |
| Quota | A larger allowance over a long period, often tied to a paid plan: 10,000 calls a month |
| Key | What you count by: IP address, user id, API key, or a mix with the route |
| `429 Too Many Requests` | The status code for "you are over your limit" |
| `Retry-After` | A response header: wait this many seconds (or until this date) before trying again |
| `RateLimit` headers | Tell the client its limit, what is left and when it resets |
| Fixed window | One counter per calendar minute; resets to 0 at each boundary. Lets up to 2× the limit through around a boundary |
| Sliding log | Keep the time of every request; count those in the last 60 s. Exact, but memory grows with the limit |
| Sliding window counter | Two counters, last minute's weighted by how much of it is still in the window. Nearly exact and cheap |
| Token bucket | Tokens drip in at rate r up to a size b; each request takes one. Allows bursts of b, averages r |
| Leaky bucket | A queue drained at a fixed rate; overflow is refused. Smooth output, adds delay |
| Distributed limiting | Many servers share one counter, usually in Redis, updated atomically |
| Backoff with jitter | Clients wait longer after each failure, plus a random amount, so they do not all retry at once |

> remember Words first: a **burst** is many requests packed into a very short time. **Throughput** is how many requests are handled per second. **Atomic** means "happens as one step that nothing else can interrupt", which matters when two servers update the same counter at the same moment. **Redis** is a fast in-memory database that many servers can share, often used for counters.

## Why limit at all

A server has a fixed amount of CPU, memory, database connections and money. Rate limiting shares them fairly and protects them:

- **Stability:** one client in a retry loop can send thousands of requests a second. Without a limit, everyone else's requests slow down or fail.
- **Fairness:** a free user should not be able to use the capacity a paying customer relies on.
- **Security:** limits make password guessing, credential stuffing, scraping and card testing slow and expensive. See [abuse and bots](#s09).
- **Cost:** every call may cost you money downstream (a paid AI model, an SMS, a map lookup). A limit caps the bill.
- **Business:** plans sell different limits: free 60 requests a minute, pro 1,000.

> trap Not a DDoS shield: a rate limiter in your app still has to receive each request, parse it and look up a counter. A real flood of traffic must be stopped earlier, at a CDN or a network firewall. App-level limits are for fairness and abuse, not for surviving a huge attack.

### Which status code means "you sent too many requests, slow down"?
level: easy
options: `403 Forbidden` | `503 Service Unavailable` | `429 Too Many Requests` | `400 Bad Request`
answer: c
1. `429 Too Many Requests` was added to HTTP exactly for this: the client is fine, it is just sending too fast.
2. `403` means "you are not allowed at all", whatever the rate. `503` means the server itself is down or overloaded, not that this client is over its share.
3. `400` means the request itself is malformed.
why: 429 blames the rate, 403 blames the permission, 503 blames the server.

## What to count by: the key

A limiter keeps one counter per **key**. Choosing the key decides who shares a limit:

| Key | Good for | Watch out for |
| --- | --- | --- |
| IP address | Anonymous traffic, login pages, signup | Many people share one IP behind an office or mobile network (carrier NAT). One IPv6 user can own billions of addresses |
| User id | Logged-in traffic: each person gets their own share | Needs the request to be authenticated first |
| API key | Machine clients and paid plans | A leaked key can be used from anywhere |
| Route + key | Expensive endpoints get their own, tighter limit | More counters to store |

Real systems combine them: a loose limit per IP for everything, a tight one per IP **and** per username on `/login`, and a plan-based limit per API key.

> tip IPv6: key by the `/64` prefix, not the full address. A single home connection usually gets a whole `/64`, so counting full addresses lets one user rotate through billions of keys.

> trap Behind a proxy: `req.ip` is the proxy's address unless you tell your framework to trust the `X-Forwarded-For` header. In Express use `app.set('trust proxy', 1)` (one proxy hop). Never trust that header blindly from the open internet: anyone can send a fake one and get a fresh limit each time.

### A university's students all get 429 errors from your public API by 9 a.m., although each sends only a few requests. What is the most likely cause?
level: medium
options: The students' browsers are retrying too fast | The API is down | The students share one public IP address, and the limit is counted per IP | The limit resets at midnight
answer: c
1. The university's network hides thousands of devices behind a few public IP addresses (NAT).
2. If the limiter counts by IP, all students share one counter, and it fills up early in the morning.
3. The fix is to key by something per person: a user id or API key once they log in, with the IP limit kept loose and only for anonymous calls.
why: The key decides who shares a limit. Shared IPs are normal, not suspicious.

### Your API runs behind a load balancer. The limiter counts by `req.ip`, and after a deploy every client in the world shares one limit. What happened?
level: medium
options: Redis lost its data | The app sees the load balancer's address as the client IP, because it no longer trusts `X-Forwarded-For` from the proxy | The limit was set too low | The clients all use IPv6
answer: b
1. Behind a proxy, every connection the app receives comes from the proxy, so the socket address is the proxy's.
2. The real client address is in the `X-Forwarded-For` header the proxy adds, and Express only uses it when `trust proxy` is set.
3. If that setting was lost, every request looks like it comes from one IP, so one counter fills up for everybody.
trap: Trust exactly as many hops as you really have. Trusting all of them lets clients forge their own IP in the header.

## Fixed windows and their boundary problem

The simplest limiter: one counter per key per calendar minute. The key is something like `rl:user42:2026-12-17T10:05`. Add one on each request; if the count is over the limit, refuse. A new minute means a new key, so the count starts at zero.

It is cheap (one number per key) but it has a famous flaw. With a limit of 100 per minute, a client can send 100 requests at 10:05:59 and another 100 at 10:06:00. Both windows are within their limit, yet 200 requests arrived in about one second.

Two better ways to count "the last 60 seconds" instead of "this calendar minute":

- **Sliding log:** store the timestamp of each allowed request (in Redis, a sorted set). On each request, drop those older than 60 s and count the rest. Exact, but it stores one entry per request, which is a lot for a limit of 10,000 an hour.
- **Sliding window counter:** keep only this minute's and last minute's counts, and **estimate**: `estimate = previous × (fraction of the previous minute still inside the window) + current`. If 15 s of this minute have passed, 45 s of the previous minute still count, so the weight is 45/60. Cloudflare measured this as wrong on only about 0.003% of requests.

Switch the algorithm and watch the worst 60 seconds:

```sim a11-window
algo=fixed
traffic=edge
```

### A fixed window allows 100 requests per minute. At most how many requests can one client get through in any 60 second stretch?
level: medium
options: 100 | 101 | 150 | 200
answer: d
check: 2 * 100
sim: a11-window algo=fixed limit=8 traffic=edge
1. The counter resets at each boundary, so it only looks at calendar minutes.
2. The client sends 100 in the last second of one minute: all allowed.
3. It sends 100 more in the first second of the next minute: a new counter, all allowed.
4. That is 200 inside about two seconds, so twice the limit in any 60 s stretch that covers the boundary.

### A sliding window counter allows 100 per minute. Last minute had 80 requests, this minute has 30 so far, and we are 15 s into this minute. What is the estimate, and is the next request allowed?
level: medium
options: 110, refused | 90, allowed | 60, allowed | 95, allowed
answer: b
check: 80 * (45 / 60) + 30
1. 15 s of this minute have passed, so the window still holds the last 45 s of the previous minute: a weight of 45/60 = 0.75.
2. Estimate = 80 × 0.75 + 30 = 60 + 30 = 90.
3. 90 is under 100, so the request is allowed and the current count becomes 31.
why: The estimate assumes last minute's requests were spread evenly, which is close enough in practice.

## Token bucket

The token bucket is the algorithm most gateways use (AWS API Gateway, Stripe, many CDNs). Picture a bucket that holds at most **b** tokens and is refilled at **r** tokens per second:

- each request takes one token; if there is none, the answer is `429`;
- tokens drip in at `r` per second, and anything over `b` spills away.

Two numbers, two promises:

- **r** is the long-run rate: over a long time no one gets more than `r` per second.
- **b** is the burst: a client that has been quiet can send `b` requests at once.

In any stretch of `T` seconds a client gets at most `b + r × T` requests through. You do not need a timer to add tokens: store the token count and the time of the last update, and when a request comes, add `(now − last) × r`, capped at `b`.

```js token bucket, for one key
function take(bucket, now, { size, perSecond }) {
  const elapsed = (now - bucket.updatedAt) / 1000;
  bucket.tokens = Math.min(size, bucket.tokens + elapsed * perSecond);
  bucket.updatedAt = now;
  if (bucket.tokens < 1) {
    const waitSeconds = Math.ceil((1 - bucket.tokens) / perSecond);
    return { allowed: false, retryAfter: waitSeconds };
  }
  bucket.tokens -= 1;
  return { allowed: true, remaining: Math.floor(bucket.tokens) };
}
```

Change the bucket size, the refill and the traffic, then press play:

```sim a11-bucket
cap=5
rate=2
rps=3
```

> tip Same average, different shape: set the traffic to **bursts**. With a small bucket the bursts get cut off even though the average rate is fine. A bigger bucket absorbs them. That is exactly what `b` is for.

### A token bucket holds 10 tokens and refills 2 per second. It starts full, and a script sends requests as fast as it can for 10 seconds. About how many get through?
level: medium
options: 20 | 30 | 12 | 100
answer: b
check: 10 + 2 * 10
sim: a11-bucket cap=10 rate=2 rps=10 load=steady
1. At the start the bucket is full, so the first 10 requests pass at once: the burst.
2. After that, tokens arrive at 2 per second and are used as soon as they arrive: 2 × 10 = 20 more.
3. In total 10 + 20 = 30, which is `b + r × T`.

### A bucket of size 20 is empty and refills at 4 tokens per second. How long until a client can send a burst of 20 again?
level: easy
options: 4 s | 5 s | 20 s | 80 s
answer: b
check: 20 / 4
1. The bucket needs 20 tokens and gains 4 each second.
2. 20 ÷ 4 = 5 seconds, as long as no request takes a token in the meantime.

## Leaky bucket

The **leaky bucket** turns the picture around. Requests pour into a queue (the bucket), and they leak out to the server at a fixed rate. If the queue is full, new requests are refused.

| | Token bucket | Leaky bucket (as a queue) |
| --- | --- | --- |
| A burst arrives | Served at once, up to `b` | Queued, then let out one by one |
| Output to the server | Bursty, averaging `r` | Smooth, exactly `r` |
| Cost to the client | None if tokens remain | Extra waiting time |
| Good for | Public APIs where bursts are normal | Protecting a fragile downstream that must not see spikes |

Set the algorithm to **leaky** in the simulation above and look at the longest wait.

NGINX's `limit_req` is a leaky bucket. Its `burst` lets some requests queue, and `nodelay` serves those queued ones at once, which makes it behave like a token bucket:

```nginx nginx.conf
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;

server {
    location /api/ {
        limit_req zone=api burst=20 nodelay;
        limit_req_status 429;
    }
}
```

> trap NGINX's default: it answers with **503** when a request is limited. Set `limit_req_status 429;` or clients will think your server is down, not that they are too fast.

### A payment processor accepts at most 5 calls per second from you and bans you if you burst above that. Your users click "pay" in bursts. Which limiter fits in front of it?
level: hard
options: A token bucket of size 50 and rate 5 | A fixed window of 300 per minute | A leaky bucket that queues calls and lets them out at 5 per second | No limiter: retry when the processor refuses
answer: c
sim: a11-bucket algo=leaky cap=10 rate=5 rps=5 load=bursts
1. The processor cares about the **shape** of traffic, not only the average: no more than 5 in any second.
2. A token bucket of size 50 would pass a burst of 50 at once, and a fixed window allows 300 in a single second.
3. A leaky bucket queues the burst and lets calls out at exactly 5 per second. Users wait a little longer, but the processor never sees a spike.
why: Token bucket allows bursts; leaky bucket removes them.

## Telling the client: 429, Retry-After and RateLimit headers

A good refusal tells the client exactly what to do:

```http a refused request
HTTP/1.1 429 Too Many Requests
Content-Type: application/problem+json
Retry-After: 30
RateLimit-Policy: "default";q=100;w=60
RateLimit: "default";r=0;t=30

{
  "type": "https://api.example.com/problems/rate-limited",
  "title": "Too many requests",
  "status": 429,
  "detail": "You can make 100 requests per minute. Try again in 30 seconds."
}
```

- **`Retry-After`** is a standard header. Its value is either seconds (`30`) or an HTTP date. It works on `503` too.
- **RateLimit headers** let clients slow down **before** they hit the wall. Many APIs (GitHub, for one) send `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`. The IETF is standardising `RateLimit-Policy` (the quota `q` per window `w` seconds) and `RateLimit` (`r` remaining, `t` seconds until reset). That standard is still a draft, so the exact format varies between libraries.
- Send these headers on **successful** responses too, so a client can see `remaining` dropping.

In Express, the `express-rate-limit` package does all of this for one server:

```js app.js
import express from "express";
import { rateLimit } from "express-rate-limit";

const app = express();
app.set("trust proxy", 1); // one load balancer in front of us

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,      // one minute
  limit: 100,               // per key per window
  standardHeaders: "draft-7", // send RateLimit and RateLimit-Policy headers
  legacyHeaders: false,     // no X-RateLimit-* headers
  keyGenerator: (req) => req.user?.id ?? req.ip, // assumes auth ran first
});

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 });

app.use("/api", apiLimiter);
app.post("/login", loginLimiter, (req, res) => { /* check the password */ });
```

The whole exchange, with a client that behaves well:

```sim flow
title=a client that respects 429
parties=Client|API|Limiter
steps=Client>API: GET /orders :: The client's 101st request this minute.|API>Limiter: take a token for key_7? :: The limiter checks the counter for this API key.|Limiter>>API: no, retry in 30 s :: The bucket is empty. It works out when one token will be back.|API>>Client: 429, Retry-After: 30 :: The body explains the limit; the headers say when to come back.|Client: waits 30 s, plus jitter :: It sleeps instead of retrying in a loop. A random extra second stops many clients retrying at the same instant.|Client>API: GET /orders :: The retry.|API>Limiter: take a token for key_7? :: Tokens have dripped back in.|Limiter>>API: yes, 99 left :: The request is allowed.|API>>Client: 200 OK, RateLimit r=99 :: The client can watch remaining fall and slow down before it hits 0.
```

### A client gets `429` with `Retry-After: 30`. What should a well-written client do?
level: easy
options: Retry immediately, the limit may have reset | Open more connections to spread the load | Give up and show an error forever | Wait about 30 seconds (with a little random jitter), then retry
answer: d
1. `Retry-After: 30` tells the client exactly when the limit will let it in again.
2. Retrying at once only burns more of its limit and adds load. More connections do not help: the limit is per key, not per connection.
3. Waiting the given time, plus a small random extra, lets it succeed without a thundering herd of clients retrying together.

### You put NGINX `limit_req` in front of your API. Clients report "the server is down" whenever they send a burst. What is wrong?
level: medium
options: NGINX answers limited requests with 503 by default, which clients read as an outage | The burst setting is too large | NGINX does not support rate limiting | The clients do not send `Retry-After`
answer: a
1. A limited request in NGINX gets `503 Service Unavailable` unless you set another code.
2. Clients and monitoring treat 503 as "the server is broken", not "you are too fast".
3. Add `limit_req_status 429;` so clients know the problem is their own rate, and add `Retry-After` if you can.

## Many servers: distributed rate limiting with Redis

With one server, a counter in memory is enough. With five servers behind a load balancer, each one sees only part of a client's traffic. If each allows 100 a minute, the client really gets up to 500. The usual fix is one shared store, almost always **Redis**, because it is fast (well under a millisecond on a local network) and has atomic commands.

**Fixed window in Redis.** `INCR` adds one and returns the new value in a single atomic step, so two servers can never both read 99 and both write 100:

```bash redis-cli
INCR rl:key_7:29436125        # the minute number is part of the key; returns 1, 2, 3...
EXPIRE rl:key_7:29436125 60   # only when INCR returned 1: the key deletes itself after a minute
```

There is a trap between those two lines: if the server crashes after `INCR` and before `EXPIRE`, the key never expires and the client is blocked forever. Make the pair atomic with a **Lua script**, which Redis runs as one step:

```js fixed window, atomic in Redis (node-redis)
const FIXED_WINDOW = `
  local count = redis.call('INCR', KEYS[1])
  if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
  return count
`;

export async function allow(redis, key, limit, windowSeconds) {
  const window = Math.floor(Date.now() / 1000 / windowSeconds);
  const count = await redis.eval(FIXED_WINDOW, {
    keys: [`rl:${key}:${window}`],
    arguments: [String(windowSeconds)],
  });
  return count <= limit;
}
```

**Sliding log in Redis** uses a sorted set, where each member's score is its timestamp: `ZREMRANGEBYSCORE` drops entries older than the window, `ZCARD` counts what is left, `ZADD` records this request. **Token bucket in Redis** stores two fields per key (`tokens`, `updatedAt`) in a hash and does the refill maths inside a Lua script, so the read, the sum and the write happen as one step.

Decisions a real design must make:

- **Fail open or fail closed?** If Redis is unreachable, do you let every request through (stay up, lose protection) or refuse them all (stay safe, go down)? Most public APIs fail open with a local in-memory limit as a backup; login and payment endpoints may fail closed.
- **Clock:** servers' clocks differ a little. Using Redis's own `TIME` inside the script, or one clock source, avoids two servers disagreeing about which window it is.
- **Latency:** one Redis round trip per request. Big systems keep a small local allowance per server and sync with Redis in batches, trading a little accuracy for speed.
- **Hot keys:** one huge customer can make one Redis key very busy. Spread it, or give that customer a dedicated limit.

```sim flow
title=two servers, one shared counter
parties=Server A|Redis|Server B
steps=Server A>Redis: INCR rl:key_7:min42 :: A request for key_7 arrives at server A.|Redis>>Server A: 100 :: Exactly at the limit of 100. Allowed.|Server B>Redis: INCR rl:key_7:min42 :: At the same moment another request for key_7 hits server B.|Redis>>Server B: 101 :: Redis runs commands one at a time, so B sees 101, never a second 100.|Server B: 101 > 100, send 429 :: The limit holds across servers. A read then write from the app could have let both through.
```

### Three app servers each keep their own in-memory limit of 100 per minute, behind a round-robin load balancer. How many requests per minute can one client really get through?
level: medium
options: 100 | 33 | 300 | Unlimited
answer: c
check: 3 * 100
1. Round-robin sends each request to the next server in turn, so the client's traffic is split three ways.
2. Each server only counts what it sees and allows 100.
3. Together that is 3 × 100 = 300 per minute, three times the intended limit. A shared counter in Redis fixes it.

### Your limiter calls `INCR`, then `EXPIRE` only when the count is 1. One customer has been refused for three days straight. What most likely happened?
level: hard
options: Redis evicted the key | The customer really sends too much | The process crashed between `INCR` and `EXPIRE`, so the counter never expires and stays over the limit | Redis does not support `EXPIRE` on counters
answer: c
1. The key was created by `INCR` with no expiry. The `EXPIRE` was meant to follow, but the server died (or the connection dropped) in between.
2. A key with no expiry lives forever. If the window number is part of the key the damage is limited, but with a key like `rl:key_7` the count stays above the limit and every request is refused.
3. Fix it by making both steps atomic: a Lua script, a `MULTI` transaction, or `SET key 0 EX 60 NX` before `INCR`.
why: Two commands are two steps. Anything can happen between them.

## Quotas and plans

A **rate limit** smooths traffic over seconds or minutes. A **quota** caps total use over a day or month, usually for billing: "the free plan includes 10,000 calls a month".

| | Rate limit | Quota |
| --- | --- | --- |
| Period | Seconds to minutes | Day, month |
| Purpose | Protect the service, be fair | Fit the plan, control cost |
| When hit | Wait a moment and retry | Wait for next month or upgrade |
| Stored | Short-lived counters (Redis) | Durable usage records (a database), shown on the bill |

Good practice for quotas:

- Show usage in the dashboard and in headers, and warn at 80% and 100% (by email, before it hurts).
- Say clearly in the body which one was hit. Many APIs use `429` for both; some use `403` for an exhausted quota. Either way, include when it resets and how to upgrade.
- Give different endpoints different **costs**: a search may cost 10 units, a simple read 1. GitHub's GraphQL API works like this.
- Limit **concurrency** too: at most 5 requests in flight per key protects you from slow, expensive calls that a per-minute count would miss.

### A free plan allows 60 requests a minute and 10,000 a month. A customer has used 10,000 calls on the 20th. What should the API do with their next request?
level: medium
options: Refuse it until the quota resets, saying which limit was hit, when it resets and how to upgrade | Allow it, since they are under 60 a minute | Delete the account | Return 503 so they think the server is down
answer: a
1. Two different limits apply, and the stricter one wins: the minute limit is fine, but the monthly quota is used up.
2. The response must make that clear: which limit, when it resets (the 1st of next month), and how to get more.
3. `503` would be a lie about the server's health and would trigger pointless retries.

## The client's side

Rate limits work best when clients cooperate. A well-behaved client:

- reads `RateLimit` or `X-RateLimit-Remaining` and slows down before it reaches zero;
- on `429` or `503`, waits for `Retry-After` if present;
- otherwise uses **exponential backoff with jitter**: wait 1 s, 2 s, 4 s, 8 s... up to a cap, and pick a random time in that range ("full jitter"), so thousands of clients do not retry in the same second;
- retries only requests that are safe to repeat (`GET`, `PUT`, `DELETE`) or that carry an [idempotency key](#a10);
- spreads its own work with a local queue instead of firing everything at once.

```js a polite client with fetch
async function politeFetch(url, options = {}, tries = 5) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, options);
    if (res.status !== 429 && res.status !== 503) return res;
    if (attempt + 1 >= tries) return res;
    const header = Number(res.headers.get("retry-after"));
    const backoff = Math.min(30, 2 ** attempt) * Math.random(); // full jitter
    const seconds = Number.isFinite(header) && header > 0 ? header : backoff;
    await new Promise((r) => setTimeout(r, seconds * 1000));
  }
}
```

### Ten thousand mobile apps all get `503` at the same moment when your server restarts. Each retries after exactly 5 s. What happens, and what is the fix?
level: hard
options: All 10,000 retry in the same second and knock the server over again; add random jitter to the wait | Nothing, 5 s is long enough | They should retry immediately instead | The server should send 429 instead
answer: a
1. Identical clients with identical waits stay in step: they all come back at once, a "thundering herd".
2. The restarted server, still warming up, gets the whole load in one second and fails again, and the cycle repeats.
3. Random jitter spreads the retries over a window, and exponential backoff makes each round gentler.
why: Backoff spaces retries out; jitter spreads clients apart. You need both.

## Interview questions

### Design a rate limiter for a public API. *
level: hard
Start with questions, then design in layers.

**Clarify:** limit by what (API key, user, IP)? What limits (100 per minute per key, plus a daily quota)? One region or many? How exact must it be? What if the limiter itself fails?

**Algorithm:** a **token bucket** per key: it allows bursts up to the bucket size and averages the refill rate, needs only two numbers per key (`tokens`, `updatedAt`), and refills lazily on each request. If exactness at a boundary matters less, a **sliding window counter** is also cheap.

**Where it runs:**

- coarse per-IP limits at the edge (CDN or API gateway) to drop junk early;
- per-key and per-plan limits in a middleware in front of the handlers, after authentication, so the key is known.

**Shared state:** with many servers, the counters live in **Redis**. The refill, check and decrement run in a **Lua script** so they are atomic. Keys get an expiry so idle clients cost nothing.

**Response:** `429` with `Retry-After`, a clear error body, and `RateLimit` headers on every response.

**Failure and scale:**

- If Redis is down: fail open with a local in-memory limit for most routes, fail closed for login and payments.
- Hot keys: shard by key; for very large customers keep a local allowance per server and sync in batches.
- Multi-region: a limit per region, or asynchronous syncing, accepting a little over-allowance.

**Follow-ups to expect:** why not fixed window (the 2× burst at the boundary), the cost of a Redis call per request, and how you would test it (fake clock, concurrent requests).

### Compare fixed window, sliding log, sliding window counter, token bucket and leaky bucket. *
level: medium
| Algorithm | State per key | Bursts | Accuracy | Note |
| --- | --- | --- | --- | --- |
| Fixed window | 1 counter | Up to 2× limit at a boundary | Coarse | Simplest; `INCR` + `EXPIRE` |
| Sliding log | 1 timestamp per request | None beyond the limit | Exact | Memory grows with the limit |
| Sliding window counter | 2 counters | Small | Close (assumes even spread) | Good default for "N per minute" |
| Token bucket | tokens + last time | Up to bucket size, on purpose | Exact for its model | Most gateways use it; two knobs |
| Leaky bucket (queue) | a queue | None: output is smooth | Exact | Adds delay; protects fragile backends |

Say which you would pick and why: token bucket for a public API (bursts are normal, two clear knobs), leaky bucket in front of a downstream that cannot take spikes, sliding window counter when the product promises "100 per minute" in plain words. A bonus point: **GCRA** (the generic cell rate algorithm) behaves like a token bucket but stores a single timestamp per key.

### What should a rate-limited response look like, and how should clients react? *
level: easy
The server should send:

- status **`429 Too Many Requests`** (not 403, which means forbidden, and not 503, which means the server is broken);
- **`Retry-After`** with seconds or a date;
- **RateLimit headers** (`RateLimit` and `RateLimit-Policy`, or the common `X-RateLimit-Limit`, `-Remaining`, `-Reset`) on every response, not only refusals;
- a body that names the limit that was hit and links to the docs, ideally as `application/problem+json`.

The client should:

- wait for `Retry-After`, otherwise back off exponentially with **jitter**;
- watch `remaining` and slow down before hitting zero;
- retry only idempotent requests or those with an idempotency key;
- give up after a few tries and surface the error.

### How do you enforce a rate limit across many servers?
level: medium
Counting in each server's memory does not work behind a load balancer: with N servers, a client gets up to N times the limit. Options:

1. **A central store, usually Redis.** Every server updates the same counter. Use atomic operations: `INCR` for counters, and a **Lua script** when you need read, compute and write in one step (token bucket, sliding log with a sorted set). Give keys an expiry.
2. **Sticky routing:** send each key to the same server (hash the key at the load balancer). No shared store, but uneven load and lost counts when a server dies.
3. **Local allowances with sync:** each server gets a share of the budget and reports usage in batches. Fast, slightly inexact.

Points an interviewer will push on: the race in "read then write" (two servers both see 99), the crash between `INCR` and `EXPIRE`, clock skew between servers, what happens when Redis is slow or down (fail open or closed), and Redis Cluster putting different keys on different nodes (fine, since each key is limited on its own).

### What would you use as the key for rate limiting?
level: medium
It depends on who the caller is and what you protect:

- **API key or user id** for authenticated traffic: fair per customer, and it follows the plan they pay for.
- **IP address** for anonymous traffic, login and signup, with two cautions: many users share one IP (offices, schools, mobile carriers), so keep it loose; and for IPv6 count by `/64` prefix, since one user may own a whole range.
- **Route plus key** for expensive or sensitive endpoints: search, export, login.
- **Several keys at once** for login: per IP (stops one machine guessing many accounts) and per username (stops many machines guessing one account).

Behind a proxy, get the real client IP from `X-Forwarded-For` only through a trusted proxy setting, or attackers will forge it.

### What is the difference between rate limiting, throttling, quotas and load shedding?
level: medium
- **Rate limiting:** refuse a caller's requests above N per period, with `429`.
- **Throttling:** often used for the same thing, but strictly it means **slowing** requests down (queueing or delaying them) rather than refusing them, as a leaky bucket does.
- **Quota:** a long-period allowance (per day or month), usually tied to billing, stored durably.
- **Concurrency limit:** at most N requests **in flight** per caller, which catches slow, heavy requests that a per-minute count misses.
- **Load shedding:** the server protects **itself** when it is overloaded, refusing low-priority work for everyone (often with `503`), no matter whose limit is left.

A good system uses several: limits and quotas for fairness and plans, concurrency limits for expensive calls, load shedding as the last line of defence.

### How would you protect a login endpoint from password guessing?
level: medium
Layer the limits, because attackers spread out:

- **Per IP:** a few attempts per minute stops one machine trying many passwords.
- **Per account:** a limit on failed attempts for one username, from any IP, stops a botnet guessing one account. Use growing delays or a temporary lock, but beware that hard locks let anyone lock out a victim on purpose.
- **Globally:** watch the overall failure rate to spot credential stuffing (many accounts, one or two tries each, from many IPs).
- Add friction when risk is high: a challenge, or a second factor, rather than a hard block.
- Return the same message for "no such user" and "wrong password", and keep the response time similar, so the endpoint does not reveal which accounts exist.

Rate limits slow attackers down; strong password hashing and multi-factor authentication are what make the guesses useless. More in [abuse and bots](#s09).

### Where should rate limiting happen: at the edge, in a gateway, or in the application?
level: hard
Usually in more than one place, each doing what it is good at:

| Layer | Knows | Good for |
| --- | --- | --- |
| CDN / edge | IP, path, headers | Dropping floods and obvious bots before they cost you anything |
| API gateway | API key, plan, route | Plan-based limits and quotas, the same for every service behind it |
| Application | The user, the resource, the business rules | Fine limits: "5 password resets per account per hour", per-tenant fairness |

Trade-offs to mention: the earlier the layer, the cheaper the refusal but the less it knows about the user. Limits in many places need one source of truth for the numbers, or clients see confusing, conflicting limits. And every layer should send the same `429` format and headers.
