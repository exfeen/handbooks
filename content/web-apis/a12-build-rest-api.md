title: Building a REST API in Node.js

Time to build one. This chapter puts a real API together with Node.js and Express, piece by piece: the folders, the middleware chain, validation, errors, configuration, PostgreSQL, logging, a full create, read, update and delete resource, tests, and a clean shutdown.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Express | The most used web framework for Node.js. Version 5 is current; 4 is still everywhere |
| Middleware | A function `(req, res, next)` that runs on the way to the handler; it either answers or calls `next()` |
| Router | A group of routes mounted under a path: `app.use("/books", booksRouter)` |
| Handler / controller | The function for one route: reads the request, calls a service, sends the response |
| Service | Business rules, with no HTTP in it: "a book needs an author" |
| Repository | The only code that talks SQL |
| Validation | Checking the body, path and query against a schema before any work, answering `400` if wrong |
| Error handler | Middleware with four arguments `(err, req, res, next)`, registered last |
| Parameterised query | SQL with `$1, $2` placeholders and the values sent apart, so input can never become SQL |
| Connection pool | A few database connections kept open and shared by all requests |
| Environment variables | Settings and secrets given to the process from outside, never written in the code |
| Supertest | Sends HTTP requests to your app in tests, without opening a real port |
| Graceful shutdown | On `SIGTERM`, stop taking new requests, finish the ones in flight, close the pool, exit |

> remember Words first: a **request object** (`req`) holds what the client sent: method, path, headers, body. A **response object** (`res`) is how you answer. A **promise** is a value that arrives later; `await` waits for it, and a **rejected** promise is an error that arrived later. **SQL injection** is when text from a user ends up run as part of a database command. A **signal** (`SIGTERM`, `SIGINT`) is the operating system telling a process to stop.

## The plan: one resource, four layers

We will build a books API:

| Method and path | Does | Success |
| --- | --- | --- |
| `GET /books?limit=20&offset=0` | List books, a page at a time | `200` and an array |
| `GET /books/:id` | One book | `200`, or `404` |
| `POST /books` | Create (needs a token) | `201`, a `Location` header and the book |
| `PATCH /books/:id` | Change some fields (needs a token) | `200` and the updated book |
| `DELETE /books/:id` | Delete (needs a token) | `204` and no body |

The code is split into **layers**, each with one job, so each can be changed and tested on its own:

```text
books-api/
  package.json            "type": "module", scripts: start, dev, test
  .env.example            the settings the app needs, with no real secrets
  src/
    server.js             reads config, starts listening, shuts down cleanly
    app.js                builds the Express app; does NOT listen (tests import it)
    config.js             reads and checks environment variables
    db.js                 the PostgreSQL connection pool
    logger.js             one pino logger for the whole app
    errors.js             HttpError: an error that knows its status code
    routes/books.routes.js         which URL goes to which handler, with which middleware
    controllers/books.controller.js   HTTP in, HTTP out
    services/books.service.js      the rules
    repositories/books.repo.js     the SQL
    schemas/books.schemas.js       what a valid body, id and query look like
    middleware/auth.js, validate.js, errors.js
  test/books.test.js
```

Step through one request going down the layers and back up:

```sim flow
title=POST /books through the layers
parties=Client|Ctrl|Service|Repo|DB
steps=Client>Ctrl: POST /books {title, author} :: The request has passed logging, JSON parsing, auth and validation middleware, and the books router matched POST / to the controller's create(req, res).|Ctrl>Service: createBook(data, user) :: The controller pulls the checked data out of the request. No req or res goes deeper than this.|Service>Repo: insert(book) :: The service applies the rules (who created it) and asks the repository to save it.|Repo>DB: INSERT ... VALUES ($1, $2) :: A parameterised query: the values travel separately from the SQL.|DB>>Repo: the new row, id 7 :: RETURNING gives back the row with its new id and timestamps.|Repo>>Service: book 7 :: A plain object, not a database row type.|Service>>Ctrl: book 7 :: Nothing here knows about HTTP status codes.|Ctrl>>Client: 201, Location: /books/7 :: Only the controller decides the status, headers and JSON.
```

Why bother with layers in a small app?

- **Testing:** a service can be tested with a fake repository, with no database and no HTTP.
- **Change:** move from PostgreSQL to another store and only the repository changes; add a GraphQL or queue entry point and it reuses the same service.
- **Reading:** every file answers one question. Where is the SQL? In `repositories/`. Where is the status code? In the controller.

> trap Over-layering: a layer that only passes the call on adds files and no value. For a tiny service, controller plus repository is fine. Split out a service when there are real rules to put in it.

### Why does `app.js` build the app but not call `app.listen()`?
level: easy
options: Express forbids calling listen in the same file | Tests can import the app and send requests to it without opening a real port, and `server.js` alone decides how it starts | It makes the app faster | `listen` must always be in a file called server.js
answer: b
1. Supertest takes an app object and sends requests to it in memory, on a random free port it manages itself.
2. If importing `app.js` also started a server on port 3000, every test file would fight for that port, and tests could not run in parallel.
3. Keeping the start-up (port, signals, shutdown) in `server.js` is a separation of jobs, not an Express rule.

### A teammate puts `pool.query("SELECT ...")` straight into a route handler "to save a file". What is the main cost?
level: medium
options: Queries become slower | Express cannot run SQL in a handler | Nothing at all | HTTP and SQL are now mixed, so the rule cannot be tested without a database and a request, and the SQL cannot be reused
answer: d
1. The query works the same wherever it is written, so speed is not the issue.
2. The handler now knows about HTTP and about SQL. Testing its logic needs both a request and a database.
3. Another entry point (a job, a CLI command) that needs the same data must copy the SQL.
why: Layers are about what you can change and test alone, not about speed.

## Middleware: the pipeline

Every request walks down a list of **middleware** functions in the order you registered them. Each one gets `(req, res, next)` and does exactly one of three things:

1. **Answers** with `res.json(...)`, `res.status(...).end()` and so on. The walk stops.
2. Calls **`next()`** to hand the request to the next function.
3. Calls **`next(err)`**, or throws (in Express 5, also returns a rejected promise). Express then skips all normal middleware and jumps to the **error handlers**.

If a middleware does none of these, the request **hangs** until the client gives up.

```js src/app.js
import express from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { logger } from "./logger.js";
import { booksRouter } from "./routes/books.routes.js";
import { notFound, errorHandler } from "./middleware/errors.js";

export function createApp() {
  const app = express();
  app.use(helmet());                         // safe default security headers
  app.use(pinoHttp({ logger }));             // one log line per request, with a request id
  app.use(express.json({ limit: "100kb" })); // parse JSON bodies, refuse huge ones

  app.get("/health", (req, res) => res.json({ ok: true }));
  app.use("/books", booksRouter);            // every /books route

  app.use(notFound);                         // no route matched
  app.use(errorHandler);                     // four arguments: only runs on errors
  return app;
}
```

Middleware can be **app-wide** (`app.use`), for one **router**, or for **one route**:

```js src/routes/books.routes.js
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as books from "../controllers/books.controller.js";
import { bookCreate, bookPatch, idParam, listQuery } from "../schemas/books.schemas.js";

export const booksRouter = Router();

booksRouter.get("/", validate({ query: listQuery }), books.list);
booksRouter.get("/:id", validate({ params: idParam }), books.get);
booksRouter.post("/", requireAuth, validate({ body: bookCreate }), books.create);
booksRouter.patch("/:id", requireAuth, validate({ params: idParam, body: bookPatch }), books.update);
booksRouter.delete("/:id", requireAuth, validate({ params: idParam }), books.remove);
```

Pick a request and switch middleware off. Watch where each request stops and what the client gets back:

```sim a12-pipeline
req=good
```

> tip Things to try: `no-token` with requireAuth **off** (it succeeds, which is the bug), `bad-body` with validation **off** (a client mistake becomes a 500), `db-down` on Express **4.x** (the process crashes), and any error with the error handler **off** (an HTML page reaches a JSON client).

Put the app's middleware in the order Express should run it:

```sim arrange
title=the order of app.use() in app.js
items=request logger|express.json()|the /books router|404 handler|error handler
lines=yes
```

### A new middleware checks a header and, when the header is fine, forgets to call `next()`. What does the client see?
level: medium
options: A 404 | A 500 | The request hangs until the client or proxy times out | Express calls next() for you
answer: c
sim: a12-pipeline req=good
1. Express only moves on when a middleware calls `next()`; it never does so by itself.
2. No response was sent and nothing further runs, so the connection just stays open.
3. The client sees a timeout (often a `504` from a proxy in front, or a browser error) after many seconds.
why: Every path through a middleware must end in a response, `next()` or `next(err)`.

### The error handler is registered before the routes. When a handler throws, the client gets Express's HTML error page instead of your JSON. Why?
level: medium
options: Error handlers only catch errors from middleware registered before them | Error handlers only run once per app | HTML is always used for 500 errors | The error handler needs to be async
answer: a
1. When something calls `next(err)` or throws, Express looks **forward** in the list for the next error handler (a function with four arguments).
2. An error handler registered before the routes is behind the error, so Express never reaches it, finds nothing after, and uses its built-in handler, which sends HTML.
3. Register the 404 handler after all routes and the error handler at the very end.

## Validation at the edge

Never trust anything in a request: body, path parameters, query string, headers. **Validate** them at the start of each route against a schema, and answer `400` with clear messages if they are wrong. The code after that can then trust its input. Zod is a popular schema library:

```js src/schemas/books.schemas.js
import { z } from "zod";

export const idParam = z.object({ id: z.coerce.number().int().positive() });

export const bookCreate = z.strictObject({         // strict: unknown fields are an error
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(100),
  year: z.number().int().min(1450).max(2100).optional(),
});

export const bookPatch = bookCreate.partial().refine((b) => Object.keys(b).length > 0, {
  message: "send at least one field to change",
});

export const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
```

```js src/middleware/validate.js
// validate({ body: schemaA, params: schemaB }) checks each part and puts the clean values in req.valid
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  const problems = [];
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part]);
    if (result.success) req.valid[part] = result.data;
    else for (const issue of result.error.issues) {
      problems.push({ in: part, field: issue.path.join("."), message: issue.message });
    }
  }
  if (problems.length) return res.status(400).json({ error: "validation_failed", problems });
  next();
};
```

- `z.coerce.number()` turns the text `"7"` from the URL into the number `7`. Path and query values are **always strings**.
- The clean values go into `req.valid` rather than back into `req.query`: in Express 5, `req.query` is a getter and cannot be replaced.
- A strict schema refuses unknown fields, which also blocks **mass assignment** (a client sending `"role": "admin"` and having it saved).

> trap Not validating ids: `GET /books/abc` sends `"abc"` to PostgreSQL as an integer, which fails with error `22P02`, and your API answers `500`. That is a client mistake reported as a server bug, it pages someone at night, and it fills your error logs. Validate the id and answer `400` (or `404`).

### `GET /books/abc` returns `500 Internal Server Error`. What is the best fix?
level: medium
options: Catch every database error and return 404 | Validate the `id` path parameter as a positive integer and answer 400 when it is not | Change the column type to text | Tell clients not to send letters
answer: b
sim: a12-pipeline req=bad-body valid=off
1. The text `abc` reached PostgreSQL as an integer parameter, the database refused it, and the error handler treated it as unexpected: 500.
2. The client made the mistake, so the answer should be a 4xx that says so.
3. Checking the id with a schema at the start of the route stops it before any SQL runs and gives a clear message.
why: 4xx is the client's fault, 5xx is yours. Validation keeps them apart.

## Errors: one central handler

Errors come from everywhere: bad JSON, a missing book, a unique constraint, a database that is down. Do not write `try/catch` and `res.status(500)` in every handler. Throw, and let **one error handler** turn errors into responses.

```js src/errors.js
export class HttpError extends Error {
  constructor(status, code, details) {
    super(code);
    this.status = status;   // 404
    this.code = code;       // "book_not_found": stable, for client code to check
    this.details = details;
  }
}
```

```js src/middleware/errors.js
import { HttpError } from "../errors.js";

export function notFound(req, res) {
  res.status(404).json({ error: "not_found", message: `No route for ${req.method} ${req.path}` });
}

// Four arguments: that is how Express knows this is an error handler.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);   // too late to answer: let Express close the connection
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.code, details: err.details });
  }
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "invalid_json" });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "body_too_large" });
  if (err.code === "23505") return res.status(409).json({ error: "already_exists" }); // unique_violation
  req.log.error({ err }, "unhandled error");  // the full details go to the logs only
  res.status(500).json({ error: "internal_error" });
}
```

The rule for 500s: log everything (stack, request id, user), show the client nothing but a short code and the request id. A stack trace in a response tells attackers your file layout, library versions and sometimes SQL.

**Async errors: Express 5 against Express 4.**

Handlers are usually `async` because they await the database. What happens when the promise rejects?

| | Express 5 | Express 4 |
| --- | --- | --- |
| `throw` in a normal function | Goes to the error handler | Goes to the error handler |
| Rejected promise from an `async` handler or middleware | Goes to the error handler | **Not caught.** The request hangs, and Node 15+ crashes the whole process on the unhandled rejection |
| Fix | Nothing needed | Wrap every async handler, or use the `express-async-errors` package |

```js the Express 4 wrapper
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
router.get("/:id", ah(async (req, res) => { /* ... */ }));
```

Other changes worth knowing when you meet Express 4 code: in 5, `req.body` stays `undefined` (not `{}`) when no body parser parsed the body; wildcard routes need a name (`/*splat`, not `*`); `req.query` is read only; and `res.status()` only accepts real status codes.

### On Express 4, an `async` handler awaits a query and the database is down. There is no wrapper. What happens?
level: medium
options: The error handler sends 500 | Express retries the handler | The promise rejection is not caught: the request hangs, and on Node 15 or later the process crashes | The client gets 503 automatically
answer: c
sim: a12-pipeline req=db-down express=4.x
1. Express 4 calls the handler and ignores the promise it returns, so it never sees the rejection.
2. Nothing calls `next(err)`, so the error handler never runs and no response is sent.
3. Node treats an unhandled rejection as fatal by default since version 15, so the process exits and every other request in flight is lost too.
why: Express 5 forwards rejected promises to the error handler. On 4, wrap async handlers.

### A handler has `if (!book) res.status(404).json(...)` followed by `res.json(book)`. The logs show "Cannot set headers after they are sent to the client". Why?
level: easy
options: The book was found twice | `res.json` cannot be used after `res.status` | The database answered twice | The missing `return` lets the code carry on and try to send a second response
answer: d
1. `res.status(404).json(...)` sends the response, but the function keeps running.
2. The next line calls `res.json(book)`, a second response for the same request, which is impossible.
3. Write `return res.status(404).json(...)`, or better, `throw new HttpError(404, "book_not_found")`.

### Two clients create a book with the same title and author at the same moment. The table has `UNIQUE (title, author)`. What should the second one get?
level: medium
options: `409 Conflict`, from the error handler turning PostgreSQL error 23505 into a clear response | `500 Internal Server Error` | `201 Created`, with a duplicate row | `400 Bad Request`
answer: a
1. Checking "does it exist?" in code first does not help: both checks can pass before either insert happens.
2. The unique constraint in the database is the real guard. The second insert fails with error code `23505` (unique violation).
3. The error handler maps that code to `409 Conflict`, so the client learns the book already exists instead of seeing a server error.
why: Let the database enforce uniqueness, and translate its error into the right status.

## Configuration from the environment

Settings that change between your laptop, the tests and production (the port, the database URL, secrets) come from **environment variables**, not from the code. A config module reads them once at start-up and refuses to start if something required is missing:

```js src/config.js
function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = Object.freeze({
  env: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required("DATABASE_URL"),
  logLevel: process.env.LOG_LEVEL ?? "info",
});
```

```bash running it
cp .env.example .env              # then fill in your own local values
node --env-file=.env src/server.js
node --watch --env-file=.env src/server.js   # restarts when a file changes
```

- Node 20.6 and later read `.env` files with `--env-file`; older code uses the `dotenv` package.
- Commit `.env.example` with names and harmless values, and put `.env` in `.gitignore`.
- In production, secrets come from the platform's secret store, not from a file in the image.
- **Fail fast:** a server that starts without `DATABASE_URL` and fails on the first request is worse than one that refuses to start.

## PostgreSQL: a pool and parameterised queries

```sql schema.sql
CREATE TABLE books (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title       text NOT NULL,
  author      text NOT NULL,
  year        integer,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (title, author)
);
```

```js src/db.js
import pg from "pg";
import { config } from "./config.js";

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,                        // at most 10 connections from this process
  idleTimeoutMillis: 30_000,      // close connections idle for 30 s
  connectionTimeoutMillis: 5_000, // fail fast if no connection is free
});
```

A **pool** keeps a few connections open and lends one to each query. Opening a new PostgreSQL connection per request would add many milliseconds and could exhaust the server's connection limit.

```js src/repositories/books.repo.js
import { pool } from "../db.js";

const COLUMNS = "id, title, author, year, created_at";

export async function list({ limit, offset }) {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM books ORDER BY id LIMIT $1 OFFSET $2`, [limit, offset]);
  return rows;
}

export async function findById(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM books WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insert({ title, author, year, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO books (title, author, year, created_by) VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
    [title, author, year ?? null, createdBy]);
  return rows[0];
}

export async function update(id, { title, author, year }) {
  const { rows } = await pool.query(
    `UPDATE books SET title = COALESCE($2, title), author = COALESCE($3, author), year = COALESCE($4, year)
     WHERE id = $1 RETURNING ${COLUMNS}`,
    [id, title ?? null, author ?? null, year ?? null]);
  return rows[0] ?? null;
}

export async function remove(id) {
  const { rowCount } = await pool.query("DELETE FROM books WHERE id = $1", [id]);
  return rowCount > 0;
}
```

The `$1, $2` placeholders are the whole point. The SQL text and the values travel to PostgreSQL **separately**, so a value is only ever data, never part of the command:

```js never do this
// title = "x'); DROP TABLE books; --"  now runs as SQL
await pool.query(`INSERT INTO books (title) VALUES ('${req.body.title}')`);
```

`${COLUMNS}` in a template string is safe only because it is a constant you wrote. Anything that comes from a request goes in the values array. If a column name must come from the user (say a `sort` field), pick it from a fixed list.

> tip COALESCE for PATCH: `COALESCE($2, title)` keeps the old value when a field is not sent, which makes `PATCH` a one-line query. Its limit: a client cannot set a column to empty on purpose. When that matters, build the `SET` list from the fields actually present, using a fixed list of allowed columns.

### Which line is safe from SQL injection?
level: easy
options: `pool.query("SELECT * FROM books WHERE title = '" + title + "'")` | The same line, after removing every quote from `title` with `replaceAll` | `pool.query("SELECT * FROM books WHERE title = $1", [title])` | A template string with `${title}` written inside the SQL
answer: c
1. The first, second and fourth build the SQL text out of user input. Stripping quotes by hand misses other tricks and breaks real titles like "Dragon's Egg".
2. The third sends the SQL with a placeholder and the title separately. PostgreSQL never reads the title as SQL.
why: Parameterise values. Never glue input into SQL, however carefully you think you cleaned it.

## The rest of the resource: controller and service

```js src/services/books.service.js
import * as repo from "../repositories/books.repo.js";
import { HttpError } from "../errors.js";

export const listBooks = (page) => repo.list(page);

export async function getBook(id) {
  const book = await repo.findById(id);
  if (!book) throw new HttpError(404, "book_not_found");
  return book;
}

export const createBook = (data, user) => repo.insert({ ...data, createdBy: user.id });

export async function updateBook(id, changes) {
  const book = await repo.update(id, changes);
  if (!book) throw new HttpError(404, "book_not_found");
  return book;
}

export async function deleteBook(id) {
  if (!(await repo.remove(id))) throw new HttpError(404, "book_not_found");
}
```

```js src/controllers/books.controller.js
import * as service from "../services/books.service.js";

export async function list(req, res) {
  res.json(await service.listBooks(req.valid.query));
}

export async function get(req, res) {
  res.json(await service.getBook(req.valid.params.id));
}

export async function create(req, res) {
  const book = await service.createBook(req.valid.body, req.user);
  res.status(201).location(`/books/${book.id}`).json(book);
}

export async function update(req, res) {
  res.json(await service.updateBook(req.valid.params.id, req.valid.body));
}

export async function remove(req, res) {
  await service.deleteBook(req.valid.params.id);
  res.status(204).end();
}
```

And the authentication middleware, which answers `401` itself or puts the user on the request (how tokens are checked is in the [authentication part](#u01)):

```js src/middleware/auth.js
import { verifyAccessToken } from "../auth/tokens.js";

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).set("WWW-Authenticate", "Bearer").json({ error: "missing_token" });
  }
  try {
    req.user = await verifyAccessToken(token);  // checks signature, expiry and audience
  } catch {
    return res.status(401).set("WWW-Authenticate", "Bearer").json({ error: "invalid_token" });
  }
  next();
}
```

### A successful `DELETE /books/7` has nothing to say. Which response fits best?
level: easy
options: `200 OK` with an empty JSON object | `202 Accepted` | `201 Created` | `204 No Content` with no body
answer: d
1. The book is gone and there is nothing useful to return, so a body would only be noise.
2. `204 No Content` says exactly that: it worked, and there is no body.
3. `202` means "accepted but not done yet", and `201` means something new was created.

## Logging

Logs are how you find out what happened at 3 a.m. Use a **structured** logger (pino is fast and common) that writes one JSON object per line, so a log system can search by field:

```js src/logger.js
import pino from "pino";
import { config } from "./config.js";

export const logger = pino({
  level: config.logLevel,
  redact: ["req.headers.authorization", "req.headers.cookie", "*.password"],
});
```

```json one request, as pino-http logs it
{"level":30,"time":1797480000000,"reqId":42,"req":{"method":"POST","url":"/books"},"res":{"statusCode":201},"responseTime":18,"msg":"request completed"}
```

- `pino-http` gives every request an id and puts a child logger on `req.log`, so every line about one request can be found together. Send the id back in a header so users can quote it.
- **Redact** secrets: tokens, cookies, passwords and personal data must never reach the logs.
- Levels: `error` for things someone must look at, `warn` for odd but handled, `info` for normal events, `debug` off in production.

## Testing with supertest

Supertest sends real HTTP requests to your app object. Combined with Node's built-in test runner:

```js test/books.test.js
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { pool } from "../src/db.js";
import { makeTestToken } from "./helpers.js";

const app = createApp();
let auth;

before(async () => {
  await pool.query("TRUNCATE books RESTART IDENTITY");   // a separate test database
  auth = { Authorization: `Bearer ${await makeTestToken({ id: "user-1" })}` };
});
after(() => pool.end());

test("POST /books creates a book and points to it", async () => {
  const res = await request(app).post("/books").set(auth)
    .send({ title: "Dune", author: "Frank Herbert", year: 1965 });
  assert.equal(res.status, 201);
  assert.equal(res.headers.location, `/books/${res.body.id}`);
  assert.equal(res.body.title, "Dune");
});

test("POST /books without a token is a 401", async () => {
  const res = await request(app).post("/books").send({ title: "X", author: "Y" });
  assert.equal(res.status, 401);
});

test("POST /books without a title is a 400 that names the field", async () => {
  const res = await request(app).post("/books").set(auth).send({ author: "Nobody" });
  assert.equal(res.status, 400);
  assert.equal(res.body.problems[0].field, "title");
});

test("GET /books/abc is a 400, not a 500", async () => {
  const res = await request(app).get("/books/abc");
  assert.equal(res.status, 400);
});
```

```bash
node --env-file=.env.test --test
```

Test the unhappy paths as hard as the happy one: missing token, bad body, unknown id, duplicate, wrong owner. That is where real bugs live. More on what and how to test in [documenting and testing APIs](#a13).

## Graceful shutdown

Deploys, scaling and restarts all stop your process, usually with **`SIGTERM`**. If it just dies, requests in flight are cut off and clients see errors. A graceful shutdown:

1. stops accepting new connections;
2. lets in-flight requests finish (with a time limit);
3. closes the database pool and other connections;
4. exits.

```js src/server.js
import { createApp } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";
import { logger } from "./logger.js";

const server = createApp().listen(config.port, () => logger.info(`listening on ${config.port}`));

let closing = false;
function shutdown(signal) {
  if (closing) return;
  closing = true;
  logger.info({ signal }, "shutting down");
  setTimeout(() => { logger.error("forced exit after 10 s"); process.exit(1); }, 10_000).unref();
  server.close(async () => {   // called once in-flight requests are done
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
```

> tip Behind a load balancer: also make the readiness check fail as soon as shutdown starts, and keep serving for a few seconds. The load balancer needs a moment to stop sending you new traffic.

### During every deploy, a few users get "connection reset" errors. The app runs in containers behind a load balancer. What is the most likely cause?
level: hard
options: The database is too slow | The app ignores `SIGTERM`, so it is killed with requests still in flight | The load balancer is misconfigured for HTTPS | Clients cache old DNS answers
answer: b
1. A deploy stops old containers by sending `SIGTERM`, then `SIGKILL` after a grace period.
2. With no handler, Node exits at once on `SIGTERM` (or is killed later), cutting off any request still being served.
3. Handling `SIGTERM` with `server.close()`, a timeout and `pool.end()`, and failing the readiness check first, lets those requests finish.

### In Express 5, a client sends `POST /books` with `Content-Type: application/json`, but the app forgot `app.use(express.json())`. What does the handler see in `req.body`?
level: easy
options: An empty object | The parsed JSON | `undefined` | A string with the raw JSON
answer: c
1. Express does not read request bodies by itself; a body parser middleware does.
2. Without `express.json()`, nothing parses the body, so `req.body` is `undefined`. (In Express 4 a body parser that ran but skipped the body set `{}`; Express 5 leaves it `undefined`.)
3. Validation then fails with "expected object, received undefined", which is a strong hint the parser is missing.

## Interview questions

### How would you structure a Node.js REST API? *
level: medium
By layers, each with one job:

| Layer | Knows about | Does |
| --- | --- | --- |
| Routes | URLs, middleware order | Map method and path to a handler |
| Middleware | The request | Logging, parsing, auth, validation, rate limits |
| Controller | HTTP | Read checked input, call a service, choose status and headers |
| Service | Business rules | The logic, with no `req` or `res` |
| Repository | The database | Parameterised SQL, mapping rows to objects |

Plus cross-cutting pieces: a **config** module that reads and checks env vars at start-up, one **logger**, an **error class** with a status, a **central error handler**, and a split between `app.js` (builds the app, used by tests) and `server.js` (listens, handles shutdown).

The why: each layer can be tested and changed alone, and every file answers one question. Mention the counterweight: do not add layers with nothing in them; a small service can merge the controller and service.

### What is middleware in Express, and how does `next()` work? *
level: easy
Middleware is a function `(req, res, next)` in an ordered list that every matching request walks through. Each one must do one of:

- **send a response**, which ends the walk;
- call **`next()`** to pass to the next matching middleware or route;
- call **`next(err)`** (or throw, or in Express 5 reject), which skips to the next **error-handling** middleware, recognised by its four arguments `(err, req, res, next)`.

Doing none of these leaves the request hanging. Order is everything: body parsing before routes that read the body, auth before the handlers it protects, the 404 handler after all routes, the error handler last. Middleware can be app-wide (`app.use`), per router, or per route (`router.post("/", requireAuth, validate(schema), handler)`).

```sim a12-pipeline
req=no-token
```

### How do you handle errors in an Express API? *
level: medium
1. **Throw, do not answer, in deep code.** Services throw typed errors (`new HttpError(404, "book_not_found")`); they never touch `res`.
2. **One error handler**, registered last, maps errors to responses: `HttpError` to its status, body parser errors to `400`/`413`, database unique violations (`23505`) to `409`, everything else to `500`.
3. **500s are logged in full and shown to the client as little as possible**: a stable error code and a request id, never a stack trace or SQL.
4. **Async errors:** Express 5 forwards rejected promises to the error handler. Express 4 does not; an unawaited rejection hangs the request and, on Node 15+, crashes the process, so wrap handlers (`fn(req,res,next).catch(next)`) or use `express-async-errors`.
5. **A 404 handler** after the routes for unknown paths.
6. A consistent error **format** for every error, for example `application/problem+json` (RFC 9457).

Follow-ups: `res.headersSent` (if streaming started, hand over to Express to close the connection), and process-level `unhandledRejection` handlers for logging before exit, not for carrying on.

### How do you prevent SQL injection in Node.js?
level: easy
Use **parameterised queries** everywhere: `pool.query("SELECT ... WHERE id = $1", [id])`. The SQL and the values are sent separately, so a value can never change the command. Query builders and ORMs (Knex, Drizzle, Prisma) do this for you, as long as you avoid their "raw" escape hatches with string building.

Extra layers:

- Identifiers (column names for sorting, table names) cannot be parameters: choose them from a fixed allow-list.
- Validate input types and sizes first, so `id` is a number before it reaches SQL.
- Run the app with a database user that has only the rights it needs (no `DROP`, no access to other schemas).

Escaping quotes by hand is not a defence; it misses cases and breaks legitimate data.

### Where and how do you validate input?
level: medium
At the **edge**, before any business logic, in middleware for each route:

- **What:** body, path parameters, query string, and the headers you rely on. Everything in a request is text from a stranger.
- **How:** a schema library (Zod, Joi, Ajv with JSON Schema, or `express-openapi-validator` driven by your OpenAPI file). Coerce types (`"7"` to `7`), set limits (lengths, ranges, page size max 100), refuse unknown fields to stop mass assignment.
- **Answer:** `400` with a list of problems, each naming the field, so clients can fix it.
- **Also:** limit body size (`express.json({ limit })`), and keep business rules that need the database (uniqueness, "is this user allowed to edit this book") in the service or the database itself, where they cannot race.

Validation is not the same as **authorisation**: a perfectly valid request may still be one this user must not make.

### How do you test a REST API built with Express?
level: medium
In layers:

- **Unit tests** for services and helpers, with a fake repository: fast, many, no I/O.
- **Integration tests** with **supertest** against the real app object and a real test database (often in a container): `request(app).post("/books").send(...).expect(201)`. These catch wrong SQL, middleware order, status codes and error formats.
- **Contract or schema checks**: responses match the OpenAPI document.
- A few **end-to-end** smoke tests against a deployed environment.

Practical points: build the app in `app.js` so tests import it without listening; reset the database between tests (truncate, or wrap each test in a transaction that is rolled back); test the unhappy paths (401, 403, 400, 404, 409) as much as the happy ones; never assert on things that change every run, like timestamps.

### What is graceful shutdown, and how do you implement it in Node?
level: medium
When the platform stops a process (deploy, scale down) it sends `SIGTERM` and, after a grace period, `SIGKILL`. Graceful shutdown uses that window:

1. Fail the readiness check so the load balancer stops routing new requests here.
2. `server.close()`: stop accepting connections and wait for in-flight requests.
3. Close resources: `pool.end()`, Redis, message consumers (stop pulling new jobs, finish the current one).
4. Exit with code 0; a timer forces exit with 1 if something hangs.

Details interviewers like: keep-alive connections can hold `server.close()` open (Node 19+ closes idle ones for you; `server.closeAllConnections()` exists for the forced path), guard against the signal arriving twice, and make the timeout shorter than the platform's grace period.

### How do you manage configuration and secrets?
level: easy
- Everything that varies between environments comes from **environment variables** (the twelve-factor rule): port, database URL, log level, API keys.
- One `config` module reads them **once**, converts types, sets defaults and **fails fast** if a required one is missing. Code imports `config`, never `process.env` directly.
- Locally, a `.env` file (git-ignored) loaded with `node --env-file=.env`; a committed `.env.example` lists the names.
- In production, secrets come from a secret manager or the platform (Kubernetes secrets, cloud secret stores), are never baked into images, and are rotated.
- Never log config objects that contain secrets; use redaction in the logger.

### How does a database connection pool work, and how big should it be?
level: hard
A pool keeps a set of open connections. A query **borrows** one, runs, and **returns** it. Opening a PostgreSQL connection costs a network handshake, authentication and a new server process, so reusing them saves many milliseconds per request and protects the database.

Sizing:

- PostgreSQL has a hard `max_connections` (often 100). The total across **all** app instances must stay under it: 20 pods × 10 connections = 200 is too many. A pooler like PgBouncer in front helps.
- Bigger is not faster. The database can only run as many queries at once as it has CPU cores and disk; past that, they queue inside the database instead of in your app. Small pools (around 10 per instance) are a common start; measure.
- Set a **connection timeout** so requests fail fast when the pool is exhausted instead of piling up, and watch pool wait time as a metric.

Traps: a transaction must use **one** client (`const client = await pool.connect()`, then `BEGIN`, queries, `COMMIT`, and `client.release()` in `finally`); forgetting `release()` leaks connections until the pool is empty and every request hangs.
