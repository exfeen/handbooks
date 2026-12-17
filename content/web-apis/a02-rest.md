title: REST, from the Idea to Practice

REST is a set of rules for designing networked software around resources: things with URLs that you read and change with HTTP's standard methods. Follow the rules and you get APIs that are simple to use, easy to cache and easy to scale.

## Cheat sheet

| Term | What it means |
| --- | --- |
| REST | Representational State Transfer: an architectural style described by Roy Fielding in his 2000 PhD thesis |
| Resource | Any thing worth naming: a user, an order, a list of orders, today's weather |
| URI | The identifier of a resource, like `/orders/42` (a URL is a URI you can fetch) |
| Representation | The resource's state sent as data in some format: JSON, XML, HTML, CSV |
| Content negotiation | Client says what it wants with `Accept`; server says what it sent with `Content-Type` |
| Client-server | UI and data storage are separated and evolve apart |
| Stateless | Every request carries everything needed to understand it; the server keeps no session between requests |
| Cacheable | Responses say whether and how long they may be reused |
| Uniform interface | Same small set of methods on every resource, self-describing messages, links |
| Layered system | Proxies, CDNs, gateways can sit in the middle without the client knowing |
| Code on demand | Optional: the server may send code (JavaScript) for the client to run |
| HATEOAS | Hypermedia As The Engine Of Application State: responses contain links to the next possible actions |
| Richardson maturity | Level 0 one endpoint, 1 resources, 2 HTTP methods and status codes, 3 hypermedia |
| RESTful in practice | Resources as plural nouns, correct methods, correct status codes, JSON, stateless auth |
| RPC style | Endpoints are actions: `POST /getUser`, `POST /cancelOrder` |

> remember Words first: an **architectural style** is a set of design rules, not a library or a standard you install. **State** is the current data of something: an order's state is "paid, 2 items, total 450". A **session** is what a server remembers about you between requests, like "this connection is logged in as Asha". A **proxy** is a server that sits between client and server and passes requests on. **Hypermedia** means data with links in it, the way a web page has links.

## What REST is

In 2000, Roy Fielding (one of the authors of the HTTP specification) wrote down why the web had scaled to millions of servers and billions of pages. He named the style **REST** and listed the rules (he called them constraints) the web follows. REST is therefore not a protocol, not a file format and not a standard. It is a way of designing systems, and HTTP is the most famous system built that way.

A **REST API** applies the same ideas to data for programs:

- Everything is a **resource** with its own address.
- You act on resources with a **small, fixed set of verbs** (HTTP's methods) instead of inventing a new function name for every action.
- The server sends **representations** of resources, not the resources themselves.
- Each request stands on its own.

> trap REST is not "JSON over HTTP": an API can send JSON over HTTP and still break every REST rule (one URL for everything, POST for everything, 200 for every error). And a REST API could send XML or HTML. REST is about how the API is shaped, not the data format.

### Which of these best describes REST?
level: easy
options: A protocol that replaced HTTP | A JSON format for APIs | An architectural style: a set of design constraints, which HTTP follows | A library for building web servers
answer: c
1. REST was described by Roy Fielding in 2000 as the style behind the web's design.
2. It is a set of constraints (client-server, stateless, cacheable, uniform interface, layered, code on demand), not something you install or a wire format.
3. HTTP is a protocol designed along those lines, and JSON is just the most common representation format.

## Resources and representations

A **resource** is anything important enough to have a name: a user, an order, the list of all orders, the list of a user's orders, an image, today's exchange rate. Each resource has an identifier, its **URI**:

| Resource | URI |
| --- | --- |
| All orders | `/orders` |
| Order 42 | `/orders/42` |
| The items in order 42 | `/orders/42/items` |
| User 7 | `/users/7` |
| User 7's orders | `/users/7/orders` |

You never get "the resource itself" (that lives in a database row, a file, a computation). You get a **representation**: its current state written in some format. The same order can be represented as JSON for an app, HTML for a browser, CSV for a spreadsheet or PDF for an invoice. That is the "Representational State Transfer" of the name: client and server move representations of state back and forth.

**Content negotiation** picks the format. The client says what it accepts, and the server says what it sent:

```http asking for JSON
GET /orders/42 HTTP/1.1
Host: api.shop.example
Accept: application/json
```

```http getting JSON
HTTP/1.1 200 OK
Content-Type: application/json

{"id": 42, "status": "paid", "total": 450, "currency": "INR"}
```

If the server cannot produce any format the client accepts, it answers `406 Not Acceptable`. If the client sends a body in a format the server cannot read, the answer is `415 Unsupported Media Type`.

### A client sends `Accept: text/csv` to `GET /orders`, and the server can only produce JSON. Which response fits?
level: medium
options: `200 OK` with JSON anyway, silently | `406 Not Acceptable` | `415 Unsupported Media Type` | `404 Not Found`
answer: b
1. `Accept` lists the formats the client wants back; the server cannot make any of them.
2. `406 Not Acceptable` says exactly that. (Many real servers send their default format with `200` instead, which is allowed, but 406 is the precise answer.)
3. `415` is for the other direction: the request **body** is in a format the server cannot read.

### Which pair are two representations of the same resource?
level: easy
options: `GET /orders/42` as JSON, and `GET /orders/42` as a PDF invoice | `/orders/42` and `/orders/43` | `/users/7` and `/users/7/orders` | `GET /orders` and `POST /orders`
answer: a
1. A representation is the resource's state written in one format.
2. Order 42 as JSON and order 42 as a PDF are the same resource in two formats, chosen with `Accept`.
3. Orders 42 and 43 are different resources, `/users/7/orders` is a different resource (a list), and `GET` and `POST` are two methods on one resource.

## The six constraints, and why each one matters

Each constraint gives up some freedom to gain something. Knowing the **why** is what interviews test.

| Constraint | In plain words | What you gain |
| --- | --- | --- |
| Client-server | The UI and the data live apart and talk only through the interface | Each side changes on its own; one server serves web, mobile and partners |
| Stateless | Each request carries everything needed; no session in server memory | Any server can answer any request, so you scale by adding servers; crashes lose nothing |
| Cacheable | Responses say if and for how long they can be reused | Browsers, CDNs and proxies answer repeat reads; less load, faster clients |
| Uniform interface | Same verbs and conventions for every resource; messages describe themselves | Clients, caches and tools work with any API without special code |
| Layered system | A client cannot tell if it talks to the server or a middle layer | You can add CDNs, load balancers, gateways and security layers freely |
| Code on demand (optional) | The server may send code for the client to run | Clients can gain features without being rebuilt; the only optional rule |

The **uniform interface** is the heart of REST and has four parts:

1. **Resources are identified** in requests (by URI).
2. **Resources are changed through representations**: to update an order, you send a representation of its new state.
3. **Messages are self-descriptive**: the method, status code and headers like `Content-Type` and `Cache-Control` tell any middle box what is going on, without reading the body.
4. **Hypermedia drives the application state** (HATEOAS): responses link to what the client can do next.

### A CDN can cache `GET /products/9` responses but not `POST /api` with `{"action":"getProduct"}`. Which constraint explains why the first works?
level: medium
options: Code on demand | Client-server | Uniform interface with self-descriptive, cacheable messages | Layered system only
answer: c
1. A CDN sees only the method, URL and headers. `GET /products/9` with `Cache-Control: max-age=60` tells it the request is a safe read of one resource and the reply may be stored for a minute.
2. `POST /api` hides the meaning in the body, and POST responses are generally not reused, so the CDN must pass every one through.
3. Self-descriptive messages plus explicit cacheability are what let a middle layer help. Layering lets the CDN sit there, but it is the uniform interface that lets it understand.

## Statelessness in practice

Stateless means the server does not keep **client session state** in its memory between requests. Every request carries what the server needs: who you are (a token or session id), which resource, what you want.

That does not mean the server has no data. Orders, users and carts live in a database; that is **resource state**, and REST is fine with it. What must not live in one server's memory is **"what this client did a moment ago"**.

Why it matters: a real API runs on several servers behind a **load balancer**, which sends each request to whichever server is free. If server A remembers your login in its memory, your next request may land on server B, which has never heard of you. Try it:

```sim a02-stateless
mode=memory
servers=3
```

Three common designs:

| Design | Stateless app servers? | Trade-off |
| --- | --- | --- |
| Session in one server's memory | No | Breaks behind a load balancer; lost on restart. "Sticky sessions" hide the problem but unbalance the load |
| Session id in a cookie, session in a shared store (Redis) | Yes | Simple, revocable; the store must be fast and always available |
| Signed token (like a JWT) in every request | Yes | No lookup needed; harder to revoke before it expires |

> tip How interviewers phrase it: "Can I put any request on any server, and restart any server, without users noticing?" If yes, the app tier is stateless.

### Your API runs on 4 servers behind a round-robin load balancer. Users get logged out at random. What is the most likely cause?
level: medium
options: The database is slow | Login sessions are kept in each server's memory, so requests that land on another server are not recognised | The load balancer is down | The tokens are too long
answer: b
sim: a02-stateless mode=memory servers=4
1. Round robin sends consecutive requests to different servers.
2. If only the server that handled the login remembers the session, the other three answer as if the user were logged out.
3. Fix it by making the servers stateless: a shared session store or a signed token sent with each request.

### Which of these breaks REST's statelessness constraint?
level: medium
options: Storing orders in a database | Sending an `Authorization` header with every request | The server remembers "this client is on page 3 of the results" between calls, and `GET /orders/next` returns page 4 | Caching responses in a CDN
answer: c
1. Orders in a database are resource state, which is fine.
2. A token in every request is exactly how stateless APIs identify the caller.
3. `GET /orders/next` only works if the server remembers where this client was. The request alone does not say which page, so it depends on server memory. The stateless version is `GET /orders?page=4` or a cursor in the URL (see [pagination](#a06)).

## HATEOAS: links in the response

In a browser you never type the URL of the checkout page. You follow links and submit forms the page gives you. **HATEOAS** applies that to APIs: each response includes links to related resources and to the actions allowed **right now**.

```json an order with links, in the HAL style
{
  "id": 42,
  "status": "paid",
  "total": 450,
  "_links": {
    "self":   { "href": "/orders/42" },
    "items":  { "href": "/orders/42/items" },
    "cancel": { "href": "/orders/42/cancel", "method": "POST" }
  }
}
```

Once the order ships, the server stops including `cancel`. The client does not need to know the business rule "shipped orders cannot be cancelled": it just shows a Cancel button when the link exists. Step through a client that only knows the entry URL:

```sim flow
title=a client that follows links instead of building URLs
parties=Client|API
steps=Client>API: GET / :: The only URL the client is built with is the entry point.|API>>Client: links: orders, account :: The root lists where to go. URLs can change later without breaking the client.|Client>API: GET /orders/42 :: The client follows the orders link and picks order 42.|API>>Client: paid; links: cancel, items :: The order is paid, so the server offers a cancel link.|Client>API: POST /orders/42/cancel :: The client uses the link it was given, not a URL it built itself.|API>>Client: cancelled; links: items :: No cancel link any more: the server decides what is allowed in each state.
```

In practice full HATEOAS is rare. Most public APIs stop at level 2 and publish their URLs in docs (often as an OpenAPI file). Partial hypermedia is common though: GitHub's API returns related URLs like `repos_url` in each user, and many APIs use the `Link` header for the next page of results.

> trap HATEOAS does not mean the client needs no docs: it still has to understand what `cancel` or `items` mean. Links remove hard-coded URLs and business rules from the client, not the need to understand the domain.

### An order response includes a `cancel` link only while the order can still be cancelled. What does this give the client?
level: medium
options: Faster responses | Smaller JSON | It no longer needs authentication | It can show or hide the Cancel button from the response alone, without copying the server's business rules
answer: d
1. Without the link, the client must know the rule "only paid, unshipped orders under 30 days old can be cancelled", and must be updated whenever the rule changes.
2. With the link, the server applies the rule and the client just checks `_links.cancel`.
3. The response is slightly larger, not smaller, and auth is unchanged.

## The Richardson maturity model

Leonard Richardson described four steps from "HTTP as a pipe" to full REST. Martin Fowler's article about it made it the standard way to talk about how RESTful an API is. Pick a level and an action, and compare what goes over the wire:

```sim a02-maturity
level=0
```

| Level | What it uses | Example | Typical of |
| --- | --- | --- | --- |
| 0 | One URL, one method (POST), actions in the body | `POST /api {"action": "getOrder", "id": 42}` | SOAP, XML-RPC, JSON-RPC |
| 1 | A URL per resource, still one method | `POST /orders/42 {"action": "cancel"}` | Early "REST-ish" APIs |
| 2 | Resources plus HTTP methods and status codes | `GET /orders/42`, `POST /orders` gives `201`, missing gives `404` | Most good APIs today |
| 3 | Level 2 plus hypermedia links | responses carry `_links` to next actions | GitHub (partly), PayPal, HAL and JSON:API users |

Fielding himself says only level 3 is REST. In industry, "RESTful" usually means a solid level 2.

### An API answers `POST /orders/42` with body `{"action": "delete"}` and replies `200 OK` with `{"error": "not found"}` when the order does not exist. Which level is it?
level: medium
options: Level 0 | Level 1 | Level 2 | Level 3
answer: b
sim: a02-maturity level=1 action=missing
1. Each order has its own URL (`/orders/42`), so it is past level 0.
2. But it uses POST for everything and puts the action in the body, and it returns 200 for a failure, so it does not use HTTP's methods and status codes: not level 2.
3. That is level 1. Level 2 would be `DELETE /orders/42` answering `404 Not Found`.

### What does moving from level 1 to level 2 give you most directly?
level: hard
options: Links to the next actions | Caching of reads, safe retries of idempotent calls, and errors every tool understands | Smaller payloads | One URL for every resource
answer: b
1. Level 2 uses GET for reads, so browsers, CDNs and proxies can cache them.
2. PUT and DELETE are idempotent, so clients and proxies can retry them safely after a timeout (see [methods](#a03)).
3. Real status codes (`404`, `409`, `422`) let clients, monitoring and logs understand failures without parsing bodies.
4. Links are level 3; payload size does not change.

## What "RESTful" means in practice

When a job post or an interviewer says "design a RESTful API", they expect these habits:

- **Resources as nouns**, plural for collections: `/orders`, `/orders/42`, `/users/7/orders` (see [resource design](#a05)).
- **Methods carry the action**: `GET` reads, `POST` creates, `PUT` replaces, `PATCH` changes part, `DELETE` removes (see [methods](#a03)).
- **Status codes carry the outcome**: `201` with a `Location` header on create, `204` on delete, `404`, `409`, `422`, and so on (see [status codes](#a04)).
- **JSON** representations, with consistent field naming and a consistent error format.
- **Stateless auth**: a token or session id in every request, never "the server remembers".
- **Cache headers** on reads (`Cache-Control`, `ETag`), see [caching](#a09).
- **Filtering, sorting and pagination** with query parameters: `GET /orders?status=paid&sort=-created_at&limit=20`.
- **Versioning** so the contract can evolve.

## REST and RPC-style endpoints

The main alternative way of thinking is **RPC** (Remote Procedure Call): the API is a set of functions you call over the network.

| | RPC style | REST style |
| --- | --- | --- |
| The API is | A list of actions | A set of resources |
| Endpoints look like | `POST /getOrder`, `POST /cancelOrder`, `POST /addItemToOrder` | `GET /orders/42`, `POST /orders/42/cancel`, `POST /orders/42/items` |
| Methods | Mostly POST | GET, POST, PUT, PATCH, DELETE by meaning |
| Errors | Often `200` with an error field | HTTP status codes |
| Caching | Hard (POST) | Built in for GET |
| Feels like | Calling functions | Working with documents |
| Modern forms | gRPC, JSON-RPC, tRPC, SOAP | Most public web APIs |

RPC is not wrong. It fits naturally when the operations are verbs that do not map well to resources (`POST /translate`, `POST /resize-image`) and for fast internal calls (gRPC). Good REST APIs also keep a few RPC-like actions where CRUD does not fit, such as `POST /orders/42/cancel`.

### Which endpoint is written in RPC style?
level: easy
options: `GET /users/7/orders` | `DELETE /orders/42` | `POST /orders` | `POST /getUserOrders`
answer: d
1. RPC endpoints name an action, usually a verb in the URL, and are called with POST.
2. `POST /getUserOrders` is a function call over HTTP.
3. The other three name resources and let the method say what to do.

## Interview questions

### What is REST? *
level: easy
REST (Representational State Transfer) is an **architectural style** for distributed systems, described by Roy Fielding in his 2000 dissertation as the design behind the web. It is not a protocol or a standard.

Core ideas:

- Everything is a **resource** identified by a URI (`/orders/42`).
- Clients work with **representations** of resources (JSON, HTML), chosen by content negotiation.
- A **uniform interface**: a small fixed set of methods (GET, POST, PUT, PATCH, DELETE) with standard meanings, and standard status codes.
- **Stateless** requests: each carries everything needed to process it.

It is defined by six constraints: client-server, stateless, cacheable, uniform interface, layered system, and the optional code on demand. Together they buy scalability (any server can answer, caches absorb reads), simplicity (one set of verbs for everything) and independent evolution of client and server.

### Explain the six REST constraints and what each one buys you. *
level: medium
| Constraint | Meaning | Benefit |
| --- | --- | --- |
| Client-server | Separate the UI from data and logic | Each evolves independently; many clients share one server |
| Stateless | No client session in server memory between requests | Horizontal scaling, any server handles any request, resilience to restarts, simpler reasoning |
| Cacheable | Responses label themselves cacheable or not | Fewer requests reach the server; lower latency |
| Uniform interface | Resource identifiers, manipulation through representations, self-descriptive messages, hypermedia | Generic clients, caches, proxies and tools work with any API |
| Layered system | Intermediaries are invisible to the client | Add CDNs, load balancers, gateways, security layers without client changes |
| Code on demand (optional) | Server can send executable code | Extend clients after deployment (JavaScript on the web) |

The trade-off to mention: statelessness repeats auth data in every request and moves session state to the client or a shared store; the uniform interface can be less efficient than a custom protocol for very specific operations.

### What does stateless mean in REST, and does it mean the server stores nothing?
level: medium
Stateless means the server does not keep **client application state** (session state) between requests. Every request must contain all the information needed to understand it: credentials, the resource, any context such as the page number.

It does **not** mean the server stores nothing. Resource state (users, orders, carts in a database) is fine; that is what the API exists to manage.

Why it matters:

- **Scaling**: a load balancer can send any request to any server, and you add servers freely.
- **Resilience**: a server can crash or be replaced mid-session without logging anyone out.
- **Visibility**: each request can be understood, logged and cached on its own.

How it is done in practice: a signed token (JWT) in the `Authorization` header, or a session id cookie pointing at a **shared** store like Redis. The app servers are then stateless even though a session exists. The anti-pattern is in-memory sessions with sticky load balancing.

### What is HATEOAS? Would you use it?
level: hard
HATEOAS (Hypermedia As The Engine Of Application State) means responses include **links** to related resources and to the actions available in the current state, and clients navigate by following them instead of building URLs.

```json
{ "id": 42, "status": "paid",
  "_links": { "self": { "href": "/orders/42" }, "cancel": { "href": "/orders/42/cancel" } } }
```

Benefits:

- The server can change URL structure without breaking clients.
- Business rules stay on the server: the client shows "Cancel" only if the `cancel` link is present.
- The API is explorable from one entry point.

Why it is rare in practice:

- Most clients are written by humans reading docs, who hard-code URLs anyway.
- There is no single standard format (HAL, JSON:API, Siren, JSON-LD compete).
- Payloads grow and client libraries get more complex.

A balanced answer: I would use **lightweight hypermedia** where it pays off, such as `self` links, pagination links (`next`, `prev`) in the body or `Link` header, and action links for state-dependent operations, without building the whole client around link discovery.

### What is the Richardson maturity model?
level: medium
A model by Leonard Richardson, popularised by Martin Fowler, that grades how fully an HTTP API uses the web's ideas:

- **Level 0, the swamp of POX**: one endpoint, one method, actions in the body (`POST /api {"action": "getOrder"}`). HTTP is just a transport. SOAP and JSON-RPC work this way.
- **Level 1, resources**: separate URIs per resource (`/orders/42`) but still one method and the action in the body.
- **Level 2, HTTP verbs**: GET, POST, PUT, PATCH, DELETE with their real meanings, plus real status codes. Gains caching, safe retries and meaningful errors. Most production "REST" APIs are here.
- **Level 3, hypermedia controls**: responses carry links to next actions (HATEOAS). Fielding's definition of REST requires this.

Use it in discussion to say concretely what an API is missing, for example "it is level 1: it ignores HTTP methods, so nothing is cacheable and every failure is a 200".

### REST or RPC: what is the difference, and when would you choose RPC?
level: medium
- **REST** models the API as **resources** (nouns) acted on with a fixed set of HTTP methods. `GET /orders/42`, `DELETE /orders/42`.
- **RPC** models the API as **procedures** (verbs) you call remotely. `POST /getOrder`, `POST /cancelOrder`, or a gRPC method `OrderService.CancelOrder`.

| | REST | RPC |
| --- | --- | --- |
| Caching | Natural for GET | Usually none |
| Discoverability | Predictable URLs, standard verbs | Every action is a new name |
| Fit for actions | Awkward for pure operations | Natural |
| Performance | Text JSON over HTTP/1.1 or 2 | gRPC: binary, HTTP/2, streaming, generated stubs |

I would choose **RPC (gRPC)** for internal service-to-service calls where speed, strict typed contracts and streaming matter and every client is ours. I would choose **REST** for public APIs, browser clients and anything benefiting from HTTP caching and wide tooling. Inside a REST API, an occasional action endpoint like `POST /orders/42/cancel` is fine and common.

### Is an API that uses JSON over HTTP automatically RESTful?
level: easy
No. JSON over HTTP is only the transport and format. An API is RESTful when its **design** follows the constraints. Common ways JSON-over-HTTP APIs fail:

- one endpoint with the action in the body (level 0),
- verbs in URLs (`/getUser`, `/deleteOrder`) and POST for everything,
- `200 OK` for errors with `{"success": false}` in the body,
- server-side sessions that tie a client to one server,
- no cache headers on reads.

Conversely, a REST API does not have to use JSON at all: HTML, XML or CSV representations are equally RESTful. The format is a detail; resources, the uniform interface and statelessness are the substance.

### How would you make a stateful API stateless so it can scale horizontally?
level: hard
First find the state that lives in server memory: login sessions, shopping carts, multi-step form progress, in-memory caches that affect behaviour, uploaded files on local disk, scheduled jobs.

Then move each piece out of the app servers:

1. **Authentication**: replace in-memory sessions with either a session id cookie backed by a **shared store** (Redis, a database) or a signed **token** (JWT) carried in every request. Shared store: easy logout and revocation. Tokens: no lookup, but short expiry and refresh tokens needed for revocation.
2. **Workflow state** (wizard steps, carts): make it a **resource** in the database (`POST /carts`, `PATCH /carts/9`), or carry it in the request.
3. **Files**: put uploads in object storage (S3), not local disk.
4. **Caches**: use a shared cache, and treat local caches as optional speed-ups only.
5. **Jobs and locks**: move to a queue and distributed locks.

Then prove it: remove sticky sessions from the load balancer, run several instances, kill one in the middle of a user's session, and check nothing breaks. The result is "any request, any server", which is what lets you autoscale.
