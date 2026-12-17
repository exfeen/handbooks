title: Status Codes and Error Responses

Every HTTP response starts with a three-digit number that says what happened. Picking the right one, and pairing every failure with a clear, consistent and safe error body, is a large part of what makes an API pleasant to use.

## Cheat sheet

| Code | Name | Use it when |
| --- | --- | --- |
| 1xx | Informational | Rare in APIs: `101 Switching Protocols` (WebSocket), `103 Early Hints` |
| 200 | OK | A successful GET, PUT or PATCH, with a body |
| 201 | Created | A POST (or PUT) made a new resource; send `Location` |
| 202 | Accepted | The work is queued, not done yet; give a URL to check on it |
| 204 | No Content | Success with an empty body, often DELETE or PUT |
| 301 / 308 | Moved Permanently / Permanent Redirect | The URL moved for good; 308 keeps the method and body |
| 302 / 307 | Found / Temporary Redirect | Go elsewhere this time; 307 keeps the method and body |
| 304 | Not Modified | Your cached copy is still current (conditional GET) |
| 400 | Bad Request | The request is malformed: broken JSON, wrong types, missing required parts |
| 401 | Unauthorized | Not authenticated: no credentials or bad ones. Really means "unauthenticated" |
| 403 | Forbidden | Authenticated, but not allowed to do this |
| 404 | Not Found | No such resource (or you may not know it exists) |
| 405 | Method Not Allowed | The URL exists but not with this method; send `Allow` |
| 409 | Conflict | Clashes with the current state: duplicate, wrong state, edit conflict |
| 410 | Gone | It existed and was removed on purpose, for good |
| 412 | Precondition Failed | An `If-Match` or `If-Unmodified-Since` condition was false |
| 415 | Unsupported Media Type | The body's `Content-Type` cannot be read |
| 422 | Unprocessable Content | Well-formed, but the values fail validation |
| 429 | Too Many Requests | Rate limit hit; send `Retry-After` |
| 500 | Internal Server Error | An unexpected bug or failure on the server |
| 502 | Bad Gateway | A proxy got an invalid answer from the server behind it |
| 503 | Service Unavailable | Overloaded or down for maintenance, temporarily; send `Retry-After` |
| 504 | Gateway Timeout | A proxy got no answer in time from the server behind it |
| Problem Details | RFC 9457 | One standard JSON shape for errors: `type`, `title`, `status`, `detail`, `instance` |

> remember Words first: **authentication** answers "who are you?" (a login, a token). **Authorization** answers "are you allowed to do this?" (a role, an owner check). A **proxy** or **gateway** is a server in the middle that passes requests on, such as a load balancer or an API gateway; the server behind it is **upstream**. A **stack trace** is the list of functions that were running when a program crashed, with file names and line numbers. A **conditional request** carries a header like `If-None-Match` that says "only do this if ...".

## The five classes

The first digit says what kind of answer it is, and clients rely on that first:

| Class | Meaning | Whose problem | What a client does |
| --- | --- | --- | --- |
| 1xx | Informational: keep going | Nobody | Usually handled by the HTTP library |
| 2xx | Success | Nobody | Use the result |
| 3xx | Redirection: look elsewhere | Nobody | Follow `Location`, or use the cache for 304 |
| 4xx | Client error | The caller: fix the request | Show the error; do not retry unchanged (except 408 and 429) |
| 5xx | Server error | The server | Retry later if the request is idempotent; alert the operator |

The 4xx and 5xx split is the most important line in this chapter. A **4xx** says "your request is wrong, sending it again will fail again". A **5xx** says "you did nothing wrong, we failed". Monitoring, alerting and retry logic are all built on that line, so a wrong class causes real damage: a validation error sent as 500 wakes up the on-call engineer at 3 a.m., and a database outage sent as 400 tells clients not to retry.

> trap The 200-with-error anti-pattern: `200 OK` with `{"success": false}` hides failures from caches (which may store the error), from monitoring (which counts it as success) and from every client that checks the status. Always put the outcome in the status code.

### A client sends a request and gets a `503`. What should it conclude?
level: easy
options: Its request is wrong and must be changed | The server is temporarily unable to handle it; trying again later may work | It is not logged in | The resource was deleted for good
answer: b
1. 5xx codes mean the failure is on the server's side, not the client's.
2. 503 specifically means "temporarily unavailable": overloaded or under maintenance.
3. So the client should wait, ideally as long as `Retry-After` says, and retry if the request is safe to repeat.

## The codes that matter

You do not need all sixty-odd codes. About 25 cover real APIs. Practise choosing between the ones that look alike:

```sim a04-pick
n=1
```

**Success.** `200` for most successful reads and updates. `201 Created` when something new exists, with `Location` pointing at it. `202 Accepted` when you only queued the work (a video render, a bulk import), with a URL to poll. `204 No Content` when there is nothing to say.

**Redirects.** Rare inside JSON APIs, common at their edges. The old pair `301` and `302` let clients change a POST into a GET when following them, which broke APIs, so `307` (temporary) and `308` (permanent) were added: they keep the method and body. `304 Not Modified` is not really a redirect: it answers a conditional GET and says "use your cached copy" (see [caching](#a09)).

**Client errors.** `400` for anything malformed. `401` and `403` for identity and permission. `404` and `410` for missing things. `405` for the wrong method. `409` and `412` for state conflicts. `415` for a body format you cannot read. `422` for values that fail your rules. `429` for rate limits.

**Server errors.** `500` for bugs. `502`, `503` and `504` usually come from the infrastructure in front of your code: a load balancer that got garbage back (`502`), an overloaded or paused service (`503`), or an upstream that took too long (`504`).

### A load balancer sends requests to an app server that has crashed and refuses connections. What does the client most likely get?
level: medium
options: `500 Internal Server Error` | `404 Not Found` | `504 Gateway Timeout` | `502 Bad Gateway`
answer: d
1. The app never ran the request, so it cannot send a 500 itself.
2. The load balancer, acting as a gateway, failed to get a valid response from upstream, which is `502 Bad Gateway`.
3. `504` is when upstream accepted the request but did not answer in time.
why: 502: upstream gave a bad answer or none it could use. 504: upstream was too slow.

### An API moved `/v1/reports` to `/v2/reports` for good and clients POST to it. Which redirect keeps their POST working?
level: hard
options: `301 Moved Permanently` | `302 Found` | `308 Permanent Redirect` | `304 Not Modified`
answer: c
1. The move is permanent, so the choice is between 301 and 308.
2. With 301, many clients follow the redirect with a GET and drop the body, for historical reasons.
3. 308 is defined to keep the method and body, so the POST arrives intact. (307 is its temporary twin.)

## 401 or 403, 400 or 422, 404 or 410

These three pairs are the favourite interview questions on status codes.

**401 Unauthorized vs 403 Forbidden.** The names are misleading: 401 is about **authentication**, 403 about **authorization**.

| | 401 | 403 |
| --- | --- | --- |
| The server knows who you are? | No (no token, expired token, bad signature) | Yes |
| Would logging in help? | Yes | No |
| Must send | `WWW-Authenticate` header naming the auth scheme | Nothing special |
| Example | `GET /me` with no token | A customer calling `DELETE /users/9` |

**400 Bad Request vs 422 Unprocessable Content.** 400 means the server could not understand the request at all: broken JSON, a wrong `Content-Type`, a string where the schema demands a number. 422 means it understood perfectly, but the values break the rules: the email is not an email, the end date is before the start date. Many APIs use 400 for both and that is acceptable; what matters is being consistent and saying which field is wrong.

**404 Not Found vs 410 Gone.** 404 says "nothing here", with no promise about the future. 410 says "it was here, it was removed on purpose, and it is not coming back", which lets clients and search engines delete their copies. Most APIs just use 404.

> tip Hide what users may not see: if a user asks for another customer's order, `403` confirms that order 42 exists. Many APIs (GitHub for private repositories, for example) answer `404` instead, so that IDs cannot be probed. Choose one policy and apply it everywhere.

### A request carries a valid token for a normal user, who tries to open the admin dashboard API. Which status fits?
level: easy
options: `400 Bad Request` | `401 Unauthorized` | `403 Forbidden` | `405 Method Not Allowed`
answer: c
sim: a04-pick n=3
1. The token is valid, so the server knows who is calling: not a 401.
2. The user is simply not allowed to see admin data: that is authorization, so 403.
3. Nothing is malformed (not 400) and the method is fine (not 405).

### A token expired 5 minutes ago. Which status should the API return?
level: medium
options: `401 Unauthorized`, so the client knows to refresh the token or log in again | `403 Forbidden` | `400 Bad Request` | `419 Session Expired`
answer: a
1. An expired token proves nothing about who the caller is now, so the request is unauthenticated.
2. 401 (with `WWW-Authenticate: Bearer error="invalid_token"`) tells the client that new credentials would fix it, so it refreshes and retries.
3. 403 would say "you are known and refused", which would make a client give up wrongly. 419 is not a standard code.

### `POST /bookings` has `{"from": "2026-05-10", "to": "2026-05-02"}`. The JSON is valid. What fits best?
level: medium
options: `400 Bad Request`, because all input problems are 400 | `409 Conflict` | `500 Internal Server Error` | `422 Unprocessable Content`, naming the field and the rule
answer: d
1. The body parses and has the right types, so the request is well-formed.
2. The values break a rule: the end is before the start. That is 422's purpose.
3. 409 is for clashes with stored data (the room is already booked), not for values that are wrong in themselves. Using 400 here is common and acceptable, as long as you are consistent.

### A shop permanently removes a discontinued product page from its API and wants clients and search engines to drop their copies. What should `GET /products/77` return now?
level: easy
options: `410 Gone` | `404 Not Found` | `301 Moved Permanently` to the home page | `204 No Content`
answer: a
1. The product existed and was removed on purpose, for good: exactly what 410 says.
2. 404 also works, but promises nothing, so clients may keep checking back.
3. Redirecting to an unrelated page misleads clients, and 204 claims success.

## Designing error bodies

The status code says **what kind** of failure. The body must say **what exactly** went wrong and **what to do**. Compare three ways of reporting the same failure:

```sim a04-error
problem=validation
style=leaky
```

The modern standard is **Problem Details for HTTP APIs**, RFC 9457 (it replaced RFC 7807 in 2023). It defines a media type, `application/problem+json`, and five members, all optional:

| Member | What it holds |
| --- | --- |
| `type` | A URI that identifies the kind of problem; ideally a page that documents it. Clients switch on this |
| `title` | A short, human-readable summary of that kind of problem; the same every time |
| `status` | The HTTP status code, repeated for convenience |
| `detail` | An explanation of this particular occurrence |
| `instance` | A URI for this occurrence, such as a request id you can find in your logs |

You may add your own members, such as a list of field errors:

```http a validation error in RFC 9457 form
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.shop.example/errors/validation",
  "title": "Your request has invalid fields",
  "status": 422,
  "detail": "2 fields failed validation",
  "instance": "/requests/req_8f2c41",
  "errors": [
    { "field": "email", "message": "must be a valid email address" },
    { "field": "quantity", "message": "must be between 1 and 10" }
  ]
}
```

One error handler in the server makes every error look the same:

```js errors.js, the last middleware in an Express app
export function problem(err, req, res, next) {
  const status = err.status ?? 500;
  if (status >= 500) req.log.error({ err, requestId: req.id });   // full details go to the logs only
  res.status(status).type("application/problem+json").json({
    type: err.type ?? "about:blank",
    title: status >= 500 ? "Internal Server Error" : err.title,
    status,
    detail: status >= 500 ? "Something went wrong on our side." : err.detail,
    instance: `/requests/${req.id}`,
    ...(err.errors && { errors: err.errors }),
  });
}
```

Rules for good error bodies:

- **One shape** for every error from every endpoint, so clients need one handler.
- **A stable, machine-readable `type`** (or code). Clients should never parse the English `detail`.
- **Field-level detail** for validation, so a form can show each message next to its input.
- **A request id** in the body and a header, so support can find the log line.
- **Never leak internals**: no stack traces, SQL, file paths, server names, library versions or raw exception messages. They help attackers map your system and help no user. Log them; return a request id.
- **Same answer for security-sensitive cases**: a login failure says "email or password is wrong", never which one.

> trap Frameworks leak by default: Express's default error handler sends the stack trace whenever `NODE_ENV` is not `production`, and many frameworks have a debug mode that prints source code on error pages. Make sure production runs in production mode, and install your own error handler.

### A `500` response contains `"error": "duplicate key value violates unique constraint users_email_key"`. What is wrong?
level: medium
options: Nothing: detailed errors help developers | It should be a `200` | It leaks database internals, and a duplicate email is the client's problem: answer `409` with a safe message and log the details | It should be a `503`
answer: c
sim: a04-error problem=validation style=leaky
1. The message reveals the database (PostgreSQL), a table and a constraint name to anyone who triggers it.
2. A duplicate email is a conflict with existing data, caused by the request, so it is a 4xx, typically `409 Conflict`.
3. Catch the constraint error, answer `409` with "an account with this email already exists" (or a neutral message if account existence is sensitive), and keep the raw error in the logs.

### Why should a client switch on the `type` field of a problem response instead of on `detail`?
level: easy
options: `detail` is optional and longer | `type` is a stable identifier, while `detail` is human text that can be reworded or translated at any time | `type` is shorter to compare | `detail` is never sent
answer: b
1. `detail` is written for people. The API team may reword it, fix a typo or translate it.
2. `type` (a URI such as `.../errors/insufficient-funds`) is part of the contract and stays the same.
3. Code that matches English text breaks silently when the wording changes.

## Telling clients when to retry

Some failures are temporary, and the server knows how long they will last. The `Retry-After` header says so, either as seconds or as a date:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
Content-Type: application/problem+json

{"type": "https://api.shop.example/errors/rate-limited", "title": "Too many requests", "status": 429}
```

Send it with `429` (rate limited) and `503` (overloaded or maintenance). A well-behaved client honours it; with no hint, it backs off exponentially with jitter:

```sim flow
title=a client that respects Retry-After
parties=Client|API
steps=Client>API: GET /search?q=pen (no. 101) :: The client has already sent 100 requests this minute.|API>>Client: 429, Retry-After: 30 :: Over the limit. The server says exactly when to come back, instead of letting the client guess.|Client: waits 30 s :: A good client sleeps, rather than hammering the server and getting 429 again.|Client>API: GET /search?q=pen :: A new minute, a fresh allowance.|API>>Client: 200 OK :: Served. A client that ignored Retry-After would have wasted 30 s of requests and maybe been blocked.
```

| Status | Retry? |
| --- | --- |
| 400, 401, 403, 404, 409, 422 | No, not unchanged: fix the request, the credentials or the data first |
| 408, 429 | Yes, after a pause (`Retry-After` if given) |
| 500 | Maybe, a few times with backoff, if the request is idempotent |
| 502, 503, 504 | Yes, with backoff, if idempotent; honour `Retry-After` on 503 |

> trap Retrying a POST after a 504 is dangerous: a gateway timeout means the gateway stopped waiting, not that the server stopped working. The order may well have been created. Only retry non-idempotent requests with an [idempotency key](#a10).

### A payment `POST` returns `504 Gateway Timeout`. What should the client do?
level: hard
options: Retry at once, since 5xx means the server failed | Show "payment failed" and stop | Treat 504 as success | Retry only with the same idempotency key, or first check whether the payment exists, because the server may have completed it
answer: d
1. A 504 means the gateway gave up waiting. The app server behind it may still have finished the charge.
2. A blind retry could charge twice; telling the user "failed" could be false.
3. With an idempotency key the retry returns the first result if it happened; without one, the client should look the payment up before trying again.

## Interview questions

### What is the difference between 401 and 403? *
level: easy
- **401 Unauthorized** means **not authenticated**: the server does not know who you are. No credentials, an expired token, a bad signature. Logging in or refreshing the token would help. The response must carry a `WWW-Authenticate` header saying how to authenticate (for example `Bearer`).
- **403 Forbidden** means **authenticated but not authorised**: the server knows exactly who you are and you still may not do this. New credentials for the same user will not help.

Example: `GET /admin/users` with no token gives 401; the same call with a valid token for a non-admin gives 403.

Worth adding: the name "Unauthorized" is a historical mistake, it means unauthenticated. And to avoid revealing that a resource exists, some APIs return **404** instead of 403 for things the user may not see, as GitHub does for private repositories.

### How do you design error responses for an API? *
level: medium
I would aim for errors that are **consistent, actionable and safe**:

1. **Correct status code** first: 4xx for the caller's mistakes, 5xx for ours, the most specific code that fits (400, 401, 403, 404, 409, 422, 429...). Never 200 with an error inside.
2. **One body shape everywhere**, ideally RFC 9457 Problem Details (`application/problem+json`): `type` (stable URI clients switch on), `title`, `status`, `detail`, `instance`.
3. **Machine-readable codes**, so clients never parse English text.
4. **Field-level errors** for validation: an `errors` array of `{field, message}`.
5. **A request id** in the body and in a response header, linked to the server logs.
6. **No internals**: no stack traces, SQL, hostnames or framework messages in production. Log them server-side.
7. **Retry hints**: `Retry-After` on 429 and 503.
8. **Docs** for each error `type`, with how to fix it.

In code, that means one central error handler (middleware) that maps exceptions to problems, so individual endpoints cannot drift.

### When do you use 400 and when 422?
level: medium
- **400 Bad Request**: the request cannot be understood. Malformed JSON, a body that does not match the schema's types, a missing required header, an invalid query parameter format.
- **422 Unprocessable Content**: the request is well-formed and understood, but its content fails **semantic** validation. An invalid email, a date range that ends before it starts, a quantity over the limit.

Some teams use 400 for every input error, and that is acceptable; Stripe, for example, uses 400 for most parameter errors. What matters more is consistency and a body that names the field and the rule. Also keep 422 apart from **409 Conflict**, which is for requests that are valid in themselves but clash with stored state, such as a duplicate username or an order that is already shipped.

### What is the difference between 502, 503 and 504?
level: medium
All three usually come from a **proxy or gateway** (load balancer, API gateway, CDN) rather than your code.

| Code | Meaning | Typical cause |
| --- | --- | --- |
| **502 Bad Gateway** | The gateway got an invalid response, or none it could use, from upstream | App crashed, refused connection, closed mid-response, protocol mismatch |
| **503 Service Unavailable** | The service is temporarily unable to handle requests | Overloaded, no healthy instances, maintenance mode, circuit breaker open |
| **504 Gateway Timeout** | Upstream accepted but did not answer in time | Slow database query, deadlock, upstream timeout longer than the gateway's |

How to debug: 502 points to crashes and connection errors, so check the app's logs and restarts. 503 points to capacity or health checks, so check instance count and health endpoints. 504 points to latency, so check slow queries and align timeouts (each hop's timeout should be shorter than the one in front of it). And 503 should carry `Retry-After`.

### When would you return 409 Conflict?
level: medium
409 means the request is valid on its own but **conflicts with the current state** of the resource. Common cases:

- **Uniqueness**: creating a user with an email or username that is taken.
- **State machine violations**: cancelling an order that has already shipped, paying an invoice that is already paid.
- **Edit conflicts** without conditional headers: two users editing the same document.
- **Idempotency key in flight**: a second request with a key whose first request is still running.

Two neighbours to keep apart: **422** for values that are invalid by themselves (a malformed email), and **412 Precondition Failed** when the client sent `If-Match: "v3"` and the resource is no longer at v3. A good 409 body says what the conflict is and how to resolve it, for example by including the current state or a link to the existing resource.

### What are 301, 302, 307 and 308, and which would you use for an API?
level: hard
| | Permanent | Temporary |
| --- | --- | --- |
| May change POST to GET | **301** Moved Permanently | **302** Found |
| Must keep method and body | **308** Permanent Redirect | **307** Temporary Redirect |

Historically, browsers followed 301 and 302 with a GET even when the original request was a POST, dropping the body. The standard was changed to allow that behaviour, and 307 and 308 were added to forbid it. (303 See Other explicitly tells the client to GET another URL, used after a form POST.)

For APIs:

- Moving an endpoint permanently: **308**, so POST, PUT and PATCH keep working; clients should update their URLs.
- Temporary detours (maintenance, region failover): **307**.
- Forcing HTTPS: many APIs simply refuse plain HTTP instead of redirecting, because the first request already sent the token in the clear.

Also note: many HTTP clients do not follow redirects for non-GET requests, or strip the `Authorization` header when redirecting to another host. Redirects are a migration tool, not a permanent design.

### How do you avoid leaking sensitive information in errors?
level: medium
- **Catch everything** in a central error handler, and map unknown exceptions to a generic 500 body: "Something went wrong", plus a request id.
- **Log the details server-side**: stack trace, SQL, input (minus secrets), user id, request id.
- **Run in production mode**: frameworks like Express, Django and Rails show stack traces and source in development mode.
- **Translate known errors**: a unique-constraint violation becomes a 409 with a friendly message, not the database's text.
- **Do not reveal existence**: same response for "no such user" and "wrong password" on login, and consider 404 instead of 403 for resources a caller must not know about.
- **Strip identifying headers**: `X-Powered-By`, detailed `Server` versions.
- **Test it**: send broken JSON, huge inputs and invalid IDs in a security test and read the responses.

The principle: errors are for the **caller** to fix their request, logs are for **you** to fix the server. Never mix the two audiences.

### A client gets 429. How should both sides behave?
level: hard
**Server:**

- Return `429 Too Many Requests` as soon as the limit is hit, before doing expensive work.
- Include `Retry-After` (seconds or an HTTP date), and ideally rate limit headers on every response so clients can slow down before hitting the wall: the IETF `RateLimit-Policy` and `RateLimit` fields, or the common `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
- Use a Problem Details body explaining the limit and linking to the docs.
- Limit per API key or user, not just per IP, and use a shared store (Redis) so all servers see the same counts.

**Client:**

- Stop sending, wait `Retry-After`, then retry.
- Without a hint, back off exponentially with jitter (1 s, 2 s, 4 s plus randomness) and cap the attempts.
- Read the remaining-quota headers and slow down early; queue or batch work instead of firing in parallel.
- Retrying is safe here for any method, because a 429 means the request was **not** processed.
