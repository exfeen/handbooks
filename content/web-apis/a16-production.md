title: APIs in Production

An API that works on your laptop is half done. In production it sits behind gateways and proxies, must tell the platform when it is healthy, must explain itself through logs, metrics and traces when something goes wrong at 3 a.m., and must be deployed again and again without anyone noticing.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Reverse proxy | A server in front of yours that receives requests and passes them on (nginx, Envoy) |
| Load balancer | Spreads requests over several copies of a service |
| API gateway | A reverse proxy with API jobs: routing, auth, rate limits, transformations |
| Liveness check | "Is this process stuck?" Failing it gets the process restarted |
| Readiness check | "Can this process take traffic now?" Failing it stops traffic, no restart |
| Structured logging | Logs as JSON fields, not free text, so they can be searched |
| Correlation ID | One id carried by a request through every service and log line |
| RED metrics | Rate, Errors, Duration: the three numbers to watch per endpoint |
| Percentile (p50, p95, p99) | p99 = 99% of requests were faster than this |
| SLO | Service level objective: a target, like 99.9% of requests OK under 300 ms |
| Distributed tracing | One request's path through many services, as a tree of timed spans |
| Timeout | The longest you will wait before giving up |
| Graceful shutdown | Stop taking new work, finish what is running, then exit |
| Rolling / blue-green / canary | Ways to deploy a new version with no downtime |
| Secrets manager | A safe store for passwords and keys, read by the app at start |

> remember Words first: **production** is the real system real users hit. An **instance** (or replica, pod) is one running copy of your service; you usually run several. **Observability** means being able to tell what is happening inside from what the system puts out: logs, metrics and traces. **Latency** is how long a request takes. A **deploy** is putting a new version live; a **rollback** is going back to the old one.

## The path of a request in production

On your laptop the client talks straight to your server. In production a request passes through several layers, each with a job:

```text
client → CDN / WAF → load balancer → API gateway → your service (3 copies) → database, cache, other services
```

Step through one request and watch the id that ties it all together:

```sim flow
title=one request through the production stack
parties=Client|Gateway|Orders|Payments
steps=Client>Gateway: POST /orders :: The request arrives over HTTPS. The gateway terminates TLS: it decrypts here, so the services behind can speak plain HTTP inside the private network, or mTLS.|Gateway: check key, rate limit :: Authentication and the rate limit run once, at the edge, so every service does not repeat them.|Gateway: add X-Request-ID r-7f3a :: If the client sent no id, the gateway makes one. Every log line from now on carries it.|Gateway>Orders: POST /orders, r-7f3a :: Routed by path to the orders service, one of its healthy, ready copies.|Orders>Payments: charge, r-7f3a, 2 s timeout :: The id travels on every internal call, with a timeout so a slow payment cannot hang the order.|Payments>>Orders: 201 charged :: Payments logs its own lines with the same id.|Orders>>Gateway: 201 Created :: Orders records duration and status for its metrics.|Gateway>>Client: 201, X-Request-ID r-7f3a :: The id is returned too, so a user reporting a problem can quote it to support.
```

The rest of this chapter takes those layers one at a time.

## Gateways and reverse proxies

A **reverse proxy** sits in front of your servers and forwards requests to them. Clients only ever see the proxy. It typically:

- **terminates TLS** (holds the certificate, decrypts),
- **load balances** across copies of your service and skips unhealthy ones,
- buffers slow clients, compresses responses, serves static files, and sets timeouts.

```nginx nginx.conf
upstream orders {
    server 10.0.1.11:3000;
    server 10.0.1.12:3000;
    keepalive 32;
}
server {
    listen 443 ssl;
    server_name api.example.com;

    location /orders/ {
        proxy_pass http://orders;
        proxy_set_header X-Request-ID $request_id;          # a fresh id per request
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_connect_timeout 2s;
        proxy_read_timeout 10s;
    }
}
```

An **API gateway** (Kong, AWS API Gateway, Apigee, Envoy-based gateways) is a reverse proxy that also does API jobs, once, for every service behind it:

| Job | Example |
| --- | --- |
| Routing | `/orders/*` to the orders service, `/v2/users/*` to the new users service |
| Authentication | Check API keys or JWTs, pass the user id on in a header |
| Rate limits and quotas | 1,000 requests an hour per key, see [rate limiting](#a11) |
| Transformations | Rename fields, add headers, turn an old request shape into a new one |
| Observability | One place to log and measure every request |
| Developer portal | Keys, docs and usage per customer |

> trap The client's real IP: behind a proxy, your app sees the proxy's IP as `req.ip`. The real one is in `X-Forwarded-For`, but **anyone can send that header**, so trust it only from your own proxy. In Express: `app.set("trust proxy", 1)` (one proxy hop). Getting this wrong breaks rate limits and audit logs.

> tip Keep it thin: keep business logic out of the gateway. A gateway that knows what an order is becomes a bottleneck every team must change. It should handle cross-cutting jobs only.

### Your Express API is behind one load balancer. The rate limiter blocks all users at once after a few hundred requests. What is the likely cause?
level: medium
options: The limit is too high | The load balancer drops requests | Express sees every request coming from the load balancer's IP, so all users share one counter | Rate limiting does not work behind proxies
answer: c
1. Behind a proxy, the TCP connection comes from the proxy, so `req.ip` is the proxy's address for everyone.
2. The limiter counts per IP, so every user adds to one shared bucket and they all hit the limit together.
3. Set `app.set("trust proxy", 1)` so Express reads the client's IP from `X-Forwarded-For` added by your proxy. Do not trust that header from anyone else.

### Which job belongs in an API gateway rather than in each service?
level: easy
options: Checking the API key and applying the per-client rate limit | Calculating an order's tax | Deciding whether an item is in stock | Writing the order to the database
answer: a
1. A gateway handles cross-cutting jobs that are the same for every service: authentication, rate limits, routing, logging.
2. Tax, stock and saving orders are business logic and belong in the service that owns that data.

## Health checks: liveness and readiness

The platform that runs your service (Kubernetes, ECS, a load balancer) keeps asking it "are you OK?". There are two different questions, and mixing them up causes outages:

| | Liveness | Readiness |
| --- | --- | --- |
| Asks | Is the process stuck or broken beyond repair? | Can it serve requests right now? |
| If it fails | The process is **restarted** | It is **taken out of the load balancer**, not restarted |
| Should check | Only the process itself: can it answer at all? | What it needs to serve: warmed up, database pool connected, not shutting down |
| Typical failure | A deadlock, an event loop blocked forever | Still starting, database unreachable, draining for shutdown |

```js health.js
let ready = false, shuttingDown = false;

app.get("/livez", (req, res) => res.sendStatus(200));          // if this cannot answer, restart me

app.get("/readyz", async (req, res) => {
  if (!ready || shuttingDown) return res.sendStatus(503);
  try {
    await db.query("SELECT 1");                                // can I reach what I need?
    res.sendStatus(200);
  } catch {
    res.sendStatus(503);
  }
});

await warmUpCaches();
ready = true;
```

```yaml deployment.yaml (part of a Kubernetes pod spec)
livenessProbe:
  httpGet: { path: /livez, port: 3000 }
  periodSeconds: 10
  failureThreshold: 3
readinessProbe:
  httpGet: { path: /readyz, port: 3000 }
  periodSeconds: 5
startupProbe:                     # gives a slow starter time before liveness counts
  httpGet: { path: /livez, port: 3000 }
  failureThreshold: 30
  periodSeconds: 2
```

> trap Liveness is not a dependency check: never check the database in the **liveness** probe. If the database has a hiccup, every copy of your service fails liveness at once and gets restarted at once: now you have a full outage plus a stampede of reconnects when they all come back. Dependencies belong in readiness (or nowhere).

### A database blip of 40 seconds causes every API pod to restart, and the API is down for 5 minutes. What was misconfigured?
level: medium
options: The readiness probe checked the database | There were too few pods | The probes ran too rarely | The liveness probe checked the database, so a dependency problem restarted every pod
answer: d
1. Failing liveness makes the platform kill and restart the process.
2. A liveness check that queries the database fails in every pod at once when the database blips, so every pod restarts, and they all reconnect together when they come back.
3. Liveness should check only the process itself. Readiness may check dependencies: failing it just stops traffic for a while, then the pods return without a restart.

### A service needs 45 seconds to load a large cache at start. During that time, what should its readiness endpoint answer?
level: easy
options: 200, so it gets traffic early | 503, so the load balancer sends it nothing until it is ready | 404 | It should not answer at all
answer: b
1. Readiness means "send me traffic now". A copy that is still loading would answer slowly or wrongly.
2. Answer 503 until loading is done; the load balancer keeps sending traffic to the other copies.
3. Use a startup probe (or a long initial delay) so the liveness check does not restart it while it loads.

## Logs: structured, and tied together

When something breaks, logs are what you read first. Two habits make them useful:

**Structured logs.** Write each line as JSON with named fields, not as a sentence. Log tools (Loki, Elasticsearch, CloudWatch, Datadog) can then filter "all `level=error` for `route=/orders` in the last hour" instantly.

```js logger.js
import pino from "pino";
import { randomUUID } from "node:crypto";
const log = pino();

app.use((req, res, next) => {
  req.id = req.get("x-request-id") || randomUUID();
  res.set("x-request-id", req.id);
  req.log = log.child({ requestId: req.id });        // every line from this request carries the id
  const start = performance.now();
  res.on("finish", () => req.log.info({ method: req.method, route: req.route?.path, status: res.statusCode, ms: Math.round(performance.now() - start) }, "request done"));
  next();
});
```

```json one log line
{"level":30,"time":1765960000000,"requestId":"r-7f3a","method":"POST","route":"/orders","status":201,"ms":184,"msg":"request done"}
```

**Correlation IDs.** One request may touch five services. Give it an id at the edge (or take the client's), pass it on every internal call, and put it on every log line. Then searching one id shows the whole story across every service. Return it to the client too, so support can ask for it.

What **not** to log: passwords, tokens, API keys, full card numbers, session cookies, and personal data you do not need. Redact the `Authorization` and `Cookie` headers before logging requests.

> tip Log levels mean something: `error` (someone should look), `warn` (odd but handled), `info` (one line per request or business event), `debug` (off in production). A service that logs every request at `error` trains everyone to ignore errors.

### A user says "my order failed at about 14:02". Your service has three copies and calls two other services. What makes finding the cause quick?
level: easy
options: Reading every log file by hand | Restarting the services | Asking the user to try again | A correlation id on every log line of the request, in every service, searchable in one place
answer: d
1. Without a shared id, the lines for this one request are mixed with thousands of others across five processes.
2. With a correlation id, one search returns every line the request produced, in order, in every service.
3. If the API returned the id in a header or error body, the user (or support) can give you the exact id instead of a time.

### Which of these should never appear in your logs?
level: easy
options: The request's route | The response status | The value of the `Authorization` header | The request duration
answer: c
1. Route, status and duration are what make logs useful.
2. The `Authorization` header holds a token or password. Logs are copied to many systems and read by many people; a token in them is a leaked token.
3. Redact secrets before writing a line, not after.

## Metrics: RED, and why percentiles beat the average

Logs tell the story of one request; **metrics** are numbers over time for all of them. For every API endpoint, watch **RED**:

- **Rate**: requests per second.
- **Errors**: failed requests per second (or the share of requests that fail).
- **Duration**: how long requests take, as **percentiles**.

(For machines and queues there is **USE**: utilization, saturation, errors. Google's SRE book calls latency, traffic, errors and saturation the **four golden signals**.)

Why percentiles? Because an average describes nobody. If 99 requests take 50 ms and 1 takes 5 seconds, the average is about 100 ms, a time that no request actually took, and it hides the person who waited 5 seconds. Percentiles sort all requests by time and read off a position:

- **p50** (the median): half the requests were faster.
- **p95**: 95% were faster; 1 in 20 was slower.
- **p99**: 1 in 100 was slower.

Add slow requests and watch which numbers move:

```sim a16-latency
slow=2
slowms=2000
```

> remember The tail matters more than it looks: a page that makes 20 API calls is slower than the p95 of one call for most page loads (1 minus 0.95 to the power 20 is about 64%). And the heaviest users, with the most data, often live in the tail.

```js metrics.js (Prometheus)
import client from "prom-client";
const duration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "API request duration",
  labelNames: ["method", "route", "status"],
  buckets: [0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});
app.use((req, res, next) => {
  const end = duration.startTimer();
  res.on("finish", () => end({ method: req.method, route: req.route?.path ?? "unknown", status: res.statusCode }));
  next();
});
app.get("/metrics", async (req, res) => res.type("text/plain").send(await client.register.metrics()));
```

> trap Label cardinality: label by the route **pattern** (`/users/:id`), never by the raw URL (`/users/8812`). Every distinct label value is a new time series; raw URLs create millions and take the metrics system down.

Targets turn metrics into decisions. An **SLO** says, for example, "99.9% of requests succeed, and 99% finish within 300 ms, over 30 days". The 0.1% you may fail is the **error budget**: while there is budget left, ship; when it runs out, fix reliability first. Alert on things users feel (error rate, p99 against the SLO), not on CPU at 80%.

### Out of 1,000 requests, 995 are quick (all under 200 ms) and 5 take 3 seconds. Roughly what is the p99?
level: hard
options: Under 200 ms, like the quick ones | About 3 seconds | About 1.5 seconds, between the two | About 60 ms less than the average
answer: a
sim: a16-latency slow=0.5 slowms=3000 typical=60
1. Sort the 1,000 times. The p99 is the time at position 990: 99% of requests are at or below it.
2. The 5 slow requests fill positions 996 to 1000. Position 990 is still a quick one.
3. So the p99 stays under 200 ms and does not show the slow requests at all. To see a problem this rare you need the p99.9 (position 999), or the maximum.
why: A percentile only sees problems more common than its own tail: p99 is blind to anything rarer than 1 in 100.

### Out of 1,000 requests, 980 take about 60 ms and 20 take 3 seconds. What happens to p50, p99 and the average?
level: medium
options: All three rise to about 3 s | Only the average changes | p50 stays about 60 ms, p99 jumps to about 3 s, the average rises a little to about 120 ms | p50 jumps, p99 stays
answer: c
sim: a16-latency slow=2 slowms=3000 typical=60
1. 20 of 1,000 is 2% slow. The median (position 500) is an ordinary request: about 60 ms.
2. p99 is position 990. The slowest 2% are positions 981 to 1000, so position 990 is a slow one: about 3 s.
3. The average is about (980 × 60 + 20 × 3000) / 1000 = 58.8 + 60, about 120 ms: higher, but it looks harmless.
why: The median hides the tail completely, the average blurs it, and p99 shows it.

### A dashboard's average latency is flat at 90 ms, but support tickets about "the app hangs" doubled this week. What should you look at first?
level: easy
options: CPU usage | The number of servers | The average again, per hour | The p99 (and p99.9) latency for the endpoints the app calls
answer: d
1. An average can stay flat while a small share of requests get much slower, because the many fast ones outweigh them.
2. p99 shows the slowest 1% directly. If it jumped, you have found the users who are hanging.
3. Then break it down by route and status to see where the slow ones come from.

## Distributed tracing

A correlation id lets you find all the log lines of a request. A **trace** goes further: it records **how long each step took** and which step called which, as a tree of **spans**.

```text one trace, drawn as spans
POST /orders                     ████████████████████████████████  412 ms
  ├─ auth check                  ██                                 18 ms
  ├─ SELECT cart                 ████                               40 ms
  ├─ payments.charge             ██████████████████████            290 ms
  │    └─ bank API               ████████████████████              265 ms
  └─ INSERT order                ███                                31 ms
```

One look shows that the bank API, not your database, made this request slow. The trace id travels between services in the standard W3C **`traceparent`** header:

```http
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

That is a version, a 32-hex-digit **trace id** shared by the whole request, the id of the calling span, and flags (01 = this trace is sampled). **OpenTelemetry** is the open standard SDK that creates spans automatically for HTTP, database and queue calls and sends them to Jaeger, Tempo, Honeycomb, Datadog and others. Tracing every request is costly, so systems **sample** (keep, say, 1 in 100, plus every error and every slow one).

### The p99 of `POST /checkout` doubled, but the checkout service's own code did not change. Which tool shows fastest where the time goes?
level: medium
options: A distributed trace of a slow request, showing each span's time | Reading the source code | Counting requests per second | Restarting the checkout service
answer: a
1. The time is being spent somewhere along the chain: the database, another service, a third-party API.
2. A trace of one slow request shows every downstream call as a span with its duration, so the slow step stands out.
3. Request counts say nothing about where time goes, and the code did not change, so reading it will not help.

## Timeouts everywhere

Every network call can hang: a server that never answers, a packet lost, a database lock. Without a **timeout**, the caller waits forever, holding a thread, a connection and memory. A few hung calls per second soon use up every connection, and one slow dependency takes the whole API down. That is a **cascading failure**.

Rules that prevent it:

- Put a timeout on **every** outgoing call: HTTP, database, cache, queue. Many libraries default to none, or to minutes.
- **Budget** them: if your API promises an answer within 2 s, its downstream calls must fit inside 2 s together.
- **Retry** only safe calls (GET, or POST with an idempotency key), only a few times, with **exponential backoff and jitter**, so that thousands of clients do not retry in lockstep.
- Stop calling a dependency that keeps failing: a **circuit breaker** fails fast for a while, then tries again.

```js call-with-timeout.js
async function getStock(itemId, attempt = 1) {
  try {
    const res = await fetch(`http://stock.internal/items/${itemId}`, { signal: AbortSignal.timeout(800) });
    if (res.status >= 500 && attempt < 3) throw new Error(`stock ${res.status}`);
    return res;
  } catch (err) {
    if (attempt >= 3) throw err;
    const wait = 100 * 2 ** attempt * (0.5 + Math.random());   // backoff with jitter
    await new Promise((r) => setTimeout(r, wait));
    return getStock(itemId, attempt + 1);
  }
}
```

> trap Retries multiply: if each of 3 layers retries 3 times, one failing request at the bottom becomes 3 × 3 × 3 = 27 calls. Retry at one layer, usually the one closest to the user, and give the others short timeouts.

### Each of three services in a chain retries a failed call 3 times (so 3 attempts each). The bottom service is down. How many calls hit it for one user request?
level: hard
options: 3 | 9 | 27 | 81
answer: c
check: 3 ** 3
1. The top service makes 3 attempts to the middle one.
2. Each of those makes 3 attempts to the next: 9.
3. Each of those makes 3 attempts to the bottom: 27 calls, for one user click. Under load this retry storm keeps the failing service down.

### An API calls a recommendations service with no timeout. The recommendations service starts taking 60 s to answer. What happens to the API?
level: medium
options: Only the recommendations box is slow | The API automatically skips the call | Nothing, because HTTP has a built-in 30 s limit | Requests pile up waiting, connections and memory run out, and the whole API stops answering
answer: d
1. Each request waits up to 60 s, holding a connection, a socket and memory.
2. New requests keep arriving faster than old ones finish, so the pools fill up and even endpoints that never call recommendations stall.
3. A 500 ms timeout with a fallback (show no recommendations) would have kept the rest of the API healthy. There is no built-in HTTP limit to save you.

## Graceful shutdown and zero-downtime deploys

Every deploy stops old copies of your service. Stopping one rudely (kill now) fails every request it was in the middle of. A **graceful shutdown** goes:

```sim flow
title=a copy of the service shuts down gracefully
parties=Platform|Load balancer|App
steps=Platform>App: SIGTERM :: A deploy or scale-down asks the process to stop. Kubernetes then waits up to terminationGracePeriodSeconds (30 s by default) before forcing it.|App: readiness now says 503 :: The app stops claiming to be ready.|Load balancer: stops sending new requests :: Taking the copy out of rotation takes a few seconds to spread, so the app keeps serving during that time.|App: finish in-flight requests :: Requests already running are allowed to complete.|App: close server, DB pool, queue :: Stop accepting connections, close idle keep-alive connections, flush logs and metrics.|App: exit 0 :: Done before the grace period ends, so nothing was cut off.
```

```js shutdown.js
process.on("SIGTERM", async () => {
  shuttingDown = true;                                   // /readyz now answers 503
  await new Promise((r) => setTimeout(r, 5000));         // let the load balancer notice
  server.close(async () => {                             // stop new connections, wait for running requests
    await db.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 25000).unref();     // never hang past the grace period
});
```

With that in place, three common ways to release a new version:

| Strategy | How | Good | Watch out |
| --- | --- | --- | --- |
| Rolling | Replace copies a few at a time | No extra servers, built into Kubernetes | Old and new versions run together for a while |
| Blue-green | Run the new version beside the old, then switch all traffic at once | Instant switch and instant rollback | Twice the servers during the switch |
| Canary | Send 1%, then 5%, 25%, 100% to the new version, watching metrics | A bad version hurts few users | Needs good metrics and automation to judge |

Play a canary rollout. Make the new version bad and see how many users it hurts, compared with deploying to everyone at once:

```sim a16-canary
err=4
limit=2
```

> trap Two versions at once: old and new run together in every one of these. If the new version renames a database column, the old copies still running will break. Change databases in steps (**expand, then contract**): add the new column, deploy code that writes both, backfill, deploy code that reads the new one, and only then drop the old column.

### A canary at 1% shows 4% errors against the old version's 0.5%, and the limit is 2%. What should the rollout do?
level: easy
options: Roll back the canary automatically | Continue to 5%, the sample is small | Move straight to 100% | Restart the old version
answer: a
sim: a16-canary err=4 limit=2
1. The canary's error rate is well above both the limit and the old version.
2. The whole point of a canary is to stop at this moment, while only 1% of users are affected.
3. Rolling back is cheap: send all traffic to the old version again and investigate.

### A deploy causes a burst of 502 errors every time, even though both versions are healthy. Pods are killed as soon as the deploy starts. What is missing?
level: medium
options: More replicas | A bigger database | Graceful shutdown: stop being ready, let the load balancer notice, finish in-flight requests, then exit | HTTP/3
answer: c
1. 502s from the load balancer during a deploy mean it sent requests to copies that were already gone, or cut requests off mid-way.
2. A copy that exits the moment it gets SIGTERM drops its running requests, and the load balancer has not yet stopped sending it new ones.
3. Handle SIGTERM: fail readiness, wait a few seconds, close the server so running requests finish, then exit.

### Which deploy strategy lets you switch back to the previous version in seconds, at the cost of running two full environments?
level: easy
options: Rolling | Canary | Recreate (stop everything, then start the new version) | Blue-green
answer: d
1. Blue-green keeps the old (blue) environment running while the new (green) one takes the traffic.
2. Rolling back is just pointing the router back at blue, which takes seconds.
3. The cost is double the servers during the switch.

## Configuration and secrets

The same build should run in development, staging and production; only its **configuration** changes. The usual rule (from the Twelve-Factor App) is: put config in **environment variables**, not in the code.

```js config.js
const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required("DATABASE_URL"),
  stripeKey: required("STRIPE_SECRET_KEY"),
};
function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`missing env var ${name}`);   // fail at start, not at the first request
  return v;
}
```

**Secrets** (database passwords, API keys, signing keys) need more care than other config:

- Never commit them to git, not even to a private repo, and not in a Dockerfile. Scan for them in CI.
- Keep them in a **secrets manager** (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault, Kubernetes secrets with encryption) that controls and logs who reads them.
- Give each environment its own secrets, so a leak in staging does not open production.
- **Rotate** them on a schedule and at once after a leak; design so two keys can be valid during the switch.
- Never print them in logs or error messages.

> tip The .env file: a `.env` file is fine on your laptop, and must be in `.gitignore`. Commit a `.env.example` with the names and fake values instead, so others know what to set.

### A developer pushed a commit containing the production database password, then deleted it in the next commit. What must happen?
level: medium
options: Rotate the password now, because the old commit stays in the git history and in every clone | Nothing, it was deleted | Make the repository private | Rename the variable
answer: a
1. Git keeps every commit; the password is still in the history, in every clone and on any mirror or fork.
2. Bots scan public repositories for secrets within minutes of a push.
3. Treat the secret as leaked: change the password, check access logs, then clean the history if you like. Cleaning alone is never enough.

## CORS and security headers, a recap

An API in production should send a few headers on every response. The security part of this book covers each one in depth; this is the checklist:

| Header | For an API, set it to | Why |
| --- | --- | --- |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | Browsers use HTTPS only, even if someone types http |
| `Content-Type` | the real type, like `application/json` | So nothing guesses it |
| `X-Content-Type-Options` | `nosniff` | Stops browsers treating JSON as HTML or script |
| `Content-Security-Policy` | `default-src 'none'; frame-ancestors 'none'` | An API response should never run anything or be framed |
| `Cache-Control` | `no-store` on private data | Proxies and browsers do not keep personal responses |
| `Access-Control-Allow-Origin` | an allowlist of your own front-end origins, never `*` with credentials | Only your sites can read responses in a browser |

And remove headers that only help attackers, like `X-Powered-By: Express` (`app.disable("x-powered-by")`). Rate limits ([a11](#a11)) and abuse protection ([s09](#s09)) belong on the same list.

## An API launch checklist

Before real users arrive, go down this list:

| Area | Check |
| --- | --- |
| Security | HTTPS only with HSTS; auth on every endpoint that needs it; authorization checked per object; input validated; secrets in a manager |
| Limits | Rate limits per client; maximum body size; pagination with a maximum page size; timeouts on every call |
| Health | Liveness and readiness endpoints; graceful shutdown on SIGTERM |
| Observability | Structured logs with request ids, no secrets in them; RED metrics with percentiles; tracing; alerts on SLOs |
| Deploys | Automated, repeatable, zero downtime; a tested rollback; backward compatible database migrations |
| Resilience | Several copies across zones; retries with backoff only where safe; idempotency keys for payments |
| Data | Backups that have been restored at least once; a plan for personal data (retention, deletion) |
| Contract | OpenAPI docs; a versioning and deprecation policy; consistent error format |

### A new endpoint passes every test. Which missing item is most likely to cause an incident in its first week?
level: medium
options: No logo in the docs | Variable names that are too long | No timeout on its call to a third-party API and no rate limit | Only one log level
answer: c
1. Tests run with a fast, healthy dependency and polite traffic. Production has neither.
2. Without a timeout, one slow third-party API hangs every request; without a rate limit, one buggy client floods the endpoint.
3. Both are on the launch checklist precisely because tests do not catch them.

## Interview questions

### What does an API gateway do, and how is it different from a reverse proxy or a load balancer? *
level: medium
They overlap; each adds jobs on top of the last:

| | Main job | Works on |
| --- | --- | --- |
| Load balancer | Spread traffic across healthy copies | Connections (L4) or requests (L7) |
| Reverse proxy | Stand in front of servers: TLS termination, load balancing, buffering, compression, caching | HTTP requests |
| API gateway | A reverse proxy with API jobs: routing by path or version, authentication, rate limits and quotas, request and response transformations, API keys and analytics per client | API calls and clients |

Why a gateway: cross-cutting concerns are done once and consistently instead of in every service, and clients see one stable entry point while services move behind it.

Trade-offs to mention: it is a single point of failure (run several, across zones), it adds a hop of latency, and it can become a bottleneck for teams if business logic creeps into it. Keep it thin. Examples: Kong, Envoy, AWS API Gateway, Apigee, nginx.

### What is the difference between a liveness probe and a readiness probe? *
level: medium
- **Liveness**: "is the process healthy at all?" If it fails repeatedly, the platform **restarts** the container. It should check only the process (it can answer an HTTP request), never dependencies.
- **Readiness**: "should this copy get traffic now?" If it fails, the copy is **removed from the load balancer** but not restarted. It may check that start-up work is done, that the database pool is connected, and it must fail while shutting down.
- **Startup** probe (Kubernetes): holds off liveness while a slow starter boots.

The classic mistake: putting a database check in liveness. A short database outage then restarts every copy at once, turning a blip into a full outage and a reconnect stampede.

Follow-up: readiness also drives graceful shutdown: on SIGTERM, fail readiness first so traffic drains before the process exits.

### How would you monitor a REST API? Which metrics, and why percentiles instead of averages? *
level: medium
Per endpoint, the **RED** metrics:

- **Rate**: requests per second.
- **Errors**: rate of failed requests, split by status (5xx are your fault; a jump in 4xx can mean a broken client or an attack).
- **Duration**: latency as a histogram, read as **p50, p95, p99**.

Plus saturation of resources (CPU, memory, connection pools, queue depth: the USE method) and business signals (orders per minute).

Why percentiles: an average mixes everyone into one number that describes nobody. A few very slow requests barely move it, so a flat average can hide 1% of users waiting 5 s. p99 shows the slowest 1% directly; p50 shows the typical case. With fan-out (one page making 20 calls) the tail is what most users feel.

Then turn it into **SLOs** (99.9% success, 99% under 300 ms) and alert on burning the error budget, not on raw CPU. Implementation: Prometheus histograms labelled by route pattern, Grafana dashboards, OpenTelemetry.

### A request is slow somewhere across six microservices. How do you find where? *
level: hard
1. **Find a slow example**: p99 by route in metrics shows which endpoint; pick a slow request (or use exemplars that link a metric to a trace).
2. **Open its trace**: distributed tracing (OpenTelemetry, with the W3C `traceparent` header propagated on every call) shows each service and database call as a span with its duration. The long span, or a long gap between spans (queueing), is where time goes.
3. **Read its logs**: search the trace id or correlation id across all services to see errors, retries and parameters for that request.
4. **Check the resource**: if the slow span is a database call, look at the query plan, locks, pool saturation; if it is a third-party API, its latency and your timeout.

Common culprits to name: N+1 queries, retries with backoff hiding inside one span, exhausted connection pools (time spent waiting for a connection), synchronous calls that could be parallel, cold caches.

Prerequisites: correlation ids on all logs, propagation of trace context through HTTP and queues, and sampling that keeps slow and failed traces.

### How do you deploy a new version of an API with zero downtime?
level: medium
Three parts: the strategy, the app's behaviour, and the data.

**Strategy:**

- **Rolling**: replace copies a few at a time; readiness gates each new copy before the next old one goes.
- **Blue-green**: bring up a full new environment, test it, switch the router; roll back by switching back.
- **Canary**: send a small share of traffic to the new version, compare its error rate and latency with the old, then grow the share step by step, rolling back automatically if it is worse.

**The app**: readiness probes so traffic only reaches ready copies; graceful shutdown on SIGTERM so old copies finish their requests; long-lived connections (WebSockets) need reconnect logic in clients.

**Data and contracts**: for a while both versions run together, so every change must be backward compatible. Database migrations use **expand and contract** (add the new column, write both, backfill, read new, drop old). API changes are additive.

Add **feature flags** to separate deploying code from turning features on.

### How do you shut down a Node.js API server gracefully?
level: medium
On `SIGTERM` (sent by Kubernetes, ECS, systemd or Docker on stop):

1. **Mark not ready** so `/readyz` returns 503.
2. **Wait a few seconds** so the load balancer removes this copy; in Kubernetes the endpoint removal and the SIGTERM happen at the same time, so without this wait new requests still arrive and fail.
3. **`server.close()`**: stop accepting new connections and let in-flight requests finish. Close idle keep-alive connections (`server.closeIdleConnections()`).
4. **Close resources**: database pool, message consumers (stop pulling new jobs, finish or return the current ones), flush logs and metrics.
5. **Exit 0**, and keep a hard timer that exits anyway before the platform's grace period (30 s by default in Kubernetes) ends.

```js
process.on("SIGTERM", () => {
  ready = false;
  setTimeout(() => server.close(() => db.end().then(() => process.exit(0))), 5000);
  setTimeout(() => process.exit(1), 25000).unref();
});
```

Also make sure the process actually receives the signal: in Docker, run node as PID 1 directly (`CMD ["node", "server.js"]`), not through `npm start` or a shell, which may not pass it on.

### Why should every network call have a timeout, and how do you combine timeouts with retries?
level: hard
Without a timeout, a hung dependency holds the caller's connection, memory and thread forever. Under load these pile up until the caller stops answering too: one slow service cascades into an outage of everything that depends on it.

How to set them:

- **Every** call: HTTP clients, database drivers, Redis, queues. Check library defaults (often none).
- **From the user backwards**: if the API's own budget is 2 s, the downstream calls must fit inside it. Pass a deadline along (gRPC does this natively) so lower services stop work the caller has abandoned.
- Base values on the dependency's p99 plus some margin, not on guesses.

Retries:

- Only for **idempotent** operations (GET, PUT, DELETE, or POST with an idempotency key) and for retryable errors (timeouts, 503, connection reset), never for 4xx.
- A few attempts at most, with **exponential backoff and jitter**, inside the overall deadline.
- At **one layer** only; retries at every layer multiply (3 layers × 3 attempts = 27 calls).
- Add a **circuit breaker** to stop calling a dependency that is clearly down, and a **fallback** (cached or empty data) where possible.

### How do you manage configuration and secrets for an API across environments?
level: medium
**Configuration** (ports, URLs, feature flags, limits) comes from the environment, not the code, so the same build runs everywhere. Validate it at start-up and fail fast if something required is missing.

**Secrets** need more:

- Stored in a **secrets manager** (Vault, AWS or GCP Secret Manager, encrypted Kubernetes secrets), with access control and an audit log of who read what.
- Injected at runtime (environment or mounted files), never baked into images, never in git. Secret scanning in CI and on push.
- **Separate per environment**; developers usually never see production secrets.
- **Least privilege**: the orders service gets its own database user with access to its own tables.
- **Rotation**: scheduled, and immediate after any suspected leak; support two valid keys at once so rotation needs no downtime. Prefer short-lived credentials (cloud IAM roles, Vault dynamic database credentials) over long-lived ones.
- Never logged: redact them in logs and error messages.
