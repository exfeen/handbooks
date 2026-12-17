title: Beyond REST: GraphQL, gRPC and Friends

REST is not the only way to build an API. GraphQL lets the client ask for exactly the data a screen needs, gRPC makes one service call another like a local function, and WebSockets keep a line open both ways; each fixes a real pain of REST and brings new ones.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Over-fetching | Getting back more fields than you need (a whole user to show one name) |
| Under-fetching | Needing several requests to build one screen, often one after another |
| GraphQL | A query language for APIs: one endpoint, the client names the fields it wants |
| Schema | GraphQL's typed list of every type, field and operation the API offers |
| Query / mutation / subscription | Read data / change data / get pushed updates |
| Resolver | The server function that fills in one field |
| N+1 problem | 1 query for a list, then 1 more for each item in it |
| DataLoader | Collects the lookups made in one tick and sends them as one batch |
| Depth and cost limits | Refuse queries that nest too deep or would do too much work |
| Persisted query | A query stored on the server and called by its id or hash |
| gRPC | Remote procedure calls over HTTP/2 with Protocol Buffers |
| Protocol Buffers | A compact binary format with a schema in a `.proto` file |
| Streaming | Many messages on one call: server, client or both ways |
| Codegen | Tools write the client and server code from the schema |
| WebSocket | A long-lived two-way connection, started from an HTTP request |
| tRPC | TypeScript functions called across the network, with shared types and no schema file |
| SOAP | An older XML-based protocol with a strict contract (WSDL) |

> remember Words first: an **endpoint** is one URL (and method) the API answers on. **RPC** (remote procedure call) means calling a function that runs on another machine as if it were local. **Serialization** is turning data into bytes to send, such as JSON text or protobuf binary. **Binary** formats are compact bytes that people cannot read without a tool. A **round trip** is one request going out and its answer coming back.

## Why look beyond REST

A REST API (see [REST](#a02)) shapes its URLs around **resources**: `/users/42`, `/users/42/posts`. Each URL returns the whole resource. That is simple and caches well, but three kinds of pain show up as apps grow:

- **Over-fetching.** The phone needs a user's name and avatar; `GET /users/42` sends back 40 fields, addresses and settings included.
- **Under-fetching.** A profile screen needs the user, their last posts and how many comments each has. That is several requests, and some must wait for others (you need the post ids before you can ask for their comments). On a phone with 150 ms per round trip, each wait shows.
- **Chatty services.** Inside a company, services call each other thousands of times a second. Text JSON over HTTP/1.1 with hand-written clients is slow to parse and easy to get wrong.

And some apps need the server to **push**: chat, live prices, multiplayer games. Plain request and response cannot do that well.

| Pain | What people reach for |
| --- | --- |
| Many screens, each needing different fields | GraphQL |
| Fast, typed calls between your own services | gRPC |
| Two-way, real-time messages | WebSockets |
| One-way live updates from the server | Server-Sent Events (SSE) |
| A full-stack TypeScript app, one team | tRPC |

> trap Not a replacement: none of these makes REST obsolete. Most public APIs (Stripe, GitHub, Twilio) are still REST first, because it is easy to call with `curl`, cache and document. Pick by the problem, not by fashion.

### A mobile app's home screen makes 7 REST calls, 3 of which must wait for earlier ones. On a slow network the screen takes 2 seconds. What is the main cause?
level: medium
options: The JSON is too big to parse | The server is overloaded | Under-fetching: the dependent calls add round trips one after another | HTTP is slower than TCP
answer: c
1. Calls that wait for an earlier answer cannot start until it arrives, so their round trips add up in a chain.
2. On a mobile network each round trip can cost 100 to 300 ms, so 3 or 4 rounds in a chain is already most of a second, before any server work.
3. Parsing JSON takes a few milliseconds, and nothing points to the server being busy.
why: Latency, not bandwidth, is usually what makes mobile screens slow. Fewer round trips beats smaller bodies.

### Which of these is over-fetching?
level: easy
options: Calling `/users/42` and getting 40 fields to show one name | Calling `/users/42`, then `/users/42/posts`, then `/posts/7/comments` | Calling the same endpoint twice by mistake | Asking for page 2 before page 1
answer: a
1. Over-fetching means the response carries data the client never uses.
2. A whole user record to display one name is the classic case: bytes are sent, parsed and thrown away.
3. The chain of three calls is the opposite problem, under-fetching: one request did not bring enough.

## GraphQL: one endpoint, ask for what you need

**GraphQL** (made at Facebook, open since 2015) puts one endpoint, usually `POST /graphql`, in front of a **typed schema**. The client sends a query that names exactly the fields it wants, nested as deep as it likes, and the answer has exactly that shape.

The server first describes everything it offers in a **schema**:

```text schema.graphql
type User {
  id: ID!
  name: String!
  avatarUrl: String
  posts(last: Int = 10): [Post!]!
  friendCount: Int!
}

type Post {
  id: ID!
  title: String!
  author: User!
  commentCount: Int!
}

type Query {
  user(id: ID!): User
}

type Mutation {
  createPost(title: String!, body: String!): Post!
}
```

`!` means the field is never empty; `[Post!]!` is a list of posts. The client then asks:

```http one request for the whole profile screen
POST /graphql HTTP/1.1
Host: api.example.com
Content-Type: application/json

{"query": "query Profile($id: ID!) { user(id: $id) { name avatarUrl posts(last: 3) { title commentCount } } }",
 "variables": {"id": "42"}}
```

```json the answer has the same shape as the question
{
  "data": {
    "user": {
      "name": "Asha",
      "avatarUrl": "https://cdn.example.com/a/42.png",
      "posts": [
        { "title": "Hello", "commentCount": 4 },
        { "title": "Week two", "commentCount": 0 },
        { "title": "On caching", "commentCount": 12 }
      ]
    }
  }
}
```

The three kinds of operation:

- **Query**: read. Fields may be fetched side by side.
- **Mutation**: change something, like `createPost`. Top-level mutations run one after another, in order.
- **Subscription**: "tell me when this changes". The server pushes results, usually over a WebSocket.

Tick what a profile screen shows and compare the two styles. Then add the comments and watch REST need a second round of requests:

```sim a15-fetch
fields=name,avatar,posts
```

> tip Typed both ends: the schema is a contract. Tools like GraphQL Code Generator read it and write TypeScript types for every query, so a renamed field breaks the build instead of the app. **Introspection** lets tools ask the server for its schema.

> trap Status codes: a GraphQL server traditionally answers **200 OK** even when part of the query failed, with an `errors` array beside `data`. Monitoring that only counts 5xx responses will miss GraphQL errors. (The newer GraphQL over HTTP spec allows proper 4xx and 5xx codes with the `application/graphql-response+json` type.)

### A GraphQL query asks for `user { name }` only. What comes back?
level: easy
options: The whole user, and the client picks the name | `{"data": {"user": {"name": "Asha"}}}` | Just the string `"Asha"` | A 400 error, because `id` was not asked for
answer: b
1. GraphQL answers with exactly the fields asked for, wrapped in `data` and in the same nesting as the query.
2. Nothing extra is sent, so the response is `{"data": {"user": {"name": "Asha"}}}`.
3. You never have to ask for `id`; you ask for what you need.

### A screen shows a user's name, their last 3 posts and each post's comment count. Over the REST API, how many requests and how many round trips does it take?
level: medium
options: 1 request, 1 round trip | 3 requests, 1 round trip | 5 requests, 2 round trips | 5 requests, 5 round trips
answer: c
sim: a15-fetch fields=name,posts,comments rtt=150
1. `GET /users/42` and `GET /users/42/posts` do not depend on each other, so they go out together: round trip 1.
2. The comments live at `/posts/{id}/comments`, and the ids only arrive with the posts. So 3 more requests go out together after that: round trip 2.
3. That is 2 + 3 = 5 requests in 2 round trips. GraphQL needs 1 request and 1 round trip for the same screen.

### Your monitoring shows 0% errors for the GraphQL API, but users report broken screens. What is the most likely reason?
level: medium
options: GraphQL cannot fail | The CDN is hiding errors | The users' phones are offline | The errors come back inside a 200 response, in the `errors` array, and the dashboard counts only HTTP 5xx
answer: d
1. A GraphQL response can carry `data` for the fields that worked and an `errors` list for those that failed, all with status 200.
2. A dashboard that counts HTTP status codes sees only successes.
3. Count the `errors` entries per operation in the server itself (most GraphQL servers have plugins for this) and alert on that.

## Resolvers and the N+1 problem

On the server, every field has a **resolver**: a function that returns its value. GraphQL walks the query and calls the resolver for each field it meets.

```js resolvers.js
const resolvers = {
  Query: {
    posts: () => db.query("SELECT * FROM posts ORDER BY id DESC LIMIT 10"),
  },
  Post: {
    // called once for EVERY post in the list
    author: (post) => db.query("SELECT * FROM users WHERE id = $1", [post.authorId]),
  },
};
```

This looks innocent, but a query for `posts { title author { name } }` runs one query for the 10 posts, then the `author` resolver runs 10 times: **1 + N queries**. That is the **N+1 problem**. It is the most famous GraphQL performance bug, because each resolver only sees its own field and does not know its siblings are asking the same kind of question.

The usual fix is **DataLoader** (a small library, with versions in most languages). Each resolver asks the loader for one id; the loader waits until the end of the current tick, collects every id asked for, removes repeats, and makes one batched call:

```js loaders.js
import DataLoader from "dataloader";

// one loader per incoming request, so users never see each other's cached data
export function makeLoaders(db) {
  return {
    user: new DataLoader(async (ids) => {
      const rows = await db.query("SELECT * FROM users WHERE id = ANY($1)", [ids]);
      const byId = new Map(rows.map((u) => [u.id, u]));
      return ids.map((id) => byId.get(id) ?? new Error(`no user ${id}`)); // same order as ids
    }),
  };
}

// in the resolver
const Post = { author: (post, args, ctx) => ctx.loaders.user.load(post.authorId) };
```

Slide the number of posts and switch DataLoader on:

```sim a15-nplus1
posts=10
authors=4
```

> remember Two rules of the batch function: it must return results **in the same order** as the ids it was given, and the loader must be created **per request**, because its cache would otherwise leak one user's data to another.

> tip Other fixes: a SQL join when the parent resolver knows its children will be asked for (look ahead at the query), or a cache in front of a slow service. REST APIs hit the same N+1 problem in ORMs; it is not unique to GraphQL, GraphQL just makes it very easy to write.

### A query asks for 25 posts and each post's author. With a naive `author` resolver, how many database queries run?
level: easy
options: 1 | 2 | 25 | 26
answer: d
check: 1 + 25
sim: a15-nplus1 posts=25 authors=5
1. One query loads the 25 posts.
2. The `author` resolver runs once per post, and each run makes its own query: 25 more.
3. 1 + 25 = 26 queries. This is the N+1 problem.

### The same query with DataLoader batching the authors. The 25 posts were written by 5 different people. How many queries now?
level: medium
options: 2 | 6 | 25 | 26
answer: a
check: 2
sim: a15-nplus1 posts=25 authors=5 mode=DataLoader
1. One query for the posts, as before.
2. The 25 `author` resolvers each call `loader.load(id)` in the same tick. DataLoader collects the ids, drops the repeats (only 5 are different) and calls the batch function once.
3. The batch function runs one `WHERE id = ANY(...)` query. Total: 2 queries.
why: Batching turns N lookups into 1, whatever N is; de-duplication then shrinks what that one query has to fetch.

### A developer makes one global DataLoader shared by every request, to cache users longer. What goes wrong?
level: hard
options: Nothing, it is faster | Batches get too large | The cache keeps stale data and can hand one user's view of the data to another, ignoring permissions | DataLoader refuses to run
answer: c
1. DataLoader's cache never expires by itself; it is meant to last for one request.
2. Shared across requests, a user changed by one request stays old in the cache for everyone, forever.
3. Worse, if what a loader returns depends on who is asking (fields hidden by permissions), one user can be served what another was allowed to see.
4. Create loaders per request (in the context function), and use a real cache such as Redis with expiry if you want caching across requests.

## What GraphQL makes harder

GraphQL moves work and power to the client. That power has costs:

- **HTTP caching.** In REST, `GET /users/42` is a URL that browsers and CDNs cache by themselves. GraphQL queries usually travel as `POST` to one URL, and CDNs do not cache POST. Fixes: **persisted queries** sent with `GET /graphql?id=<hash>`, which turns each query into a cacheable URL, and client-side normalized caches (Apollo Client, urql) that store objects by type and id.
- **Expensive queries.** A client can write a query that nests friends of friends of friends ten levels deep, or asks for 10,000 items. One request could cost more than a million rows. Defences: a **maximum depth**, a **cost** budget per query (each field and list has a price), required page sizes (`first: 50` at most), timeouts, and rate limits counted in cost points rather than requests (GitHub's GraphQL API does exactly this).
- **Persisted queries only.** For your own apps, allow only the queries your app was built with (an allowlist). Then strangers cannot send any query at all.
- **Introspection.** Many teams turn it off in production for public-facing private APIs, so outsiders cannot list the whole schema. It is not real security, only less help for attackers.
- **Authorization per field.** One endpoint means checks cannot live in URL routes; each resolver (or a layer in front of the data) must check whether this user may see this field.
- **Errors and monitoring.** As above, many errors hide inside 200 responses; every operation looks like `POST /graphql` in logs unless you log the operation name.

```text a cost limit stops this query before it runs
query {
  user(id: "1") {
    friends(first: 100) {        # 100
      friends(first: 100) {      # 100 x 100 = 10,000
        friends(first: 100) {    # 1,000,000 users
          name
        }
      }
    }
  }
}
```

> trap Versioning: GraphQL APIs usually do not have `/v1` and `/v2`. You **add** new fields freely and mark old ones `@deprecated(reason: "use fullName")`, watch usage, and remove them only when no client asks for them. That only works because the server can see which fields each client uses.

### Why does a public CDN usually not cache GraphQL responses out of the box?
level: medium
options: GraphQL responses are binary | GraphQL forbids caching | Responses are always personalized | Queries are usually sent as POST to a single URL, and CDNs cache GET responses by URL
answer: d
1. HTTP caches key responses by method and URL, and only cache safe methods like GET.
2. Every GraphQL query goes to the same `/graphql` URL, usually as a POST, so the CDN has nothing to key on and does not cache it.
3. Persisted queries fix this: the client sends `GET /graphql?id=<hash>&variables=...`, a normal cacheable URL.

### A public GraphQL API is brought down by a single request with a deeply nested `friends { friends { friends ... } }` query. Which defence fits best?
level: medium
options: Add a query depth limit and a cost limit checked before execution | Turn off HTTPS | Add more servers | Switch every query to GET
answer: a
1. One request was cheap to send but enormously costly to run: each level multiplies the rows.
2. Analyse the query before running it: refuse anything deeper than, say, 7 levels, and give every field a cost, rejecting queries over a budget.
3. Then rate-limit each client by cost points spent, not by request count. More servers only raise the bill.

## gRPC: calling functions on another service

**gRPC** (from Google, open since 2015) is built for one service calling another. You describe the service and its messages in a `.proto` file with **Protocol Buffers** (protobuf):

```text orders.proto
syntax = "proto3";
package shop.v1;

service Orders {
  rpc GetOrder (GetOrderRequest) returns (Order);                 // unary
  rpc WatchOrder (GetOrderRequest) returns (stream OrderEvent);   // server streaming
}

message GetOrderRequest { string order_id = 1; }

message Order {
  string id = 1;
  int64 total_cents = 2;
  repeated string item_ids = 3;
}

message OrderEvent { string status = 1; int64 at_unix = 2; }
```

Then **codegen** (`protoc` or `buf generate`) writes a typed client and server stub in Go, Java, Python, Node, C# and more. Calling another service looks like calling a local function:

```go client.go
ctx, cancel := context.WithTimeout(context.Background(), 300*time.Millisecond)
defer cancel()
order, err := client.GetOrder(ctx, &shopv1.GetOrderRequest{OrderId: "o_123"})
if status.Code(err) == codes.DeadlineExceeded {
    // the call took too long: the deadline travels to the server, which stops working on it too
}
```

Why it suits service to service:

- **Small and fast.** Protobuf is binary: field numbers instead of names, compact numbers. Messages are often several times smaller than JSON and much faster to parse.
- **HTTP/2.** Many calls share one connection at once (multiplexing), with compressed headers.
- **A strict contract.** Both sides are generated from the same `.proto`, so a field typed `int64` cannot arrive as a string.
- **Streaming**, in four shapes:

| Call | Client sends | Server sends | Example |
| --- | --- | --- | --- |
| Unary | 1 message | 1 message | get an order |
| Server streaming | 1 | many | watch an order's status |
| Client streaming | many | 1 | upload sensor readings, get a summary |
| Bidirectional | many | many | chat, live game moves |

- **Deadlines** travel with the call, so a whole chain of services gives up together instead of working for a client that already left.
- **Status codes** of its own: `OK`, `NOT_FOUND`, `INVALID_ARGUMENT`, `DEADLINE_EXCEEDED`, `UNAVAILABLE` (safe to retry), `PERMISSION_DENIED`, `UNAUTHENTICATED`.

Step through a server-streaming call:

```sim flow
title=one gRPC call, many answers
parties=Checkout service|Orders service
steps=Checkout service: client.WatchOrder(o_123) :: Generated code turns a function call into an HTTP/2 request: POST /shop.v1.Orders/WatchOrder, content-type application/grpc.|Checkout service>Orders service: GetOrderRequest (7 bytes) :: The request is a protobuf message: field 1 holds "o_123". No field names travel, only numbers.|Orders service>>Checkout service: OrderEvent paid :: The server keeps the stream open and sends a message whenever something happens.|Orders service>>Checkout service: OrderEvent packed :: Same call, same stream, no new request.|Orders service>>Checkout service: OrderEvent shipped :: Still the same call.|Orders service>>Checkout service: trailers: grpc-status 0 :: The call ends with a status in HTTP/2 trailers. 0 means OK.
```

The catches:

- **Browsers cannot speak gRPC directly.** They cannot control HTTP/2 frames or read trailers. You need **gRPC-Web** through a proxy such as Envoy, or the **Connect** protocol, which also speaks plain JSON over HTTP.
- **Not human-friendly.** You cannot read binary with your eyes or call it with plain `curl`; use `grpcurl` or Postman, and server reflection.
- **Load balancing.** One long HTTP/2 connection carries all the calls, so a plain TCP (layer 4) load balancer sends everything to one server. Use a layer 7 balancer that understands gRPC, or balance on the client.

> remember Changing a .proto safely: never change or reuse a **field number**, only add new fields with new numbers, and mark removed ones `reserved`. Old clients ignore fields they do not know, so adding is always safe.

### Why do gRPC messages tend to be much smaller than the same data in JSON?
level: easy
options: gRPC compresses everything with zip | gRPC drops fields it thinks are unimportant | Protobuf is binary: it sends field numbers and compact values, not field names as text | HTTP/2 makes every message smaller
answer: c
1. JSON repeats every field name as text in every message, and writes numbers as text too.
2. Protobuf writes a small tag (the field number and its type) and the value in a compact binary form. Both sides know the names from the `.proto` file.
3. HTTP/2 compresses headers, not message bodies, so it is not the reason.

### Your team renames a protobuf field and gives it a new field number, deleting the old one. Old clients still running start getting empty values. Why?
level: hard
options: On the wire only field numbers travel, so old clients look for the old number and never see the new one | gRPC does not support renames | The old clients need HTTP/3 | The server's JSON parser is broken
answer: a
1. A field's **name** never travels; its **number** does. Renaming alone is harmless.
2. Changing the number makes it a different field: old clients read field 2, find nothing, and fall back to the default (0 or empty).
3. Keep the old number. If a field truly goes away, mark its number `reserved` so nobody reuses it by mistake.

### A team puts 6 gRPC servers behind a plain TCP load balancer. One server is at 100% CPU, the other 5 are idle. What explains it?
level: hard
options: gRPC only works with one server | Protobuf is too slow | The servers have different code | The client opened one long HTTP/2 connection and sends every call over it, so a layer 4 balancer sees one connection and sends it all to one server
answer: d
1. A TCP (layer 4) load balancer picks a server per **connection**, not per request.
2. gRPC keeps one HTTP/2 connection open and multiplexes thousands of calls on it, so all of them land on the server that got the connection.
3. Fix: a layer 7 proxy that balances per call (Envoy, Linkerd, a cloud gRPC load balancer), or client-side load balancing over several connections.

## WebSockets as an API

Request and response is the client always speaking first. For chat, live dashboards or multiplayer games, the **server** needs to speak whenever it likes. A **WebSocket** starts as an ordinary HTTP request that asks to **upgrade**, then stays open as a two-way channel of messages:

```sim flow
title=opening a WebSocket, then messages both ways
parties=Browser|Server
steps=Browser>Server: GET /chat, Upgrade: websocket :: An ordinary HTTP/1.1 request with Connection: Upgrade, a random Sec-WebSocket-Key and Sec-WebSocket-Version: 13. The browser also sends the Origin and any cookies.|Server: check Origin and session :: The server decides whether to accept. CORS does not apply to WebSockets, so the server must check the Origin itself.|Server>>Browser: 101 Switching Protocols :: With Sec-WebSocket-Accept, a hash of the key, to prove it understood. From here on it is no longer HTTP.|Browser>Server: {type: join, room: 7} :: Messages are frames of text or binary. You design their format yourself.|Server>>Browser: {type: msg, from: ana} :: The server pushes whenever something happens, with no request.|Browser>Server: {type: msg, id: 41, text: hi} :: Either side can send at any time.|Server>>Browser: {type: ack, id: 41} :: There is no built-in reply to a message, so include an id and acknowledge it yourself.
```

```js client.js
const ws = new WebSocket("wss://chat.example.com/chat");
ws.onopen = () => ws.send(JSON.stringify({ type: "join", room: 7 }));
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.type === "msg") showMessage(msg);
};
ws.onclose = () => setTimeout(reconnect, 1000 + Math.random() * 4000); // back off, with jitter
```

What you must design yourself, because WebSockets give you only a pipe:

- **A message format**: a `type` field, ids for replies, versioning.
- **Authentication**: browsers cannot add an `Authorization` header to `new WebSocket()`. Use the session cookie (and check `Origin`, or anyone's page can open a socket with your user's cookie: cross-site WebSocket hijacking), or send a token in the first message, or a short-lived single-use ticket in the URL.
- **Reconnects**: connections drop on every network change. Clients reconnect with backoff and ask for what they missed.
- **Scaling**: each open socket lives on one server. To send a message to everyone in a room across 10 servers, the servers share it through a pub/sub system such as Redis or NATS.

> tip Server-Sent Events: if only the server needs to push (notifications, live scores, an AI answer streaming in), **SSE** is simpler: a normal HTTP response with `Content-Type: text/event-stream` that stays open. It works through proxies, reconnects by itself and carries cookies like any request.

### A stock-price page only needs the server to push new prices; the browser never sends anything back. What is the simplest good choice?
level: medium
options: Server-Sent Events | Poll a REST endpoint 10 times a second | gRPC bidirectional streaming from the browser | SOAP
answer: a
1. The data flows one way, server to browser, so a two-way channel is more than needed.
2. SSE is a plain long-lived HTTP response; the browser's `EventSource` reconnects on its own.
3. Polling 10 times a second wastes requests, and browsers cannot call gRPC streaming directly.
why: WebSockets when both sides talk; SSE when only the server does.

### Any website can open a WebSocket to `wss://bank.example/ws`, and the browser sends the user's bank cookie along. What must the bank's server do during the handshake?
level: hard
options: Nothing, CORS blocks it | Require HTTP/2 | Check the Origin header against its own sites and refuse others | Send a 403 after the connection is open
answer: c
1. CORS rules do not cover WebSockets, so the browser lets any page start the handshake.
2. Cookies for bank.example are attached (unless SameSite blocks them), so without a check an attacker's page can act as the user: cross-site WebSocket hijacking.
3. The browser always sends the true `Origin` of the page. The server must check it before answering 101.

## tRPC and SOAP, in a line each

- **tRPC**: if the browser and the server are both TypeScript in one repository, tRPC lets the client call server functions with the types shared directly, no schema file and no codegen. Great for one team's full-stack app; not for public APIs or other languages.
- **SOAP**: an older (around 2000) protocol of XML envelopes, described by a **WSDL** contract, with standards like WS-Security. You meet it when integrating with banks, governments, airlines and older enterprise systems; you rarely choose it for something new.

## Choosing: a decision table

| You are building | Choose | Because |
| --- | --- | --- |
| A public API for other companies | REST with OpenAPI | Anyone can call it with any tool; HTTP caching works |
| Many app screens with different data needs | GraphQL | One round trip per screen, no over-fetching, typed |
| Calls between your own backend services | gRPC | Fast, typed, streaming, deadlines |
| Chat, games, collaborative editing | WebSockets | Both sides send at any time |
| Notifications, live feeds, streamed answers | SSE | One-way push over plain HTTP |
| A full-stack TypeScript app, one team | tRPC | End-to-end types for free |
| Talking to an old enterprise system | SOAP | It is what they speak |

Many real systems mix them: a GraphQL gateway for the apps, gRPC between the services behind it, and a WebSocket for live updates.

### A startup has a web app and two mobile apps, each screen needs a different mix of data, and the backend team is small. Which API style fits best for the apps?
level: medium
options: SOAP | gRPC called straight from the browser | One REST endpoint per screen, rewritten whenever a screen changes | GraphQL
answer: d
1. Many different clients and screens with changing data needs is exactly the case GraphQL was made for.
2. Each screen asks for what it needs in one request, and the backend does not add a new endpoint for every design change.
3. gRPC cannot be called straight from browsers, SOAP is heavy for apps, and an endpoint per screen ties the backend to every UI change.

### Two internal services exchange 50,000 small messages a second and both teams use different languages. Which fits best?
level: easy
options: GraphQL | SOAP | gRPC | Polling a REST API
answer: c
1. Internal, high volume, low latency and several languages: gRPC's binary messages, HTTP/2 connections and generated clients in every major language fit all four.
2. GraphQL is aimed at flexible client queries, SOAP's XML is heavy, and polling adds needless requests.

## Interview questions

### REST or GraphQL: how do you choose? *
level: medium
Start with what each optimizes for, then the costs:

| | REST | GraphQL |
| --- | --- | --- |
| Shape | Many URLs, one per resource | One endpoint, a typed schema |
| Who decides the response | The server | The client, field by field |
| Fetching | Over and under-fetching are common | Exactly what is asked, one round trip |
| HTTP caching | Works naturally with GET and CDNs | Needs persisted queries or client caches |
| Errors | HTTP status codes | Often 200 with an `errors` array |
| Evolving | Versions (`/v2`) or careful additions | Add fields, deprecate old ones |
| Risks | Chatty clients | Expensive queries, N+1, per-field auth |

Choose **GraphQL** when many clients (web, iOS, Android) need different data from the same domain, screens change often, and you can invest in the server side: DataLoader, cost limits, per-field authorization and monitoring by operation.

Choose **REST** for public APIs, simple CRUD services, file downloads, and anything where HTTP caching and simple tooling matter more.

Follow-up worth raising: they mix well. A GraphQL layer (a "backend for frontend") can sit in front of REST or gRPC services.

### What is the N+1 problem in GraphQL, and how do you fix it? *
level: medium
Resolvers run per field. For `posts { author { name } }`, one query loads N posts, then the `author` resolver runs once per post and makes its own query: **1 + N** queries for one request. It grows with page size and multiplies with nesting.

Fixes:

1. **DataLoader (batching)**: each resolver calls `loader.load(id)`; the loader collects every id asked for in the same tick, removes repeats, and calls a batch function once (`WHERE id = ANY($1)`). N+1 becomes 2.
2. **Joins or look-ahead**: the parent resolver reads which child fields were asked for and fetches them with a join.
3. **Caching** the slow source.

Details that show depth: the batch function must return results in the **same order** as the keys, with an error for missing ones; loaders are created **per request** so the cache does not leak data between users; DataLoader also de-duplicates, so 25 posts by 5 authors fetch 5 users.

### Why is caching harder in GraphQL than in REST, and what do you do about it?
level: medium
HTTP caches (browsers, CDNs, reverse proxies) key responses by **method and URL** and cache only safe methods like GET. REST gives every resource its own URL, so `GET /products/7` with `Cache-Control: max-age=60` just works.

GraphQL sends every query to one URL, usually as POST, so HTTP caches see nothing to key on. Options:

- **Persisted queries over GET**: the client sends a hash of a known query, `GET /graphql?id=abc123&variables=...`. Now each query is a cacheable URL, and you can allowlist queries too.
- **Client-side normalized caches** (Apollo, urql, Relay) store objects by `__typename` and `id`, so a user fetched in one query is reused by another.
- **Server-side caching** in resolvers or DataLoader, and response caching for public queries, with care for anything per-user.

The trade-off: GraphQL caching is per object and needs deliberate design; REST caching is per URL and mostly free.

### How do you protect a GraphQL API from abusive or expensive queries?
level: hard
One small request can ask for millions of rows, so request-count rate limits are not enough. Layers, cheapest first:

1. **Persisted queries / allowlist** for first-party apps: only queries you shipped may run.
2. **Depth limit**: refuse nesting deeper than about 7 to 10 levels.
3. **Cost analysis** before execution: each field has a cost, lists multiply by their `first:` argument; refuse queries above a budget.
4. **Required pagination** with a maximum page size.
5. **Rate limits in cost points** per client per hour (GitHub's API does this), see [rate limiting](#a11).
6. **Timeouts** on execution, and limits on aliases and batch size (aliases let one query ask for the same expensive field 1,000 times).
7. **Turn off introspection** for non-public APIs, and do per-field authorization in resolvers or the data layer.

### What is gRPC, and why is it popular between microservices? *
level: medium
gRPC is a remote procedure call framework: you define services and messages in a `.proto` file, and codegen writes typed clients and servers in many languages. Calls travel over **HTTP/2** with **Protocol Buffers** as the binary format.

Why services like it:

- **Performance**: compact binary messages, fast parsing, many calls multiplexed on one connection.
- **Contracts**: both sides generated from one schema; breaking changes are caught at build time.
- **Streaming**: unary, server streaming, client streaming and bidirectional.
- **Deadlines and cancellation** propagate across service hops.
- **Polyglot**: a Go service and a Python service share the same `.proto`.

Weak spots to mention: no direct browser support (needs gRPC-Web or Connect through a proxy), binary is hard to debug by eye, layer 4 load balancers pin all calls to one server, and HTTP caching does not apply.

### What are the four kinds of gRPC calls? Give a use for each.
level: easy
| Kind | Shape | Use |
| --- | --- | --- |
| Unary | one request, one response | `GetUser(id)`, most calls |
| Server streaming | one request, a stream back | subscribe to an order's status, download a large result in chunks |
| Client streaming | a stream up, one response | upload many metrics or a file, get one summary |
| Bidirectional streaming | both stream at once, independently | chat, live collaboration, a voice stream with live transcripts |

All four run on one HTTP/2 stream each, and every one ends with a status code in the trailers. Streams can carry a deadline too, and either side can cancel.

### How would you build the real-time part of a chat app? Compare polling, long polling, SSE and WebSockets.
level: hard
| Method | How | Good | Bad |
| --- | --- | --- | --- |
| Polling | Ask every few seconds | Trivial, works everywhere | Slow to notice, many empty requests |
| Long polling | Request waits open until there is news | Near real time over plain HTTP | A new request per message, awkward to scale |
| SSE | One long response the server writes events into | Simple, auto-reconnect, plain HTTP | Server to client only |
| WebSocket | Upgraded two-way connection | Both sides send any time, low overhead | You design the protocol, auth and reconnects |

For chat, **WebSockets**: messages flow both ways constantly. The design points an interviewer wants:

- **Auth**: on the handshake via the session cookie with an `Origin` check, or a short-lived ticket; re-check when tokens expire.
- **Message protocol**: typed JSON messages with ids, acknowledgements and a sequence number per room so clients can ask for what they missed after reconnecting.
- **Scale out**: each socket is pinned to one server; a pub/sub layer (Redis, NATS, Kafka) fans messages out to the servers holding the room's members.
- **Persistence**: write the message to the database first, then publish, so a reconnecting client can catch up.
- **Back pressure and limits**: cap message size and rate per connection; heartbeat pings to find dead connections.

### How do you evolve a GraphQL schema or a protobuf contract without breaking clients?
level: medium
Both follow the same idea: **add, never change in place**, and remove only when nobody uses it.

GraphQL:

- Add new fields and types freely; old queries keep working because clients only get what they ask for.
- Mark old fields `@deprecated(reason: "...")`, track which clients still request them (field-level usage metrics), and remove them later.
- Never change a field's type or make a nullable argument required.

Protobuf / gRPC:

- Field **numbers** are the contract. Never change or reuse them; add fields with new numbers; mark deleted ones `reserved`.
- Unknown fields are ignored by old readers, so adding is safe both ways.
- For a truly breaking change, add a new package version (`shop.v2`) and run both side by side. Tools like `buf breaking` check this in CI.

### When would you pick tRPC, and when would you avoid it?
level: easy
**tRPC** lets a TypeScript client call TypeScript server functions with the input and output types shared directly through imports: no schema language and no code generation step. Change a server function's return type and the client code shows a type error at once.

Pick it when the frontend and backend are both TypeScript, live in one repository (a monorepo), and are owned by one team, such as a Next.js app with its own backend.

Avoid it for public APIs, for clients in other languages (mobile apps in Swift or Kotlin), or when many teams need a documented, language-neutral contract: there REST with OpenAPI, GraphQL or gRPC fit better.
