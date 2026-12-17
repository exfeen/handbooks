title: Pagination

No API sends a million rows in one response. Pagination hands a long list back one page at a time, and the way you mark "where the next page starts" decides whether deep pages stay fast and whether users see rows twice or never.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Page | One slice of a long list, returned by one request |
| Limit (page size) | How many items one page holds, like `limit=20` |
| Offset pagination | "Skip N rows, then give me 20": `?offset=40&limit=20` |
| Page-number pagination | Offset with friendlier numbers: `?page=3&per_page=20` means offset 40 |
| Cursor pagination | "Give me 20 after this marker": `?cursor=eyJpZCI6NDJ9&limit=20` |
| Opaque cursor | A cursor the client must not read or build; it only passes it back |
| Keyset (seek) pagination | The SQL behind most cursors: `WHERE (created_at, id) < (...)` on an index |
| Stable sort | An order with a unique tie-breaker (usually `id`), so every row has exactly one place |
| `has_more` / `next_cursor` | Fields that tell the client whether another page exists and how to ask for it |
| Total count | How many items the whole list has; costly to work out on big tables |
| `Link` header | Standard header carrying `rel="next"`, `rel="prev"` page URLs |
| Envelope | A wrapper object around the list: `{ "data": [...], "next_cursor": "..." }` |

> remember Words first: a **row** is one record in a database table. An **index** is a sorted copy of some columns that lets the database jump to a value instead of reading the whole table, like the index at the back of a book. **Deep pages** are pages far from the start, like page 5,000. **Opaque** means "you cannot see inside": the client treats the value as a meaningless string.

## Why paginate at all

Imagine `GET /orders` on a shop with two million orders. Sending them all in one response would:

- take seconds or minutes to query, turn into JSON and send;
- use a lot of memory on the server, the network and the phone that receives it;
- waste almost all of it, because a screen shows maybe 20 orders.

So the server sends a **page**: a small slice of the list, plus a way to ask for the next slice. Every list endpoint should be paginated from day one, even if the list is short today. Adding pagination later is a breaking change, because old clients expect the whole list in one go.

> tip Cap the page size: always set a maximum page size on the server. If a client asks for `limit=100000`, clamp it to your maximum (say 100) or reject it with `400`. Otherwise one careless request can take the database down.

There are two main families:

| Family | The client says | Example |
| --- | --- | --- |
| Offset (and page numbers) | "skip this many rows" | `GET /orders?offset=40&limit=20` |
| Cursor (keyset underneath) | "continue after this row" | `GET /orders?cursor=eyJ0Ijoi...&limit=20` |

### A list endpoint returns every row today, and the table has 300 rows. Why add pagination now rather than when it grows?
level: easy
options: Adding it later changes the response shape and breaks clients that expect the full list | Paginated endpoints are cached better by browsers | JSON cannot hold more than 1,000 items | Databases refuse queries without LIMIT
answer: a
1. Clients written today read the whole array and assume it is complete.
2. If pagination arrives later, those clients silently see only the first page, or break on the new response shape.
3. Starting with pagination (even with a generous default page size) means the contract never has to change.
why: Pagination is part of the API contract, not a performance patch you add when it hurts.

## Offset and page numbers

The simplest scheme maps straight onto SQL. The client says how many rows to skip and how many to return:

```http
GET /orders?offset=40&limit=20 HTTP/1.1
Host: api.example.com
```

```sql page 3 of 20, the offset way
SELECT id, total, created_at
FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 40;
```

**Page numbers** are the same thing with friendlier numbers: `?page=3&per_page=20` means `OFFSET (3 - 1) * 20 = 40`.

What is good about it:

- Easy to build and to understand.
- The client can jump to any page ("go to page 37"), which suits admin tables with numbered page links.
- Easy to show "page 3 of 120" if you also count the rows.

And its two problems, which are why large APIs moved away from it.

**1. Deep pages are slow.** `OFFSET 100000` does not let the database jump to row 100,001. It must find and walk past the first 100,000 rows in order, then throw them away. The work grows with the page number.

**2. Rows shift under the reader.** Between the request for page 1 and the request for page 2, other users add and delete rows. "Skip 20" now means something different:

- a **new row at the top** pushes everything down one place, so the last row of page 1 shows up again at the start of page 2 (a **duplicate**);
- a **deleted row** above the cut pulls everything up one place, so one row slides from page 2 into page 1's range, which the user has already read, and is never shown (a **skip**).

Try it: read page 1, change the list, then ask for page 2 by offset and by cursor.

```sim a06-shift
method=offset
change=added
n=2
```

> trap Offset is not always wrong: a common belief is that offset pagination is "wrong". It is fine for small, slow-changing lists and admin screens that need page numbers. It breaks on big tables (slow deep pages) and busy feeds (duplicates and skips).

### A user scrolls a news feed with `?offset=20&limit=20` for page 2. Three new posts were published after page 1 loaded. What do they see?
level: medium
options: Exactly the next 20 posts | The 3 newest posts at the top of page 2 | The last 3 posts of page 1 again, at the start of page 2 | An error, because the list changed
answer: c
sim: a06-shift method=offset change=added n=3 size=5
1. Three new posts at the top push every older post down 3 places.
2. The posts that were at positions 18, 19 and 20 (the end of page 1) are now at 21, 22 and 23.
3. Skipping 20 now lands on them, so page 2 starts with 3 posts the user already saw.
why: Offset counts positions, and positions move when rows are added above them.

### An admin deletes 2 rows on page 1 while another admin is reading page 1. The reader then asks for `?offset=20&limit=20`. What goes wrong?
level: medium
options: Two rows are shown twice | Nothing, offset handles deletions | Page 2 is shorter by two rows | Two rows are never shown to the reader
answer: d
1. Deleting 2 rows above the cut moves every later row up 2 places.
2. The first 2 rows that belonged to page 2 now sit at positions 19 and 20, inside page 1's range.
3. The reader already loaded page 1 before the delete, so they never saw them, and page 2 skips past them.
why: Inserts cause duplicates, deletes cause skips. A cursor causes neither.

### Page 1 with `LIMIT 20 OFFSET 0` takes 2 ms. Page 5,000 with `LIMIT 20 OFFSET 99980` takes 900 ms on the same table. Why?
level: medium
options: The last rows of a table are stored on a slower disk | OFFSET disables the index | The database walks past 99,980 rows in order before it can return 20 | The query cache only holds the first pages
answer: c
sim: a06-scan page=5000 size=20
1. An index can find the first row of an order fast, but it cannot jump to "the 99,981st row" without counting.
2. So the database reads 99,980 rows from the index (and often the table), discards them, and returns the next 20.
3. The cost grows in a straight line with the offset, which is why deep pages slow down.
why: OFFSET is "read and throw away", not "jump to".

## Cursor pagination

Instead of "skip 20", the client says "continue **after this row**". The server returns a **cursor** with each page: a token that marks where the page ended. The client sends it back to get the next page.

```http
GET /orders?limit=3 HTTP/1.1
Host: api.example.com
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{
  "data": [
    { "id": "1042", "total": 2599, "created_at": "2026-03-14T09:30:00Z" },
    { "id": "1041", "total": 1200, "created_at": "2026-03-14T09:12:41Z" },
    { "id": "1037", "total": 450,  "created_at": "2026-03-13T22:05:10Z" }
  ],
  "has_more": true,
  "next_cursor": "eyJjIjoiMjAyNi0wMy0xM1QyMjowNToxMFoiLCJpIjoxMDM3fQ"
}
```

Step through one client reading a list to the end:

```sim flow
title=paging through orders with a cursor
parties=Client|API|Database
steps=Client>API: GET /orders?limit=3 :: The first request has no cursor: start at the newest order.|API>Database: ORDER BY ... LIMIT 4 :: The API asks for one row more than the page size. If a 4th row comes back, there is another page.|Database>>API: 4 rows :: The extra row proves there is more. It is dropped from the response.|API: cursor = last row's key :: The cursor encodes the sort key of the last row returned: its created_at and id.|API>>Client: 3 orders, next_cursor :: The client never reads the cursor. It only stores it and sends it back.|Client>API: GET ?cursor=eyJj...&limit=3 :: Next page: the same query plus the cursor.|API: decodes the cursor :: Now it knows the page must start after (2026-03-13T22:05:10Z, 1037).|API>Database: WHERE (created_at, id) < ::: The index jumps straight to that point. No rows are skipped and thrown away.|Database>>API: 2 rows :: Only 2 rows are left, fewer than the 4 asked for.|API>>Client: 2 orders, has_more: false :: No next_cursor: the client has reached the end.
```

Why it fixes both problems:

- **No shifting.** "After the row with id 1037" means the same thing no matter how many rows were added or deleted above it. New rows appear at the top, where the user will see them on the next refresh.
- **No slowdown.** The database uses the index to jump to the cursor's position, so page 5,000 costs the same as page 1.

What you give up:

- **No jumping to page 37.** You can only go forward (and backward, if you also return a `prev_cursor`).
- **No easy "page 3 of 120"**, because pages have no numbers.

Real APIs that work this way: Stripe (`starting_after=obj_id`, `has_more`), Slack (`cursor`, `response_metadata.next_cursor`), and most social feeds.

### What should a client do with a cursor like `eyJjIjoiMjAyNi0wMy0xM1QyMjowNToxMFoiLCJpIjoxMDM3fQ`?
level: easy
options: Decode it to find the last id, then build the next URL itself | Store it as it is and send it back to get the next page | Show it to the user as a page number | Add the page size to it
answer: b
1. A cursor is **opaque**: its contents are the server's private business.
2. If clients decode it and build their own, the server can never change the format without breaking them.
3. So the client stores the string and sends it back unchanged.
trap: Many cursors are just base64 JSON, so they can be decoded. Being able to read it does not make it part of the contract.

### A mobile app shows an endless feed of posts that are added all the time. Which pagination fits best?
level: easy
options: Page numbers, so users can jump to page 50 | Offset with a larger page size | Cursor pagination | No pagination, load everything once
answer: c
sim: a06-shift method=cursor change=added n=3 size=5
1. The feed changes constantly, so offset would repeat posts as new ones arrive.
2. Nobody jumps to page 50 of an endless feed: they scroll forward.
3. A cursor keeps the place stable and stays fast however far the user scrolls.

## Keyset pagination in SQL

A cursor is just a wrapper. Underneath, the database query is **keyset** (or **seek**) pagination: remember the sort values of the last row, and ask for rows that come after those values.

```sql first page
SELECT id, total, created_at
FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 21;                       -- page size 20, plus 1 to learn if there is more
```

```sql next page, after the row (2026-03-13 22:05:10, 1037)
SELECT id, total, created_at
FROM orders
WHERE (created_at, id) < ('2026-03-13 22:05:10+00', 1037)
ORDER BY created_at DESC, id DESC
LIMIT 21;
```

```sql the index that makes it fast
CREATE INDEX orders_created_id ON orders (created_at DESC, id DESC);
```

Three rules make it correct:

1. **The cursor holds every column of the `ORDER BY`**, here `created_at` and `id`.
2. **The order is unique.** Two orders can share a `created_at`, so `id` breaks the tie. Without it, rows with the same time could land on both pages or on neither.
3. **The comparison matches the direction.** Sorting `DESC` means "the next rows are smaller", so `<`. For `ASC` use `>`.

`(created_at, id) < (x, y)` is a **row comparison**: it means `created_at < x OR (created_at = x AND id < y)`. PostgreSQL uses an index for it directly. On databases where the row form does not use the index well, write the expanded form:

```sql the same filter, spelled out
WHERE created_at < $1
   OR (created_at = $1 AND id < $2)
```

Now compare how many rows each method reads as the page number grows:

```sim a06-scan
page=1000
size=20
```

Building and reading the cursor in Express:

```js routes/orders.js
const encode = (row) => Buffer.from(JSON.stringify({ c: row.created_at, i: row.id })).toString("base64url");
const decode = (s) => JSON.parse(Buffer.from(s, "base64url").toString("utf8"));

app.get("/orders", async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);   // clamp the page size
  let after = null;
  try {
    if (req.query.cursor) after = decode(req.query.cursor);
  } catch {
    return res.status(400).json({ error: "invalid cursor" });
  }
  // the first page has no cursor; later pages seek past the last row they saw
  const where = after ? "WHERE (created_at, id) < ($2, $3)" : "";
  const { rows } = await db.query(
    `SELECT id, total, created_at FROM orders ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT $1`,
    after ? [limit + 1, after.c, after.i] : [limit + 1],
  );
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit);
  res.json({ data: page, has_more: hasMore, next_cursor: hasMore ? encode(page.at(-1)) : null });
});
```

> tip One extra row: fetching `limit + 1` rows is the cheap way to fill `has_more`. You never need a second query to know whether another page exists.

> trap Cursors can be tampered with: a cursor that is plain base64 can be edited by a curious client. Always validate it (bad JSON, wrong types) and answer `400`. If the cursor carries anything sensitive, sign or encrypt it.

### A cursor stores only `created_at`. Orders are sorted by `created_at DESC`, and 5 orders were created in the same second, right at a page boundary. What can happen?
level: hard
options: Nothing, timestamps are always unique | The database sorts ties by id automatically | The query fails with a duplicate key error | Some of those 5 orders are skipped or repeated, because "after this time" cannot say where inside the tie the page ended
answer: d
1. With `WHERE created_at < t`, every order at exactly time `t` is excluded, including those not yet shown: they are skipped.
2. With `WHERE created_at <= t`, all of them come back again: some are repeated.
3. Adding a unique tie-breaker (`ORDER BY created_at DESC, id DESC`, and the cursor holds both) gives each row exactly one position.
why: Keyset pagination needs a total order: the last column of the sort must be unique.

### Orders are listed `ORDER BY total ASC, id ASC`. The last row on page 1 has total 500 and id 77. Which filter gets page 2?
level: hard
options: `WHERE (total, id) < (500, 77)` | `WHERE total > 500` | `WHERE (total, id) > (500, 77)` | `WHERE id > 77`
answer: c
1. The sort is ascending on both columns, so the next rows have larger values: use `>`.
2. A row comparison `(total, id) > (500, 77)` keeps rows with a larger total, and rows with total 500 but a larger id.
3. `total > 500` alone would skip other orders worth exactly 500, and `id > 77` ignores the sort entirely.
shortcut: Same columns as the ORDER BY, same direction: DESC means `<`, ASC means `>`.

## Total counts and their cost

Clients often want "1,284 results". It looks free but it is not:

```sql
SELECT count(*) FROM orders WHERE status = 'paid';
```

To count, the database must visit every matching row (or every index entry). On a table with tens of millions of rows that can take longer than fetching the page itself, and it runs again on every page request.

Ways to handle it:

| Option | How | Trade-off |
| --- | --- | --- |
| Do not return a total | Only `has_more` | Cheapest; fine for feeds and infinite scroll |
| Count only on request | `?include_total=true` | Clients pay the cost only when they need it |
| Approximate count | Planner statistics (PostgreSQL `reltuples`), or "1,000+" | Fast, but not exact |
| Cache the count | Store it, refresh every minute or on writes | Fast, slightly stale |

> tip Good enough counts: "showing 1 to 20 of more than 1,000" is often good enough for users, and lets you stop counting at 1,001 with `SELECT count(*) FROM (SELECT 1 FROM orders WHERE ... LIMIT 1001) t`.

### A product search page shows "page 3 of 8,412" and each request takes 1.2 s, while the same query without the total takes 30 ms. What is the best fix?
level: medium
options: Drop the exact total, or cap it ("10,000+") or cache it, and keep `has_more` | Increase the page size so fewer pages are counted | Add an index on the primary key | Switch from JSON to XML
answer: a
1. The 30 ms query reads one page through an index. The total forces a count of every matching row.
2. Users rarely need the exact number of pages. A capped or cached count, or none, removes most of the cost.
3. The primary key already has an index, and the response format has nothing to do with counting.

## Links, envelopes and the response shape

The client needs three things besides the items: whether there is more, how to ask for it, and sometimes a total. There are two common places to put them.

**In the body (an envelope):**

```json
{
  "data": [ { "id": "1042" }, { "id": "1041" } ],
  "has_more": true,
  "next_cursor": "eyJjIjoi...",
  "links": { "next": "/orders?cursor=eyJjIjoi...&limit=20" }
}
```

**In a `Link` header** (RFC 8288), as GitHub does, with the body being a bare array:

```http
HTTP/1.1 200 OK
Content-Type: application/json
Link: <https://api.example.com/orders?cursor=eyJj...&limit=20>; rel="next",
      <https://api.example.com/orders?limit=20>; rel="first"

[ { "id": "1042" }, { "id": "1041" } ]
```

| Choice | Good | Bad |
| --- | --- | --- |
| Envelope | Easy to read in any client; room for `has_more`, totals, warnings | One more level of nesting to unwrap |
| `Link` header | Body stays a plain list; standard `rel` names | Easy to miss; some clients and tools ignore headers |
| Full `next` URL | Client follows it blindly, server can change parameters freely | Slightly bigger responses |

Good habits whatever you choose:

- **Return the full next URL** (or the cursor) rather than making the client do maths on page numbers.
- **Keep every list endpoint the same shape**, so one helper on the client can page through any of them.
- **Default and cap** the page size, and say both in the docs.
- **Keep filters and sort in the cursor's context.** If the client changes `sort` or `status`, the old cursor no longer makes sense: reject it with `400` rather than return odd results.

### An API returns pages as bare JSON arrays. Where can it tell clients the URL of the next page?
level: easy
options: In a `Link` header with `rel="next"` | In the `Content-Type` header | In the status code | It cannot, without changing to an envelope
answer: a
1. A bare array has no room for extra fields in the body.
2. The `Link` header (RFC 8288) exists for exactly this: `<url>; rel="next"`.
3. GitHub's REST API uses it for its list endpoints.

### A client changes the sort from "newest" to "cheapest" and keeps sending the old `next_cursor`. What should the server do?
level: medium
options: Use the cursor anyway, since it holds an id | Return the first page silently | Reject it with `400`, because the cursor belongs to a different sort order | Return `404 Not Found`
answer: c
1. The cursor encodes the last row's values for the old sort (`created_at, id`).
2. Under the new sort (`total, id`) those values do not mark a position, so the result would be nonsense.
3. A clear `400` ("cursor does not match this query") tells the client to start again from the first page. Some APIs store the sort inside the cursor to detect this.

## Interview questions

### Compare offset and cursor pagination. When would you use each? *
level: medium
| | Offset / page number | Cursor (keyset) |
| --- | --- | --- |
| Request | `?offset=40&limit=20` or `?page=3` | `?cursor=...&limit=20` |
| SQL | `LIMIT 20 OFFSET 40` | `WHERE (created_at, id) < (...) LIMIT 20` |
| Deep pages | Slow: walks past every skipped row | Fast: index jump, same cost on every page |
| Rows added or deleted | Duplicates and skips | Stable |
| Jump to page N | Yes | No, only next (and previous) |
| Total pages | Natural (with a count) | Not natural |

Use **offset** for small or slow-changing data and admin tables that need numbered pages. Use **cursors** for large tables, feeds and public APIs, which is why Stripe, Slack and most social APIs use them. A strong answer adds that the cursor must encode a **unique** sort key (add `id` as a tie-breaker), and that the server should cap the page size.

### Why does `OFFSET` get slow on deep pages, and how do you fix it? *
level: medium
`LIMIT 20 OFFSET 100000` asks for rows 100,001 to 100,020 in a given order. An index can find the start of the order quickly, but it cannot jump to the 100,001st entry: it has to walk through 100,000 entries (and often fetch their rows) and throw them away. Cost grows linearly with the offset.

The fix is **keyset pagination**: remember the sort values of the last row and filter on them.

```sql
SELECT * FROM orders
WHERE (created_at, id) < ($1, $2)
ORDER BY created_at DESC, id DESC
LIMIT 20;
-- with an index on (created_at DESC, id DESC)
```

The index seeks straight to `($1, $2)` and reads 20 entries, so page 5,000 costs the same as page 1. If the product truly needs numbered pages, limit how deep users may go (many search engines stop around page 50) or use a "deferred join" (find the 20 ids with a covering index first, then fetch their rows) to make the skip cheaper.

### What is a cursor, and why should it be opaque?
level: easy
A **cursor** is a token the server returns with each page that marks where the page ended. The client sends it back to get the next page. Inside it is usually the sort key of the last row (for example `created_at` and `id`), base64url-encoded.

It should be **opaque** (the client must not decode or build it) because:

- the server can change what is inside (add a column, switch to a different index, add a filter hash) without breaking anyone;
- clients cannot craft cursors that jump to arbitrary positions or probe for data;
- it keeps the API's contract small: "send back what we gave you".

The server must still validate it (it can be tampered with) and can sign or encrypt it if it holds anything sensitive. Many APIs also give cursors a lifetime and reject old ones.

### How do you implement keyset pagination when the sort column is not unique? *
level: hard
Add a unique column, usually the primary key, as the last sort key, and put both values in the cursor.

```sql
-- sort by price, cheapest first, ties broken by id
SELECT id, name, price FROM products
WHERE (price, id) > ($1, $2)
ORDER BY price ASC, id ASC
LIMIT 21;

CREATE INDEX products_price_id ON products (price, id);
```

Without the tie-breaker, many rows can share a price. A cursor of "price 500" cannot say which of the 500-priced rows was last, so `>` skips the rest of them and `>=` repeats them.

Points an interviewer will push on:

- The **directions must match**: `ASC` uses `>`, `DESC` uses `<`. Mixed directions (`price ASC, id DESC`) cannot use one row comparison; write the expanded `OR` form or store a negated value.
- The **index must match** the `ORDER BY` columns and directions, or the database falls back to sorting.
- **Nullable sort columns** need care, because `NULL` does not compare with `<`; sort nulls explicitly (`NULLS LAST`) and handle them in the filter, or avoid nullable sort keys.

### How would you return the total number of results on a table with 50 million rows?
level: hard
First ask whether the client really needs an exact number. `count(*)` must visit every matching row or index entry, so on 50 million rows it can take seconds, and it runs on every page.

Options, cheapest first:

1. **No total**: return `has_more` only. Ideal for feeds and infinite scroll.
2. **Capped count**: count up to a limit and show "10,000+": `SELECT count(*) FROM (SELECT 1 FROM t WHERE ... LIMIT 10001) x`.
3. **Approximate count**: PostgreSQL's planner estimate (`reltuples` in `pg_class`, or the row estimate from `EXPLAIN`) for the whole table; good for "about 50 million".
4. **Counter maintained on write**: a counts table updated by the application or a trigger, or a materialized view refreshed on a schedule.
5. **A search engine** (Elasticsearch, OpenSearch) for filtered counts over huge data, which gives fast approximate totals.

Make the total opt-in (`?include_total=true`) so clients that do not need it do not pay for it.

### Where would you put pagination information: in the body or in headers?
level: easy
Both work; the important part is consistency across every list endpoint.

- **Body envelope** (`{ "data": [...], "has_more": true, "next_cursor": "..." }`): visible to every client and tool, has room for totals and warnings. Most modern JSON APIs (Stripe, Slack) do this.
- **`Link` header** (RFC 8288, `rel="next"`, `rel="prev"`, `rel="first"`, `rel="last"`): keeps the body a plain array and uses a standard format. GitHub does this.

Either way, give the client a complete next URL or an opaque cursor, never make it compute the next page, and document the default and maximum page size.

### A user says your list sometimes shows the same item twice while scrolling. How do you investigate?
level: medium
The usual causes, in the order I would check them:

1. **Offset pagination on a changing list.** New rows arriving at the top push earlier rows into the next page's offset. Reproduce by inserting rows between two page requests. Fix: switch to cursor pagination.
2. **An unstable sort.** `ORDER BY created_at` with ties lets the database return tied rows in any order, which can differ between two queries. Fix: add a unique tie-breaker (`, id`).
3. **A cursor built from a non-unique key**, with `<=` in the filter, so tied rows repeat. Fix: put the tie-breaker in the cursor.
4. **Client bugs**: the app merges pages without de-duplicating by id, or fires the same "load more" request twice on a fast scroll.

A good answer also mentions making the client de-duplicate by id as a safety net, since it is cheap.

### Design the pagination for `GET /users/{id}/notifications` in a mobile app.
level: hard
Requirements: a long, constantly growing list; users scroll forward and pull to refresh for new items; no jumping to page 50.

- **Cursor pagination** on `(created_at DESC, id DESC)`, with an index on `(user_id, created_at DESC, id DESC)` since every query filters by user.
- **Request**: `GET /users/42/notifications?limit=30&cursor=...`, default 30, maximum 100.
- **Response**: `{ "data": [...], "has_more": true, "next_cursor": "..." }`, using `limit + 1` to fill `has_more`.
- **Refresh for new items**: return a `prev_cursor` (the newest row's key) so the app can ask for rows *newer* than what it has, with `>` in the filter, instead of reloading everything.
- **No total count**, only an unread count kept as a counter, since that is what the badge needs.
- **Opaque, validated cursors**, rejected with `400` if malformed or if they belong to another user.
- **Deleted notifications** simply disappear; cursors stay valid because they mark a position, not a row that must still exist.
