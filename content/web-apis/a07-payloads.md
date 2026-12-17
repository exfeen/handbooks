title: Request and Response Design

The body of a request and a response is the part of an API people touch most. Checking every input, answering with errors a developer can act on, and choosing sensible shapes for dates, money and IDs saves your clients days of guessing.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Validation | Checking a request body against rules before using it |
| Schema | The rules written down as data or code: JSON Schema, Zod, Joi, Pydantic |
| `400 Bad Request` | The request cannot be read at all (broken JSON, wrong shape) |
| `422 Unprocessable Content` | The JSON is fine but its values break the rules |
| Problem Details | Standard error body, `application/problem+json` (RFC 9457) |
| Mass assignment | Copying every client field into the database, so a client can set `role` or `is_admin` |
| Envelope | A wrapper object around the data: `{ "data": ..., "meta": ... }` |
| Null vs missing | `"x": null` means "x has no value"; leaving `x` out means "not given" |
| ISO 8601 | Date format `2026-03-14T09:30:00Z`; always send UTC with the `Z` |
| Minor units | Money as a whole number of the smallest unit: 2599 cents, not 25.99 |
| `Content-Type` | What format the body I am sending is in |
| `Accept` | What formats I can read in the reply |
| `406` / `415` | Server cannot send any format you accept / cannot read the format you sent |
| JSON Merge Patch | PATCH body shaped like the document, `null` deletes (RFC 7396) |
| JSON Patch | PATCH body as a list of operations: add, remove, replace, move, copy, test (RFC 6902) |
| Over-fetching | Getting far more fields than you need |
| Under-fetching | Needing many requests to build one screen |

> remember Words first: a **payload** or **body** is the data carried by a request or response, after the headers. **JSON** is the text format almost every API uses: objects in `{ }`, lists in `[ ]`. A **field** (or key, or property) is one named value in an object. To **parse** is to turn text into data a program can use. **Coerce** means quietly converting a value to another type, like the text `"29"` to the number `29`.

## Validate every input

Anything in a request came from outside your control: a browser, a script, an attacker with `curl`. The server must check it before using it. Front-end checks are a convenience for users; they do not protect the server, because anyone can skip them and call the API directly.

Validation answers four questions about each field:

- **Is it there?** Required fields must be present.
- **Is it the right type?** A number, not the text `"29"`.
- **Is the value allowed?** Length, range, format (email, URL, date), one of a fixed list.
- **May this client set it at all?** Fields like `role`, `balance` or `is_verified` must never come from the request body.

The last one is **mass assignment**: code like `db.users.create(req.body)` copies whatever the client sent, so adding `"role": "admin"` makes you an admin. The cure is to build the record only from fields the schema lists, and to reject (or drop) everything else.

Try it: tap the values to break the body in different ways.

```sim a07-validate
```

Write the rules once, as a **schema**, rather than as scattered `if` statements. In Node, Zod is the common choice:

```js routes/users.js
import express from "express";
import { z } from "zod";

const CreateUser = z.strictObject({            // strict: unknown fields are an error
  email: z.email(),
  name: z.string().min(1).max(50),
  age: z.number().int().min(13).max(120).optional(),
  plan: z.enum(["free", "pro", "team"]),
  nickname: z.string().max(30).nullable().optional(),
});

app.post("/users", express.json({ limit: "100kb" }), async (req, res) => {
  const result = CreateUser.safeParse(req.body);
  if (!result.success) {
    return res.status(422).type("application/problem+json").json({
      type: "https://api.example.com/problems/validation",
      title: "Invalid request body",
      status: 422,
      errors: result.error.issues.map((i) => ({ field: i.path.join("."), detail: i.message })),
    });
  }
  const user = await createUser(result.data);    // only the parsed, known fields
  res.status(201).location(`/users/${user.id}`).json(user);
});
```

The same rules as **JSON Schema**, a language-neutral standard that OpenAPI uses too, so one file can drive validation, docs and generated clients:

```json user.schema.json
{
  "type": "object",
  "required": ["email", "name", "plan"],
  "additionalProperties": false,
  "properties": {
    "email": { "type": "string", "format": "email" },
    "name": { "type": "string", "minLength": 1, "maxLength": 50 },
    "age": { "type": "integer", "minimum": 13, "maximum": 120 },
    "plan": { "enum": ["free", "pro", "team"] },
    "nickname": { "type": ["string", "null"], "maxLength": 30 }
  }
}
```

> tip Limit the body size too: `express.json({ limit: "100kb" })` refuses huge bodies with `413 Content Too Large` before your code spends memory on them.

> trap Validation is not escaping: a valid name can still contain `<script>` or a quote. Validation checks shape; you still escape output for HTML and use parameterised SQL queries.

### A sign-up form checks the email format in the browser. Does the API still need to check it?
level: easy
options: Yes, because anyone can call the API without the form | No, the browser already did | Only if the API is public | Only for admin users
answer: a
sim: a07-validate
1. The form's check runs on the user's machine, so it can be switched off, edited, or skipped with `curl` or a script.
2. The API is the only place the rules can be enforced.
3. Browser checks are still useful: they give instant feedback. They just do not count as security.

### An endpoint does `await db.users.update(id, req.body)`. A user sends `{ "name": "Ana", "credits": 999999 }`. What is the bug called, and the fix?
level: medium
options: SQL injection; escape the values | Over-fetching; return fewer fields | CSRF; add a token | Mass assignment; update only the fields a schema allows
answer: d
1. The code trusts every key in the body and writes it straight to the database.
2. That lets a client set fields it should never control, like `credits` or `role`. This is mass assignment (OWASP calls it "Broken Object Property Level Authorization").
3. Parse the body with a schema that lists the allowed fields (a strict object rejects the rest) and build the update from the parsed result only.

## Errors a developer can act on

A good error tells the developer **what** was wrong, **where**, and ideally **how to fix it**, in a shape their code can read. The standard shape is **Problem Details** (RFC 9457, which replaced RFC 7807), sent as `application/problem+json`:

```http a validation failure
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation",
  "title": "Invalid request body",
  "status": 422,
  "detail": "2 fields are invalid.",
  "instance": "/users",
  "errors": [
    { "field": "email", "detail": "must be a valid email address" },
    { "field": "address.zip", "detail": "must be 6 digits" }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `type` | A URL naming this kind of problem; clients branch on it (it can link to docs) |
| `title` | Short, human summary of the kind of problem |
| `status` | The HTTP status code, repeated for convenience |
| `detail` | What went wrong in this particular request |
| `instance` | Which request or resource it was about |
| `errors` | An extension: your list of field errors |

Rules of thumb:

- **Return all field errors at once**, not one per request, so a form can mark every bad field together.
- **Name the field by its path** (`items[2].quantity`, `address.zip`), not by position in a message.
- **Give a stable code** (`type`, or a `code` like `"email_taken"`) for programs, and a message for people. Never make clients parse the message text.
- **Never leak internals**: no stack traces, SQL, or file paths. Log them with a request ID and return the ID.
- **Use the status code properly**, not `200` with `"success": false` (see [status codes](#a04)).

`400` or `422`? Use `400 Bad Request` when the body cannot be read at all (broken JSON, wrong content type of data), and `422 Unprocessable Content` when it parses but the values break the rules. Many big APIs use `400` for both; either is fine if you are consistent.

### A client sends `{"email": "ana@example.com", "age": }` (the JSON is broken). Which status fits best?
level: easy
options: `400 Bad Request` | `422 Unprocessable Content` | `404 Not Found` | `500 Internal Server Error`
answer: a
1. The body is not valid JSON, so the server cannot even read the values to check them.
2. That is a malformed request: `400`.
3. `422` is for JSON that parses but whose values break the rules; `500` would blame the server for the client's mistake.

### Which error body is most useful to a client developer?
level: medium
options: `{ "error": true }` | `{ "message": "Something went wrong" }` | `{ "type": ".../validation", "status": 422, "errors": [{ "field": "email", "detail": "must be a valid email address" }] }` | `{ "error": "ValidationError at UserService.js:88" }`
answer: c
1. A bare flag or vague message says nothing about what to fix.
2. A stack location leaks internals and still does not name the field.
3. A typed problem with a field path and detail lets code highlight the right field and lets people read the reason.

## Shapes and names

Clients write code against your field names and shapes, so pick conventions once and apply them everywhere.

**Naming.** Pick `snake_case` (Stripe, GitHub) or `camelCase` (Google, many JavaScript APIs) and never mix them. Use plain, full words (`created_at`, not `crtd`), plural names for lists (`items`), and `is_` or `has_` for booleans.

**Envelopes.** Return a single resource bare, and wrap lists so there is room for paging data:

```json GET /users/7
{ "id": "usr_7", "name": "Ana Rao", "plan": "pro" }
```

```json GET /users
{ "data": [ { "id": "usr_7", "name": "Ana Rao" } ], "has_more": false }
```

Avoid the "everything is 200" envelope, `{ "success": false, "data": null, "error": "..." }` with status `200`: caches, monitoring and client libraries all trust the status code.

**Null versus missing.** These mean different things, and the difference matters most in updates:

| In the body | In a response means | In a PATCH means |
| --- | --- | --- |
| `"nickname": "ani"` | has this value | set it to this |
| `"nickname": null` | known to have no value | clear it |
| no `nickname` key | not included (maybe not asked for) | leave it as it is |

Decide whether your responses always include every field (with `null` when empty) or leave empty fields out, document it, and keep to it. Always including them is easier for clients with strict types.

### A PATCH body is `{ "phone": null }`. With JSON Merge Patch rules, what happens to `phone`?
level: easy
options: Nothing, null is ignored | The request is rejected | The phone number is removed | It is set to the text "null"
answer: c
1. In a merge patch, a field that is present with `null` means "remove this field".
2. Leaving `phone` out of the body would be the way to leave it unchanged.
why: Missing means "do not touch", null means "clear".

## Dates, money, IDs and enums

These four cause most real-world bugs in API payloads.

**Dates and times**: use **ISO 8601** (the RFC 3339 profile) strings in **UTC**:

```json
{ "created_at": "2026-03-14T09:30:00Z", "birthday": "1994-07-21" }
```

- `Z` means UTC. Store and send UTC; let the client show local time.
- Never `03/04/2026`: is that March or April?
- A pure date (a birthday) has no time zone; send `YYYY-MM-DD`.
- Unix timestamps (`1773480600`) work, but people cannot read them in logs; if you use them, say seconds or milliseconds.

**Money**: never a floating-point number. In binary floating point `0.1 + 0.2` is `0.30000000000000004`, and those errors add up across invoices.

```json
{ "amount": 2599, "currency": "EUR" }
```

- Send an **integer in minor units** (cents, paise): 2599 means 25.99 EUR. Stripe does this.
- Always send the **currency code** (ISO 4217: `EUR`, `INR`, `USD`) with the amount.
- Not every currency has 2 decimals: `JPY` has 0, `KWD` has 3. Use a table, not a hard-coded 100.
- A decimal string (`"25.99"`) is the other safe choice; a JSON number with a fraction is not.

**IDs**: send them as **strings**, even when they are numbers in your database:

```js
JSON.parse('{"id": 9007199254740993}').id   // 9007199254740992: the last digit changed!
```

JavaScript numbers are exact only up to `2^53 - 1` (9,007,199,254,740,991). Big IDs (Twitter's, Snowflake-style IDs) silently change when a browser parses them. Strings also let you change the ID scheme later, and prefixes like `usr_` or `ord_` make logs readable and stop an order ID being used as a user ID.

**Enums**: send readable strings, not numbers: `"status": "shipped"`, not `"status": 3`. Document that **new values may be added**, and write clients that handle an unknown value (show "other", do not crash). See [versioning](#a08) for why.

### A JavaScript client shows order `1234567890123456789` as `1234567890123456800`. What is wrong?
level: medium
options: The database rounded the ID | The ID was sent as a JSON number larger than JavaScript can hold exactly | The client used the wrong time zone | The server compressed the response
answer: b
1. JavaScript stores all numbers as 64-bit floating point, exact only up to 2^53 - 1, about 9 x 10^15.
2. This ID is about 1.2 x 10^18, so `JSON.parse` rounds it to the nearest number it can hold.
3. Send IDs as strings: `"id": "1234567890123456789"`.

### An API returns `"price": 19.99` and a client sums 1,000 line items. The total is off by a fraction of a cent. What is the best fix?
level: medium
options: Round the total to 2 decimals at the end | Send the price as a percentage | Use a bigger float type in JSON | Send money as integer minor units (1999) with a currency code
answer: d
1. 19.99 cannot be stored exactly as a binary float, so every addition carries a tiny error.
2. Rounding at the end hides the symptom but can still give the wrong cent.
3. Integers are exact: `1999` with `"currency": "USD"` sums correctly, and the client divides only for display.

## Content negotiation

Two headers say which formats are in play:

- **`Content-Type`** on a request or response: "the body **I am sending** is in this format".
- **`Accept`** on a request: "these are the formats **I can read** in your reply", optionally with preferences (`q` values).

When they do not fit, the server says so with a specific status:

```sim flow
title=formats the server cannot handle
parties=Client|API
steps=Client>API: POST Content-Type: text/xml :: The client sends an XML body to an API that only reads JSON.|API: checks Content-Type :: The server looks at the declared format before parsing anything.|API>>Client: 415 Unsupported Media Type :: I cannot read what you sent. For PATCH, an Accept-Patch header can list the formats it does read.|Client>API: GET Accept: text/csv :: The client asks for CSV only.|API>>Client: 406 Not Acceptable :: I cannot produce any format you accept. Many APIs instead ignore Accept and send JSON anyway.|Client>API: GET Accept: application/json :: A format both sides know.|API>>Client: 200, Content-Type: app/json :: The reply says what it is. Vary: Accept tells caches the answer depends on that header.
```

```js reject bodies that are not JSON
app.use((req, res, next) => {
  // req.is gives null when there is no body, false when the body is another type
  if (["POST", "PUT", "PATCH"].includes(req.method) && req.is(["application/json", "application/*+json"]) === false) {
    return res.status(415).json({ title: "Send the body as application/json" });
  }
  next();
});
```

> trap 415 and 406 are easy to swap: **415**, the server cannot read the format **you sent** (`Content-Type`); **406**, the server cannot send a format **you accept** (`Accept`).

Content negotiation can also pick a language (`Accept-Language`), an encoding (`Accept-Encoding: gzip, br`), or a version (`Accept: application/vnd.example.v2+json`, see [versioning](#a08)).

### A client POSTs a form-encoded body (`application/x-www-form-urlencoded`) to an API that only accepts JSON. What should it get back?
level: easy
options: `415 Unsupported Media Type` | `406 Not Acceptable` | `400 Bad Request` with an empty body | `200 OK` with an empty user
answer: a
1. The problem is the format of the body the client **sent**, which `Content-Type` declares.
2. "I cannot read this media type" is `415 Unsupported Media Type`.
3. `406` is about the reply format the client asked for in `Accept`.

## Partial updates: two kinds of PATCH

`PUT` replaces a whole resource (see [methods](#a03)). To change one field you use `PATCH`, and there are two standard body formats for it.

**JSON Merge Patch** (RFC 7396, `application/merge-patch+json`): send a partial document. Fields present are set, `null` deletes, nested objects merge, missing fields stay as they are.

```http
PATCH /users/7 HTTP/1.1
Content-Type: application/merge-patch+json

{ "address": { "city": "Mumbai" }, "nickname": null }
```

**JSON Patch** (RFC 6902, `application/json-patch+json`): send a list of operations, each aimed at a path (a JSON Pointer such as `/tags/0`). They run in order, and **all or nothing**: if one fails, none are applied.

```http
PATCH /users/7 HTTP/1.1
Content-Type: application/json-patch+json

[
  { "op": "test", "path": "/plan", "value": "free" },
  { "op": "replace", "path": "/plan", "value": "pro" },
  { "op": "add", "path": "/tags/-", "value": "upgraded" }
]
```

Try each change both ways:

```sim a07-patch
task=add a tag
kind=merge patch
```

| | Merge Patch | JSON Patch |
| --- | --- | --- |
| Body | A partial document | A list of operations |
| Easy to write by hand | Yes | Less so |
| Set a field to `null` | Impossible (null deletes) | Yes, `replace` with `null` |
| Change one item in an array | No: send the whole array | Yes: `/tags/1`, `/tags/-` |
| Conditional change | No | `test` operation |
| Used by | Most JSON APIs, Kubernetes | Kubernetes, Azure DevOps, ASP.NET Core |

Most APIs use merge-patch style because it is simple. Pick JSON Patch when clients must edit arrays precisely or need `test`.

> trap Whole arrays lose edits: a PATCH that replaces a whole array can lose another user's edit made at the same moment. Guard updates with `If-Match` (see [conditional requests](#a09)), or use JSON Patch operations on single items.

### A to-do API uses JSON Merge Patch. Two phones each add a different item to the same `items` array at the same time. What can happen?
level: hard
options: Both items are always kept, merge patch merges arrays | The server rejects both | One phone's item is lost, because each sends the whole array and the last write wins | The array becomes two arrays
answer: c
1. Merge patch cannot address one array item, so each phone sends the complete new array: its old copy plus its own item.
2. The second write replaces the array again, without the first phone's item.
3. Fixes: JSON Patch `add` with `/items/-`, a separate `POST /lists/1/items`, or `If-Match` so the second write fails with `412` and retries.

### With JSON Patch, a request has 3 operations and the second fails (its path does not exist). What is stored?
level: medium
options: The first operation's change only | All three, with the failed one skipped | The first and third operations | Nothing: the whole patch is rejected
answer: d
1. RFC 6902 applies the operations in order, as one unit.
2. If any operation fails, the whole patch fails and the document stays as it was.
3. That is why `test` works as a guard: a failed test stops every later change.

## Over-fetching and under-fetching

A fixed response shape rarely fits every screen:

- **Over-fetching**: the list screen needs `id` and `name`, but `GET /users` returns 40 fields per user, including big nested objects. Wasted bandwidth and battery.
- **Under-fetching**: the order page needs the order, its customer and its items, so the app makes 1 + 1 + N requests in a row. Each round trip on a phone can cost 100 ms or more.

Common fixes, from least to most machinery:

| Fix | Example |
| --- | --- |
| Sparse fieldsets | `GET /users?fields=id,name` |
| Expand or include related data | `GET /orders/42?expand=customer,items` (Stripe uses `expand[]`) |
| Purpose-built endpoints | `GET /orders/42/summary` for one screen |
| Backend for frontend (BFF) | A thin server per app that calls many services and returns one shaped response |
| A query language | [GraphQL](#a15): the client lists exactly the fields it wants |

> tip Limit expansion: keep it opt-in and shallow. `?expand=customer.orders.items.product` can turn one request into thousands of database rows.

### An app's home screen makes 23 sequential API calls on a slow mobile network and takes 4 seconds to load. Which fix tackles the cause?
level: medium
options: Return the data the screen needs in fewer calls, with `expand`/`include`, a BFF endpoint or GraphQL | Add more servers behind the load balancer | Increase the HTTP timeout | Switch the responses from JSON to XML
answer: a
1. The time is spent mostly in round trips: 23 waits, one after another, each paying network latency.
2. More servers make each call a little faster but leave 23 round trips.
3. Getting the related data in one or two calls removes most of the waiting. This is under-fetching.

## Interview questions

### How do you validate input in an API, and where should validation live? *
level: medium
Validate **every** request on the server, at the edge of the API, before any business logic runs:

1. **Parse**: reject broken JSON, wrong `Content-Type` (`415`) and oversized bodies (`413`).
2. **Validate against a schema** (Zod, Joi, JSON Schema with Ajv, Pydantic in Python): required fields, types, lengths, ranges, formats, enums.
3. **Allow-list fields**: reject or drop unknown fields, so clients cannot set `role` or `balance` (mass assignment).
4. **Business rules** that need data (email already taken, enough stock) come next, in the service layer, with their own error codes (`409` for conflicts).

Then return all errors at once, with field paths, as `422` (or `400`) Problem Details.

Points to add: client-side checks are only for user experience; the schema can be shared with OpenAPI docs and generated clients; validation does not replace output escaping or parameterised queries; and the same schema should **parse** the input into typed data, so the rest of the code never touches the raw body.

### What does a good error response look like? *
level: easy
It uses the right **status code**, and a consistent, machine-readable body. The standard is Problem Details (RFC 9457):

```json
{
  "type": "https://api.example.com/problems/insufficient-funds",
  "title": "Insufficient funds",
  "status": 422,
  "detail": "The balance is 30.00 EUR but the transfer is 50.00 EUR.",
  "instance": "/transfers/tr_81",
  "balance": 3000
}
```

- A stable **type** or code that programs branch on; a **message** for people.
- **Field paths** for validation errors, all of them at once.
- A **request ID** to find the logs, with no stack traces, SQL or internal names.
- The **same shape** on every endpoint, so clients write one error handler.

### What is the difference between PUT and PATCH, and between JSON Merge Patch and JSON Patch? *
level: medium
**PUT** replaces the whole resource with the body: fields you leave out are reset or removed. It is idempotent. **PATCH** changes part of it.

PATCH needs a body format:

| | JSON Merge Patch (RFC 7396) | JSON Patch (RFC 6902) |
| --- | --- | --- |
| Body | Partial document | List of operations with paths |
| `null` | Deletes the field | A normal value |
| Arrays | Replaced whole | Edit one item (`/tags/1`, `/tags/-`) |
| Atomic | One change | All operations or none |
| Extras | None | `test`, `move`, `copy` |

Merge patch is easier and fits most APIs; JSON Patch fits precise array edits and conditional changes. A good answer mentions that neither is idempotent by nature (JSON Patch `add` to `/tags/-` appends again on a retry), and that concurrent edits need `If-Match`.

### Why should money not be sent as a floating-point number, and what do you send instead?
level: medium
Binary floating point cannot store most decimal fractions exactly: `0.1 + 0.2 === 0.30000000000000004`. Each sum, tax or discount adds a tiny error, and across thousands of line items totals go off by a cent, which breaks reconciliation with banks.

Send instead:

- an **integer in minor units** plus an **ISO 4217 currency code**: `{ "amount": 2599, "currency": "EUR" }`; or
- a **decimal string**: `{ "amount": "25.99", "currency": "EUR" }`.

And handle currencies with 0 or 3 decimal places (`JPY`, `KWD`) from a table. On the server, store money as integers or `NUMERIC`/`DECIMAL` in the database, never `FLOAT`.

### Why do many APIs send numeric IDs as strings?
level: easy
JSON numbers are parsed by JavaScript as 64-bit floats, which are exact only up to `2^53 - 1` (about 9 x 10^15). IDs from Snowflake-style generators or large tables exceed that, and `JSON.parse` silently rounds them, so the client then asks for the wrong record. Twitter famously added `id_str` next to `id` for this reason.

Strings also:

- let you change the ID scheme (UUIDs, prefixed IDs like `usr_8f2k`) without a breaking change;
- make IDs unambiguous in logs and impossible to do maths on by accident;
- with prefixes, show the type, so an order ID passed as a user ID fails clearly.

### What are content negotiation, 406 and 415?
level: medium
Content negotiation is how client and server agree on formats using headers:

- **`Content-Type`** says what the body being sent is (`application/json`).
- **`Accept`** says which response formats the client can read, with preferences: `Accept: application/json, text/csv;q=0.5`.
- Also `Accept-Language`, `Accept-Encoding` (gzip, br) and vendor media types for versions.

The server picks the best match, sets `Content-Type` on the reply and adds `Vary: Accept` so caches keep the variants apart.

- **`415 Unsupported Media Type`**: the server cannot read the request body's format.
- **`406 Not Acceptable`**: the server cannot produce any format the client accepts. Many APIs never send it and simply return their default format, which HTTP allows.

### What is the difference between null and a missing field, and why does it matter?
level: medium
- **Missing**: the field is not in the body. In a response, it may mean "not requested" or "not applicable"; in a PATCH, it means **leave it unchanged**.
- **`null`**: the field is present and has **no value**. In a PATCH (merge patch), it means **clear it**.

It matters because a client that serialises every field of its model, with `null` for "not loaded", can wipe data on every update. And strictly typed clients (Swift, Kotlin, TypeScript) need to know whether a field can be absent, `null`, or both.

Good practice: document for every field whether it is optional and whether it is nullable, keep responses consistent (always include fields, using `null` when empty, is easiest for clients), and in schemas express both (`.nullable().optional()` in Zod).

### How would you deal with over-fetching and under-fetching in a REST API?
level: hard
First measure: which screens make many calls, and which responses are large but mostly unused.

- **Over-fetching** (too many fields): sparse fieldsets (`?fields=id,name`), smaller default representations with details on a separate endpoint, and compression.
- **Under-fetching** (too many calls): `?expand=` or `?include=` for related resources (Stripe, JSON:API), batch endpoints (`GET /users?ids=1,2,3`), or a purpose-built endpoint for a hot screen.
- **Different clients with different needs**: a **backend for frontend** per app, which aggregates services server-side over fast internal links.
- **Many varied clients**: **GraphQL**, where each query names its fields, at the cost of harder caching, rate limiting by query cost, and N+1 problems moved to the server (solved with batching, like DataLoader).

Trade-offs to mention: expansions must be limited in depth and counted toward rate limits; field selection reduces HTTP cache hit rates because each variant is a different URL; and purpose-built endpoints are fast but couple the API to one screen.
