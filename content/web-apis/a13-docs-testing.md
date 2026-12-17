title: Documenting and Testing APIs

An API is a promise to other people's code. Documentation writes the promise down, in a form both people and tools can read, and tests check that you keep it, from one function up to the whole system under load.

## Cheat sheet

| Term | What it means |
| --- | --- |
| OpenAPI | A standard file (YAML or JSON) describing an HTTP API: paths, parameters, bodies, responses, auth |
| Schema | The shape of some data: types, required fields, limits. OpenAPI 3.1 uses JSON Schema |
| `components` | The reusable parts of an OpenAPI file, pointed to with `$ref` |
| Design-first | Write the OpenAPI file first, agree on it, then build |
| Code-first | Write the code, generate the OpenAPI file from it |
| Mock server | A fake API that answers from the spec or from examples, so others can build before it exists |
| Unit test | Tests one function with everything around it faked. Fast, many |
| Integration test | Tests the app with its real database or neighbours. Slower, fewer |
| Contract test | Checks that a provider still gives each consumer what it relies on |
| End-to-end test | Uses the whole deployed system like a real client. Slow, few |
| Pact | The best-known tool for consumer-driven contract testing |
| Postman / Newman | A tool to send and save requests; Newman runs saved collections from the command line |
| Load test | Many simulated users at once, to measure speed and errors under pressure (k6, Gatling, JMeter) |
| p95 latency | 95% of requests were faster than this. Tail latency matters more than the average |

> remember Words first: the **provider** is the service that offers the API; a **consumer** is any code that calls it (a web app, a mobile app, another service). A **spec** (specification) is the written description of how something must behave. **CI** (continuous integration) is the server that runs your tests on every change. A test is **flaky** when it sometimes passes and sometimes fails with no code change.

## Why document an API

Every consumer needs to know, for each endpoint: the method and path, what to send, what comes back, which errors are possible, and how to authenticate. You could write that in a wiki. It would be out of date within a month.

A **machine-readable** description fixes that, because tools can use it:

- render **docs** people can read and try (Swagger UI, Redoc, Scalar);
- generate **client libraries** and types (openapi-generator, openapi-typescript);
- run a **mock server** before the real one exists (Prism);
- **validate** real requests and responses against it, in the server or in tests;
- **lint** it for consistency, like "every path uses kebab-case" (Spectral, Redocly);
- spot **breaking changes** by comparing two versions in CI.

The standard format is **OpenAPI** (it used to be called Swagger). Version 3.1 is the one most tools support well; it lines up with JSON Schema 2020-12. Version 3.2 arrived in 2025 and adds a few features on top.

## Reading an OpenAPI file

```yaml openapi.yaml
openapi: 3.1.0
info:
  title: Books API
  version: 1.4.0
servers:
  - url: https://api.example.com/v1
security:
  - bearerAuth: []            # every operation needs a token unless it says otherwise

paths:
  /books/{id}:
    get:
      operationId: getBook    # becomes the method name in generated clients
      summary: Get one book
      security: []            # this one is public
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: integer, minimum: 1 }
      responses:
        "200":
          description: The book
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Book" }
              example: { id: 7, title: Dune, author: Frank Herbert, year: 1965 }
        "404": { $ref: "#/components/responses/NotFound" }

  /books:
    post:
      operationId: createBook
      requestBody:
        required: true
        content:
          application/json:
            schema: { $ref: "#/components/schemas/NewBook" }
      responses:
        "201":
          description: Created
          headers:
            Location: { schema: { type: string }, description: URL of the new book }
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Book" }
        "400": { $ref: "#/components/responses/ValidationFailed" }
        "401": { $ref: "#/components/responses/Unauthorized" }

components:
  schemas:
    NewBook:
      type: object
      required: [title, author]
      additionalProperties: false
      properties:
        title: { type: string, minLength: 1, maxLength: 200 }
        author: { type: string, minLength: 1 }
        year: { type: integer, minimum: 1450 }
    Book:
      allOf:
        - $ref: "#/components/schemas/NewBook"
        - type: object
          required: [id]
          properties:
            id: { type: integer, readOnly: true }
  responses:
    NotFound:
      description: No such resource
      content:
        application/problem+json:
          schema: { $ref: "#/components/schemas/Problem" }
    # ValidationFailed, Unauthorized and Problem are defined the same way
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }
```

The parts:

| Part | Holds |
| --- | --- |
| `info`, `servers` | Name, version of the API document, base URLs |
| `paths` | Each path, each method on it (an **operation**), its parameters, body and responses by status code |
| `components` | Reusable `schemas`, `responses`, `parameters`, `securitySchemes`, referenced with `$ref` |
| `security` | Which auth applies, globally or per operation |
| `example` / `examples` | Real-looking values: they make docs readable and feed mock servers |

> tip Write the errors too: most docs describe only the `200`. Clients need to know the `400`, `401`, `403`, `404`, `409` and `429` shapes just as much.

Change the schema's rules and see which request bodies would be let in:

```sim a13-schema
```

### In an OpenAPI file, what does `$ref: "#/components/schemas/Book"` do?
level: easy
options: Downloads the Book schema from the internet | Points to the `Book` schema defined once under `components`, so it is not repeated | Marks the Book field as required | Creates a new endpoint called Book
answer: b
1. `#` means "this same document", and the rest is the path inside it: `components`, then `schemas`, then `Book`.
2. Wherever the `$ref` appears, tools treat it as if the `Book` schema were written there.
3. Define once, use everywhere: change `Book` and every response that uses it changes too.

### A schema has `required: [name, email]` and `additionalProperties: false`. Which body does a validating server accept?
level: medium
options: `{"name": "Bo"}` | `{"name": "Di", "email": "di@x.io", "admin": true}` | `{"email": "fay@x.io"}` | `{"name": "Ana", "email": "ana@x.io"}`
answer: d
sim: a13-schema need=name+email extra=refused
1. The first and third each miss a required field.
2. The second has both required fields but adds `admin`, which is not a listed property, and `additionalProperties: false` refuses unknown fields.
3. Only the fourth has exactly the required fields and nothing else.
why: Refusing unknown fields also blocks mass assignment, like a client slipping in `"admin": true`.

### Your schema says `email: {type: string, format: email}`, yet the server accepts `"email": "not-an-email"`. Why might that be?
level: hard
options: The validator treats `format` as an annotation and does not check it unless told to | `format` only works in YAML | The server must be restarted | Email addresses cannot be checked
answer: a
sim: a13-schema fmt=ignored
1. In JSON Schema 2020-12, which OpenAPI 3.1 uses, `format` is by default only a note to people and tools.
2. Many validators only enforce it when you switch it on (for example Ajv with the `ajv-formats` package).
3. Either enable format checking, or add a `pattern`, and test that a bad value is refused.

## Design-first or code-first

| | Design-first | Code-first |
| --- | --- | --- |
| Order | Write and review the OpenAPI file, then build | Write the handlers, generate the file from code or annotations |
| Strengths | The contract is agreed before any code; frontend, mobile and backend start in parallel against a mock; easy to review a design | One source of truth that cannot drift from the code; less to write |
| Weaknesses | The code can drift from the spec unless something checks it | The API's shape is decided by whoever writes the code first, often without review; generated specs can be thin |
| Tools | Editors, Spectral, Prism mocks, code generators, `express-openapi-validator` | FastAPI, NestJS Swagger, tsoa, zod-to-openapi |

Either way, the spec must be **checked against reality**:

- in design-first, validate requests and responses against the spec, in the server (middleware) or in tests;
- in code-first, review the generated spec in pull requests, and fail CI on breaking changes.

> trap Docs that drift: a hand-written spec that nothing checks will be wrong in a few weeks, and wrong docs are worse than none, because people trust them. Make a test or the build fail when the code and the spec disagree.

### The mobile team must start building next week, but the backend for the new endpoints will take a month. What helps most?
level: easy
options: Ask them to wait | Write the OpenAPI spec first, agree on it, and give them a mock server built from its examples | Let them call the production API | Send them screenshots of the planned screens
answer: b
1. The mobile team needs to know the exact requests and responses, not the implementation.
2. An agreed spec gives them that today, and a mock server (such as Prism) answers from its examples, so they can build and test against it.
3. When the real backend is ready, it is checked against the same spec, so the switch is smooth.
why: This is the main reason teams choose design-first.

## The testing pyramid for APIs

Tests differ in what they cover and what they cost. The **pyramid** says: many cheap, fast tests at the bottom, fewer expensive ones as you go up.

| Layer | Tests | How many | Speed | Catches |
| --- | --- | --- | --- | --- |
| Unit | One function or class, fakes around it | Hundreds to thousands | Milliseconds | Logic bugs: maths, rules, edge cases |
| Integration | The app with a real database, through HTTP | Dozens to hundreds | 10 ms to 1 s | Wrong SQL, middleware order, status codes, serialisation |
| Contract | Provider against each consumer's expectations | One per interaction | Seconds | Breaking a field or status that someone depends on |
| End-to-end | The deployed system, as a real client | A handful | Seconds to minutes | Wiring, config, network, auth between real services |

Load tests sit beside the pyramid: they answer "how fast, under how much traffic?", which none of the others do.

Pick a bug and see which layer catches it first. Tap a layer to read about it:

```sim a13-pyramid
bug=maths
```

> trap The ice-cream cone: a suite that is mostly end-to-end tests feels thorough, but it is slow (CI takes an hour), flaky (one network hiccup fails the build) and vague (a red test says "something is broken" without saying what). Push each check down to the cheapest layer that can catch it.

### All unit tests pass, but search returns nothing in staging. The repository is replaced by a fake in unit tests. Which test would have caught it?
level: medium
options: Another unit test | A load test | An integration test that runs the real query against a real database | A contract test
answer: c
sim: a13-pyramid bug=sql
1. Unit tests faked the repository, so the real SQL never ran in any test.
2. The bug is in the SQL (a wrong column), and only a test that runs it against a real database can see it.
3. An integration test through HTTP, with a test database in a container, would have failed.
why: A fake only tests your idea of the dependency, not the dependency.

### Why should a team keep only a handful of end-to-end tests?
level: medium
options: End-to-end tests cannot find real bugs | They are slow, flaky and hard to debug, so the same check is cheaper and more precise lower down | Tools do not support them | They test the database too much
answer: b
1. End-to-end tests are valuable: they are the only ones that prove the deployed pieces work together.
2. But each one is slow, depends on many moving parts (network, other services, data), and fails for reasons that are not bugs.
3. When one fails, it says "something somewhere broke". A unit or integration test points at the exact cause.
4. So keep a few end-to-end tests for the critical journeys, and test the details lower down.

## Contract testing

Picture a provider (the Users API) with three consumers: the web app, the mobile app and the billing service. The provider renames `userName` to `username`. Its own tests are updated with the change, so they pass. It deploys, and the mobile app shows blanks. Nothing tested **what the consumers rely on**.

**Consumer-driven contract testing** fixes exactly that:

1. Each consumer writes tests against a **mock** of the provider, saying "when I call `GET /users/7`, I need a `200` with a string `userName`". The tool records these expectations in a **contract** (a pact file).
2. The contracts are shared through a **broker**.
3. The provider's CI downloads every consumer's contract and **replays** each request against the real provider, checking every expectation.
4. Before deploying either side, a `can-i-deploy` check asks the broker: does this version satisfy every contract it is part of?

```sim flow
title=consumer-driven contracts with Pact
parties=Mobile app|Pact mock|Broker|Users API
steps=Mobile app>Pact mock: GET /users/7 :: The consumer's test calls a local mock instead of the real API.|Pact mock>>Mobile app: 200 {userName: Ana} :: The mock answers as the test said it should, and the app code is tested against that answer.|Pact mock>Broker: publish pact file :: The expectations become a contract: this request, and the fields and types I need in the reply.|Users API>Broker: fetch my consumers' pacts :: In the provider's CI, before it can merge.|Users API: replay GET /users/7 :: The provider's real code answers. userName was renamed, so the check fails.|Users API>Broker: verification failed :: The provider learns it would break the mobile app before it ships, not after.|Mobile app>Broker: can-i-deploy? :: Either side asks before deploying. The answer is no until the contract is met.
```

Contract tests check **shape and meaning that consumers rely on**: fields, types, status codes, headers. They do not check business logic; that stays in the provider's own tests.

A lighter version, when you cannot get every consumer to write pacts: **schema-based contract testing**, which checks the provider's responses against its OpenAPI document (tools like Schemathesis generate many requests from the spec), and compares spec versions for breaking changes.

### The provider renamed a response field. All of its own tests passed, and a consumer broke in production. What would have caught it before release?
level: medium
options: More unit tests in the provider | A consumer-driven contract test, verified in the provider's CI | A load test | A longer code review
answer: b
sim: a13-pyramid bug=renamed
1. The provider's tests were updated along with the rename, so they test the new behaviour and pass.
2. The consumer's need ("I read `userName`") was written down nowhere the provider could check.
3. A contract test records that need, and the provider verifies it on every change, so the rename fails the provider's build.

### In consumer-driven contract testing, who writes the contract?
level: easy
options: The consumer, from its own tests against a mock | The provider, from its code | A separate QA team, by hand | The API gateway
answer: a
1. "Consumer-driven" means the consumer states what it needs: the requests it makes and the parts of the response it uses.
2. Its tests against a mock produce the contract file automatically.
3. The provider then verifies the contract. It only has to keep what consumers really use, and is free to change the rest.

## Postman, Newman and mock servers

**Postman** is an app for sending requests by hand, saving them in **collections**, using **environments** (variables like `baseUrl` and a token for local, staging and production), and adding small test scripts:

```js a Postman test script, run after the request
pm.test("status is 201", () => pm.response.to.have.status(201));
pm.test("returns the new id", () => {
  const body = pm.response.json();
  pm.expect(body.id).to.be.a("number");
  pm.environment.set("bookId", body.id);   // the next request in the collection can use it
});
```

**Newman** runs a collection from the command line, so the same checks can run in CI:

```bash
npx newman run books.postman_collection.json -e staging.postman_environment.json --reporters cli,junit
```

Postman collections are good for exploring and for quick smoke tests of a deployed environment. For the main test suite, tests in code (supertest, pytest) are easier to review, version and debug.

**Mock servers** answer like the real API without it:

- from a spec: `npx @stoplight/prism-cli mock openapi.yaml` serves every path with its examples, and can check your requests against the schema;
- in tests, to fake a **third-party** API your code calls (payments, email): tools like `nock` or MSW intercept the HTTP call and return what you planned, including errors and timeouts that are hard to trigger for real.

## Load testing basics

Functional tests ask "is the answer right?". Load tests ask "is it still right, and fast, when a thousand people ask at once?". k6 scripts are JavaScript:

```js load.js
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "1m", target: 100 },  // ramp up to 100 virtual users
    { duration: "3m", target: 100 },  // hold
    { duration: "1m", target: 0 },    // ramp down
  ],
  thresholds: {
    http_req_duration: ["p(95)<300"],  // 95% of requests under 300 ms
    http_req_failed: ["rate<0.01"],    // under 1% errors
  },
};

export default function () {
  const res = http.get("https://staging.example.com/v1/books?limit=20");
  check(res, { "status is 200": (r) => r.status === 200 });
  sleep(1);  // each virtual user thinks for a second between requests
}
```

```bash
k6 run load.js
```

| Kind | Question it answers |
| --- | --- |
| Smoke | Does the script work at all, with 1 to 5 users? |
| Load | Does it meet its targets at the traffic we expect? |
| Stress | Where does it break, and how does it fail? |
| Spike | What happens when traffic jumps tenfold in seconds? |
| Soak | Does it stay healthy for hours (memory leaks, pool exhaustion)? |

What to read: **latency percentiles** (p50, p95, p99), **error rate**, **throughput** (requests per second), and the server's CPU, memory, database connections and queue lengths at the same time.

> trap Averages hide pain: an average of 120 ms can hide that 1 request in 20 takes 3 seconds. Users feel the slow tail, and a page that makes 20 calls almost always hits it. Set targets on p95 or p99.

> tip Test somewhere safe: run load tests against a staging copy sized like production, never against production without planning, and never against a third party's API: that is an attack from their side.

### A k6 test has the threshold `http_req_duration: ["p(95)<300"]` and fails. What does that mean?
level: medium
options: The average request took more than 300 ms | At least one request took more than 300 ms | 95 requests failed | More than 5% of requests took 300 ms or longer
answer: d
1. `p(95)` is the 95th percentile: the time that 95% of requests were faster than.
2. The threshold passes only if that value is under 300 ms.
3. It failed, so the 95th percentile was 300 ms or more: more than 5% of requests were at least that slow.
why: Percentiles describe the slow tail that averages hide.

## What to assert in an API test

A good API test checks the **contract** the client sees, and the **effect** on the system:

- **Status code**: `201`, not just "2xx".
- **Headers** that matter: `Content-Type`, `Location` after a create, `Cache-Control`, `Retry-After`, `WWW-Authenticate` on a `401`.
- **Body shape**: matches the schema (a schema validator, or the OpenAPI document).
- **Key values**: the fields you sent came back; computed fields are right.
- **Side effects**: the row exists, the email was queued, the event was published, the old token no longer works.
- **Errors**: the error format, the right code for each failure, and that nothing changed on failure.
- **Security**: no token gives `401`, someone else's resource gives `403` or `404`, and secret fields (password hashes) are never in the response.

And what not to assert: values that change every run (generated ids, timestamps, ordering you never promised), or the exact wording of messages meant for people. Match those by type or pattern.

### A test fails about one run in ten. It compares the whole response body, including `createdAt`, to a saved copy. What is the best fix?
level: medium
options: Retry the test three times | Delete the test | Assert the fields that matter, and check `createdAt` only by type or format | Freeze the server's clock in production
answer: c
1. `createdAt` changes on every run (and sometimes crosses a second boundary), so comparing it exactly makes the test flaky.
2. Retrying hides the problem and makes the suite slower; deleting loses coverage.
3. Check what the contract promises: the status, the fields you sent, and that `createdAt` is a valid timestamp.
why: Over-specified tests break for reasons that are not bugs, and teams learn to ignore red builds.

### Production is missing an environment variable, and every payment fails right after a deploy. Unit, integration and contract tests all passed. What catches this?
level: medium
options: A smoke end-to-end test run against the deployed environment right after the deploy | More unit tests | A contract test | Code review
answer: a
sim: a13-pyramid bug=config
1. The code is right; the deployed **configuration** is wrong. Tests that run on a developer laptop or in CI with their own settings cannot see it.
2. Only a test that runs against the real deployed environment exercises its real settings.
3. A short smoke test after each deploy (create a test payment in the sandbox, read it back) catches it in minutes and can trigger an automatic rollback.

## Interview questions

### What is OpenAPI, and why would you use it? *
level: easy
OpenAPI is a standard, machine-readable description of an HTTP API, in YAML or JSON: its paths and methods, parameters, request and response bodies (as JSON Schema), status codes, headers and authentication.

Why use it:

- **Docs** that people can read and try (Swagger UI, Redoc).
- **Generated clients and types**, so consumers do not hand-write request code.
- **Mock servers** so others can build before the API exists.
- **Validation** of requests and responses against the schema, in the server and in tests.
- **Linting** and **breaking-change detection** in CI.

It describes the contract, not the implementation. Version 3.1 aligns with JSON Schema 2020-12; most of the ecosystem supports 3.0 and 3.1. For event-driven and message APIs, the sister standard is AsyncAPI.

### How would you test a REST API? Walk me through the levels. *
level: medium
Following the pyramid, cheapest first:

1. **Unit tests** for services, validators and helpers, with fakes for the database and other services. Many and fast; they cover rules and edge cases.
2. **Integration tests** through HTTP (supertest, or the framework's test client) against the real app with a real database in a container. They cover SQL, middleware order, auth, status codes, error formats.
3. **Contract tests**: consumer-driven (Pact) when you have several consumers, or schema checks against the OpenAPI file.
4. **A few end-to-end tests** of critical journeys against a deployed environment, plus **smoke tests** after each deploy.
5. **Load tests** (k6) before big launches and on a schedule, with p95/p99 and error-rate targets.

Then say what each test asserts (status, headers, body schema, side effects, error cases, authorisation), how test data is isolated (fresh database per run, transactions rolled back), and that everything runs in CI on each pull request.

### What is contract testing, and when do you need it? *
level: medium
Contract testing checks the agreement **between** a provider and its consumers, without running both together.

- In **consumer-driven** contract testing (Pact), each consumer's tests run against a mock provider and record what they send and what they need back. The provider's CI replays those interactions against the real provider and fails if any expectation breaks. A broker stores contracts and answers "can I deploy this version?".
- In **provider-driven** or schema-based testing, the provider's responses are checked against its published OpenAPI document.

You need it when several teams or apps depend on one API and deploy independently, especially microservices and mobile apps (old app versions stay in use for months). It catches renamed or removed fields, changed types and changed status codes, which each side's own tests miss.

It is not a replacement for functional tests: it checks the shape and the interactions, not whether the business logic is right. And it only protects what consumers recorded.

### Design-first or code-first: which would you choose?
level: medium
**Design-first:** the OpenAPI document is written and reviewed before code. Good when several teams consume the API, when it is public, or when frontend and backend must work in parallel (mock from the spec). Risk: the code drifts from the spec, so validate requests and responses against it in middleware or tests.

**Code-first:** the spec is generated from code (FastAPI, NestJS, tsoa, zod-to-openapi). Good for internal APIs with one team, because the spec cannot drift and there is less to write. Risk: nobody designs the API on purpose, and generated specs miss examples and error responses unless you add them.

A balanced answer: design-first for public and cross-team APIs, code-first for internal ones, and in both cases a CI check for breaking changes and a spec that is reviewed like code.

### What do you assert in an API test, and what do you avoid asserting?
level: easy
Assert what the client relies on:

- the exact **status code**;
- important **headers** (`Content-Type`, `Location`, caching, auth challenges);
- the body against its **schema**, plus the values that matter;
- **side effects** (database row, queued job, published event) and the **absence** of side effects on failure;
- **error cases**: 400, 401, 403, 404, 409, 429 with the agreed error format;
- **security**: other users' data is not visible, secret fields are never returned.

Avoid asserting values that change from run to run (ids, timestamps, unordered lists), human-readable message text, and internal details the client cannot see. Over-specified tests break for reasons that are not bugs, and a flaky suite trains people to ignore red builds.

### How would you load test an API, and what would you look at?
level: medium
1. **Goal first**: expected traffic (say 500 requests per second at peak), and targets (p95 under 300 ms, errors under 0.1%).
2. **Realistic script**: the real mix of endpoints, realistic data and think time, authenticated like real users. Tools: k6, Gatling, JMeter, Locust.
3. **Safe target**: a staging environment sized like production, with production-like data volumes.
4. **Kinds**: smoke, load at expected peak, stress until it breaks, spike, soak for hours.
5. **Read**: latency percentiles (p50, p95, p99), error rate, throughput, and on the server CPU, memory, database connections, slow queries, queue depths, garbage collection.
6. **Act**: find the bottleneck (often the database or a pool), fix, re-run. Put a small load test in CI to catch regressions.

Mention coordinated omission (a tool that waits for slow responses before sending the next one under-reports latency) as a bonus.

### How do you keep API documentation in sync with the code?
level: medium
Make drift impossible or loud:

- **Generate** the spec from code (code-first), or **generate code** (types, validators, server stubs) from the spec (design-first), so there is one source of truth.
- **Validate** real traffic against the spec: request and response validation middleware in development and tests (`express-openapi-validator`), and schema assertions in integration tests.
- **Contract tests** in CI (Schemathesis against the spec, or Pact).
- **Diff** the spec on every pull request and fail on breaking changes unless the version is bumped.
- **Lint** the spec (Spectral) for completeness: every operation has examples and error responses.
- Publish docs automatically from the main branch, never by hand.

### How do you test code that calls a third-party API, like a payment provider?
level: hard
In layers, because the third party is slow, costs money, and cannot be made to fail on demand:

- **Unit tests:** put the provider behind your own small interface (`payments.charge()`), and use a fake in tests of your business logic.
- **Integration tests of your client code:** intercept HTTP with `nock` or MSW, or run a mock server (WireMock, Prism from the provider's OpenAPI). Script the hard cases: timeouts, 429 with `Retry-After`, 500s, malformed bodies, slow responses. Check your retries, timeouts and idempotency keys.
- **Sandbox tests:** a few tests against the provider's test mode, run on a schedule rather than on every commit, to catch changes on their side.
- **Contract:** check that your fakes still match reality, by recording real sandbox responses or validating against the provider's published spec, so the fakes do not drift.
- **Production:** monitoring and alerts on error rates and latency of the dependency, because some failures only happen there.
