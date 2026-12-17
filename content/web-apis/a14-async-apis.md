title: Long-Running Work, Webhooks and Async APIs

Some work takes longer than a request should wait: a big report, a video to encode, a payment a bank confirms tomorrow. Async APIs accept the job at once and tell the client about the result later, by polling, by a webhook call to the client's server, or by streaming progress.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Synchronous API | The response carries the result; the client waits for it |
| Asynchronous API | The response says "accepted"; the result comes later |
| `202 Accepted` | "I have your request and will work on it; it is not done yet" |
| Status URL | A job resource (`/jobs/42`) the client can check, given in the `Location` header |
| Polling | The client asks the status URL again and again until the job is done |
| Job queue | A list of work waiting for background workers (BullMQ, RabbitMQ, SQS) |
| Webhook | The server calls a URL the client registered when something happens: an HTTP callback |
| At-least-once delivery | Every event arrives, but some may arrive twice |
| Idempotent receiver | Handling the same event twice has the same effect as handling it once |
| Exponential backoff | Each retry waits longer: 30 s, 1 min, 2 min, 4 min... |
| Dead-letter queue | Where events go after every retry failed, for people to inspect and resend |
| HMAC signature | A code computed from the message and a shared secret; proves who sent it and that nothing changed |
| Replay attack | Sending a real, captured message again later |
| Server-Sent Events | One long HTTP response the server keeps writing events to, for progress and live updates |

> remember Words first: a **worker** is a separate process that takes jobs from a queue and does them. A **callback** is "call me back at this address when you are done". A **secret** here is a random string only the sender and receiver know. A **constant-time comparison** takes the same time whether the first or the last character differs, so an attacker cannot learn the right value from timing.

## When a request should not wait

A client waiting on an open HTTP request is fragile:

- load balancers and proxies cut requests after 30 to 60 seconds;
- mobile connections drop, and the client never learns whether the job ran;
- the server holds a connection and memory per waiting client, so a burst of slow jobs uses up its capacity;
- if the process restarts, half-done work is lost.

Rule of thumb: if the work may take more than a few seconds, or depends on something slow you do not control (a bank, a human, another company's system), make the API **asynchronous**. Accept the request quickly, do the work in the **background**, and give the client a way to learn the result.

### A "generate yearly report" endpoint takes 2 to 5 minutes. Users behind a corporate proxy always get an error after 60 s, although the report is built. What is the best fix?
level: easy
options: Make the proxy timeout 10 minutes | Ask users to retry | Return `202 Accepted` at once with a status URL, build the report in a background worker, and let the client poll or be notified | Return `200` with an empty body after 59 s
answer: c
1. The proxy, not your server, cuts the connection, and you cannot change every proxy between you and every user.
2. Retrying builds the report again and fails the same way.
3. Accepting the job and returning at once makes the request short. The work runs in a worker, and the client checks a status URL or gets a callback.

## 202 Accepted and a status URL

The classic pattern has three resources: the **request**, the **job**, and the **result**.

```sim flow
title=202 Accepted, then polling
parties=Client|API|Queue|Worker
steps=Client>API: POST /v1/reports {month} :: The client asks for something slow.|API>Queue: add job 42 :: The API saves a job row (status queued) and puts the job on a queue. No real work yet.|API>>Client: 202, Location: /v1/jobs/42 :: Back in milliseconds: accepted, not done. Retry-After: 5 suggests when to check.|Worker>Queue: take next job :: A background worker picks up job 42 and marks it running.|Client>API: GET /v1/jobs/42 :: The client polls the status URL.|API>>Client: 200 {status: running, 40%} :: Still working. Retry-After: 5 again.|Worker: report built, job 42 succeeded :: The worker saves the result and marks the job done.|Client>API: GET /v1/jobs/42 :: The next poll.|API>>Client: 200 {status: succeeded} :: The job carries a link to the result, resultUrl: /v1/reports/7.|Client>API: GET /v1/reports/7 :: The result is an ordinary resource that can be fetched again, cached and shared.
```

```http the first exchange
POST /v1/reports HTTP/1.1
Content-Type: application/json
Idempotency-Key: 4b0c6a1e-2f0e-4a51-9a52-8c1f3a8d2e77

{"month": "2026-11"}

HTTP/1.1 202 Accepted
Location: /v1/jobs/42
Retry-After: 5
Content-Type: application/json

{"id": "42", "status": "queued", "statusUrl": "/v1/jobs/42"}
```

The job resource should say: its `status` (`queued`, `running`, `succeeded`, `failed`, `cancelled`), maybe `progress`, timestamps, an `error` when it failed, and a link to the result when it succeeded. Some APIs answer a finished job with `303 See Other` pointing at the result; returning `200` with a `resultUrl` field is simpler for clients and just as common. A `DELETE /v1/jobs/42` can cancel it.

```js the API side, with a BullMQ queue
import { Queue } from "bullmq";
const reports = new Queue("reports", { connection: { host: "localhost", port: 6379 } });

app.post("/v1/reports", requireAuth, async (req, res) => {
  const job = await jobs.create({ owner: req.user.id, input: req.body, status: "queued" });
  await reports.add("build", { jobId: job.id }, { attempts: 3, backoff: { type: "exponential", delay: 10_000 } });
  res.status(202).location(`/v1/jobs/${job.id}`).set("Retry-After", "5").json({ id: job.id, status: "queued" });
});

app.get("/v1/jobs/:id", requireAuth, async (req, res) => {
  const job = await jobs.find(req.params.id, req.user.id);  // only the owner may see it
  if (!job) return res.status(404).json({ error: "not_found" });
  if (job.status === "queued" || job.status === "running") res.set("Retry-After", "5");
  res.json(job);
});
```

```js the worker, a separate process
import { Worker } from "bullmq";

new Worker("reports", async (task) => {
  const { jobId } = task.data;
  await jobs.update(jobId, { status: "running" });
  const reportId = await buildReport(jobId, (pct) => jobs.update(jobId, { progress: pct }));
  await jobs.update(jobId, { status: "succeeded", resultUrl: `/v1/reports/${reportId}` });
}, { connection: { host: "localhost", port: 6379 } });
```

```js the client, polling politely
async function waitForJob(statusUrl) {
  for (;;) {
    const res = await fetch(statusUrl, { headers: { Authorization: `Bearer ${token}` } });
    const job = await res.json();
    if (job.status === "succeeded") return job.resultUrl;
    if (job.status === "failed") throw new Error(job.error?.message ?? "job failed");
    const seconds = Number(res.headers.get("retry-after")) || 5;
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
  }
}
```

> trap Queues deliver at least once: a worker can crash after doing half the work, or after finishing but before telling the queue. The queue then hands the job to another worker. Workers must be safe to run twice (check the job's status first, write results with a unique key), the same rule as for webhooks below.

> tip Make the POST itself safe to retry: if the client's connection drops before it sees the `202`, it will send the POST again. An [idempotency key](#a10) lets the API return the same job instead of starting a second one.

### What should `POST /v1/reports` return when it has queued the job but not started it?
level: easy
options: `201 Created` with the finished report | `202 Accepted` with a `Location` header pointing to the job's status URL | `200 OK` with an empty body | `204 No Content`
answer: b
1. Nothing is done yet, so `200` and `201` would both claim a result that does not exist.
2. `202 Accepted` means exactly "received, will be processed, not finished".
3. The `Location` header (and a `statusUrl` in the body) tells the client where to check on it.

### A mobile app polls `GET /jobs/42` every 100 ms while a 3 minute job runs. Ten thousand users do this. What should change?
level: medium
options: Nothing; polling is free | Make the job faster | Make the status endpoint return 429 | Send `Retry-After` with a sensible interval and have the client respect it, or notify the client instead (push, webhook or SSE)
answer: d
1. One user polling every 100 ms makes 10 requests a second, 1,800 for a 3 minute job. Ten thousand users make 18,000,000 requests for nothing.
2. `Retry-After: 5` on each status response tells clients how often is useful, and polite clients wait that long, maybe longer each time.
3. For long jobs, notifying the client when it is done (a push notification, a webhook to their server, or a stream of events) removes most polling altogether.
why: Polling is simple and robust, but its cost grows with clients times frequency.

## Callbacks and webhooks

Polling asks "are you done yet?". A **webhook** turns it around: the client registers a URL, and the server sends an HTTP `POST` to it when something happens. Payment providers, Git hosts, chat apps and shops all use them: "payment succeeded", "a commit was pushed", "an order was paid".

```http a webhook delivery
POST /webhooks/payments HTTP/1.1
Host: shop.example.com
Content-Type: application/json
Webhook-Id: evt_42
Webhook-Signature: t=1797480000,v1=ebb4c3785d1ee82df3e796acdf3440cb1d8fd69408b3d9286801a31ab955207f

{"id":"evt_42","type":"payment.succeeded","amount":500}
```

The provider expects a `2xx` within a few seconds (often 5 to 30). Anything else (a `500`, a timeout, a refused connection) counts as a failure, and it **retries**, with growing waits, for hours or days.

| Design question | Good answer |
| --- | --- |
| What does the event contain? | A unique event `id`, a `type`, a creation time, and either the data or just a reference to it |
| How does the receiver trust it? | An HMAC signature over the timestamp and the raw body, with a shared secret |
| What if the receiver is down? | Retries with exponential backoff and jitter, then a dead-letter queue and an alert |
| What if it arrives twice? | It will. The receiver skips event ids it has already handled |
| What if events arrive out of order? | They can. Use timestamps or versions, or fetch the current state from the API |

A **callback** is the one-off version: the client passes a URL with one request ("call `https://me.example/done` when this job finishes"). OpenAPI can describe them under `callbacks`. Webhooks are long-lived subscriptions to many events.

### What is the main advantage of a webhook over polling for "tell me when a payment succeeds"?
level: easy
options: Webhooks need no server on the receiving side | Webhooks are always delivered exactly once | Webhooks are encrypted and polling is not | The receiver hears about the event soon after it happens, without asking over and over
answer: d
1. With polling, the client must keep asking; most answers are "not yet", and the news is late by up to one polling interval.
2. With a webhook, the provider calls the client as soon as the event happens, and makes no calls in between.
3. The receiver needs a public HTTPS endpoint, and deliveries can repeat, so the first two options are false. Both methods use HTTPS.

## Delivery, retries and backoff

A sender that wants every event to arrive must treat a failure as "try again later", not "give up":

1. Store the event first (in the same database transaction as the change that caused it: the **outbox pattern**), so a crash cannot lose it.
2. A delivery worker POSTs it with a short timeout.
3. On a non-2xx or a timeout, schedule a retry with **exponential backoff and jitter**: wait 30 s, 1 min, 2 min, 4 min... plus a random part, up to a cap.
4. After the last try (often spread over 1 to 3 days), put the event in a **dead-letter queue**, alert, show it in a dashboard with a "resend" button, and disable an endpoint that keeps failing.

```js signing and sending one delivery
import crypto from "node:crypto";

function signature(secret, body, t = Math.floor(Date.now() / 1000)) {
  const v1 = crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

async function deliver(endpoint, event) {
  const body = JSON.stringify(event);
  const res = await fetch(endpoint.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Webhook-Id": event.id, "Webhook-Signature": signature(endpoint.secret, body) },
    body,
    redirect: "error",                    // never follow redirects to somewhere else
    signal: AbortSignal.timeout(10_000),  // a slow receiver counts as a failure
  });
  if (!res.ok) throw new Error(`receiver answered ${res.status}`);  // the queue schedules a retry
}
```

Here is the uncomfortable part. Suppose the receiver does the work (ships the order) but answers after the sender's 10 s timeout. The sender cannot tell this apart from a receiver that never got the message, so it sends again. **No sender can guarantee exactly-once delivery over a network.** Senders guarantee **at least once**, and receivers make duplicates harmless.

Set some attempts to fail and switch the receiver between remembering event ids and not:

```sim a14-retry
fails=2
mode=slow
idem=no
```

> trap Sender security: the webhook URL comes from a customer, so a careless sender can be tricked into calling internal addresses (`http://169.254.169.254/` or `http://localhost:6379/`). That is server-side request forgery. Resolve the host and refuse private and internal addresses, re-check after redirects (or refuse redirects), and send from an isolated network.

### A sender's first retry waits 1 minute and each wait doubles. Every attempt fails. How long after the first attempt is the 6th attempt made?
level: medium
options: 16 min | 32 min | 31 min | 63 min
answer: c
check: sum(2 ** i for i in range(5))
sim: a14-retry fails=8 tries=6 base=60 mode=crash
1. Six attempts means five waits between them.
2. The waits are 1, 2, 4, 8 and 16 minutes.
3. 1 + 2 + 4 + 8 + 16 = 31 minutes after the first attempt.
why: With doubling, the total so far is always just under the next wait: one more doubling covers everything before it.

### Your webhook receiver ships the order and then calls a slow email service, so it answers after 40 s. The provider times out after 10 s. What happens, and what is the fix?
level: medium
options: Nothing bad; the order was shipped | The provider sees a timeout and retries, so the order ships again on each retry; answer 200 quickly after storing the event, do the work in the background, and skip event ids already handled | The provider stops sending webhooks forever | The email is sent twice but the order ships once
answer: b
sim: a14-retry fails=2 mode=slow idem=no
1. The provider cannot see that the work happened; it only sees no answer within 10 s, which is a failure.
2. It retries, and a receiver that does the work again on every delivery ships the order again each time.
3. Two fixes together: acknowledge fast (store the event, answer `200`, process in a worker), and make processing idempotent by remembering event ids.

### A webhook was retried 8 times over 3 days and every attempt failed. What should a well-built sender do next?
level: easy
options: Delete the event | Retry every second forever | Move it to a dead-letter queue, alert the customer, show it for manual resend, and pause or disable the failing endpoint | Send it to a different customer
answer: c
1. Retrying forever wastes resources and floods the receiver when it comes back.
2. Deleting loses an event the customer may need (a payment!).
3. Parking it, telling the customer and letting them resend it after fixing their endpoint keeps every event and stops the noise.

## The receiver: fast, idempotent, order-aware

A reliable receiver does very little while the sender waits:

1. Read the **raw body** (the exact bytes; needed for the signature).
2. **Verify** the signature and the timestamp (next section).
3. **Record** the event id with a unique constraint. If it was already there, this is a duplicate: answer `200` and stop.
4. **Queue** the real work, and answer `200` at once.

```js webhook receiver (Express)
import express from "express";
import { verifySignature } from "./webhook-signature.js";

app.post("/webhooks/payments", express.raw({ type: "application/json" }), async (req, res) => {
  if (!verifySignature(req.get("Webhook-Signature"), req.body, process.env.WEBHOOK_SECRET)) {
    return res.status(400).json({ error: "bad_signature" });
  }
  const event = JSON.parse(req.body);
  // the inbox: one insert both stores the work and refuses duplicates
  await db.query(
    "INSERT INTO webhook_inbox (event_id, type, payload) VALUES ($1, $2, $3) ON CONFLICT (event_id) DO NOTHING",
    [event.id, event.type, event]);
  res.sendStatus(200);  // new or seen before, the answer is the same; a worker processes new inbox rows
});
```

Storing the event in an **inbox table** (rather than marking it "seen" and then putting it on a queue) means there is no gap where a crash could mark an event seen but lose the work.

**Ordering.** Events can arrive out of order: a retry of an older event can land after a newer one. If `subscription.updated` arrives before `subscription.created`, or `cancelled` before `renewed`, a naive receiver ends up in the wrong state. Defences:

- compare a version or timestamp in the event with what you stored, and ignore older ones;
- or treat the event as a **nudge**: on any event about subscription 9, fetch subscription 9 from the provider's API and store what it says now.

That second idea is called a **thin** event (just ids, then fetch) as opposed to a **fat** event (the full data inside). Thin events avoid ordering bugs and never carry stale or sensitive data, at the cost of one API call each.

### Payments sometimes go out twice when the provider retries a webhook. Which receiver change fixes it?
level: medium
options: Store each event id with a unique constraint and skip ids already processed, still answering 200 | Answer 500 for duplicates | Ask the provider to stop retrying | Process events only between 9 a.m. and 5 p.m.
answer: a
sim: a14-retry fails=2 mode=slow idem=yes
1. Retries are part of the deal: the provider delivers at least once.
2. The receiver must recognise a repeat. The event id is unique per event, so a unique constraint on it makes "have I seen this?" reliable even with two deliveries at the same moment.
3. A duplicate still gets `200`; a `500` would make the provider retry it yet again.

### `customer.updated` events sometimes overwrite newer data with older data. Why, and what helps?
level: hard
options: The JSON parser is wrong | Webhooks are not ordered: a retried older event can arrive after a newer one. Compare a version or timestamp before applying, or fetch the current state from the API on each event | The signature check is too slow | The provider sends events in reverse order on purpose
answer: b
1. Each delivery is retried on its own schedule, so an event that failed once can arrive after one created later.
2. Blindly applying every event means the last to **arrive** wins, not the last to **happen**.
3. Keep the event's version or creation time with the record and ignore anything older, or use the event only as a signal and read the current customer from the provider.

## Signing webhooks: HMAC, timestamps and replay

Your webhook endpoint is a public URL. Anyone who finds it can `POST` a fake "payment succeeded". The receiver must be able to check two things: the message came from the real sender, and nobody changed it.

The usual tool is an **HMAC** (see [cryptography](#s08)): when you subscribe, the sender gives you a random **secret**. For each delivery it computes `HMAC-SHA256(secret, timestamp + "." + body)` and sends that, with the timestamp, in a header. The receiver computes the same thing with its copy of the secret and compares. Without the secret nobody can produce a matching signature, and changing a single byte of the body or the timestamp changes it completely.

Why sign the **timestamp** too? A signature alone does not stop a **replay**: an attacker who once captured a real, signed "payment succeeded" can send it again tomorrow, and it would verify. Putting the timestamp inside the signed text, and refusing anything older than about five minutes, makes captured messages expire. The event id check catches replays inside those five minutes.

Change the message, the timestamp, the signature or the receiver's secret, and watch the checks:

```sim a14-sign
tamper=none
age=30
```

The signatures in the simulation are real. You can make the same one yourself:

```bash computing a webhook signature by hand
printf '%s' '1797480000.{"id":"evt_42","type":"payment.succeeded","amount":500}' \
  | openssl dgst -sha256 -hmac whsec_test_8f2a
# SHA2-256(stdin)= ebb4c3785d1ee82df3e796acdf3440cb1d8fd69408b3d9286801a31ab955207f
```

```js webhook-signature.js
import crypto from "node:crypto";

export function verifySignature(header, rawBody, secret, toleranceSeconds = 300) {
  const parts = Object.fromEntries((header ?? "").split(",").map((p) => {
    const i = p.indexOf("=");
    return [p.slice(0, i), p.slice(i + 1)];
  }));
  const t = Number(parts.t);
  if (!Number.isInteger(t) || !parts.v1) return false;

  const expected = crypto.createHmac("sha256", secret).update(`${t}.`).update(rawBody).digest();
  const given = Buffer.from(parts.v1, "hex");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return false;

  return Math.abs(Date.now() / 1000 - t) <= toleranceSeconds;   // fresh enough
}
```

Rules that are easy to get wrong:

- **Use the raw bytes.** If `express.json()` parses the body first and you sign `JSON.stringify(req.body)`, spaces and key order can differ from what was signed, and every check fails. Use `express.raw()` on the webhook route.
- **Compare in constant time.** `===` stops at the first different character, and the time it takes leaks how much of a guess was right. `crypto.timingSafeEqual` does not (it needs equal lengths, hence the length check).
- **Rotate secrets** without downtime: during a rotation the sender signs with both secrets, or the receiver accepts either.
- Formats differ: Stripe sends `Stripe-Signature: t=...,v1=...`; GitHub sends `X-Hub-Signature-256: sha256=...` over the body only (no timestamp), with a delivery id to deduplicate; the Standard Webhooks spec signs `id.timestamp.body` and sends it base64 encoded. The ideas are the same.

> trap HTTPS is not enough: it protects the message on the way, but says nothing about **who** sent it. Anyone can make an HTTPS request to your endpoint. Only the signature proves the sender knew the secret. IP allow-lists help a little, but providers change their IPs and shared clouds make them weak.

### Why is the timestamp included in the signed text, rather than only sent beside it?
level: medium
options: It makes the signature shorter | HMAC needs a number to work | So an attacker cannot take an old signed message and put a fresh timestamp on it to get past the age check | Because the clock must be synchronised
answer: c
sim: a14-sign tamper=timestamp age=600
1. The receiver refuses messages older than about five minutes, to stop replays of captured messages.
2. If the timestamp were not signed, an attacker could resend an old message and simply change the timestamp to now.
3. Because it is inside the signed text, changing it breaks the signature. Old messages stay old.

### Every webhook fails signature verification, although the secret is right. The route uses `app.use(express.json())` and signs `JSON.stringify(req.body)`. What is wrong?
level: hard
options: The secret must be base64 encoded | The body was parsed and re-serialised, so the bytes differ from what the sender signed; verify over the raw body | HMAC does not work with JSON | The timestamp header is too old
answer: b
1. The sender signed the exact bytes it sent, including its spacing and key order.
2. Parsing and calling `JSON.stringify` again produces a different byte string (spaces removed, numbers or unicode written differently), so the HMAC is different.
3. Read the raw body on the webhook route (`express.raw({ type: "application/json" })`), verify over it, and only then parse it.

### Why should the receiver compare signatures with `crypto.timingSafeEqual` instead of `===`?
level: medium
options: `===` cannot compare hex strings | It is faster | It also checks the timestamp | `===` returns as soon as a character differs, so response times can reveal how many leading characters of a forged signature were right
answer: d
1. A normal comparison stops at the first mismatch; a guess with more correct leading characters takes slightly longer to reject.
2. With enough requests, an attacker can measure those tiny differences and build a valid signature one character at a time.
3. A constant-time comparison always looks at every byte, so timing reveals nothing.

## Event-driven APIs and live progress

Webhooks are one kind of **event-driven API**: instead of clients asking for state, the system publishes **events** ("order.paid") that interested parties receive.

| Way to hear about results | Who starts it | Good for | Costs |
| --- | --- | --- | --- |
| Polling a status URL | Client, repeatedly | Simple clients, firewalls, short jobs | Wasted requests; news is late by one interval |
| Webhook / callback | Server, once per event | Server-to-server notifications | Receiver needs a public endpoint; duplicates and order |
| Server-Sent Events | Client opens one stream | Live progress in a browser | One open connection per watcher |
| WebSocket | Either side | Two-way, chat, collaboration | More complex; see [real-time](#f12) |
| Message broker (Kafka, RabbitMQ, SNS/SQS) | Producers publish, consumers subscribe | Many internal services reacting to events | Infrastructure to run; async debugging |

For a progress bar in a browser, **Server-Sent Events** are the simplest: a normal `GET` whose response never ends, with the server writing `event:` and `data:` lines as things happen. The browser's `EventSource` reconnects by itself.

```js progress as Server-Sent Events
app.get("/v1/jobs/:id/events", requireAuth, (req, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
  res.flushHeaders();
  const stop = jobs.subscribe(req.params.id, (job) => {
    res.write(`event: progress\ndata: ${JSON.stringify({ status: job.status, progress: job.progress })}\n\n`);
    if (job.status === "succeeded" || job.status === "failed") { stop(); res.end(); }
  });
  req.on("close", stop);  // the user closed the tab
});
```

```js in the browser
const events = new EventSource("/v1/jobs/42/events");  // sends cookies; it cannot set an Authorization header
events.addEventListener("progress", (e) => {
  const { status, progress } = JSON.parse(e.data);
  bar.value = progress;
  if (status !== "running" && status !== "queued") events.close();
});
```

Two standards help with events: **AsyncAPI** describes event-driven APIs the way OpenAPI describes request and response ones, and **CloudEvents** is a common envelope (`id`, `source`, `type`, `time`, `data`) so events from different systems look alike.

### A web page must show a progress bar for a 2 minute export, updating every second. Which is the simplest good fit?
level: easy
options: A webhook to the browser | Polling every 10 ms | Server-Sent Events from a `/jobs/:id/events` endpoint | Sending an email when it is done
answer: c
1. A browser has no public URL, so it cannot receive webhooks.
2. Very frequent polling wastes requests; an email is not a progress bar.
3. Server-Sent Events keep one response open and push each progress update as it happens, and `EventSource` reconnects by itself.

## Interview questions

### How would you design an API for a task that takes several minutes? *
level: medium
Make it asynchronous with a job resource:

1. `POST /v1/exports` validates the input, creates a **job** record (`queued`), puts a message on a **queue**, and returns **`202 Accepted`** with `Location: /v1/jobs/{id}` and `Retry-After`. It accepts an **idempotency key**, so a retried POST does not start a second job.
2. **Workers** take jobs from the queue, update status and progress, and store the result as its own resource. They are idempotent, because queues deliver at least once, and failed jobs are retried with backoff, then marked `failed` with an error.
3. `GET /v1/jobs/{id}` returns `status`, `progress`, timestamps, `error`, and a `resultUrl` when done. Only the owner can read it. `DELETE` cancels.
4. **Notification** options: polling with `Retry-After`, a webhook or callback URL for server clients, Server-Sent Events for browsers.
5. **Housekeeping**: results expire after a while, job records are cleaned up, and queue depth and job duration are monitored.

Follow-ups: what if the worker crashes mid-job (the queue's visibility timeout or lock expiry hands it to another worker, which must cope with partial work), and how to stop a user queuing thousands of jobs (rate limits and a cap on concurrent jobs per user).

### What are webhooks, and how do you build a reliable webhook receiver? *
level: medium
A webhook is an HTTP `POST` that a provider sends to a URL you registered when an event happens: "payment succeeded", "repository pushed". It replaces polling for server-to-server notifications.

A reliable receiver:

1. Uses an **HTTPS** endpoint and reads the **raw body**.
2. **Verifies the signature** (HMAC over timestamp and body with the shared secret, constant-time compare) and refuses stale timestamps.
3. **Deduplicates**: stores the event id under a unique constraint, ideally in an **inbox** table that also holds the payload. Seen before: answer `200`, do nothing.
4. **Answers fast** (`200` within a second or two) and does the real work in a background worker, so slow work never causes timeouts and duplicate deliveries.
5. Copes with **out-of-order** events: compares versions or timestamps, or fetches current state from the provider's API.
6. **Monitors** failures, and can **replay** missed events from the provider's dashboard or events API after an outage.

The idea behind it all: delivery is at least once and unordered, so processing must be idempotent and order-aware.

### How do you secure webhooks? *
level: medium
The endpoint is public, so the receiver must prove who sent each message and that it is fresh:

- **HMAC signature**: the sender computes `HMAC-SHA256(secret, timestamp + "." + rawBody)` and sends it with the timestamp. The receiver recomputes it over the **raw bytes** and compares with **`crypto.timingSafeEqual`**.
- **Timestamp tolerance** (around 5 minutes) stops replays of captured messages; the timestamp is inside the signed text so it cannot be swapped.
- **Event id deduplication** catches replays inside the tolerance window, and harmless retries.
- **HTTPS only**, so nobody can read or change the traffic.
- **Secret handling**: one secret per endpoint, stored like a password, rotated with an overlap period where two secrets are valid.
- **Least trust in the payload**: for sensitive actions, use thin events and fetch the real state from the provider's API with your own credentials.

On the **sender** side, the security problem is SSRF: customers choose the URL, so block private and internal addresses, re-validate after DNS resolution and redirects, and send from an isolated network. Optional extras: mutual TLS, or IP allow-lists (weak on their own).

### How do you make a webhook sender reliable?
level: hard
- **Never lose an event:** write it in the same transaction as the change that caused it (**transactional outbox**). A relay process reads the outbox and queues deliveries. Publishing directly after commit can lose events if the process dies in between.
- **Deliver with timeouts** (5 to 30 s) and treat non-2xx or timeouts as failures.
- **Retry** with exponential backoff and jitter over a long period (hours to days), per endpoint, so one dead customer does not delay others: separate queues or fair scheduling.
- **Dead-letter** events after the last retry, alert the customer, offer manual and bulk replay, and auto-disable endpoints that fail for days.
- **Sign** every delivery, include a unique event id and a timestamp, and document that delivery is at least once and unordered.
- **Observability:** a delivery log per endpoint (request, response code, time) that customers can see.
- **Safety:** SSRF protection on URLs, size limits, no redirects.

### Compare polling, long polling, webhooks, Server-Sent Events and WebSockets for getting updates.
level: medium
| Method | How it works | Use when |
| --- | --- | --- |
| Polling | Client asks every N seconds | Simple, rare updates, clients behind strict firewalls |
| Long polling | Client asks; the server holds the request until there is news or a timeout | Near real-time where streaming is unavailable |
| Webhooks | Server POSTs to the client's public URL | Server-to-server events (payments, Git, shops) |
| Server-Sent Events | One long HTTP response, server pushes text events, auto-reconnect | One-way live updates to browsers: progress, feeds, notifications |
| WebSockets | A two-way connection after an HTTP upgrade | Chat, games, collaborative editing |

Trade-offs to mention: polling wastes requests and adds delay; webhooks need a public endpoint and handling of duplicates and order; SSE and WebSockets hold a connection per client, which matters for scaling and load balancers. Browsers cannot receive webhooks, and servers rarely want to hold WebSockets to other servers.

### Can you get exactly-once delivery of events?
level: hard
Not over an unreliable network, in the strict sense. If the sender gets no acknowledgement, it cannot know whether the message or the acknowledgement was lost. It must choose: resend (at least once, duplicates possible) or not (at most once, loss possible). Losing events is usually worse, so systems choose **at least once**.

What you can get is **exactly-once processing**, or "effectively once": at-least-once delivery plus an **idempotent receiver**.

- Give every event a unique id.
- Record processed ids in the same transaction as the effect (an inbox table with a unique key), so "did the work" and "remembered the id" cannot disagree.
- Make the operations themselves idempotent where possible ("set status to paid" rather than "add 500 to balance").

Some brokers advertise exactly-once (Kafka's transactions), but that covers reads and writes inside Kafka; the moment you call an external system, you are back to idempotency.

### What is the transactional outbox pattern?
level: hard
The problem: a service must update its database **and** publish an event ("order.paid"). Two separate writes to two systems cannot be atomic. Commit then publish, and a crash in between loses the event; publish then commit, and a failed commit sends an event about something that never happened.

The outbox pattern:

1. In the **same database transaction** as the business change, insert the event into an `outbox` table.
2. A separate **relay** reads new outbox rows and publishes them (to a broker, or as webhook deliveries), then marks them sent.
3. If the relay crashes after publishing but before marking, it publishes again: at least once, so consumers deduplicate by event id.

```sql
BEGIN;
UPDATE orders SET status = 'paid' WHERE id = 1001;
INSERT INTO outbox (event_id, type, payload) VALUES (gen_random_uuid(), 'order.paid', '{"orderId":1001}');
COMMIT;
```

Variations: the relay can poll the table, or read the database's change log (change data capture, for example Debezium). The mirror image on the receiving side is the **inbox** pattern.

### How do you handle duplicate and out-of-order events in a consumer?
level: medium
**Duplicates** (from retries and at-least-once brokers):

- Every event carries a unique id. The consumer records processed ids with a unique constraint, in the same transaction as its effect, and skips repeats.
- Prefer naturally idempotent operations: "set" rather than "add", upserts keyed by a business id.

**Out of order** (retries, parallel consumers, partitions):

- Carry a **version** or sequence number per entity; apply an event only if it is newer than what is stored.
- Or use events as **signals** and fetch the current state of the entity from its source of truth.
- Where order really matters, route all events for one entity through one ordered channel (one Kafka partition per key) and process them one at a time.

Also plan for events that never come: reconcile periodically against the source (for example a nightly job that compares your payments with the provider's list).
