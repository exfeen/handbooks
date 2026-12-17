title: Caching and Conditional Requests for APIs

An API can tell clients how long a response stays good, and give each version of a resource a tag. With that tag a client can ask "has it changed?" and get a tiny answer, and two people saving the same record can be stopped from silently overwriting each other.

## Cheat sheet

| Term | What it means |
| --- | --- |
| `Cache-Control` | Response header with the caching rules: `max-age`, `no-cache`, `no-store`, `private`, `public` |
| `max-age=60` | The response may be used for 60 s without asking the server |
| `no-cache` | May be stored, but must be checked with the server before every use |
| `no-store` | Must not be stored anywhere |
| `private` / `public` | Only the user's own browser may store it / shared caches (CDNs, proxies) may too |
| `s-maxage` | A `max-age` for shared caches only |
| ETag | A tag for one version of a resource: `ETag: "v7"` |
| Strong / weak ETag | `"v7"` means byte-for-byte the same; `W/"v7"` means equivalent in meaning |
| `Last-Modified` | The time the resource last changed (to the second) |
| `If-None-Match` | "Send it only if your ETag is not this one"; answer `304` if unchanged |
| `304 Not Modified` | "Your copy is still good", with no body |
| `If-Match` | "Do this only if the ETag is still this one"; answer `412` if it changed |
| `412 Precondition Failed` | The resource changed since you read it, so nothing was done |
| `428 Precondition Required` | This server insists on `If-Match` for updates |
| Lost update | A later save silently overwrites a change it never saw |
| Optimistic concurrency | Let anyone edit, but refuse a save based on an old version |
| `Vary` | Lists request headers that change the response, so caches keep one copy per value |

> remember Words first: a **cache** is a stored copy of a response, kept so it can be reused. A **private cache** belongs to one user (their browser or app). A **shared cache** serves many users (a CDN or proxy). **Fresh** means a stored copy is still allowed to be used without asking; **stale** means its time is up. To **revalidate** is to ask the server whether a stale copy is still correct. [Caching](#f11) covers the browser side; this chapter is about APIs.

## Cache-Control for API responses

Web pages and images are cached by default. API responses need more thought, because they often hold one user's private data and change often. The server states the rules on each response with `Cache-Control`:

| Response | Header | Why |
| --- | --- | --- |
| A public product list | `public, max-age=60, s-maxage=300` | Same for everyone; a CDN may keep it 5 min, browsers 1 min |
| The signed-in user's profile | `private, no-cache` | One user only; may be stored, but checked every time |
| A bank balance, a token response | `no-store` | Too sensitive to keep on disk anywhere |
| A file that never changes at its URL | `public, max-age=31536000, immutable` | Cache for a year, never revalidate |

```http a public list a CDN may keep
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=30
ETag: "products-8812"
```

- `max-age` is for every cache, `s-maxage` overrides it for **shared** caches.
- `stale-while-revalidate=30` lets a cache serve the old copy for up to 30 s more while it fetches a new one in the background, so nobody waits.

> trap no-cache is not no-store: `no-cache` does **not** mean "do not cache". It means "store it, but check with the server before every use". The header that forbids storing is `no-store`.

> trap Always send Cache-Control: a response with `Last-Modified` but no `Cache-Control` may be cached by browsers for a guessed time (heuristic caching). For APIs, never leave it to chance.

### A banking API returns the account balance. Which `Cache-Control` fits best?
level: easy
options: `no-store` | `public, max-age=3600` | `max-age=60` | `public, no-cache`
answer: a
1. A balance is private and sensitive, and it changes often.
2. `public` would let shared caches store it, and any `max-age` lets old values be shown.
3. `no-store` keeps it off every disk, so nothing sensitive is left behind on shared or lost devices.

### A response says `Cache-Control: no-cache`. What does the browser do with it?
level: medium
options: Never stores it | Stores it only in memory | Stores it for 0 seconds then deletes it | Stores it, and checks with the server (for example with `If-None-Match`) before every reuse
answer: d
1. `no-cache` allows storing; it only forbids using the copy without asking first.
2. Each reuse becomes a conditional request, often answered with a tiny `304`.
3. To forbid storing at all, the server sends `no-store`.
why: no-cache is "always revalidate", the right choice for private data that must be current.

## ETags and 304 Not Modified

An **ETag** is a short tag the server gives each version of a resource. It can be a version number, a hash of the body, or anything that changes when the resource changes. The client keeps it with its copy. Later, when the copy is stale, the client asks with **`If-None-Match`**: "send the resource only if its tag is no longer this one".

```sim flow
title=revalidating a stale copy with an ETag
parties=Client|API
steps=Client>API: GET /products/42 :: First request: nothing cached yet.|API>>Client: 200, ETag "v7", max-age=60 :: The full body (say 40 KB), its tag, and 60 s of freshness.|Client: reuses it for 60 s :: Within max-age the client sends no request at all.|Client>API: GET, If-None-Match: "v7" :: After 60 s the copy is stale. The client asks: has it changed since v7?|API: current ETag is still "v7" :: The server compares tags. It can often do this without building the whole body.|API>>Client: 304 Not Modified :: No body, just headers: a few hundred bytes. The copy is fresh again for 60 s.|Client>API: GET, If-None-Match: "v7" :: Later, after someone edited the product.|API>>Client: 200, ETag "v8" :: The tag differs, so the full new body comes back with its new tag.
```

Move the sliders: how often the client asks, how long a copy stays fresh, and whether the server sends an ETag at all.

```sim a09-revalidate
maxage=60
gap=30
```

**`Last-Modified`** and **`If-Modified-Since`** do the same job with a time instead of a tag. Times have a resolution of one second, so two changes in the same second look like one. Prefer ETags; send both if you like.

```js Express handles If-None-Match for you
app.get("/products/:id", async (req, res) => {
  const product = await getProduct(req.params.id);
  res.set("Cache-Control", "public, max-age=60");
  res.json(product);   // Express adds a (weak) ETag and answers 304 if If-None-Match matches
});
```

Express's default saves **bandwidth** but not **work**: it still loads and serialises the product before comparing. With a version column you can compare first and skip the work:

```js answering 304 before doing the expensive part
app.get("/reports/:id", async (req, res) => {
  const { version } = await db.one("SELECT version FROM reports WHERE id = $1", [req.params.id]);
  const etag = `"r${version}"`;
  res.set({ ETag: etag, "Cache-Control": "private, no-cache" });
  if (req.fresh) return res.status(304).end();       // req.fresh compares If-None-Match with the ETag above
  res.json(await buildReport(req.params.id));          // only built when the client's copy is old
});
```

### A client sends `If-None-Match: "v7"` and the resource's current ETag is `"v7"`. What is the reply?
level: easy
options: `200 OK` with the full body | `412 Precondition Failed` | `304 Not Modified` with no body | `204 No Content`
answer: c
1. `If-None-Match` means "only send it if the tag is not this one".
2. The tag matches, so the client's copy is current.
3. The server answers `304` with headers only, and the client keeps using its copy.

### A client fetches a 40 KB resource 10 times. The first time it gets the full body; the other 9 are revalidations answered with `304` (about 0.3 KB each). How many KB were sent?
level: medium
options: 400 KB | 42.7 KB | 40 KB | 2.7 KB
answer: b
check: 40 + 9 * 0.3
sim: a09-revalidate maxage=0 gap=30 etag=yes changes=never
1. The first response carries the whole 40 KB body.
2. Each of the 9 later requests gets a 304 of about 0.3 KB: 9 x 0.3 = 2.7 KB.
3. Total 40 + 2.7 = 42.7 KB, instead of 400 KB without ETags.

### Two edits to a resource happen in the same second. A client revalidates using only `If-Modified-Since`. What can go wrong?
level: medium
options: Nothing, times are exact | The browser refuses to cache it | The server returns `412` | The client may get `304` after the second edit and keep a copy that misses it, because both edits have the same `Last-Modified` second
answer: d
1. `Last-Modified` is an HTTP date with one-second resolution.
2. If the client fetched between the two edits, its copy says the same second as the newest version.
3. The server sees "not modified since" that second and answers `304`, so the client misses the second edit. An ETag changes on every edit and avoids this.

## Strong and weak ETags

There are two kinds:

- **Strong**: `ETag: "a1b2"`: the bytes are exactly the same.
- **Weak**: `ETag: W/"a1b2"`: the content means the same, but the bytes may differ (a different gzip level, reordered JSON keys, an updated "generated at" time).

They are compared differently:

| Header | Comparison | Weak ETags |
| --- | --- | --- |
| `If-None-Match` (reading) | Weak comparison: `W/"a1"` matches `"a1"` | Fine for revalidation |
| `If-Match` (writing) | Strong comparison | **Never match**, so the write fails with `412` |

So use weak ETags (Express's default) for caching, and **strong** ETags, built from a version number or a hash of the stored data, on resources clients will update with `If-Match`.

### An API sends `ETag: W/"5"`. A client then sends `PUT` with `If-Match: W/"5"` and the resource has not changed. What happens?
level: hard
options: `412 Precondition Failed`, because `If-Match` uses strong comparison and weak tags never match | `200 OK`, the tags are equal | `304 Not Modified` | `428 Precondition Required`
answer: a
1. `If-Match` must be sure the client is editing exactly the current bytes, so HTTP requires a strong comparison.
2. Under strong comparison, a weak tag matches nothing, even an identical one.
3. So the update is refused. The fix is to send strong ETags (`"5"`) on resources that are updated with `If-Match`.

## Lost updates and If-Match

Ana and Ben both open the same document. Ana changes the title and saves. Ben, still looking at the old copy, changes the budget and saves his whole copy with `PUT`. Ben's save writes the old title back, and Ana's change is gone. Nobody gets an error. This is the **lost update** problem.

The fix is **optimistic concurrency**: every save says which version it was based on, with `If-Match`, and the server refuses saves based on an old version with `412 Precondition Failed`. Play both ways:

```sim a09-edit
guard=no If-Match
```

```http a guarded save that lost the race
PUT /docs/7 HTTP/1.1
Content-Type: application/json
If-Match: "1"

{ "title": "Q3 plan", "budget": 120 }
```

```http
HTTP/1.1 412 Precondition Failed
Content-Type: application/problem+json

{ "title": "This document changed since you loaded it", "status": 412 }
```

On the server, the check and the write must happen as **one** step. A version column makes that one SQL statement:

```js routes/docs.js
app.put("/docs/:id", async (req, res) => {
  const ifMatch = req.get("If-Match");
  if (!ifMatch) return res.status(428).json({ title: "Send If-Match with the ETag you loaded" });
  const version = Number(ifMatch.replaceAll('"', ""));

  const { rows } = await db.query(
    `UPDATE docs SET title = $1, budget = $2, version = version + 1
     WHERE id = $3 AND version = $4
     RETURNING id, title, budget, version`,
    [req.body.title, req.body.budget, req.params.id, version],
  );
  if (rows.length === 0) return res.status(412).json({ title: "The document changed since you loaded it" });
  res.set("ETag", `"${rows[0].version}"`).json(rows[0]);
});
```

If no row matched, either the document does not exist (answer `404`) or its version moved on (answer `412`); a real handler checks which. What the client does after a `412`: reload, show the user what changed, and let them merge or re-apply their edit.

> tip Version in the body: when clients cannot easily send headers, the same idea works with a `"version": 7` field in the body, answered with `409 Conflict` on a mismatch. It is the same optimistic concurrency.

`If-None-Match: *` on a `PUT` gives the opposite guarantee: "create this only if it does **not** exist yet", so two clients cannot both create the same resource.

### Two support agents edit the same ticket. One changes the priority, the other the assignee, a few seconds apart. Afterwards the priority change is gone. Both saves used `PUT` with the full ticket. What prevents this?
level: medium
options: Making the API faster | Caching the ticket with `no-store` | Sending `If-Match` with the ETag each agent loaded, so the second save gets `412` and must reload | Returning `201` instead of `200`
answer: c
sim: a09-edit guard=If-Match
1. Each agent's `PUT` carried a full copy of the ticket as they loaded it.
2. The second save wrote back the old priority. That is a lost update.
3. With `If-Match`, the second save refers to an outdated version and is refused with `412`; the agent reloads and saves on top of the first change.

### An API wants to make every client use `If-Match` on updates. A client sends a `PUT` without it. Which status should it get?
level: medium
options: `400 Bad Request` | `409 Conflict` | `412 Precondition Failed` | `428 Precondition Required`
answer: d
1. `412` means a precondition was sent and failed; here none was sent.
2. `428 Precondition Required` (RFC 6585) exists exactly for "this request must be conditional".
3. The body should say which header to send.

### Two clients both try to create `PUT /usernames/ana` at the same moment, each sending `If-None-Match: *`. What happens?
level: hard
options: Both succeed and the second overwrites the first | Both get `304` | Both get `412` | The first creates it; the second gets `412`, because the resource now exists
answer: d
1. `If-None-Match: *` means "only if there is no current version at all".
2. The first request finds nothing and creates it (atomically, for example with a unique key).
3. The second finds a version now exists, so its condition fails: `412`.

## Caching authenticated responses, and Vary

Responses to requests that carry an `Authorization` header are personal. HTTP protects them by default: a **shared** cache must not store such a response unless the response explicitly allows it (`public`, `s-maxage` or `must-revalidate`). The user's own browser may still store it, so be explicit:

- Personal data: `Cache-Control: private, no-cache` (or `no-store` if sensitive).
- Same data for every signed-in user (a public catalogue behind a login): `public, s-maxage=60` is allowed, but only if the response really does not depend on who asked.

**`Vary`** tells caches which request headers change the response, so they keep a separate copy per value:

```http
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: public, max-age=300
Vary: Accept, Accept-Encoding, Accept-Language
```

- If the same URL can return JSON or CSV by `Accept`, send `Vary: Accept`.
- Compressed and uncompressed copies need `Vary: Accept-Encoding` (servers usually add it).
- `Vary: Authorization` or `Vary: Cookie` keeps a copy per user, which is safe but rarely gives cache hits. Most CDNs treat responses with `Vary: Cookie` as uncacheable.

> trap A cache key bug leaks data: if a CDN is told to cache `GET /me` and the response depends on the token, the next user gets the previous user's profile. Personal responses are `private`; anything a shared cache may store must be the same for everyone who can request it.

### A CDN caches `GET /reports/7`, which returns JSON or CSV depending on `Accept`. Some browsers get CSV when they asked for JSON. What is the fix?
level: medium
options: `Vary: Accept` on the response | `Cache-Control: immutable` | A longer `max-age` | `ETag: W/"7"`
answer: a
1. The cache keys responses by URL, and the URL is the same for both formats.
2. Whichever format was cached first is served to everyone.
3. `Vary: Accept` tells the cache to keep one copy per `Accept` value. Another fix is separate URLs, such as `/reports/7.csv`.

## Interview questions

### What is an ETag and how do conditional requests work? *
level: easy
An **ETag** is an identifier for one version of a resource, sent in a response header: `ETag: "v7"`. It might be a version number or a hash of the content.

Two conditional headers use it:

- **Reading, `If-None-Match`**: the client sends the ETag of its cached copy. If it is still current, the server answers `304 Not Modified` with no body; otherwise `200` with the new body and new ETag. This saves bandwidth and, if the server can compare cheaply, work.
- **Writing, `If-Match`**: the client sends the ETag it based its edit on. If the resource has changed since, the server refuses with `412 Precondition Failed`. This prevents lost updates.

`Last-Modified` with `If-Modified-Since` / `If-Unmodified-Since` does the same with timestamps, but only to the second. Mention strong vs weak ETags: weak (`W/"..."`) are fine for `If-None-Match` but never match `If-Match`.

### How do you prevent two users from overwriting each other's changes? *
level: medium
This is the **lost update** problem. Two approaches:

- **Optimistic concurrency** (most APIs): each resource has a version (exposed as an ETag or a `version` field). Updates send `If-Match: "<version>"`. The server updates **only if** the version still matches, atomically:

```sql
UPDATE docs SET body = $1, version = version + 1
WHERE id = $2 AND version = $3;     -- 0 rows updated: someone else saved first
```

  On a mismatch it returns `412` (or `409` if the version is in the body), and the client reloads, merges and retries. Require it with `428` if needed.
- **Pessimistic locking**: lock the record while one user edits (`SELECT ... FOR UPDATE` in a transaction, or a "checked out by Ana" flag). Safe, but locks can be held too long, and they do not suit stateless HTTP clients that may disappear.

Also useful: send only changed fields with `PATCH` (fewer collisions), or JSON Patch with `test`, and for collaborative editors, operational transforms or CRDTs.

### Explain `no-cache`, `no-store`, `private`, `public`, `max-age` and `s-maxage`. *
level: medium
| Directive | Meaning |
| --- | --- |
| `max-age=N` | Fresh for N seconds; may be used without asking |
| `s-maxage=N` | Same, but only for shared caches (overrides `max-age` there) |
| `no-cache` | May be stored, but must be revalidated before every use |
| `no-store` | Must not be stored at all |
| `private` | Only the end user's cache may store it |
| `public` | Shared caches may store it, even if the request had `Authorization` |
| `must-revalidate` | Once stale, never use it without revalidating |
| `stale-while-revalidate=N` | May serve stale for N s while refreshing in the background |

The classic trap: `no-cache` does not mean "do not cache"; `no-store` does. Typical API choices: public data `public, max-age=60, s-maxage=300`; personal data `private, no-cache`; secrets and tokens `no-store`.

### What is the difference between strong and weak ETags?
level: medium
- A **strong** ETag (`"abc"`) promises the representation is byte-for-byte identical.
- A **weak** ETag (`W/"abc"`) only promises it is equivalent in meaning; bytes may differ (compression, whitespace, a timestamp in a footer).

Comparison rules: `If-None-Match` uses **weak comparison** (both kinds match if the tags are equal), so weak ETags work for cache revalidation. `If-Match` and range requests use **strong comparison**, where a weak ETag never matches. So an API that uses `If-Match` for optimistic concurrency must send strong ETags, usually derived from a version number. Express generates weak ETags by default, which is fine for caching but not for this.

### Can responses to authenticated requests be cached?
level: hard
Yes, with care about **who** may see the cached copy.

- By default, a **shared** cache (CDN, proxy) must not store a response to a request with `Authorization` unless the response says `public`, `s-maxage` or `must-revalidate`. The user's **private** cache (browser, app) may store it.
- For personal data, send `private` (with `no-cache` if it must be current), so only the user's device keeps it. Use `no-store` for sensitive data so nothing stays on disk.
- If the response is the **same for every authorised user** (a catalogue, public reference data), you may mark it `public, s-maxage=...` and let a CDN serve it, with the CDN still checking authentication if access matters (for example signed URLs or edge auth).
- If it varies by user and a shared cache must hold it, the cache key must include the user (`Vary: Authorization`), which usually gives few hits.

The danger to name: a misconfigured cache key that serves one user's data to another. Many real data leaks were CDN rules caching `/api/me`-style responses.

### ETag or Last-Modified: which would you use?
level: easy
Prefer **ETags**, and optionally send both.

- `Last-Modified` is a date with **one-second resolution**: two changes within a second look the same, and clocks across servers may disagree.
- Some resources have no natural "modified" time (computed responses, lists).
- ETags can be any string: a version counter, a hash of the content, or a combination, and they work for both `If-None-Match` and `If-Match`.

`Last-Modified` is still useful as a human-readable hint and for clients and tools that only support dates. When both are sent, `If-None-Match` takes priority over `If-Modified-Since`.

### What does `Vary` do, and when do you need it?
level: medium
`Vary` lists the request headers that affect the response. Caches then store one copy per combination of those header values, instead of one per URL.

You need it whenever the same URL returns different content based on a header:

- `Vary: Accept-Encoding` for gzip, brotli and uncompressed copies;
- `Vary: Accept` if the URL returns JSON or CSV by negotiation;
- `Vary: Accept-Language` for localised responses;
- a custom version header (`Vary: Api-Version`) for header-based versioning.

Without it, a cache serves whichever variant it stored first to everyone. Too many `Vary` headers (or `Vary: Cookie`, `Vary: User-Agent`) split the cache into tiny pieces and kill the hit rate, so prefer putting variation in the URL where it is practical.

### Design caching for `GET /products/{id}` (public) and `GET /me/orders` (private).
level: hard
**`GET /products/{id}`**, same for everyone, changes a few times a day:

- `Cache-Control: public, max-age=60, s-maxage=600, stale-while-revalidate=60`
- A strong `ETag` from the product's version, so revalidation returns `304` cheaply.
- On product update, **purge** the CDN entry (most CDNs have a purge API or surrogate keys), so the long `s-maxage` does not show stale prices for long.
- `Vary: Accept-Encoding` (and `Accept-Language` if localised).

**`GET /me/orders`**, one user's data:

- `Cache-Control: private, no-cache` so only the user's device stores it and checks each time.
- An `ETag` built from the user's latest order version (for example `max(updated_at)` plus a count), so most refreshes are `304` with almost no database work.
- Never `public`, never cached on the CDN; make sure CDN rules exclude `/me/*` paths.

Then mention updates: `PUT`/`PATCH` on products and orders use `If-Match` with the same strong ETags, so the caching tags double as the concurrency check.
