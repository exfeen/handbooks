title: Designing Resources and URLs

Good URLs make an API guessable: once you have seen two endpoints, you can predict the rest. This chapter turns the REST idea of resources into concrete rules for paths, IDs, query parameters, actions, bulk work and naming, and ends with a full e-commerce API.

## Cheat sheet

| Rule | Good | Bad |
| --- | --- | --- |
| Nouns, not verbs | `GET /orders` | `GET /getOrders` |
| Plural collections | `/users/42` | `/user/42` |
| Lowercase, hyphenated paths | `/shipping-addresses` | `/ShippingAddresses`, `/shipping_addresses` |
| No file extensions | `GET /users` with `Accept: application/json` | `/users.json` |
| No trailing slash | `/orders` | `/orders/` |
| Nest one level, for ownership | `/users/42/orders` | `/customers/7/orders/42/items/3/reviews` |
| IDs in the path | `/orders/42` | `/orders?id=42` |
| Filters, sort, search in the query | `?status=paid&sort=-created_at&q=pen` | `/orders/paid/sorted-by-date` |
| Field selection | `?fields=id,name` | a separate endpoint per screen |
| Expansion | `?expand=customer` | always embedding everything |
| Actions that are not CRUD | `POST /orders/42/cancel` | `GET /orders/42/cancel` |
| Bulk | `POST /orders/batch` with a list | 500 separate calls |
| IDs | Opaque strings: UUIDv7, ULID, or prefixed like `ord_8f2c` | Guessable sequences exposed without checks |
| Field names | One style everywhere: `created_at` or `createdAt` | Both in one API |

> remember Words first: a **collection** is a list resource, like all orders (`/orders`). An **item** is one member of it (`/orders/42`). A **sub-resource** belongs to another resource (`/orders/42/items`). The **path** is the part of the URL before `?`; the **query string** is the part after it. **kebab-case** joins lowercase words with hyphens (`order-items`), **snake_case** with underscores (`order_items`) and **camelCase** with capitals (`orderItems`). An **ID** is the unique key of one resource.

## Nouns, not verbs

In a REST API the path names **things**, and the HTTP method says **what to do** with them. Since the methods already are the verbs, a verb in the path says it twice, or worse, contradicts the method.

| Instead of | Write | Why |
| --- | --- | --- |
| `GET /getAllUsers` | `GET /users` | GET already means "get" |
| `POST /createOrder` | `POST /orders` | POST to a collection already means "create one" |
| `POST /users/42/delete` | `DELETE /users/42` | HTTP has a method for that |
| `POST /updateUserEmail` | `PATCH /users/42` | The change is in the body |

The payoff is predictability. A developer who knows `GET /orders` and `GET /orders/42` will guess `POST /orders`, `PATCH /orders/42` and `DELETE /orders/42` without opening the docs. With verbs in URLs, each new operation is a new name to look up.

### Which endpoint follows the noun rule?
level: easy
options: `POST /addProductToCart` | `GET /fetchCart` | `POST /carts/9/items` | `POST /cart/removeItem`
answer: c
sim: a05-lint n=2
1. `addProductToCart`, `fetchCart` and `removeItem` put the action in the path.
2. `POST /carts/9/items` names a collection (the items of cart 9), and POST means "add one to it".
3. Removing would then be `DELETE /carts/9/items/{itemId}`.

## Collections and items

Each kind of resource gets one **plural** collection name, and items live under it:

| Request | Means | Answer |
| --- | --- | --- |
| `GET /products` | List products | `200` with a list (paginated) |
| `POST /products` | Create a product | `201` with `Location: /products/77` |
| `GET /products/77` | Read one | `200` or `404` |
| `PATCH /products/77` | Change some fields | `200` or `204` |
| `PUT /products/77` | Replace it | `200` or `204` |
| `DELETE /products/77` | Remove it | `204` |

Why plural even for one item? So the URL reads as a path down a tree: "the products collection, then number 77 inside it". `/product/77` and `/products` would be two different names for the same kind of thing, and clients would have to remember which is which.

Some resources have exactly one per parent, a **singleton** sub-resource. Those stay singular: `/users/42/profile`, `/users/42/settings`, `/me`.

Lists are never sent whole: they are paginated (see [pagination](#a06)), and the response wraps the items so you can add information later without breaking clients:

```json GET /products?limit=2
{
  "data": [
    { "id": "prd_01HV8Z", "name": "gel pen", "price": 40 },
    { "id": "prd_01HV90", "name": "marker", "price": 90 }
  ],
  "next_cursor": "eyJpZCI6InByZF8wMUhWOTAifQ"
}
```

> trap A bare array at the top level: returning `[...]` instead of `{"data": [...]}` leaves no room to add a cursor, a total or warnings later without breaking every client. Always wrap lists in an object.

### A user has exactly one settings document. Which URL is most conventional?
level: easy
options: `/users/42/settings` | `/users/42/settings/1` | `/settings?user=42&id=1` | `/getUserSettings/42`
answer: a
1. Settings are a singleton: one per user, so there is no id to put after them.
2. A singular sub-resource name under the owner reads naturally: `GET /users/42/settings`, `PATCH /users/42/settings`.
3. Adding a fake id `/1` or moving it to a query string adds nothing, and `getUserSettings` is a verb.

## How deep to nest

Nesting shows **ownership**: `/users/42/orders` means "the orders of user 42". It is useful one level down. Beyond that, URLs get long, clients must know every parent's id, and the same item ends up with several addresses.

| Deep and fragile | Flat and clear |
| --- | --- |
| `/customers/7/orders/42/items/3` | `/order-items/3`, or `/orders/42/items/3` |
| `/customers/7/orders/42/items/3/reviews` | `/order-items/3/reviews`, or `/reviews?item=3` |

A good rule: **at most one level** of nesting (`/parents/{id}/children`), and give anything that has its own global id its own top-level collection too. Use a query filter as the alternative way to ask for "children of X": `/orders?customer=7` and `/customers/7/orders` can both exist and return the same thing.

> tip Ask one question: can it exist without its parent? Order items cannot, so `/orders/42/items` is natural. Orders can be looked at without the customer (support staff search them), so they deserve `/orders/42` too.

### A client must call `GET /stores/3/departments/8/shelves/12/products/77` to read one product. What is the main problem?
level: medium
options: The URL is too long for HTTP | Products cannot be nested | Numbers are not allowed in paths | The client needs three parent ids just to read one product, and the product has no stable address of its own
answer: d
sim: a05-lint n=6
1. Each extra level forces the client to know another parent id, even though product 77 is already unique.
2. If the product moves to another shelf, its URL changes, breaking bookmarks and caches.
3. Better: `GET /products/77`, with `GET /shelves/12/products` or `GET /products?shelf=12` for the list.

## Choosing IDs

The ID in `/orders/42` is part of the contract and lives forever, so choose it on purpose.

| Kind | Looks like | Good | Bad |
| --- | --- | --- | --- |
| Auto-increment integer | `42` | Short, fast, ordered | Guessable; leaks volume ("we are order 1,042"); hard to merge databases; needs the database to issue it |
| UUID v4 (random) | `9b2f6c1e-3d4a-4f5b-8e7a-1c2d3e4f5a6b` | Unguessable, made anywhere | Long; random order scatters database index writes |
| UUID v7 (time-ordered, RFC 9562) | `01908f6e-7a3c-7b2d-9e1f-...` | Unguessable enough, made anywhere, sorts by creation time, index-friendly | Reveals creation time |
| ULID | `01HV8ZQ4N3K7XG5Y2B9C1D0E6F` | 26 characters, sortable by time, URL-safe | Not a built-in database type everywhere |
| Prefixed opaque id | `ord_01HV8ZQ4N3`, `cus_Nx82` (Stripe style) | Type is obvious in logs and support tickets; prevents mixing up ids | A little longer |

A good default today: store a UUID v7 or ULID, and expose it, optionally with a type prefix. Treat every ID as an **opaque string** in the contract: clients must not do arithmetic on it or assume its length, so you can change the scheme later.

> trap Random IDs are not security: unguessable IDs make it harder to stumble on other people's data, but the real defence is checking, on every request, that the caller may access that object. Missing that check (Broken Object Level Authorization, called IDOR when the attacker just changes the ID) is number 1 on the OWASP API Security Top 10.

### A shop uses `/orders/1041`, `/orders/1042`. A user changes the number in the URL and sees someone else's order. What is the real fix?
level: medium
options: Switch to UUIDs, which solves it | Check on every request that the order belongs to the caller (or that the caller is staff), and return 404 otherwise | Hide the order id from the URL | Use POST instead of GET
answer: b
1. This is an authorization bug (IDOR): the server returns any order whose id it is given.
2. UUIDs make guessing harder but the bug stays: any leaked, shared or logged id still opens the order.
3. The fix is an ownership check in the query itself, for example `WHERE id = $1 AND customer_id = $2`, answering 404 for others' orders.

### Why is a time-ordered ID such as UUID v7 or ULID often preferred over a random UUID v4 as a database key?
level: hard
options: It is shorter than every other kind | It cannot be guessed at all | New rows get IDs that sort after older ones, so inserts go to the end of the index instead of scattering across it | It needs no storage
answer: c
1. Database indexes (B-trees) are sorted. Random v4 IDs land anywhere, so each insert touches a random page, which fragments the index and slows writes at scale.
2. UUID v7 and ULID start with a timestamp, so new IDs are always "larger" and inserts append near the end, much like an auto-increment.
3. They stay unique without a central counter. They are not shorter than integers, and the timestamp part means they are not fully unguessable.

## Filtering, sorting and searching

The path names the resource; the **query string** narrows, orders and shapes what comes back. Play with a product list:

```sim a05-query
category=any
```

Common conventions (pick one set and use it everywhere):

| Need | Common forms |
| --- | --- |
| Exact filter | `?status=paid`, `?category=pens` |
| Several values | `?status=paid,shipped` or `?status=paid&status=shipped` |
| Ranges | `?price_gte=100&price_lte=500`, or Stripe's `?created[gte]=1700000000` |
| Sort | `?sort=price` ascending, `?sort=-price` descending, `?sort=-created_at,name` |
| Free-text search | `?q=blue+pen`, or a separate `GET /search?q=...` across resource types |
| Page size and position | `?limit=20&cursor=...` (see [pagination](#a06)) |

```js products.js, turning a query string into a safe database query
const SORTABLE = new Set(["price", "name", "created_at"]);
router.get("/products", async (req, res) => {
  const { category, price_lte, sort = "-created_at", limit = "20" } = req.query;
  const where = [], args = [];
  if (category) { args.push(category); where.push(`category = $${args.length}`); }
  if (price_lte) { args.push(Number(price_lte)); where.push(`price <= $${args.length}`); }
  const field = sort.replace(/^-/, "");
  if (!SORTABLE.has(field)) return res.status(400).json({ title: `cannot sort by ${field}` });
  args.push(Math.min(Number(limit) || 20, 100));
  const sql = `SELECT * FROM products ${where.length ? "WHERE " + where.join(" AND ") : ""}
               ORDER BY ${field} ${sort.startsWith("-") ? "DESC" : "ASC"}, id LIMIT $${args.length}`;
  res.json({ data: (await db.query(sql, args)).rows });
});
```

Notice the details that matter in production: values go in as **parameters** (never pasted into SQL), sort fields come from an **allow-list** (a column name cannot be a parameter), the page size has a **maximum**, there is always a **default sort** with `id` as a tie-breaker so pages are stable, and every filterable field should have a database **index**.

> trap Unbounded filters are a denial-of-service: letting clients sort or filter on any column, or ask for `limit=1000000`, lets one request scan a whole table. Allow-list fields, index them, and cap the limit.

### What does `GET /orders?status=shipped&sort=-created_at&limit=10` most likely return?
level: easy
options: The 10 oldest orders of any status | All shipped orders, unsorted | The 10 most recently created shipped orders | 10 orders, each shipped twice
answer: c
sim: a05-query category=pens sort=-price limit=2
1. `status=shipped` keeps only shipped orders.
2. `sort=-created_at` sorts by creation time, the minus meaning newest first.
3. `limit=10` returns the first 10 of that list: the 10 newest shipped orders.

### A product list endpoint accepts `?sort=` with any column name and builds `ORDER BY ${sort}`. What is wrong?
level: hard
options: Sorting belongs in the path | Nothing, if the column exists | Sorting should be done on the client | It is open to SQL injection, and can force slow scans on unindexed columns; allow-list the sortable fields
answer: d
1. Column names cannot be bound as SQL parameters, so the raw text goes into the query: `?sort=price;DROP TABLE products` becomes SQL injection.
2. Even honest values like an unindexed `description` force a full table sort on a large table.
3. Map the parameter to an allow-list (`price`, `name`, `created_at`) and reject anything else with 400.

## Choosing fields and expanding related data

Different screens need different amounts of data. Two query parameters let one endpoint serve them all:

- **Field selection** trims the response: `GET /products?fields=id,name,price`. A list screen on a phone downloads a fraction of the bytes. (JSON:API writes it `fields[products]=name,price`; Google APIs use `fields=`.)
- **Expansion** embeds related resources that would otherwise be just an id: `GET /orders/42?expand=customer,items.product`. One request instead of three. Stripe calls it `expand[]=customer`; JSON:API calls it `include=customer`.

```json GET /orders/42, and then with ?expand=customer
{ "id": "ord_42", "total": 450, "customer": "cus_7" }

{ "id": "ord_42", "total": 450,
  "customer": { "id": "cus_7", "name": "Asha Rao", "email": "asha@example.com" } }
```

> tip Keep expansion bounded: allow only listed relations, limit the depth (Stripe allows four levels), and remember that expanding inside a list can turn one query into hundreds (the N+1 problem). Load related rows in one batch.

If clients need this flexibility everywhere, that is the problem GraphQL was built for (see [beyond REST](#a15)).

### A mobile list screen shows only product names and prices, but `GET /products` returns 40 fields per product. What is the REST-friendly fix?
level: medium
options: Support `?fields=name,price` so the client asks for only what it shows | Make a new endpoint `/productsForMobileList` | Remove the other 38 fields from the API | Switch the whole API to SOAP
answer: a
1. Field selection keeps one endpoint and lets each client choose its slice.
2. A per-screen endpoint multiplies endpoints and couples the API to one app's layout.
3. Removing fields breaks other clients; SOAP makes responses larger, not smaller.

## Actions that do not fit CRUD

Some operations are real actions with side effects beyond setting a field: cancel an order (refund, restock, email), publish a post, merge two accounts, resend an invite. Forcing them into `PATCH {"status": "cancelled"}` hides the side effects and the rules. The common patterns:

| Pattern | Example | When |
| --- | --- | --- |
| Action sub-resource | `POST /orders/42/cancel` | The most common and readable choice |
| Custom method with a colon (Google style) | `POST /orders/42:cancel` | Large API families that standardise it |
| Create a resource that represents the action | `POST /orders/42/refunds` gives `/refunds/7` | When the action has its own life: status, amount, history |
| State change by PATCH | `PATCH /orders/42 {"status": "archived"}` | Only when it really is just a field with no side effects |

Actions use **POST**, because they change things and are usually not idempotent (protect them with an [idempotency key](#a10)). Return the updated resource, and use `409 Conflict` when the current state does not allow the action (cancelling an order that already shipped).

```http
POST /orders/42/cancel HTTP/1.1
Content-Type: application/json

{"reason": "customer_request"}
```

```http
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{"type": "https://api.shop.example/errors/order-not-cancellable", "title": "This order can no longer be cancelled", "status": 409, "detail": "Order 42 shipped on 2026-03-02."}
```

### Refunding a payment can be partial, takes a few days and can fail. Which design fits best?
level: hard
options: `PATCH /payments/9 {"refunded": true}` | `POST /payments/9/refunds` creating a refund resource with its own id and status | `GET /payments/9/refund` | `DELETE /payments/9`
answer: b
1. A refund has its own amount, status (pending, succeeded, failed) and history, so it deserves to be a resource.
2. `POST /payments/9/refunds` creates it with `201` and a `Location` the client can poll, and allows several partial refunds.
3. A boolean PATCH cannot express amounts or progress, GET must not change anything, and deleting the payment destroys the record.

## Bulk operations

Creating 500 products one request at a time costs 500 round trips and 500 chances of a half-finished job. A bulk endpoint takes a list:

```http
POST /products/batch HTTP/1.1
Content-Type: application/json

{"items": [{"name": "gel pen", "price": 40}, {"name": "marker", "price": -5}]}
```

```json the answer reports each item
{
  "results": [
    { "index": 0, "status": 201, "id": "prd_01HV8Z" },
    { "index": 1, "status": 422, "error": { "field": "price", "message": "must be positive" } }
  ]
}
```

Decisions to make and document:

- **All or nothing, or each on its own?** Atomic (one bad item fails the batch) is simpler to reason about; partial success needs a per-item result like the one above, often with `200` or `207 Multi-Status` for the whole response.
- **A size limit**, such as 100 or 1,000 items, and `413 Content Too Large` beyond it.
- **Sync or async**: very large jobs return `202 Accepted` with a job URL to poll.
- Bulk reads usually need no new endpoint: `GET /products?id=1,2,3`.

### A bulk import of 1,000 products has 3 invalid rows. The API is "each item on its own". What should the response do?
level: medium
options: Fail the whole request with 400 and import nothing | Return 500 | Import all 1,000 including the bad rows | Import the 997 good rows and report a result per item, so the client knows exactly which 3 failed and why
answer: d
1. With per-item semantics, valid items are processed whatever happens to the others.
2. The client must learn which items failed, so the response lists results by index (or by a client-supplied reference) with each error.
3. Failing everything is the all-or-nothing design, which the API explicitly is not; importing invalid data is never right.

## Naming conventions

Consistency beats any particular choice. Common, sensible defaults:

| Part | Convention | Example |
| --- | --- | --- |
| Path segments | lowercase kebab-case, plural nouns | `/order-items`, `/shipping-addresses` |
| Query parameters | the same case as JSON fields | `?created_after=` or `?createdAfter=` |
| JSON fields | snake_case (Stripe, GitHub) or camelCase (Google, most JavaScript shops): pick one | `"created_at"` or `"createdAt"` |
| Booleans | read as a yes/no question | `is_active`, `has_stock` |
| Times | ISO 8601 strings in UTC, named for the event | `"created_at": "2026-03-01T09:30:00Z"` |
| Money | integer minor units plus currency | `"amount": 45000, "currency": "INR"` |
| Enums | lowercase strings, documented | `"status": "shipped"` |

> trap Paths are case-sensitive: `/Users/42` and `/users/42` are different URLs to HTTP and to caches. Mixed case in paths invites bugs; keep paths all lowercase.

### A new endpoint returns `{"OrderID": 5, "created_at": "...", "isPaid": true}`. What is the problem?
level: easy
options: Three naming styles in one object, so clients cannot predict field names | `OrderID` is too long | Booleans are not allowed in JSON | `created_at` should be a number
answer: a
1. `OrderID` is PascalCase, `created_at` is snake_case and `isPaid` is camelCase.
2. Clients must look up every field instead of guessing, and generated client code gets messy.
3. Pick one style for the whole API (say `order_id`, `created_at`, `is_paid`) and enforce it with a linter on the API spec.

## Putting it together: an e-commerce API

Here is a URL design for a small shop, using every rule above:

| Method and path | Does |
| --- | --- |
| `GET /products?category=pens&sort=-price&limit=20` | Browse products |
| `GET /products/{id}` | One product |
| `GET /products/{id}/reviews` | Its reviews |
| `POST /products/{id}/reviews` | Write a review |
| `GET /me` | The signed-in customer |
| `GET /me/addresses`, `POST /me/addresses` | Their saved addresses |
| `POST /carts` | Start a cart, gives `/carts/{id}` |
| `POST /carts/{id}/items`, `PATCH /carts/{id}/items/{itemId}`, `DELETE /carts/{id}/items/{itemId}` | Add, change quantity, remove |
| `POST /orders` with `{"cart_id": ...}` and an `Idempotency-Key` | Check out |
| `GET /orders?status=shipped`, `GET /orders/{id}?expand=items` | The customer's orders |
| `POST /orders/{id}/cancel` | Cancel, `409` if already shipped |
| `POST /orders/{id}/returns`, `GET /returns/{id}` | Start and track a return |
| `POST /payments/{id}/refunds` | Refund (staff) |

Now review some endpoints the way a senior engineer would in a design review. Move through all twelve:

```sim a05-lint
n=1
```

Put the pieces of a well-formed request URL in order:

```sim arrange
items=https://api.shop.example|/v1|/customers/7|/orders|?status=paid|&sort=-created_at|&limit=20
lines=yes
```

## Interview questions

### What makes a good REST URL? Give rules and examples. *
level: easy
- **Nouns, not verbs**: `/orders`, not `/getOrders`; the HTTP method is the verb.
- **Plural collections, ids below them**: `/orders`, `/orders/42`.
- **Shallow nesting** for ownership: `/users/42/orders`, at most one level; deeper things get their own top-level collection.
- **Lowercase kebab-case paths**, no file extensions, no trailing slash.
- **Query parameters** for filtering, sorting, searching, pagination, field selection: `/orders?status=paid&sort=-created_at&limit=20`.
- **Actions** that are not CRUD as POST to a sub-resource: `POST /orders/42/cancel`.
- **Opaque, stable ids** in the path.
- **Consistency**: the same conventions for every resource, so URLs are predictable.

A quick example of fixing a bad design: `POST /updateUserEmail?userId=42` becomes `PATCH /users/42` with `{"email": "..."}`.

### How would you design the API for an e-commerce site? *
level: medium
Start from the **resources** and their relationships, then map operations onto methods:

- **Catalogue**: `GET /products?category=&q=&sort=&limit=&cursor=`, `GET /products/{id}`, `GET /products/{id}/reviews`, `POST /products/{id}/reviews`.
- **Customer**: `GET /me`, `PATCH /me`, `GET|POST /me/addresses`.
- **Cart**: `POST /carts`, `GET /carts/{id}`, `POST /carts/{id}/items`, `PATCH|DELETE /carts/{id}/items/{itemId}`.
- **Checkout**: `POST /orders` from a cart, with an `Idempotency-Key` header so a retry cannot create two orders; `201` with `Location`.
- **Orders**: `GET /orders?status=`, `GET /orders/{id}?expand=items`, `POST /orders/{id}/cancel` (`409` if shipped).
- **Payments and refunds**: `POST /payments/{id}/refunds` creating a refund resource with a status.
- **Admin**: the same resources with role-based authorization, not separate "admin" URLs per action.

Then cover the cross-cutting parts an interviewer expects: auth (OAuth or session tokens), pagination (cursor-based for large lists), consistent error format (Problem Details), versioning (`/v1`), rate limits, caching of catalogue reads with `ETag` and `Cache-Control`, and webhooks for order status changes to partners.

### How do you handle an operation that does not map to CRUD, like "cancel order"?
level: medium
Options, roughly in order of preference:

1. **Action sub-resource**: `POST /orders/42/cancel`. Readable, explicit about side effects (refund, restock, email), easy to authorise and log separately. Return the updated order, or `409 Conflict` when the state forbids it.
2. **Model the action as a resource** when it has a life of its own: `POST /orders/42/cancellations` or `POST /payments/9/refunds`, giving an id, a status and a history.
3. **Custom method syntax** (`POST /orders/42:cancel`, Google's API guidelines) in large API families that standardise it.
4. **PATCH the state** (`PATCH /orders/42 {"status": "cancelled"}`) only when it truly is a plain field change; otherwise the side effects are hidden and the allowed transitions are unclear.

Use POST (not GET, which must be safe), make it retry-safe with an idempotency key, and document the state machine: which states allow which actions.

### Auto-increment integers or UUIDs for public IDs?
level: hard
| | Auto-increment | UUID v4 | UUID v7 / ULID |
| --- | --- | --- | --- |
| Size | 4 to 8 bytes | 16 bytes | 16 bytes |
| Guessable | Yes | No | Mostly no (time prefix) |
| Leaks business volume | Yes | No | Reveals creation time |
| Generated without the database | No | Yes | Yes |
| Index-friendly inserts | Yes | No, random | Yes, time-ordered |

My default: **UUID v7 or ULID** (time-ordered, generated anywhere, index-friendly), exposed as an opaque string, often with a type prefix like `ord_` for readability. Some teams keep an internal integer primary key and expose a separate public id.

The important caveat: neither choice is an access control. Every request must still check that the caller may see the object; missing that is Broken Object Level Authorization, the top risk in the OWASP API Security Top 10.

### How deep should resources be nested?
level: medium
Generally **one level**: `/parents/{id}/children`. Nesting expresses ownership and scopes a list, which is useful. Deeper nesting causes problems:

- Clients must know every ancestor's id to reach a child that already has a unique id.
- The same resource gets several URLs, which confuses caching and links.
- Moving a child to another parent changes its URL.
- Routing and authorization code grow with every level.

Rules of thumb: if a resource has a globally unique id, give it a top-level route (`/order-items/3`); keep nested routes for listing and creating within a parent (`GET /orders/42/items`, `POST /orders/42/items`); and offer filters as an alternative (`GET /items?order=42`).

### How would you design filtering, sorting and field selection for a list endpoint?
level: medium
**Filtering**: query parameters named after fields: `?status=paid`, multiple values `?status=paid,shipped`, ranges `?price_gte=100&price_lte=500` (or `price[gte]=100`). Only allow indexed fields, and validate types, returning 400 on unknown filters rather than ignoring them silently.

**Sorting**: `?sort=-created_at,name`, minus for descending. Allow-list the fields (column names cannot be SQL parameters, so this also prevents injection). Always apply a default sort with a unique tie-breaker (`id`) so pagination is stable.

**Search**: `?q=` for free text, backed by a proper search index (full-text index, Elasticsearch, OpenSearch) rather than `LIKE '%...%'`.

**Field selection**: `?fields=id,name,price` to shrink payloads; **expansion**: `?expand=customer` to embed related data, limited to listed relations and depth.

**Limits**: default and maximum page size (`limit` up to 100), cursor pagination for large sets.

Document all of it in the OpenAPI spec so every list endpoint behaves the same way.

### How do you design bulk operations?
level: hard
Key decisions:

- **Endpoint shape**: `POST /products/batch` (or `:batchCreate`) taking `{"items": [...]}`, or a batch of mixed operations. Bulk reads usually just use filters: `GET /products?id=a,b,c`.
- **Atomicity**: all-or-nothing (one transaction, one error fails all) or per-item. Per-item needs a result per entry: index or client reference, status code, id or error. The overall status is then `200` or `207 Multi-Status`.
- **Limits**: maximum items and body size (`413 Content Too Large` beyond).
- **Idempotency**: an `Idempotency-Key` for the whole batch, or per-item client references, so a retried batch does not duplicate.
- **Large jobs**: accept with `202 Accepted` and a job resource (`/jobs/9`) to poll, or notify by webhook when done.
- **Fairness**: count a batch against rate limits by item count, not as one request.

### What naming conventions would you set for a public API, and how would you enforce them?
level: easy
Conventions:

- Paths: lowercase, kebab-case, plural nouns; no verbs, extensions or trailing slashes.
- JSON fields and query parameters: one case style for everything (snake_case like Stripe and GitHub, or camelCase like Google), never mixed.
- Booleans as questions (`is_active`), timestamps as ISO 8601 UTC strings named for the event (`created_at`), money as integer minor units with a currency code, enums as documented lowercase strings.
- IDs as opaque strings, maybe type-prefixed.
- Lists wrapped in an object (`{"data": [...]}`), errors in one format (Problem Details).

Enforcement: write them in an API style guide, describe every endpoint in OpenAPI, run a linter such as Spectral on the spec in CI so inconsistent names fail the build, and review new endpoints in an API design review before code is written, because once a name ships to clients it is very expensive to change.
