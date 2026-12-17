title: HTTP Methods, Safety and Idempotency

The method at the start of every request says what the client wants done: read, create, replace, change or delete. Each method also makes promises, safe, idempotent, cacheable, and those promises decide what browsers, caches and retries are allowed to do.

## Cheat sheet

| Term | What it means |
| --- | --- |
| `GET` | Read a resource. Never changes anything |
| `POST` | Create a resource in a collection, or run an action. The catch-all |
| `PUT` | Replace the whole resource at this URL with the body (or create it there) |
| `PATCH` | Change part of a resource |
| `DELETE` | Remove the resource |
| `HEAD` | Same as GET, but only the status and headers, no body |
| `OPTIONS` | Ask which methods are allowed; used by browsers for CORS preflight |
| Safe | The request does not change server state. Safe: GET, HEAD, OPTIONS, TRACE |
| Idempotent | Sending it 1 time or 10 times leaves the server in the same state. Idempotent: the safe ones plus PUT and DELETE |
| Cacheable | A response may be stored and reused. GET and HEAD (POST only with explicit headers, rarely used) |
| Not idempotent | POST, and PATCH in general |
| Retry rule | Clients and proxies may retry idempotent requests automatically; never blindly retry POST |
| Idempotency key | A unique id the client sends so the server can recognise a repeated POST |
| `405 Method Not Allowed` | This URL does not support that method; the `Allow` header lists those it does |
| Method override | `X-HTTP-Method-Override: PATCH` on a POST, for clients that can only send GET and POST |

> remember Words first: **server state** is the data the server holds, such as the orders in its database. A **side effect** is any change a request causes: a row written, an email sent, a card charged. A **retry** is sending the same request again because the first got no answer. A **timeout** is giving up waiting for an answer after a set time. **CRUD** stands for Create, Read, Update, Delete, the four basic things you do to data.

## The methods and what they mean

HTTP defines a small set of methods (also called verbs). In a REST API the URL says **which** resource, and the method says **what to do** with it:

| Method | Meaning | Typical use | Body in request? | Usual success code |
| --- | --- | --- | --- | --- |
| `GET` | Give me this resource | `GET /orders/42` | No | `200 OK` |
| `POST` | Add this to the collection, or process this | `POST /orders` | Yes | `201 Created` + `Location` |
| `PUT` | Store this as the resource at this URL | `PUT /orders/42` | Yes (the whole resource) | `200 OK` or `204 No Content` (`201` if it created it) |
| `PATCH` | Apply these changes to the resource | `PATCH /orders/42` | Yes (only the changes) | `200 OK` or `204` |
| `DELETE` | Remove this resource | `DELETE /orders/42` | Usually no | `204 No Content` (or `200`, `202`) |
| `HEAD` | Like GET, headers only | Check a file's size or if it changed | No | `200 OK` |
| `OPTIONS` | What can I do here? | CORS preflight, discovery | No | `204` with `Allow` |

There are two more you will rarely use in APIs: `CONNECT` (opens a tunnel through a proxy, used for HTTPS through proxies) and `TRACE` (echoes the request back; usually disabled for security).

A full set of endpoints for one resource looks like this:

```js orders.js, an Express router
router.get("/orders", listOrders);            // read the collection
router.post("/orders", createOrder);          // create one: 201 + Location
router.get("/orders/:id", getOrder);          // read one
router.put("/orders/:id", replaceOrder);      // replace it whole
router.patch("/orders/:id", updateOrder);     // change some fields
router.delete("/orders/:id", deleteOrder);    // remove it: 204
```

```http creating an order
POST /orders HTTP/1.1
Content-Type: application/json

{"item": "pen", "qty": 1}
```

```http the server picks the id and says where the new order lives
HTTP/1.1 201 Created
Location: /orders/43
Content-Type: application/json

{"id": 43, "item": "pen", "qty": 1, "status": "new"}
```

If a client uses a method a URL does not support, the right answer is `405 Method Not Allowed` with an `Allow` header listing the methods it does support:

```http
HTTP/1.1 405 Method Not Allowed
Allow: GET, PUT, PATCH, DELETE
```

### A client wants to know whether a 2 GB file at `/exports/9.csv` has changed, without downloading it. Which method?
level: easy
options: `GET` | `OPTIONS` | `HEAD` | `PATCH`
answer: c
1. `HEAD` returns exactly the headers a GET would, such as `Content-Length`, `ETag` and `Last-Modified`, with no body.
2. The client compares the `ETag` or `Last-Modified` with what it saw before.
3. `GET` would send all 2 GB; `OPTIONS` lists allowed methods; `PATCH` changes things.

### `POST /orders` succeeded. Which response is most correct?
level: easy
options: `200 OK` with an empty body | `201 Created` with a `Location: /orders/43` header and the new order in the body | `204 No Content` | `202 Accepted` with no headers
answer: b
1. A POST that creates a resource should answer `201 Created`.
2. The `Location` header tells the client the URL of the new resource, since the server chose its id.
3. Returning the created representation saves the client an extra GET. `202` is only for work that is queued and not done yet.

## Safe, idempotent, cacheable

Three properties, defined in the HTTP standard (RFC 9110), decide what the rest of the world may do with a request:

- **Safe**: the client is not asking for any change. A crawler, a link preview or a browser's pre-fetch may send it freely.
- **Idempotent**: doing it twice has the same effect **on the server** as doing it once. It can be retried after a timeout without fear.
- **Cacheable**: a response may be stored and reused for later identical requests.

| Method | Safe | Idempotent | Cacheable |
| --- | --- | --- | --- |
| `GET` | Yes | Yes | Yes |
| `HEAD` | Yes | Yes | Yes |
| `OPTIONS` | Yes | Yes | No |
| `PUT` | No | Yes | No |
| `DELETE` | No | Yes | No |
| `POST` | No | No | Only with explicit freshness headers (almost never used) |
| `PATCH` | No | No (in general) | No |

Every safe method is idempotent (doing nothing twice is still nothing), but not the other way round: `DELETE` changes data, yet deleting twice leaves the same result as deleting once.

Send each request again and again, and watch what the server holds:

```sim a03-repeat
method=POST
times=1
```

> trap Idempotent is about state, not the response: the first `DELETE /orders/42` returns `204`, the second returns `404`. The responses differ, but the server's state (order 42 is gone) is the same, so DELETE is still idempotent.

> trap Safe is a promise you must keep: if `GET /users/7/delete` deletes a user, a search engine crawler, a browser pre-fetch or an email link scanner will happily delete your users. Never change data on GET.

### An admin page deletes users with links like `<a href="/users/7/delete">`, handled as a GET. Users start vanishing after a chat app shows link previews. Why?
level: medium
options: The chat app has hacked the server | The preview bot sent GET requests to the links, and GET is supposed to be safe, so it saw no reason not to | Link previews always send DELETE | The browser cached the delete
answer: b
1. Link preview bots, crawlers, browser pre-fetchers and email scanners fetch URLs with GET to show a preview.
2. They do so freely because GET is defined as safe: it should never change anything.
3. Here GET deletes, so every preview deleted a user. Deleting must use `DELETE` (or a POST from a form), and admin actions need authentication anyway.

### Which request is idempotent but not safe?
level: easy
options: `GET /orders/42` | `POST /orders` | `PUT /orders/42` with a full order | `HEAD /orders/42`
answer: c
sim: a03-repeat method=PUT times=3
1. `GET` and `HEAD` are safe (and therefore idempotent too).
2. `POST /orders` is neither: each call creates another order.
3. `PUT /orders/42` changes data (not safe), but putting the same order three times leaves the same state as once (idempotent).

### The first `DELETE /orders/42` returns `204` and the second returns `404`. Is DELETE idempotent?
level: medium
options: No, because the responses differ | Only if the server returns 204 both times | Yes, because after either call the server's state is the same: order 42 does not exist | No, DELETE is never idempotent
answer: c
sim: a03-repeat method=DELETE times=3
1. Idempotency is defined by the **effect on the server**, not by the response.
2. After the first call order 42 is gone. The second call changes nothing more.
3. So the state after one call and after two calls is identical: idempotent. Returning `404` (or `204` again) is both acceptable.

### A PATCH body says `{"addQty": 1}`. Is this request idempotent?
level: medium
options: No: each call adds another 1, so 3 calls differ from 1 | Yes, all PATCH requests are idempotent | Yes, because the body is the same each time | Only if the server returns 200
answer: a
sim: a03-repeat method=PATCH+1 times=3
1. Idempotent means repeating it does not change the outcome.
2. "Add 1" applied three times gives +3, but applied once gives +1.
3. So this PATCH is not idempotent. `{"qty": 3}` ("set to 3") would be. That is why HTTP does not promise PATCH is idempotent: it depends on what the patch says.

## PUT, PATCH or POST?

These three cause the most confusion. The difference is **who picks the URL** and **how much of the resource you send**.

| | `POST /orders` | `PUT /orders/42` | `PATCH /orders/42` |
| --- | --- | --- | --- |
| Who chooses the id | The server | The client (the URL is known) | Already exists |
| Body | The new thing's data | The **whole** new state | Only the **changes** |
| Missing fields in the body | Get defaults | Are removed or reset | Are left alone |
| Idempotent | No | Yes | Depends on the patch format |
| Creates if absent | Yes, always a new one | Yes, at that URL (if the API allows) | No, `404` |

Try changing one user's email both ways:

```sim a03-putpatch
method=PUT
body=email
```

There are two standard formats for PATCH bodies:

```http JSON Merge Patch (RFC 7396): send the fields to change; null removes a field
PATCH /users/7 HTTP/1.1
Content-Type: application/merge-patch+json

{"email": "asha@new.example", "city": null}
```

```http JSON Patch (RFC 6902): a list of operations, applied in order
PATCH /users/7 HTTP/1.1
Content-Type: application/json-patch+json

[
  { "op": "replace", "path": "/email", "value": "asha@new.example" },
  { "op": "remove", "path": "/city" },
  { "op": "add", "path": "/tags/-", "value": "beta" }
]
```

Merge Patch is simpler and covers most needs. JSON Patch can do things Merge Patch cannot, such as append to an array or test a value before changing it, and its `add` to an array end is not idempotent.

> tip Rule of thumb: use POST to a collection when the server makes the id, PATCH for edits from a form, and PUT when the client holds the complete resource (a settings document, a file upload to a known path, an upsert keyed by the client's own id).

### A mobile app sends `PUT /users/7` with only `{"email": "new@x.example"}`. A strict REST server would...
level: medium
options: Update only the email | Replace the user with just an email, losing the name and other fields, or reject the request as incomplete | Create a new user | Ignore the request
answer: b
sim: a03-putpatch method=PUT body=email
1. PUT means "this body is the complete new state of the resource".
2. A body with only an email means "the user is now just this email", so other fields are lost, unless the server validates and refuses with `400` or `422`.
3. To change one field, use `PATCH`.

### A client generates its own UUIDs for documents and wants "create or replace" in one call that is safe to retry. Which request fits?
level: hard
options: `POST /documents` with the id in the body | `PATCH /documents` | `GET /documents/{id}?create=true` | `PUT /documents/{id}`
answer: d
1. The client already knows the id, so it knows the final URL.
2. `PUT` to that URL creates the document if absent (`201`) and replaces it if present (`200` or `204`).
3. PUT is idempotent, so a retry after a timeout leaves the same result. A POST retry could create a duplicate; a GET must never create.

## Why idempotency matters: retries

Networks fail in the worst possible place: **after** the server did the work but **before** the client got the answer. The client sees only a timeout. Did it work? It cannot know. Step through it:

```sim flow
title=the response is lost, so the client retries
parties=App|API|Card network
steps=App>API: POST /payments ₹500 :: The user presses Pay once.|API>Card network: charge 500 :: The server does the work.|Card network>>API: approved :: The card is charged.|API>>App: 201 Created, lost :: The mobile network drops the response. The server thinks all is well.|App: timeout after 10 s :: The app saw nothing. Did it work? It cannot tell.|App>API: POST /payments ₹500 :: The app retries, as a well-meaning client does.|API>Card network: charge 500 :: POST is not idempotent: the server sees a brand new payment.|API>>App: 201 Created :: The user has now paid twice.
```

What is safe to retry follows straight from the table:

- **GET, HEAD, OPTIONS, PUT, DELETE**: retry freely. Many HTTP clients, proxies and browsers already do so automatically on connection errors.
- **POST and non-idempotent PATCH**: never retry blindly. Either check first ("did my order get created?") or make the POST idempotent with an **idempotency key**: a unique id the client sends with the request, which the server remembers, so a repeat returns the first result instead of acting again.

```http a retry-safe payment, the way Stripe does it
POST /v1/payments HTTP/1.1
Idempotency-Key: 5f1c9a2e-8d7b-4c1a-9e0f-2b6d3a7c8e41
Content-Type: application/json

{"amount": 50000, "currency": "inr"}
```

How to build that is its own chapter: [idempotency keys](#a10).

> tip Retry with care even when it is safe: wait a little longer each time (exponential backoff, for example 1 s, 2 s, 4 s) and add some randomness (jitter), so thousands of clients do not all retry at the same moment and knock the server over again.

### A request timed out and you do not know if it reached the server. Which one can your client retry without any extra protection?
level: easy
options: `POST /orders` | `POST /payments` | `PATCH /cart` with `{"addItem": "pen"}` | `DELETE /cart/items/3`
answer: d
1. A retry is safe only if a repeat cannot change the outcome.
2. Deleting item 3 twice leaves the cart the same as deleting it once.
3. The two POSTs could create a second order or a second payment, and the "add item" PATCH could add the pen twice.

## Bodies on GET, and method override

**Bodies on GET.** The standard says a body on a GET has no defined meaning, and servers, proxies and caches may ignore it, strip it or reject the request. Some tools still use one (Elasticsearch's search API is the famous case), but a public API should not. If a search is too complex for a query string:

- use `POST /orders/search` with a JSON body, and accept that it is not cacheable, or
- keep using GET with query parameters, if the URL stays under a few thousand characters, or
- watch the proposed `QUERY` method (an IETF draft): safe and idempotent, with a body.

> trap A GET body may vanish: it can work on your laptop and silently disappear behind a CDN or proxy in production. Do not design an API that depends on it.

**Method override.** HTML forms can only send GET and POST, and some old firewalls and proxies block PUT, PATCH and DELETE. The workaround is to send a POST and name the real method in a header or field:

```http
POST /orders/42 HTTP/1.1
X-HTTP-Method-Override: DELETE
```

```js server.js, Express with the method-override package
import methodOverride from "method-override";
app.use(methodOverride("X-HTTP-Method-Override"));   // only honoured on POST requests by default
```

> trap Only override POST: if a server lets a GET be turned into a DELETE, any link or image tag on another site can delete data (a cross-site request forgery). Allow overriding only on POST, and only to methods you expect.

### Your API's search filters no longer fit in a URL, and someone suggests sending them as a body on GET. What is the best reply?
level: medium
options: Fine, every server and proxy supports GET bodies | Use `PUT /search` | Use `POST /orders/search` with a JSON body, since a GET body may be dropped or rejected by proxies and caches | Use `DELETE` with a body instead
answer: c
1. HTTP gives no meaning to a GET body, and intermediaries may drop it, so it may work in tests and fail in production.
2. `POST /orders/search` is the common, reliable choice; it gives up HTTP caching.
3. `PUT` would mean "store a search at this URL", and `DELETE` would mean removing something, so both are wrong.

## Interview questions

### What is the difference between PUT and PATCH? *
level: easy
- **PUT** replaces the **whole** resource at the URL with the body. Fields you leave out are removed or reset. If the resource does not exist, PUT may create it at that URL. PUT is **idempotent**.
- **PATCH** applies a **partial** change. Fields you leave out stay as they were. PATCH is **not guaranteed idempotent**: it depends on the patch.

```text
PUT   /users/7   {"name": "Asha", "email": "new@x.example", "city": "Pune"}    the whole user
PATCH /users/7   {"email": "new@x.example"}                                    just the email
```

Follow-ups worth covering:

- PATCH formats: JSON Merge Patch (`application/merge-patch+json`, send the fields, `null` removes) and JSON Patch (`application/json-patch+json`, a list of `add`, `remove`, `replace`, `move`, `copy`, `test` operations).
- A "set" patch (`{"qty": 3}`) is idempotent; an "append" or "increment" patch is not.
- Both risk lost updates when two clients edit at once; guard with `ETag` and `If-Match`, answering `412 Precondition Failed` on a conflict.

### What do safe and idempotent mean? Which methods are which? *
level: medium
- **Safe**: the request asks for no change to server state. It may still be logged or counted, but the client is not asking for a side effect. Safe: `GET`, `HEAD`, `OPTIONS`, `TRACE`.
- **Idempotent**: the effect on the server of N identical requests is the same as of one. Idempotent: all safe methods plus `PUT` and `DELETE`.
- Neither: `POST`, and `PATCH` in general.

| Method | Safe | Idempotent |
| --- | --- | --- |
| GET, HEAD, OPTIONS | ✓ | ✓ |
| PUT, DELETE | ✗ | ✓ |
| POST, PATCH | ✗ | ✗ |

Why it matters:

- Crawlers, pre-fetchers and link scanners send safe requests freely, so GET must never change data.
- Clients, proxies and load balancers may **retry** idempotent requests after a network error; non-idempotent ones need an idempotency key.
- Idempotency is about server state, not identical responses: a second DELETE may return 404 and still be idempotent.

### Is POST ever idempotent? How do you make a POST safe to retry? *
level: hard
By definition POST is not idempotent: the standard makes no promise, and the usual meaning ("create a new one") produces a duplicate on every call. But a particular endpoint can be **made** idempotent, and payment APIs must be.

The standard technique is an **idempotency key**:

1. The client generates a unique key (a UUID) per logical operation and sends it: `Idempotency-Key: 5f1c...`.
2. The server stores the key with the request's fingerprint and, when done, its response, in one transaction with the work.
3. A repeat with the same key returns the **stored response** without doing the work again. A repeat that is still running gets `409 Conflict` (or waits). The same key with a different body gets `422`.
4. Keys expire after a while (Stripe keeps them 24 hours).

Other approaches: let the client choose the id and use `PUT /orders/{client-id}`; or use natural uniqueness, such as a unique constraint on `(user_id, cart_id)` so a second create fails cleanly. Details are in [idempotency keys](#a10).

### Which HTTP methods are cacheable, and why is POST usually not?
level: medium
By default **GET** and **HEAD** responses are cacheable, subject to headers like `Cache-Control` and `ETag`. The standard allows caching **POST** responses only when they carry explicit freshness information and a `Content-Location`, and almost no cache implements it, so in practice POST is not cached.

The reasoning: a cache can only reuse a response if the request is a **safe** read of a resource identified by its URL. GET has both properties. A POST may change state and its meaning depends on the body, so replaying a stored answer could hide a side effect the client wanted.

Consequences for design:

- Put reads behind GET so browsers and CDNs can cache them.
- An unsafe request to a URL (POST, PUT, PATCH, DELETE) **invalidates** cached responses for that URL in a cache that sees it.
- If a complex search forces you to POST, add your own server-side cache keyed by the body.

### When would you use POST instead of PUT to create a resource?
level: medium
The deciding question is **who knows the URL of the new resource**.

- **POST to the collection** (`POST /orders`) when the **server** assigns the id. It answers `201 Created` with `Location: /orders/43`. Not idempotent: retries need an idempotency key.
- **PUT to the item URL** (`PUT /files/report.pdf`, `PUT /users/7/settings`, `PUT /devices/{client-uuid}`) when the **client** knows the final URL. It creates (`201`) or replaces (`200`/`204`), and is idempotent, so retries are free.

Most APIs use POST for creation because servers prefer to issue ids (database sequences, ULIDs) and keep control of naming. PUT-for-create shines for upserts, file stores, singleton sub-resources like settings, and offline-first clients that create ids locally.

### What do HEAD and OPTIONS do, and where do you meet them?
level: easy
- **HEAD** is GET without the body: same status and headers, including `Content-Length`, `Content-Type`, `ETag` and `Last-Modified`. Uses: checking whether a resource exists or changed, finding a file's size before downloading, link checkers and health checks. Servers must answer HEAD wherever they answer GET; Express does it automatically for GET routes.
- **OPTIONS** asks what the server allows for a URL. The answer lists methods in an `Allow` header. Its biggest everyday use is the browser's **CORS preflight**: before a cross-origin request with a non-simple method or header (for example `PUT`, or `Content-Type: application/json`), the browser sends `OPTIONS` with `Access-Control-Request-Method`, and only sends the real request if the server's `Access-Control-Allow-*` headers permit it.

A common bug: an auth middleware that rejects OPTIONS requests for lacking a token, which breaks every CORS preflight. Preflights carry no credentials and must be answered before auth.

### Can a GET request have a body?
level: medium
Technically a client can send one, but RFC 9110 says a GET body has **no defined meaning**, cannot change what the request means, and may make some implementations reject the request. In practice:

- many servers and frameworks ignore it,
- some proxies, load balancers and CDNs strip it or refuse the request,
- caches key on the URL only, so two GETs with different bodies would share one cached answer,
- browsers' `fetch` refuses to send a body with GET at all.

So a public API should not rely on it. Alternatives: query parameters (fine up to a few thousand characters), `POST /resource/search` with a JSON body (reliable, not cacheable), or a saved-search resource (`POST /searches` then `GET /searches/9/results`, which is cacheable). The IETF's proposed `QUERY` method aims to give a safe, idempotent request with a body, but it is not widely supported yet.

### A user double-clicks "Place order" and gets two orders. How do you fix it on the client and on the server?
level: hard
Fix it in both places, because the client fix alone does not cover network retries.

**Client:**

- Disable the button and show progress as soon as it is pressed.
- Generate one **idempotency key** when the checkout screen opens (not per click) and send it with every attempt.

**Server:**

- Accept `Idempotency-Key` on `POST /orders`. Store the key, a hash of the body and the user id with a unique constraint; on a repeat return the stored response; on a concurrent repeat return `409`; on the same key with a different body return `422`.
- Or add a natural unique constraint, such as one order per `cart_id`, so the second insert fails and you return the existing order.
- Make the order creation and the key record one database transaction, so a crash cannot leave one without the other.

Also check downstream effects: payment captures, emails and stock reservation should be keyed by the order id so that they too run once even if a step is retried.
