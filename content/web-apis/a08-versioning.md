title: Versioning and Changing an API Safely

Once other people's code calls your API, every change is a risk: their apps were written against the old shape and may never be updated. Versioning, tolerant clients and slow, announced migrations let an API keep improving without breaking the people who depend on it.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Contract | Everything a client can rely on: URLs, fields, types, status codes, behaviour |
| Breaking change | A change that makes a working client fail or misbehave |
| Additive change | Adding something new (a field, an endpoint) without changing what exists |
| URL versioning | `/v1/orders`, `/v2/orders` |
| Header versioning | `Api-Version: 2` or `X-GitHub-Api-Version: 2022-11-28` |
| Media-type versioning | `Accept: application/vnd.example.v2+json` |
| Date-based versioning | Versions named by release date; each account pinned to one (Stripe) |
| Tolerant reader | A client that ignores fields it does not know and handles unknown values |
| Robustness principle | "Be conservative in what you send, liberal in what you accept" |
| Expand and contract | Add the new, move everyone over, then remove the old |
| `Deprecation` header | Says this endpoint is deprecated, and since when (RFC 9745) |
| `Sunset` header | Says the date it will stop working (RFC 8594) |
| `410 Gone` | The endpoint existed but has been removed for good |
| Feature flag | A switch that turns new behaviour on for some clients without a new deploy |

> remember Words first: a **client** is any program that calls your API: your own web app, a mobile app on someone's phone, or a partner's script. To **deprecate** something is to announce "do not use this any more, it will go away", while it still works. To **sunset** it is to actually switch it off. **Backward compatible** means old clients still work after the change.

## What breaks a client

A change is **breaking** if a client that worked yesterday fails today without changing a line of its code. The safe rule: you may **add**, you may not **take away or change**.

| Change | Breaking? | Why |
| --- | --- | --- |
| Add a new endpoint | No | Nobody calls it yet |
| Add a field to a response | No, by convention | Clients should ignore unknown fields (strict ones break) |
| Add an optional request field | No | Old requests leave it out and get the default |
| Add a new enum value | Risky | Clients with a fixed list of values may crash |
| Remove or rename a field | **Yes** | Clients reading it get nothing |
| Change a field's type (`id` number to string) | **Yes** | Parsing fails or maths breaks |
| Make an optional request field required | **Yes** | Old requests are now rejected |
| Tighten validation (max length 100 to 50) | **Yes** | Requests that passed now fail |
| Change a status code (`200` to `201`) | **Yes**, for strict clients | Code that checks `=== 200` fails |
| Change the meaning of a field (cents to euros) | **Yes**, and silent | Nothing crashes; the numbers are just wrong |
| Change default sort or page size | Often | Clients relied on it without saying so |

Try it: pick a change and see which kinds of client it breaks.

```sim a08-change
change=rename a field
ship=in place
```

> trap Hyrum's law: being in the docs does not make a change safe. With enough users, someone depends on every behaviour you have, documented or not: the order of fields, the exact error text, how fast a call returns. Treat anything observable as part of the contract.

### Which of these changes is breaking?
level: easy
options: Adding a new `GET /invoices/{id}/pdf` endpoint | Adding an optional `note` field to `POST /orders` | Renaming `customer_name` to `customerName` in responses | Adding a `currency` field to the order response
answer: c
1. New endpoints and optional inputs are additive: old clients never use them.
2. A new response field is additive too, for clients that ignore unknown fields.
3. A rename removes `customer_name`, so every client reading it gets nothing. Even a change of letter case is a rename.

### The `quantity` field of `POST /orders` was optional (default 1). You make it required. What happens to old clients?
level: easy
options: Every request that leaves it out now fails validation | Nothing, since most of them send it | They get the old default automatically | Only new clients are affected
answer: a
1. Old clients were allowed to leave `quantity` out, so some of them do.
2. After the change, those requests fail with `400` or `422`.
3. Tightening what a request must contain is breaking. Loosening it (required to optional) is safe.

### You add `"refunded"` to the order `status` values. Which client breaks?
level: medium
options: One that shows any status it does not know as "other" | One that only checks `status === "paid"` | One that never reads `status` | One with a `switch` over the known statuses and no default branch, which throws
answer: d
1. A tolerant client maps unknown values to a fallback, so it keeps working.
2. A client that never reads `status`, or only tests one value, is unaffected.
3. An exhaustive `switch` that throws on anything unexpected (common in generated code and strict languages) fails on the new value.
why: Document that enums may grow, and write clients that expect it.

## Tolerant readers

Half of safe change is on the client side. The **robustness principle** (Postel's law) says: be conservative in what you send, liberal in what you accept. For API clients that becomes the **tolerant reader** pattern:

- Read only the fields you need, and **ignore unknown fields**.
- Treat **unknown enum values** as a known fallback ("other", "unknown"), never as a crash.
- Do not depend on **field order**, exact error message text, or undocumented headers.
- Accept extra items in lists and extra keys in objects.

```ts a tolerant client in TypeScript with Zod
import { z } from "zod";

const Order = z.object({            // z.object drops unknown keys instead of failing
  id: z.string(),
  total: z.number(),
  status: z.enum(["pending", "paid", "shipped"]).catch("pending"),   // any new value falls back
});

const order = Order.parse(await res.json());
```

The server's side of the bargain: be **conservative in what you send** (never change existing fields) and be **strict about what you accept** in new fields from day one, because loosening later is safe while tightening is not.

> trap Lenient servers backfire: if a server quietly accepts bad input for years, clients come to depend on it, and fixing it becomes a breaking change. RFC 9413 discusses this. Accept unknown **fields** gracefully in clients; validate **requests** strictly on servers.

### A generated iOS client crashes when the API adds a `loyalty_points` field to the user response. Which fix belongs on the client?
level: medium
options: Ask the API team never to add fields | Pin the app to an old server | Configure the decoder to ignore unknown keys, so new fields are skipped | Wrap the whole app in a try/catch
answer: c
1. Adding a field is the standard non-breaking change; APIs will keep doing it.
2. The client fails because its decoder treats any unknown key as an error.
3. Ignoring unknown keys (the tolerant reader pattern) makes it survive every future additive change.

## Where the version goes

When a breaking change cannot be avoided, the client needs a way to say which contract it was written for. There are four common places to put that:

| Where | Example | Good | Bad |
| --- | --- | --- | --- |
| URL path | `GET /v2/orders` | Obvious, easy to test in a browser, works with every cache and log | Versions the whole API at once; URLs of a resource change |
| Header | `Api-Version: 2` | Clean URLs; can version finely | Hidden; caches need `Vary`; easy to forget |
| Media type | `Accept: application/vnd.example.v2+json` | "Proper" HTTP content negotiation | Awkward to use and test; little tool support |
| Query parameter | `GET /orders?api-version=2024-10-21` | Visible, easy (Azure does this) | Mixes with filters; easy to drop |

Most public APIs use the URL (`/v1/`) for big, rare jumps. Some add a header or date for smaller, frequent ones (GitHub sends `X-GitHub-Api-Version: 2022-11-28`).

```js URL versions with Express routers
import express from "express";
const app = express();

const v1 = express.Router();
v1.get("/users/:id", async (req, res) => {
  const u = await getUser(req.params.id);
  res.json({ id: u.id, name: u.fullName });            // the old shape, kept for old clients
});

const v2 = express.Router();
v2.get("/users/:id", async (req, res) => {
  const u = await getUser(req.params.id);
  res.json({ id: u.id, full_name: u.fullName, locale: u.locale });
});

app.use("/v1", v1);
app.use("/v2", v2);
```

Both versions call the **same** service code; only the outer shape differs. Never copy the whole codebase per version.

> tip Bump only for breaks: version numbers are for **breaking** changes only. Additive changes go into the current version without a bump. If you are on `/v7` after two years, too many changes are breaking.

### An API uses the header `Api-Version` to choose the response shape. A CDN caches `GET /users/7`, and some v1 clients start receiving v2 bodies. What is missing?
level: hard
options: The CDN should be removed | `Vary: Api-Version` on the response, so caches keep one copy per version | A longer `max-age` | `Content-Type: application/json`
answer: b
1. A cache stores responses by URL unless told otherwise. The URL is the same for both versions.
2. So the first version cached is served to everyone.
3. `Vary: Api-Version` tells caches that the header is part of the key. URL versioning avoids the problem entirely, which is one reason it is popular.

### Which versioning style lets a developer try a version by pasting a URL into a browser?
level: easy
options: URL path versioning (`/v2/orders`) | Header versioning (`Api-Version: 2`) | Media-type versioning in `Accept` | None of them
answer: a
1. A browser address bar can only set the URL; it cannot add custom headers or a custom `Accept`.
2. With the version in the path, `/v2/orders` is everything needed.

## Date-based versions, the Stripe way

Stripe ships many small breaking changes without asking anyone to rewrite their code. Its scheme:

1. Each breaking change is released under a **dated version**, like `2024-06-20`.
2. Each account has a **default version**, set when it started and moved forward only when the account chooses to upgrade.
3. A request can override it with a header: `Stripe-Version: 2024-06-20`.
4. Inside, the code only knows the **newest** shape. A chain of small **version changes** transforms each response backwards, step by step, to the shape the caller's version expects.

```js transforming a response back to an older version
// each breaking change, with how to undo it for older callers
const CHANGES = [
  { date: "2025-09-01", down: (u) => ({ ...u, name: u.full_name, full_name: undefined }) },
  { date: "2026-02-15", down: (u) => ({ ...u, status: u.status === "suspended" ? "inactive" : u.status }) },
];

function forVersion(user, version) {
  // walk from the newest change down; undo every change the caller's version is older than
  for (const c of [...CHANGES].reverse()) if (version < c.date) user = c.down(user);
  return user;
}

forVersion({ full_name: "Ana Rao", status: "suspended" }, "2025-01-01");
// { name: "Ana Rao", status: "inactive" }   (undefined fields drop out of JSON)
```

Why it works well: clients upgrade when **they** choose, one small change at a time, with a changelog per date. The cost is on the API team: every old version's transforms must be kept and tested.

### An account is pinned to version `2025-03-01`. A new version `2026-01-10` renames `name` to `full_name`. The account sends no version header. What does it receive?
level: medium
options: `full_name`, because the server always sends the newest shape | Both fields | An error until it upgrades | `name`, because its responses are transformed back to its pinned version
answer: d
1. Without a header, the account's pinned version applies: `2025-03-01`.
2. That date is older than the rename, so the rename's backwards transform runs and turns `full_name` back into `name`.
3. The account sees the new shape only when it upgrades its version or sends a newer `Stripe-Version`-style header.

## Expand and contract

Most breaking changes can be done **without** a new version, by splitting them into safe steps. To rename `name` to `full_name`:

1. **Expand**: add `full_name` next to `name`. Responses carry both; requests accept either.
2. **Migrate**: update every client you control to read and write `full_name`; tell everyone else.
3. **Watch**: measure (in logs or metrics) who still sends or reads `name`.
4. **Contract**: when usage reaches zero (or the announced date passes), stop sending `name` and remove it.

```json during the expand step
{ "id": "usr_7", "name": "Ana Rao", "full_name": "Ana Rao" }
```

The same pattern (also called **parallel change**) moves database columns, renames endpoints and changes types: add the new one alongside, move traffic, remove the old. Put the steps in order:

```sim arrange
items=Add full_name next to name and fill both|Copy name into full_name for every old row|Ship clients that read and write full_name|Watch logs until nobody uses name|Stop sending name, then drop the column
lines=yes
```

> tip Why it is safe: each step is backward compatible on its own, so you can deploy, pause and roll back between any two of them. That is what makes expand and contract safe.

### You are moving `price` (a float in euros) to `price_cents` (an integer) with expand and contract. Which step must come last?
level: easy
options: Adding `price_cents` to responses | Filling `price_cents` for existing products | Removing `price` from responses | Updating your own web app to read `price_cents`
answer: c
1. Adding the new field and filling it are the expand steps; nothing breaks.
2. Moving clients over is the migrate step.
3. Removing the old field is the contract step, and it can only happen once nobody reads `price` any more.

## Deprecation and sunset

Removing something that people use needs warning, time and data. The usual life of an endpoint at the end:

```sim flow
title=an old endpoint on its way out
parties=Old client|API|API team
steps=Old client>API: GET /v1/orders :: The client still uses the old version.|API>>Old client: 200 + Deprecation, Sunset :: The answer still works, but headers announce it is deprecated and when it will stop.|Old client: SDK logs a warning :: Good SDKs surface these headers so developers notice.|API>API team: v1 calls per API key :: The API counts who still calls it.|API team>Old client: email the top callers :: Real people are told, with a migration guide.|Old client>API: GET /v1/orders, after sunset :: Someone never migrated.|API>>Old client: 410 Gone + docs link :: Removed for good. A clear error is better than a timeout.
```

```http a deprecated response
HTTP/1.1 200 OK
Content-Type: application/json
Deprecation: @1767225600
Sunset: Wed, 30 Jun 2027 23:59:59 GMT
Link: <https://developer.example.com/migrate-to-v2>; rel="deprecation"; type="text/html"
```

- **`Deprecation`** (RFC 9745) says it is deprecated, with the date it happened as a Unix time after `@` (here 1 January 2026).
- **`Sunset`** (RFC 8594) gives the HTTP date when it will stop working.
- **`Link` with `rel="deprecation"`** points to the migration guide.

A good deprecation also has: an announcement in the changelog and by email, a long enough window (months for public APIs, often a year or more), usage tracking per API key, and optionally **brownouts**, short planned outages of the old endpoint before the sunset, so forgotten integrations fail loudly while there is still time.

### Which header tells clients the date an endpoint will stop working?
level: easy
options: `Sunset` | `Deprecation` | `Retry-After` | `Expires`
answer: a
1. `Deprecation` says the endpoint is deprecated (and since when), but not when it ends.
2. `Sunset` carries the date after which it is expected to stop responding.
3. `Retry-After` is for rate limits and outages; `Expires` is a caching header.

### After the sunset date, what should a removed endpoint return?
level: easy
options: `200 OK` with an empty body | `404 Not Found` with no explanation | `410 Gone`, with a body linking to the migration guide | `500 Internal Server Error`
answer: c
1. An empty `200` hides the problem: the client thinks it worked.
2. `404` suggests a typo rather than a removal.
3. `410 Gone` says the resource existed and was removed on purpose; a link in the body tells the developer where to go.

## Old clients and feature flags

Web apps update the moment you deploy. **Mobile apps do not**: people keep old versions for months or years, and some phones never update. So:

- **Assume every app version you ever shipped is still calling you.** Log the app version on every request (a `User-Agent` like `ShopApp/4.12.0 (iOS 18.2)`).
- **Keep old API versions alive** until the share of old app versions is tiny.
- Build a **minimum version check** into the app from its first release: a small config endpoint that says "versions below 4.0 must update", so you have a last-resort way out.
- Ship server changes **before** the app that needs them, and make the app handle both old and new server answers during rollout.

**Feature flags** solve a related problem: they separate **deploying** code from **turning it on**. The new behaviour ships switched off, then is turned on for internal users, then for a few accounts, then for everyone, and can be switched off in seconds if it misbehaves. For APIs this is also how you let clients **opt in** early to a new shape (by a header or account setting) before it becomes the default.

```js a flag decides the behaviour, per account
app.get("/v1/orders/:id", async (req, res) => {
  const order = await getOrder(req.params.id);
  if (await flags.isOn("order-tax-breakdown", { account: req.account.id })) {
    order.tax_lines = await getTaxLines(order.id);   // additive: old clients ignore it
  }
  res.json(order);
});
```

### Your web app moved to the new `/v2` API. Why not delete `/v1` the same day?
level: medium
options: `/v1` is still needed by the database | Browsers cache `/v1` forever | Old mobile app versions and partner integrations still call `/v1`, and you cannot update them yourself | Deleting routes needs a server restart
answer: c
1. You control the web app, so it updated instantly.
2. Installed mobile apps update only when their users do, and partners update on their own schedules.
3. Deleting `/v1` would break all of them at once. Measure usage, announce a sunset date, then remove it.

## Interview questions

### What is a breaking change? Give examples, and say what is safe to change. *
level: easy
A breaking change makes a client that worked before fail or misbehave, with no change on its side.

| Safe (additive) | Breaking |
| --- | --- |
| New endpoint | Remove or rename an endpoint or field |
| New optional request field | Make a request field required |
| New response field | Change a field's type or format |
| New optional query parameter | Tighten validation |
| | Change status codes, error shapes or the meaning of a value |

Grey areas worth mentioning: **new enum values** (break clients with exhaustive switches), **new response fields** (break strict decoders), and **behaviour** like default sort order or timing, which clients depend on even if undocumented (Hyrum's law). The rule: add freely, never change or remove without a migration path, and tell clients to be tolerant readers.

### How would you version a REST API? Compare the options. *
level: medium
First, avoid needing versions: make additive changes, and use expand and contract for most breaking ones. When a true break is unavoidable:

| Approach | Example | For | Against |
| --- | --- | --- | --- |
| URL path | `/v2/orders` | Visible, cache-friendly, easy to route and test | Coarse; whole API jumps at once |
| Header | `Api-Version: 2` | Clean URLs, fine-grained | Invisible; needs `Vary`; harder to test |
| Media type | `Accept: application/vnd.x.v2+json` | Pure HTTP | Awkward; poor tooling |
| Date-based + pinning | `Stripe-Version: 2024-06-20` | Small, frequent, opt-in breaks | Must maintain transforms for every old version |

My default: `/v1` in the URL for big generations, additive changes inside it, and a date header if the API changes often. Whatever the choice, versions share one codebase with thin adapters, and every old version has a published sunset policy.

### How do you rename a field without breaking clients? *
level: medium
With **expand and contract** (parallel change):

1. **Expand**: add the new field next to the old one. Responses include both; requests accept either (if both are sent, define which wins). In the database, add the new column and write to both.
2. **Backfill** old rows so the new field is always filled.
3. **Migrate** clients: your own first, then announce to others with a deprecation notice on the old field.
4. **Measure** usage of the old field (log which API keys send or read it).
5. **Contract**: after usage reaches zero or the sunset date passes, stop returning the old field, then drop the old column.

Each step is backward compatible on its own, so each can be deployed and rolled back separately. For a public API with many unknown clients, the contract step may only happen in the next major version.

### How does Stripe version its API?
level: hard
Stripe uses **date-named versions** with **per-account pinning**:

- Every breaking change gets a release date, such as `2024-06-20`.
- Each account has a default API version; it does not move until the account upgrades in the dashboard. A request can override it with the `Stripe-Version` header (useful for testing an upgrade).
- Non-breaking changes ship to everyone without a new version.
- Internally the code works with the **latest** shape only. Each breaking change is written as a small module that can transform a response back to the previous shape. For an old version, the response passes through every newer module in reverse order.
- Webhook events are also rendered in the account's version.

Why it is good: clients never break unless they choose to upgrade, upgrades are small and documented one change at a time, and the core code is not littered with `if version` checks. The cost: transforms for years of versions must be kept, tested and fast.

### What is the robustness principle, and what are its limits?
level: medium
"Be conservative in what you send, be liberal in what you accept" (Postel). For APIs:

- **Clients** should be tolerant readers: ignore unknown fields, map unknown enum values to a fallback, not rely on order or exact messages. This lets servers add things freely.
- **Servers** should send exactly what they document and never change it.

The limit is on the accepting side of **servers**. If a server quietly accepts malformed or ambiguous input, clients start to depend on that leniency, and every client handles the oddities differently. Fixing it later is a breaking change, and lenient parsing has caused security bugs (two systems reading the same message differently, as in request smuggling). RFC 9413 argues for strictness at the start instead. So: strict validation of requests on the server, tolerance of additions in clients.

### How would you retire an old API version?
level: medium
1. **Announce**: changelog, email to every account that used it recently, a migration guide, and a sunset date far enough out (often 6 to 12 months or more for public APIs).
2. **Mark responses**: `Deprecation` and `Sunset` headers, and a `Link` with `rel="deprecation"` to the guide; SDKs log warnings.
3. **Measure**: count calls per API key and per app version; contact the top remaining users directly.
4. **Brownouts**: short, scheduled periods where the old version returns errors, so forgotten integrations surface early.
5. **Sunset**: return `410 Gone` with a body pointing to the guide (or redirect where it is safe), keep monitoring, and keep the ability to re-enable briefly for an important customer.

### How do you deal with mobile app versions you cannot force to update?
level: medium
- **Assume all shipped versions are live.** Send the app version in a header or `User-Agent` and track the share of each.
- **Only additive changes** on endpoints the app uses; breaking ones go to a new version or behind expand and contract, and old versions stay until their share is negligible.
- **Deploy the server first**, then release the app that uses the new feature; the app must work with the old server during rollout too.
- **Plan an escape hatch in version 1**: a config endpoint the app calls at start that can say "please update" (soft) or "this version is no longer supported" (hard), with a minimum version number.
- **Feature flags and remote config** let you switch features off for a buggy app version without shipping a new one.
- Make the app a tolerant reader, so server additions never crash it.

### What is the difference between versioning and feature flags, and when would you use each?
level: hard
- A **version** is a promise about a **contract**: a client says which shape it was built for, and it keeps getting that shape. Use it for breaking changes that clients must adopt deliberately.
- A **feature flag** is a **runtime switch** the API owner controls: new behaviour is deployed switched off and turned on gradually (internal users, 1% of accounts, everyone), and can be turned off instantly.

They work together:

- Ship an additive change behind a flag to limit risk while rolling it out.
- Let clients **opt in** early to a coming breaking change with a flag (per account or request header); later, the next version makes it the default.
- Use flags for operations, like turning off an expensive `expand` during an incident.

Flags must be cleaned up after rollout; old flags become hidden versions that nobody documents or tests.
