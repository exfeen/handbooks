id: hld-easy
part: Part IV · HLD interview questions
num: H1
title: H1 · HLD: easy
heading: HLD interview questions: easy
level: Easy

The ideas every design is built from, and the small systems asked in a first round. Answer each one aloud before you open it. Start with the ones marked **must know**.

## The interview itself

### What is the difference between HLD and LLD? *
**High-level design** decides which parts exist and how they talk: clients, services, databases, caches, queues, and how data flows between them. **Low-level design** decides how one part works inside: classes, methods, states, data structures and locks.

| | HLD | LLD |
| Question | Which boxes, and why? | What is inside this box? |
| Output | Diagram, APIs, data stores, numbers | Classes, interfaces, working code |
| Judged on | Trade-offs at scale | Clean code that is easy to change |
| Example | Design a ticket booking site | Design the seat locking class |

### How do you use 45 minutes in a system design round? *
1. **Clarify (5 min).** Who uses it, which three features matter, what is out of scope.
2. **Numbers (5 min).** Users, requests per second, storage, and read to write ratio.
3. **API and data (5 min).** The main calls, then the main tables and their keys.
4. **High-level design (10 min).** One simple diagram that works end to end.
5. **Deep dive (15 min).** One or two hard parts: the hot path, the race, the fan-out.
6. **Failures and wrap-up (5 min).** What breaks first, how you notice, what you would do next.

The common mistake is spending twenty minutes on a perfect diagram and never reaching the deep dive, which is where most of the marks are.

### What questions should you ask before drawing anything?
Ask only what can change the design:

- **Scale:** how many daily users, and how spiky is traffic?
- **Shape:** mostly reads or mostly writes?
- **Freshness:** may a user see data that is a few seconds old?
- **Loss:** which data must never be lost, and which can be?
- **Latency:** how fast must the main action feel?
- **Reach:** one country or the whole world?

A good test: if both answers lead to the same diagram, do not ask the question.

### What are functional and non-functional requirements?
**Functional** requirements are what the system does: "a user can shorten a link". **Non-functional** requirements are how well it does it: "a redirect takes under 100 ms, 99.99% of the time".

Functional ones give you the API. Non-functional ones give you the architecture. Two systems with the same features, one for a hundred users and one for a hundred million, share almost no boxes.

### How do you say "it depends" without sounding unsure?
Name the thing it depends on, then pick a side. "If users can accept data that is five seconds old I would use a read replica, which is cheap. If not, I read from the primary. For a profile page five seconds is fine, so I choose replicas."

That is **condition, options, choice, reason**. It shows you know both sides and can still decide.

## Scaling basics

### What is the difference between vertical and horizontal scaling? *
**Vertical** scaling means a bigger machine. **Horizontal** scaling means more machines.

| | Vertical | Horizontal |
| Change to code | None | Must be stateless or split the data |
| Limit | The biggest machine you can buy | Practically none |
| If one machine fails | Everything stops | The rest carry on |
| Good for | Databases, early days | Web and API servers |

Start vertical for the database because it is simple. Go horizontal for application servers from the beginning because it also gives you safety when one fails.

### What does stateless mean, and why does it matter so much? *
A server is **stateless** when it keeps nothing about a user between requests. Sessions, carts and uploads live in a shared store such as Redis, a database or object storage.

It matters because then **any server can answer any request**. You can add servers, remove them, deploy them one by one or lose one, and no user notices. If a session lives in one server's memory, losing that server logs people out.

### What does a load balancer do? *
It is the single address clients talk to. It spreads requests over many servers, stops sending to servers that fail their **health check**, and often ends TLS so the servers behind it do not have to.

```draw
                         ┌──▶ server 1
 client ──▶ **load balancer** ──▶ server 2
                         └──▶ server 3   ✗ failed its check, gets no traffic
```

A load balancer can fail too, so run at least two and let DNS or a floating IP switch between them.

### Which load balancing algorithms should you know?
- **Round robin:** each server in turn. Fine when requests cost about the same.
- **Weighted round robin:** bigger servers get a bigger share.
- **Least connections:** send to the least busy server. Better when some requests are slow.
- **Hash of IP or key:** the same client reaches the same server. Useful for caches.
- **Two random choices:** pick two servers at random and use the less busy one. Nearly as good as least connections, with almost no shared state.

Say **least connections** for mixed workloads and explain why: one slow request should not collect more work behind it.

### What is the difference between an L4 and an L7 load balancer? *
**L4** works on IP addresses and ports. It forwards packets without reading them, so it is very fast and works for any protocol. **L7** reads the HTTP request, so it can route `/api` and `/images` to different places, retry, add headers and check login.

Large systems often use both: L4 at the edge to absorb huge traffic, then L7 behind it for smart routing.

### What are sticky sessions, and why avoid them?
**Sticky sessions** send a user to the same server every time, usually with a cookie. People use them when the session lives in server memory.

They hurt in three ways: load becomes uneven, a dead server loses its users' sessions, and deploys become hard because you must wait for users to leave. The fix is to move the session to a shared store and go **stateless**. WebSockets are the exception: the connection itself is stuck to one server, which is fine as long as losing it only means reconnecting.

### What is a single point of failure, and how do you find one?
It is any part whose failure stops the whole system. To find them, point at every box in your diagram and ask "**what happens if this dies now?**"

Usual suspects: one database primary with no standby, one load balancer, one cache that everything depends on, one region, one DNS provider, one person who knows the password. The usual fix is a second copy plus an **automatic switch** that you have actually tested.

### What is the difference between a reverse proxy, a load balancer and an API gateway?
- A **reverse proxy** stands in front of servers and forwards requests. It can cache, compress and end TLS, even for one server.
- A **load balancer** is a reverse proxy whose job is spreading work over many servers.
- An **API gateway** is a reverse proxy for APIs. It adds login checks, rate limits, request logging and routing to the right service.

In practice one product often does all three. Name the **job** you need, not the product.

### What is the difference between a forward proxy and a reverse proxy?
A **forward proxy** stands in front of **clients**. The server sees the proxy and not the user. Offices use one to filter or log what staff visit. A **reverse proxy** stands in front of **servers**. The client sees the proxy and not the real server. Websites use one for safety, caching and spreading load.

Easy way to remember it: a forward proxy hides the client, a reverse proxy hides the server.

### How does autoscaling work, and what can go wrong?
You watch a number such as CPU or requests per server, and add or remove servers when it crosses a line.

- **Too slow:** new servers take minutes to start, but a spike takes seconds. Keep spare room, and scale ahead of known events.
- **Wrong number:** a service waiting on a slow database has low CPU while users suffer. Scale on queue length or latency instead.
- **Moves the problem:** more app servers open more database connections and can knock the database over.
- **Flapping:** add, remove, add. Use a wait time, and scale down slower than up.

## Numbers you must be able to do

### What is the difference between latency and throughput? *
**Latency** is how long one request takes. **Throughput** is how many requests finish per second.

A bus has more throughput than a car but not better latency. Batching is the classic trade: writing 100 rows in one go gives far more throughput, but the first row waits for the other 99. Links between the two: **requests in progress = throughput × latency**. At 1,000 requests per second and 200 ms each, 200 requests are in progress at any moment.

### Why talk about p99 and not the average? *
**p99** is the time that 99 of 100 requests beat. The average hides pain: if 99 requests take 10 ms and one takes 2 seconds, the average is about 30 ms and looks healthy.

It gets worse with many calls. If a page makes 20 backend calls and each has a 1% chance to be slow, then 1 − 0.99²⁰ = **18% of pages are slow**. Your busiest users make the most calls, so they feel it most.

### How much downtime does each "nine" allow? *
| Availability | Down per year | Down per month |
| 99% | 3.65 days | 7.3 hours |
| 99.9% | 8.8 hours | 44 minutes |
| 99.99% | 53 minutes | 4.4 minutes |
| 99.999% | 5.3 minutes | 26 seconds |

Every extra nine costs roughly ten times more effort. At 99.99% a human cannot react in time, so recovery has to be **automatic**.

### How does availability combine when parts are chained or doubled?
**Chained** parts multiply, so it gets worse. Three services at 99.9% each: 0.999³ = 99.7%.

**Doubled** parts multiply their failure, so it gets better. Two copies at 99% each: 1 − 0.01² = 99.99%.

That is the case for both removing calls from the hot path and running two of everything. The second sum assumes the copies fail **independently**. Two servers on one power supply do not.

### Which latency numbers should you remember? *
| Step | Rough time |
| Read from memory | 100 ns |
| Read from an SSD | 100 µs |
| Round trip inside one data centre | 0.5 ms |
| Redis get, including the network | 0.5 to 1 ms |
| Indexed database query | 1 to 10 ms |
| Round trip between continents | 100 to 150 ms |

Two lessons: **memory is about a thousand times faster than an SSD**, and nothing you do in code beats moving the data closer to the user.

### Estimate the requests per second for an app with 10 million daily users. *
Suppose each user makes 20 requests a day.

- Per day: 10 million × 20 = 200 million requests.
- A day has 86,400 seconds. Round it to **100,000** to make the sum easy.
- Average: 200 million ÷ 100,000 = **2,000 per second**.
- Peak: 3 to 5 times the average, so plan for about **10,000 per second**.

One application server handles roughly a thousand simple requests per second, so about ten at peak, plus spare. Handy shortcut: **1 million requests a day is about 12 per second**.

### Estimate the storage for a photo app where 1 million photos are uploaded each day.
- Average photo 2 MB, plus about 0.5 MB for smaller sizes: **2.5 MB**.
- Per day: 1 million × 2.5 MB = **2.5 TB**.
- Per year: about **900 TB**. Over five years: 4.5 PB.
- With three copies: about 13.5 PB, though object storage includes that in its price.

Metadata is tiny next to it: 1 KB per photo is 1 GB a day. So the photos go to **object storage** and the metadata goes to a **database**. The sum told you the design.

### Estimate the bandwidth for a video site with 1 million people watching at once.
Average stream: 5 Mbit per second. One million of them: **5 Tbit per second**.

A good server pushes 10 to 40 Gbit per second, so this would need hundreds of servers doing nothing else. The answer is a **CDN**: with 95% of traffic served from the edge, your own servers send 250 Gbit per second. This one sum explains why every video design starts with a CDN.

### How many servers do you need for 50,000 requests per second?
Work from time, not from a guess. If one request uses 10 ms of CPU, one core does 100 per second and a 16-core server does 1,600.

- 50,000 ÷ 1,600 = about 32 servers at 100% CPU.
- Aim for 60% so there is room for spikes: about **53**.
- If one of three zones fails, the other two must carry it all. Multiply by 1.5: about **80**.

Say the steps aloud. The interviewer checks the method and the **spare room**, not the final figure.

## Caching basics

### What is a cache, and where can you put one? *
A cache keeps a copy of data somewhere faster than where it came from. From the user inwards:

- **Browser:** fastest, but you cannot take it back once sent.
- **CDN:** near the user, good for images, scripts and public pages.
- **Server memory:** no network, but every server has its own copy.
- **Redis or Memcached:** shared by all servers.
- **Database buffer:** the database already caches hot pages in memory.

It works because use is uneven: a small part of the data gets most of the reads.

### How does the cache-aside pattern work? *
```draw
 1 app asks the cache ──▶ **hit**:  return it
                      └─▶ **miss**: 2 read the database
                                3 put it in the cache with a TTL
                                4 return it
 on a write: update the database, then **delete** the cache key
```

Only data people ask for is cached, and if the cache dies the app still works, just slower. **Delete** the key on a write rather than updating it: two writers racing can leave an old value behind if both update.

### What is the difference between write-through, write-back and write-around?
| | What happens on a write | Good | Bad |
| Write-through | Cache and database together | Cache is always fresh | Slower writes, caches data nobody reads |
| Write-back | Cache now, database later | Very fast writes | Data is lost if the cache dies first |
| Write-around | Database only | Cache holds only what is read | First read after a write is slow |

Use **write-back** only for things you can afford to lose, such as view counts.

### What is a TTL, and how do you choose one?
**TTL** (time to live) is how long a cached item stays before it is thrown away. Choose it by asking how long a wrong answer is acceptable.

- A country list: a day.
- A product page: a minute.
- A stock count on the checkout page: do not cache it.

Add a little **randomness**, such as 60 seconds plus or minus 10. Otherwise thousands of keys stored together expire together and all hit the database at once.

### What is the difference between LRU, LFU and FIFO eviction? *
When the cache is full something must go.

- **LRU** removes what was used longest ago. A good default.
- **LFU** removes what was used least often. Better when some items are always popular.
- **FIFO** removes the oldest. Simple, but it ignores use.

LRU has one weak spot: a scan over a million cold rows pushes every popular item out. LFU survives that, but holds on to yesterday's news. Redis offers both.

### What does a CDN do? *
A **content delivery network** is a set of servers around the world that keep copies of your files. A user in Delhi gets the image from Delhi and not from Virginia.

It gives you three things: **less latency**, **less load** on your servers, and protection because the edge absorbs floods. Put a hash in file names, such as `app.3f9a.js`, so files can be cached forever and a new version simply has a new name.

### What is the difference between Redis and Memcached?
**Memcached** is a simple key to text store that uses many threads. **Redis** adds lists, sets, sorted sets, counters, expiry events, scripts, replication and saving to disk.

Pick **Redis** by default, since a sorted set gives you a leaderboard and an atomic counter gives you a rate limiter. Pick Memcached for a plain cache of small values on big multi-core machines.

### What should you never cache?
- **Anything where an old value costs money:** account balance at the moment of payment, last seat left.
- **Another user's private page** in a shared cache. One missing `private` header on a CDN shows one person's account to another.
- **Data that is rarely read twice.** It fills memory and never helps.
- **Errors, for long.** A short time is fine, an hour turns a blip into an outage.

### A cache has a 90% hit ratio. What happens if it rises to 99%?
Misses fall from 10 in 100 to 1 in 100, so the **database gets ten times less load**. It feels like a small change and it is not.

The other direction is the danger. If a cache at 99% drops to 98%, database load **doubles**. Watch the miss rate, not the hit rate.

## Databases basics

### When do you choose SQL and when NoSQL? *
Choose **SQL** (Postgres, MySQL) when data has relations, when several rows must change together, or when you do not yet know every question you will ask. It is the right default.

Choose **NoSQL** when you know the access pattern and SQL is in the way:

- Simple lookups by key at huge scale: key-value (DynamoDB, Redis).
- Records with very different shapes: document (MongoDB).
- Very heavy writes ordered by time: wide-column (Cassandra).
- Friends of friends: graph (Neo4j).

"NoSQL scales and SQL does not" is a weak answer. One Postgres server handles thousands of writes per second, which is more than most products need.

### What is an index, and why not index everything? *
An index is a sorted copy of a column with a pointer to each row. Finding one row in 100 million takes about **4 steps** through a B-tree instead of reading every row.

The costs: every insert and update must also change **each index**, they take disk and memory, and the planner has more to choose from. Index the columns you filter, join and sort by. Drop the ones nobody uses.

### In a two-column index, why does the order matter?
An index on `(city, age)` is sorted by city, then by age inside each city, like a phone book sorted by surname then first name.

- `WHERE city = 'Pune'`: uses it.
- `WHERE city = 'Pune' AND age > 30`: uses it fully.
- `WHERE age > 30`: cannot use it well, the ages are scattered.

Rule: columns tested with `=` first, then the one column with a range or sort.

### What does ACID mean? *
- **Atomic:** all the steps happen or none do. Money leaves one account and reaches the other, or nothing changes.
- **Consistent:** rules such as unique and foreign keys hold before and after.
- **Isolated:** transactions running together do not see each other's half-done work.
- **Durable:** once it says done, a power cut does not lose it.

The C here is not the C in CAP. This one is about your rules. That one is about every node showing the same value.

### What is the difference between replication and sharding? *
**Replication** keeps the **same** data on several machines. It helps with reads and with surviving a failure. **Sharding** puts **different** data on each machine. It helps with writes and with size.

```draw
 **replication**   A B C ──▶ A B C ──▶ A B C      every node has everything
 **sharding**      A         B         C          each node has a part
 **both**          A A'      B B'      C C'       what real systems run
```

Add replicas first. Shard only when one machine cannot hold the data or take the writes, because it makes joins and transactions hard.

### What is a read replica, and what is the catch?
It is a copy of the database that follows the main one and answers reads. Adding one is the quickest way to take read load off.

The catch is **lag**. A user updates their name, the page reloads from a replica that is 200 ms behind, and the old name shows. Fix it by reading from the primary for a few seconds after that user writes. Replicas also do nothing for **writes**: every replica must apply all of them too.

### Explain the CAP theorem in plain words. *
When the network between your nodes breaks, you must choose:

- **Consistency:** refuse to answer rather than give a wrong answer.
- **Availability:** answer anyway, though it may be old.

You do not get to skip the choice, because networks do break. And it applies **only while it is broken**. A bank transfer picks consistency. A like counter picks availability. Many systems choose per feature, not once for everything.

### What is the difference between strong and eventual consistency? *
**Strong:** after a write finishes, every read anywhere sees it. **Eventual:** reads may be old for a while, but if writes stop, all copies become the same.

Strong costs latency because nodes must agree before answering. Use it for balances, seats and unique names. Eventual is fine for feeds, likes, view counts and search results. Ask "**what goes wrong if this is five seconds old?**" If the answer is "nothing", choose eventual.

### What are normalisation and denormalisation?
**Normalised:** each fact is stored once. The author's name is in `users` and posts point to it. Changes are easy and safe, reads need joins.

**Denormalised:** the name is copied into every post. Reads are one lookup, but a name change must update many rows.

Start normalised. Copy data only for a read you have **measured** as slow, and decide which copy is the truth.

### What is connection pooling, and why does it matter?
Opening a database connection takes several round trips and each one uses memory on the server, about 5 to 10 MB in Postgres. A **pool** keeps a few open and lends them out.

Size it small. Twenty connections per app server times fifty servers is a thousand, far more than a database can use well. A good start is about **twice the database's CPU cores** in total. If servers come and go a lot, put a pooler such as PgBouncer in between.

### When do you use object storage instead of a database?
For **files**: images, videos, backups, exports. Object storage (S3 and friends) is cheap, practically endless, and serves files straight to users or a CDN.

Keep the **metadata** in the database: owner, size, type and the object's key. Files in database rows make backups huge, fill the memory cache with bytes nobody filters on, and tie up connections during slow downloads.

## Talking between parts

### What happens when you type a URL and press Enter? *
1. The browser checks its cache, then asks **DNS** for the address.
2. It opens a **TCP** connection, then does the **TLS** handshake.
3. It sends the HTTP request. This often reaches a **CDN** first.
4. On a miss, the load balancer picks a server, which reads the cache or database and builds the answer.
5. The browser reads the HTML, fetches CSS, scripts and images, and draws the page.

For a design round, say where time goes: far-away users spend most of it on **round trips** before your code even runs, which is why the edge matters.

### How does DNS work, and how is it used for scaling?
DNS turns a name into an address. Your device asks a resolver, which asks the root, then `.com`, then the site's own name server, and **caches** the answer for its TTL.

For scaling, the name server can give different answers: the nearest region, only healthy regions, or a share of traffic each. The weak spot is caching: when you change an address some users keep the old one for minutes, so DNS is too slow to be your only failover.

### What is the difference between TCP and UDP? *
**TCP** sets up a connection, delivers everything in order, and resends what is lost. **UDP** just sends packets.

Use TCP for web pages, APIs and files. Use UDP when **late is worse than lost**: live voice, video calls, games. A missing frame in a call should be skipped, not waited for. HTTP/3 runs on UDP and rebuilds reliability itself, so one lost packet does not block everything else.

### What changed between HTTP/1.1, HTTP/2 and HTTP/3?
- **HTTP/1.1:** one request at a time per connection, so browsers open six.
- **HTTP/2:** many requests share one connection, with smaller headers. One lost packet still blocks all of them, because TCP keeps order.
- **HTTP/3:** runs on QUIC over UDP. A lost packet only blocks its own request, and the connection starts in fewer round trips. It shines on mobile networks.

### What makes an API RESTful?
Things are **nouns** with addresses, and HTTP methods are the verbs: `GET /orders/42`, `POST /orders`, `DELETE /orders/42`. Each request carries all it needs, so the server keeps no session. Status codes mean what they say.

Useful extras to mention: versioning (`/v1`), **cursor pagination** for long lists, and an idempotency key for `POST` so a retry does not create two orders.

### Which HTTP methods are idempotent, and why does it matter? *
**Idempotent** means doing it twice has the same effect as once. `GET`, `PUT` and `DELETE` are. `POST` is not. `PATCH` depends on what it does: "set to 5" is, "add 5" is not.

It matters because networks fail after the work is done but before the answer arrives. The client cannot tell, so it retries. If the call is idempotent that is safe. If it is a payment, the user pays twice. Give `POST` an **idempotency key** to make it safe.

### REST, gRPC or GraphQL: how do you choose? *
| | Best for | Watch out for |
| REST | Public APIs, simple and cacheable | Too many calls, or too much data per call |
| gRPC | Service to service inside your system | Browsers need a proxy, harder to read by eye |
| GraphQL | Many screens with different needs | Caching is hard, one query can be very costly |

A safe answer: **REST outside, gRPC inside**, GraphQL when mobile and web teams keep asking for different shapes.

### Compare polling, long polling, SSE and WebSockets. *
- **Polling:** ask every few seconds. Simple, wasteful, always a little late.
- **Long polling:** the server holds the request until something happens. Works everywhere.
- **SSE:** one open HTTP response, server to client only. Reconnects by itself. Good for feeds, scores and progress bars.
- **WebSocket:** open both ways. Needed for chat, games and shared editing.

Choose the **least powerful one that works**. WebSockets mean connections to keep alive, balance and restore, so do not use them for a page that changes once a minute.

### What is the difference between synchronous and asynchronous communication? *
**Synchronous:** the caller waits for the answer. **Asynchronous:** the caller leaves a message and moves on.

Make it asynchronous when the user does not need the result right now: emails, thumbnails, search indexing, analytics. The gains are fast responses, smoothing of spikes, and no failure when the other side is down for a minute. The price is that "done" becomes "**accepted**", so you need a status the user can check.

### What is a message queue, and why use one? *
A queue holds messages until a worker is ready.

```draw
 order service ──▶ **[ queue ]** ──▶ email worker
 answers now       waits         works at its own speed
```

- **Smooths spikes:** 10,000 orders in a minute become steady work.
- **Separates services:** the email service may be down and no order is lost.
- **Retries:** a failed message comes back.

New problems it brings: messages can arrive **twice** or out of order, and a growing queue means users wait longer without any error showing.

### What is the difference between a queue and publish-subscribe?
In a **queue**, each message goes to **one** worker. Ten workers share the work. In **pub-sub**, each message goes to **every** subscriber. "Order placed" reaches email, analytics and stock.

Kafka does both: each **consumer group** gets every message, and inside a group each message goes to one member.

### What is a webhook, and how is it different from an API?
With an API you call them. With a **webhook** they call you when something happens, such as "payment succeeded".

When you receive one: check the **signature** so nobody can fake it, answer 200 at once and do the work later, and expect the same event **twice** or in the wrong order. Save event ids and skip ones you have seen.

## Building blocks of a service

### Monolith or microservices: which first? *
Start with a **monolith** with clear modules inside. One deploy, one database, simple debugging, real transactions.

Split when you feel a specific pain: teams block each other's releases, one part needs very different scaling, or one part's crashes take down the rest. Splitting turns function calls into network calls, which are slower and can fail halfway. The worst result is a **distributed monolith**: many services that must all be released together.

### What is service discovery?
Servers come and go, so addresses cannot be written in config. **Service discovery** is the live phone book: each instance registers when it starts and is removed when its health check fails.

In **client-side** discovery the caller asks the registry and picks one. In **server-side** discovery the caller uses one fixed name and a load balancer picks. Kubernetes does the second with its internal DNS.

### What is a health check, and what is a common mistake?
It is a small endpoint the balancer calls every few seconds to decide if a server gets traffic.

- **Liveness:** is the process stuck? If yes, restart it.
- **Readiness:** can it take traffic now? If no, stop sending, but do not restart.

The common mistake is checking the **database** in the liveness check. The database slows down, every server fails its check, all of them restart at once, and a small problem becomes a full outage.

### What is the difference between authentication and authorisation? *
**Authentication** is who you are: password, code, passkey. **Authorisation** is what you may do: may this user open this invoice?

They fail differently: 401 means "I do not know you", 403 means "I know you and the answer is no". The most common real bug is checking only the first. `GET /invoices/124` must check that invoice 124 **belongs to you**, not just that you are logged in.

### Sessions or JWTs: how do you choose? *
**Session:** the server stores it, the cookie holds only a random id. Logging someone out is deleting one row. Each request needs a lookup, about a millisecond in Redis.

**JWT:** the signed token holds the user's details, so any service can check it without a lookup. But you **cannot take it back** before it expires.

A good mix: a short JWT of 5 to 15 minutes, plus a long refresh token stored on the server that you can cancel.

### How should passwords be stored?
Never as text and never encrypted, since encryption can be reversed. Store a **slow hash** with a random **salt** per user: Argon2id or bcrypt.

- **Salt** means two people with the same password have different hashes, so ready-made tables are useless.
- **Slow**, about 100 to 300 ms, means an attacker with the database can try thousands per second and not billions. SHA-256 alone is far too fast.

Also limit login attempts, and offer a second factor.

### What is OAuth, in plain words?
It lets an app use your account somewhere else **without your password**. "Sign in with Google" sends you to Google, you agree there, and the app gets a **token** with limited rights that you can cancel later.

The app first gets a short code through the browser, then swaps it for the token from its server, so the token never appears in a URL. OAuth is about **permission**. The login part on top of it is called OpenID Connect.

### What are logs, metrics and traces for? *
- **Metrics** tell you **that** something is wrong: errors rose to 5%. Cheap, good for alerts.
- **Traces** tell you **where**: of 900 ms, 700 were in the payment call.
- **Logs** tell you **why**: "card declined: wrong currency".

Put the same **request id** in all three, so you can walk from an alert to the exact line. Alert on what users feel, such as errors and slow pages, not on CPU.

### What is encryption in transit and at rest?
**In transit:** data moving over a network is protected by TLS, also between your own services. **At rest:** data on disks and backups is encrypted, so a stolen disk is useless.

At-rest encryption does not stop someone who breaks into the app, because the app can read the data. For very sensitive fields encrypt them in the app with a key kept in a **key management service**, so that a database leak alone gives nothing.

## First designs

### Design a URL shortener. *
**Scope:** create a short link, redirect, optional expiry. Say 100 million new links a month and 100 reads per write.

**Numbers:** 100 million ÷ 2.6 million seconds = about **40 writes per second** and 4,000 reads. Five years at 500 bytes each is about 3 TB.

**API:** `POST /links` returns the code. `GET /{code}` answers 302 with the long address.

**The code:** seven characters from 62 letters and digits gives 62⁷ = 3.5 trillion. Two good ways to make them:

- Take a number from a counter and write it in base 62. No clashes. Give each server a **range** of 1,000 so the counter is rarely asked.
- Make a random code and let a unique key reject the rare clash. Harder to guess.

```draw
 client ──▶ CDN ──▶ load balancer ──▶ app ──▶ **Redis** ──▶ database
                                       └────▶ queue ──▶ click counts
```

**Deep dive:** reads are everything. A few links get most clicks, so a cache holds most of the load. Use **302** if you want to count clicks, since browsers remember a 301 and never come back.

**Follow-ups:** block dangerous links, delete expired ones lazily when read. The full design is in [S13 · URL shortener](#s13).

### Design Pastebin.
Like the shortener, but the content is yours and may be large.

- **Store the text in object storage** and the metadata in a database: code, owner, size, expiry, visibility.
- **Write:** check the size limit (say 1 MB), upload the text, then save the row. If the row fails, a cleanup job removes the orphan file.
- **Read:** cache popular pastes on a CDN. Private ones skip the shared cache.
- **Expiry:** check the time when reading, and let a storage rule delete old files in the background.

Why not text in the database? It works for small pastes. At 1 million a day of 10 KB each you add 10 GB a day, which makes backups and caches painful.

### Design a rate limiter for one API. *
**Rule:** each user may make 100 requests a minute.

The simplest correct version is a counter in Redis: key `user:42:10:31`, add one, expire after a minute, refuse with **429** when it passes 100. Because adding is atomic, two servers cannot both take the last slot.

Its flaw: 100 requests at 10:31:59 and 100 more at 10:32:00 make **200 in one second**. Fix it with a **token bucket**: 100 tokens, refilled at 100 per minute, each request takes one. Run the check as one Redis script.

Send `Retry-After` so good clients know when to come back. Decide what happens if Redis is down: let requests through for a normal API, refuse for login. More in [chapter 09](#ch9).

### Design a service that generates unique IDs. *
**Needs:** no two the same, made on many servers, ideally sortable by time.

| Way | Good | Bad |
| Database auto number | Simple, sorted | One machine, reveals how many you have |
| UUID v4 | No coordination at all | 128 bits, random order slows index inserts |
| UUID v7 | No coordination, sorted by time | 128 bits |
| Snowflake | 64 bits, sorted, 4 million per second per machine | Needs machine ids and good clocks |

**Snowflake** packs 41 bits of milliseconds, 10 bits of machine and 12 bits of counter. If the clock jumps back, wait or refuse. Pick **UUID v7** if 128 bits is fine, since there is nothing to run.

### Design a page view counter for a website. *
**Naive:** `UPDATE pages SET views = views + 1`. One popular page means thousands of writers queueing for the **same row**.

**Better:** send each view to Redis with `INCR page:42`, and every ten seconds a job adds the totals to the database. A thousand writes per second become one.

If Redis dies you lose ten seconds of views. For views that is fine, and saying so is the point. For paid ad clicks it is not, so you write each event to a log first and count from there. For **unique** visitors use a HyperLogLog: about 12 KB per page for an error under 1%.

### Design a leaderboard for a game. *
**Needs:** update a score, show the top 10, show my rank, for 10 million players.

In SQL, "my rank" means counting everyone above me, which is slow. A Redis **sorted set** keeps players in order:

- `ZADD board 5200 player:7` sets a score.
- `ZREVRANGE board 0 9` gives the top ten.
- `ZREVRANK board player:7` gives my rank.

All take about log n steps. Ten million entries need about 1 GB, so one machine is enough. Keep every score in a **database** too, so the board can be rebuilt. Use one key per week for weekly boards.

### Design an image upload service. *
```draw
 1 client ──▶ API: "I want to upload"     ◀── **signed link**, valid 5 minutes
 2 client ──▶ object storage directly     (big bytes never touch your servers)
 3 storage event ──▶ queue ──▶ worker: check type, make 3 sizes
 4 worker ──▶ database: status = ready    ──▶ CDN serves it
```

- **Signed links** keep your servers free of slow uploads.
- The worker checks the real file type and strips **location data** from photos.
- The user sees "processing" until it is ready, so keep a status.
- Name the files by their **hash**, and they can be cached forever.

### Design a service that sends emails such as receipts and password resets.
**API:** other services call `send(template, user, data, key)`. It saves the request, puts it on a queue and answers at once.

- **Two queues:** password resets must not wait behind a million newsletters.
- **Idempotency key** per message, so a retry does not send two receipts.
- **Provider down?** Retry with growing waits, then switch to a second provider.
- **Bounces:** providers tell you by webhook. Stop sending to bad addresses or your good mail lands in spam.
- **Preferences:** people can switch off marketing, not receipts.

The larger version with push and SMS is in [S11 · Notifications](#s11).

### Design an online poll where each person votes once.
**Data:** `votes(poll_id, user_id, option)` with a **unique key on (poll_id, user_id)**. The database refuses a second vote even if two requests arrive together. Checking first and then inserting does not.

**Counts:** counting rows on each view is slow for a big poll. Keep a counter per option in Redis, fed from the saved votes, and refresh the screen every second or two.

**Without login** there is no perfect answer. A cookie plus IP limits stops casual cheating only. Say that plainly.

### Design login for a website.
- **Sign up:** save the email and a slow hash of the password, send a link to confirm the address.
- **Log in:** compare hashes, make a random session id, store it in Redis with the user and expiry, send it in an `HttpOnly`, `Secure` cookie.
- **Each request:** look up the session, about 1 ms.
- **Guard it:** limit attempts by account **and** by IP. Answer "email or password is wrong", never which one.
- **Reset:** a single-use link valid for 15 minutes. Store only the hash of its token, and end all other sessions after a change.

### Design a comments section for a blog.
**Table:** `comments(id, post_id, parent_id, user_id, text, created_at)` with an index on `(post_id, created_at)`.

- **Load:** first 20 top comments, then replies on demand. Use a **cursor** ("after this id"), not page numbers.
- **Nesting:** limit it to two or three levels, which keeps both the query and the screen simple.
- **Deleting:** mark as deleted and show "removed", or replies lose their parent.
- **Busy posts:** cache the first page for a few seconds.
- **Spam:** limit how often people post, and check new accounts in the background.

### Design a weather API that depends on a paid provider.
The provider charges per call and takes 800 ms. Weather changes slowly, so **caching is the whole design**.

- Key by city, or by a grid square of about 10 km, not by exact location. Otherwise nothing is shared.
- Keep for 10 minutes. With 50,000 places that is at most 5,000 calls a minute, whatever your traffic.
- **Serve old, refresh behind:** when an item is out of date, return it at once and fetch a new one in the background.
- If the provider is down, keep serving the last answer with its time shown. Old weather beats an error page.

### Design a simple key-value cache service.
**API:** `get(key)`, `set(key, value, ttl)`, `delete(key)`.

**One machine:** a hash map for lookups plus a linked list for order gives LRU in constant time. Expired items are removed when touched, plus a background sweep.

**Many machines:** the client picks a node by **consistent hashing**, so adding a node moves only a small share of keys. Give each node a copy if losing it would hurt the database.

Know what it is: a cache **may lose data**. If someone asks you to make it safe across restarts, you are designing a database. The bigger version is in the [hard chapter](#hld-hard).

### Design a to-do app that also works offline.
- The phone keeps a **local database**. Every change is saved there first, so it always feels fast.
- Each change also goes into an **outbox**. When the network is back, they are sent in order with an id made on the phone, so a retry does no harm.
- The server returns everything changed since the last sync number.
- **Conflict:** two devices edit the same task. Merge by **field**: one changed the title, the other ticked it done, keep both. For the same field the later one wins.
- Deleted tasks are kept as a marker for a while, or an offline device brings them back.
