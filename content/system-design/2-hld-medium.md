id: hld-medium
part: Part IV · HLD interview questions
num: H2
title: H2 · HLD: medium
heading: HLD interview questions: medium
level: Medium

The questions behind the diagram: what happens when two things race, when a part is slow, when the data no longer fits. Then the classic products, each with the numbers, the design and the one part that makes it hard.

## Caching, deeper

### What is a cache stampede, and how do you stop it? *
A popular key expires. At that moment 5,000 requests miss together and all run the same slow query. The database falls over because of **one** key.

- **One loader at a time:** the first miss takes a short lock and loads, the rest wait or get the old value.
- **Serve old while refreshing:** keep the value past its expiry and refresh it in the background. Users never wait.
- **Early refresh:** each reader has a small chance to refresh before expiry, growing as it gets closer.
- **Random expiry:** helps when many keys expire together, not when it is a single key.

Best default: **serve old, with one refresher**.

### What are cache penetration, breakdown and avalanche? *
| Problem | What happens | Fix |
| Penetration | Requests for things that do not exist always miss | Cache "not found" briefly, or check a Bloom filter first |
| Breakdown | One very hot key expires | One loader, or never expire it and refresh behind |
| Avalanche | Many keys expire together, or the cache dies | Random expiry, cache replicas, limit the load that reaches the database |

Penetration is often an **attack**: someone asks for random ids. A Bloom filter of 1 billion ids with 1% false hits needs only about 1.2 GB.

### How do you keep the cache and the database in step? *
You cannot make it perfect without a transaction over both, so aim for "wrong for a very short time".

1. Write the **database first**, then **delete** the key. If the order is reversed, a reader can load the old row between the two steps.
2. The delete can fail. Read the database's **change log** (CDC) and delete from there, with retries, so no write is missed.
3. Set a **TTL** on everything as a safety net.

There is still a small race: a reader misses, reads the old row, pauses, the writer updates and deletes, then the reader stores the old value. A TTL or a version number on the key limits the damage.

### One cache key gets a million reads per second. What do you do? *
One Redis node does roughly 100,000 to 200,000 operations per second, so a **single key** can overload a node however many nodes you have.

- **Local copy:** keep it in each app server's memory for one second. With 100 servers, Redis sees 100 reads a second. This alone usually solves it.
- **Copies of the key:** store `key#1` to `key#10` on different nodes and read one at random.
- **Find it early:** track the top keys, because tomorrow's hot key is a new one.

### How would you cache a list that changes often, like a feed?
Cache the **ids** and the **items** separately. The list `feed:42` holds ids only, and each post lives under `post:981`.

Then an edit changes one key and not every list it appears in. Reading takes two steps: get the ids, then fetch all posts in one call. Keep the list short, about 500 ids, since few people scroll further, and go to the database for the rest.

### Where does a cache make things worse?
- **Low reuse:** if the hit rate is 20%, most requests now pay for the cache and the database.
- **Hidden dependence:** the database can no longer carry full load, so a cache restart becomes an outage. Test it.
- **Bugs that hide:** wrong data that fixes itself after ten minutes is hard to find.
- **Covering a missing index.** Fix the query first, then decide if you still need a cache.

## Databases, deeper

### How do you choose a shard key? *
A good key has many values, spreads load evenly, and appears in **most queries**, so each one touches a single shard.

| Key | Result |
| `user_id` | Good for apps where people mostly read their own data |
| `country` | Bad. Few values, and one is huge |
| `created_at` | Bad. Every new write goes to the last shard |
| `(tenant_id, user_id)` | Good for business software with some very big customers |

Then ask which query now has to visit **every** shard, and plan for it: a second table keyed another way, or a search index.

### Compare range, hash and directory sharding.
- **Range:** users A to F here, G to M there. Range queries are easy, but load is uneven.
- **Hash:** `hash(id)` picks the shard. Even, but range queries visit all of them.
- **Directory:** a table says where each key lives. Most flexible, since you can move one big customer alone. The table must be cached and must never be down.

Large systems often hash into **thousands of small logical shards** and map those to machines. Moving a logical shard does not change the key logic.

### What problem does consistent hashing solve? *
With `hash(key) % N`, going from 4 to 5 nodes changes the place of about **80%** of the keys. A cache would be nearly empty at once.

Consistent hashing puts nodes and keys on a **ring**. A key belongs to the next node clockwise. Adding a node takes keys only from its neighbour, about **1 in N**.

```draw
        node A
      ╱        ╲
 node D         node B   key ● goes clockwise to **B**
      ╲        ╱         add a node between ● and B: only that piece moves
        node C
```

Give each machine 100 to 200 points on the ring (**virtual nodes**), so the pieces are even and a dead node's load spreads over everyone. Code for it is in the [LLD chapter](#lld-medium).

### How do you add shards without stopping the service?
1. Start **copying** a logical shard to the new machine while the old one still serves.
2. Follow the old one's change log until the copy is a second behind.
3. **Pause writes** for that shard only, let the copy catch up, change the map. This takes well under a second.
4. Compare counts and checksums, keep the old copy for some days, then delete it.

Because you move small logical shards one at a time, any mistake touches a small share of users.

### Name the isolation levels and what each one allows. *
| Level | Dirty read | Same row changes between reads | New rows appear | Write skew |
| Read committed | No | Yes | Yes | Yes |
| Repeatable read (snapshot) | No | No | Mostly no | **Yes** |
| Serializable | No | No | No | No |

**Write skew** is the one interviewers want: two doctors are on call, each checks "is someone else on call?", both see yes, and both leave. They changed **different rows**, so a snapshot does not notice. Use serializable with retries, or lock the rows you read with `SELECT … FOR UPDATE`.

### Optimistic or pessimistic locking: when each? *
**Pessimistic:** lock the row, then work. Others wait. Choose it when clashes are common or the work cannot be redone.

**Optimistic:** read a version number, and on save require that it has not changed. If it has, try again. Choose it when clashes are rare.

```sql
UPDATE seats SET status = 'held', version = version + 1
WHERE id = 42 AND version = 7;   -- 0 rows changed means someone was faster
```

Never hold a database lock while waiting for a **person** or an outside API. Store a hold with an expiry time.

### B-tree or LSM tree: what is the trade? *
**B-tree** (Postgres, MySQL) updates pages in place. Reads are quick and steady. Random writes cost more.

**LSM tree** (Cassandra, RocksDB) collects writes in memory, then writes sorted files one after another and merges them later. Writes are very fast. A read may look in several files, so each has a **Bloom filter** to skip files that cannot hold the key.

Choose LSM for heavy writing such as events and messages, B-tree for mixed work and transactions. The LSM's hidden cost is **merging**, which uses disk and can slow reads at a bad time.

### What are quorum reads and writes? *
Data sits on **N** copies. A write waits for **W** of them, a read asks **R** of them. If **R + W > N**, at least one node in your read has the newest write.

- N=3, W=2, R=2: balanced, and survives one dead node.
- N=3, W=3, R=1: fast reads, but one dead node stops writes.
- N=3, W=1, R=1: fastest, and may read old data.

It is not full strong consistency: two writes at the same moment still need a rule for which one wins.

### Compare leader-follower, multi-leader and leaderless replication.
- **One leader:** all writes go to it. Simple, no conflicts. Writes stop for some seconds when it fails.
- **Many leaders:** one per region, so writes are near the user. The same row can change in two places, so you need a **conflict rule**.
- **Leaderless:** any node takes writes, and quorums sort it out. Very available, hardest to reason about.

Start with one leader. Move to several only when people far away truly need fast **writes**.

### Synchronous or asynchronous replication?
**Synchronous:** the commit waits for a second copy. No loss if the leader dies, but each write is slower and a stuck follower can block writes. **Asynchronous:** the commit returns at once, and the last moments can be lost.

The usual middle: wait for **one of several** followers, in another zone (1 to 2 ms away), and send to other regions asynchronously. Tell the interviewer what you lose: "if the whole region dies we may lose about a second of writes".

### What is split brain, and how do you prevent it? *
The network breaks, the old leader is alive but unreachable, and a new one is chosen. Now **two leaders** accept writes and the data goes two ways.

- **Majority vote:** only the side with more than half the nodes may have a leader. That is why clusters have 3 or 5 nodes.
- **Term number:** each new leader gets a higher number, and storage refuses writes with an older one. This is called **fencing**.
- **Leases:** a leader must stop by itself when it cannot renew its right to lead.

### How do you change a huge table without downtime? *
Use **expand, then contract**, so old and new code both work at every step.

1. Add the new column, empty allowed. This is instant.
2. Deploy code that writes **both** old and new.
3. Fill old rows in small batches with pauses.
4. Compare, then switch reads to the new column.
5. Stop writing the old one. A week later, drop it.

Never rename in one step: for some minutes old and new servers run together, and one of them breaks. Build indexes with `CONCURRENTLY` in Postgres so writes are not blocked.

### Offset or cursor pagination? *
`OFFSET 100000 LIMIT 20` reads and throws away 100,000 rows, so deep pages get slow. If a row is added meanwhile, the user sees one item twice.

A **cursor** says "after this one": `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20`. With an index on both columns every page costs the same. The `id` breaks ties. You give up jumping to page 57, which feeds do not need.

### The database is at 90% CPU. What do you do? *
Go from cheap to expensive, and **measure first**.

1. List the top queries by **total time**, not by single slowest. Often one query is half the load.
2. Add a missing index, fix code that runs one query per row, stop selecting columns nobody uses.
3. Cache the hottest reads.
4. Move reports and search to a **replica** or another store.
5. Get a bigger machine. It buys months for little work.
6. Move one heavy table out, and **shard** only when writes are the limit.

Saying "shard it" first is the common mistake.

### What is change data capture, and where is it useful?
**CDC** reads the database's own log and turns every committed change into an event. Tools such as Debezium send them to Kafka.

Use it to keep a **search index**, a cache or a data warehouse in step without changing the app. It sees every change, also manual ones, in commit order. The catch: it exposes your **table shape** to others, so a renamed column breaks them. For events other teams use, prefer an outbox table with a shape you promise to keep.

### How do you store a social graph: follows and friends?
Two tables, the same fact from two sides: `following(user_id, followee_id)` and `followers(user_id, follower_id)`, each sharded by its first column. Then "who do I follow" and "who follows me" each touch one shard.

Write one side first, the other through a queue. For "friends of friends", fetch my list and then theirs in one batch, with a limit. A graph database is only worth it for long paths, such as fraud rings. Keep counts separately, since nobody wants to count 50 million rows.

### How do you store data that is written once and read rarely after a month?
**Tiers.** Keep the hot month on fast disks, older data as compressed column files in object storage, and the oldest in archive storage.

**Partition by time**, for example one table per day. Then deleting old data is dropping a table, which is instant. Deleting 100 million rows one by one takes hours and leaves holes. Move whole partitions between tiers, and tell users that old data takes longer to load.

## Messages and events

### At most once, at least once, exactly once: what is really possible? *
- **At most once:** send and forget. May lose messages.
- **At least once:** resend until confirmed. May repeat messages.
- **Exactly once delivery** over a network cannot be promised: if the confirmation is lost, the sender must either resend or risk losing it.

What you can have is **exactly once effect**: deliver at least once, and make the worker ignore repeats by saving the message id **in the same transaction** as the work.

### What is the outbox pattern? *
You must save an order **and** send an event. If you do them separately, a crash between them leaves one without the other.

```draw
 one transaction:  **orders** row  +  **outbox** row
                                      │
                relay reads outbox ───┘──▶ Kafka ──▶ consumers
                                                     (skip repeats by event id)
```

Both rows are saved together or not at all. The relay may send an event twice if it crashes, which is why the consumer checks ids. This replaces a transaction across the database and the queue, which you cannot have.

### How does Kafka keep order, and what does that cost? *
Kafka keeps order **inside a partition**, not across the topic. Messages with the same key go to the same partition, so use `order_id` as the key to keep one order's events in order.

The cost: a partition is read by **one** consumer of a group at a time, so 12 partitions means at most 12 working consumers. One very busy key makes one partition hot. And if one message is stuck, everything behind it in that partition waits.

### What is a dead letter queue?
A message fails again and again, perhaps because its data is broken. Without a limit it blocks the line or burns CPU forever. After about five tries, move it to a **dead letter queue** with the error attached.

A dead letter queue nobody looks at is just a slow way to lose data. **Alert** when it is not empty, and have a button to send messages back after a fix.

### Consumers are falling behind. What do you do? *
First ask **why**: more messages, or slower work?

1. Look at the time per message. A slow database call is the usual reason, and more workers would only hurt it more.
2. Do work in **batches**: 500 inserts in one go are far faster than 500 single ones.
3. Add consumers, up to the number of partitions. Adding partitions changes which key goes where, so plan it.
4. Decide what may be **skipped**: for live locations only the newest matters, throw away old ones.

Alert on **age of the oldest message**, not on count. "Forty minutes behind" means something to everyone.

### What is backpressure? *
A fast producer and a slow consumer: something has to give. **Backpressure** means the slow side tells the fast side to slow down, instead of collecting work until memory runs out.

Every queue needs a **limit** and a decision for when it is full: block the sender, drop the newest, drop the oldest, or answer 429. An endless queue does not avoid the choice. It turns "slow" into "crash", with very long waits before that.

### What is a saga, and how does it differ from two-phase commit? *
A trip needs a flight, a hotel and a payment, each in its own service.

**Two-phase commit:** ask all to prepare, then tell all to commit. Correct, but everyone holds locks while waiting, and if the coordinator dies they stay stuck.

**Saga:** do each step for real, one after another. If a later step fails, run the **undo** step of each earlier one: cancel the hotel, cancel the flight.

| | 2PC | Saga |
| Others see half-done work | No | **Yes** |
| Works over slow or outside services | Badly | Well |
| You must write | Little | An undo for each step |

Some things cannot be undone, such as a sent email. Do those **last**.

### Orchestration or choreography?
**Orchestration:** one service runs the steps and stores where each order is. **Choreography:** each service reacts to events, and nobody is in charge.

Choreography is lovely with two or three steps. With eight, nobody can answer "why is this order stuck?". For anything with money or an undo path, choose **orchestration**, because the state is in one place you can look at.

### What is CQRS, and when is it worth it?
**Separate models for writing and reading.** Orders are written to normal tables. Events then build read tables shaped for each screen: one for the customer's list, one for the warehouse.

Worth it when reads and writes have very different shapes or very different scale. The price is that reads are slightly behind, and you must be able to **rebuild** a read table from scratch. For a simple app with forms and lists it is only extra work.

### What is event sourcing, and what are the downsides?
Store **what happened**, not the current state: opened, deposited 100, withdrew 30. The balance is the sum. You get a perfect history and can answer new questions about the past.

Downsides: reading needs a replay, so you keep **snapshots**. Old event formats must be readable for ever. Deleting a person's data is hard when the log never changes. Use it where the history **is** the product, such as ledgers, and not everywhere.

### Batch or stream processing?
**Batch:** wait, then process a lot. Cheap, simple, easy to run again. **Stream:** handle each event as it comes. Fresh in seconds, but you must deal with late events, repeats and state that survives a crash.

Ask how fast somebody will **act** on the answer. A fraud check must be in milliseconds. A weekly report does not need a stream. Many teams run both: a quick number now, and a correct one tomorrow.

## Staying up

### How should retries work? *
- Retry only what can succeed next time: timeouts, 503, 429. Never 400.
- Only if the call is **idempotent**.
- Wait longer each time, and add **randomness**: a random wait between 0 and 100 ms × 2ⁿ. Without it, all clients return at the same moment.
- Limit it: at most 2 or 3 tries, and at most about **10% extra** traffic in total.
- Retry in **one layer** only. Three layers with three tries each turn one request into 27.

### What is a circuit breaker? *
It stops you calling something that is clearly broken.

```draw
 **closed** ── half of the last 20 calls failed ──▶ **open** (fail at once)
   ▲                                             │ after 30 s
   └────── test call works ─────── **half-open** ◀───┘
                                       └── test call fails ──▶ open again
```

Without it every request waits for a timeout, your threads fill up, and the fault **spreads to you**. With it you answer at once with something simpler, and the broken service gets room to recover. Code is in the [LLD chapter](#lld-medium).

### How do you choose a timeout?
Look at real numbers: a little above the **p99** of that call, for example 300 ms if p99 is 200. The default in many libraries is 30 seconds or none, which means one slow service can hold all your threads.

Timeouts must get **shorter going inwards**: if the user waits 2 seconds, the inner call cannot have 5. Pass the remaining time along, so a service stops working on an answer nobody is waiting for.

### What is the bulkhead pattern?
A ship has walls so that one hole does not sink it. In a service, give each dependency its **own limited pool**: at most 20 calls to recommendations, 50 to payments.

When recommendations hang, only its 20 slots are stuck and checkout still works. With one shared pool, the least important feature can take the whole site down.

### What is graceful degradation? Give examples.
Keep the **main thing** working by giving up the rest.

- Recommendations down: show the bestsellers.
- Search slow: search titles only.
- Stock service down: accept the order, confirm by email.
- Very heavy load: turn off autoplay and lower image quality.

Decide it **before** the bad day, for each dependency: is it needed, or nice to have? Put each behind a switch, and test the switch.

### What is load shedding, and how is it different from rate limiting?
**Rate limiting** is about one client: you have had your share. **Load shedding** is about the server: I am full, whoever you are.

At full load a server that accepts everything serves **nobody** in time. One that refuses 20% serves 80% well. Refuse early and cheaply, before any work. Shed by importance: background jobs first, then browsing, checkout last. A good signal is how long requests wait in the queue.

### What are SLI, SLO and error budget? *
- **SLI:** what you measure. Share of checkouts that succeed in under a second.
- **SLO:** your target. 99.9% over 30 days.
- **SLA:** a promise to customers with a penalty, set looser than the SLO.
- **Error budget:** what is left, 0.1%. With 10 million checkouts that is 10,000 failures you may spend.

The budget settles arguments: while there is some left, ship quickly. When it is gone, work on stability.

### What are RPO and RTO? *
**RPO:** how much **data** you may lose, in time. **RTO:** how long you may be **down**.

| Approach | RPO | RTO | Cost |
| Daily backup | 24 hours | Hours | Low |
| Small copy running in region 2 | Seconds | 10 to 30 minutes | Medium |
| Full copy, ready | Seconds | Minutes | High |
| Both regions live | Near zero | Near zero | Highest |

Ask the business, not the engineers. And **practise** the restore: a backup nobody has restored is only a hope.

### Compare rolling, blue-green and canary deployments. *
- **Rolling:** replace servers a few at a time. Cheap. Two versions run together for a while.
- **Blue-green:** build a full second set, switch all traffic, switch back if wrong. Quick to undo, double the cost for a while.
- **Canary:** 1% of users get the new version. Compare errors and speed with the old one, then 10%, then all.

For big systems: **canary with automatic undo**. In all three, old and new share one database, so schema changes must suit both.

### What is a feature flag, and what are its risks?
A switch in config that turns code on for some users without a deploy. It separates **shipping** from **releasing**, gives you an off button, and makes experiments easy.

Risks: old flags pile up and nobody knows which mixes work, so give each an end date. And if the flag service is down, what then? Every client must keep the **last known values** and a safe default in code.

### How do you find why a request is slow in a system of 30 services? *
1. **Metrics:** is it everyone or some? One region, one version, one customer?
2. **Trace** of a slow request: a picture of every call with its time. Look for the longest bar, many small calls in a row, and gaps with nothing in them, which mean waiting for a thread or connection.
3. **Logs** of that service, by request id.
4. Compare with a fast trace. The **difference** is the answer.

Keep all slow and failed traces and only a sample of the rest, otherwise the one you need was thrown away.

### A service went down. How do you run the incident? *
1. **Reduce harm first:** undo the last deploy, turn off the feature, move traffic. The reason can wait.
2. One person leads, one talks to customers, others investigate.
3. Say what you know every 15 to 30 minutes, also when it is "still looking".
4. Afterwards write what happened **without blame**: what made the mistake possible, why did it take 20 minutes to notice?
5. A few fixes with names and dates.

Most outages start with a **change**. So the first question is "what changed?".

### How do you test that a system survives failure?
Break it on purpose, small first: stop one server, then add 500 ms to one dependency, then cut off a zone. **Say beforehand** what you expect to happen, run it in office hours, and have a stop button.

Slow is the failure people forget. A dead service is refused at once. A slow one holds your threads, and that is what takes other services down.

## APIs and security

### How do you make a payment API safe to retry? *
The client creates an **idempotency key** for each purchase and sends it with every try.

1. Insert the key with status "started". A unique key lets only one request win.
2. Do the payment and save the **answer** with the key.
3. If the key comes again and is finished: return the saved answer. If still running: answer 409, try again later.
4. If the key comes with a **different body**, refuse. It is a bug in the client.

Keep keys for a day or more. The key must be made when the user presses Pay, not for each try, or it does nothing.

### How do you version an API that thousands of clients use?
Best is to **not need to**: add fields, never remove or change the meaning of one, and have clients ignore what they do not know.

When you must break it: `/v2` in the path is easy to see, route and log. Keep the core in one version and translate old shapes at the edge, so you do not maintain two systems. Tell people early, log who still calls v1, and contact them before you turn it off.

### How do you stop one user from reading another user's data?
Check at the place where the data is read, not only at the gateway. The query itself should say `WHERE id = $1 AND owner_id = $2`, so a forgotten check finds nothing.

In software with many customers, use **row-level security** in the database as a second wall. Write a test for each endpoint that asks for **someone else's** id and expects 404. Random ids help a little but are no protection: ids leak in links and logs.

### How do you protect a public API from abuse and floods?
In layers, the cheapest first:

1. **CDN / edge** absorbs floods of raw traffic.
2. **Firewall rules** for known bad patterns.
3. **Rate limits** per key, per user and per IP. Stricter for login and search.
4. **Cost limits:** maximum page size, maximum query depth, maximum body size.
5. **Load shedding** for what still gets through.

IPs alone are weak: one office shares an address, and an attacker has thousands. Limit by what is expensive for the attacker, such as an account.

### How should services trust each other inside your network?
Do not trust "inside". One broken service should not open everything.

- **Mutual TLS:** both sides show a short-lived certificate, so you know **which service** calls.
- **Rules:** only checkout may call refund.
- **Pass on the user's identity** in a signed token, so the last service can check the user's rights too.
- Secrets come from a secret store and change often, never from code.

A **service mesh** can do the first two for all services without changing them.

## Classic products

### Design a notification system. *
**Needs:** push, SMS, email and in-app. User choices. No doubles. Urgent ones first. 100 million a day is about 1,200 per second on average, with peaks of 20 times that when a campaign goes out.

```draw
 services ──▶ **API** ──▶ check choices, quiet hours, repeats ──▶ **queues**
                                                                │
        one queue per channel and priority ◀────────────────────┘
          ├──▶ push worker  ──▶ Apple, Google
          ├──▶ SMS worker   ──▶ provider A, else B
          └──▶ email worker ──▶ provider ──▶ reports ──▶ status table
```

**Deep dive:**

- A login code must not wait behind a campaign, so it gets its **own queue and workers**.
- `(event_id, user_id, channel)` is unique, so a retry sends nothing twice.
- Send big campaigns slowly, or everyone opens the app together and takes it down.
- Delete dead device tokens when Apple or Google says so.

Full version: [S11 · Notifications](#s11).

### Design a chat application like WhatsApp. *
**Numbers:** 500 million users a day, 40 messages each: 20 billion a day, about 230,000 per second. 100 million connected at once; at 500,000 per server that is 200 connection servers.

```draw
 A ══ws══ gateway 1 ──▶ **message service** ──▶ store (by chat, in order)
                              │
                              ▼
                        where is B? (Redis)
                          ├─ online  ──▶ gateway 7 ══ws══ B
                          └─ offline ──▶ push notification
```

**Deep dive:**

- **Save first, then deliver.** One tick means saved, two means delivered.
- **Order:** each chat has its own counter. Phone clocks are wrong, so never sort by them.
- **Missed messages:** the phone says "I have up to 812" and gets the rest. This is better than tracking every delivery.
- **Repeats:** the phone gives each message an id, so a resend is ignored.
- **Groups:** up to about a thousand members, write one message and send to each member's connection.
- **Store:** wide-column, key `chat_id`, sorted by number. Writing is heavy and reading is nearly always the newest.

Full version: [S04 · Chat & messaging](#s04).

### Design a news feed. *
**Two ways to build it:**

- **Push:** when you post, add the post id to every follower's list. Reading is instant, but 50 million followers means 50 million writes.
- **Pull:** when you open the app, fetch recent posts of everyone you follow. Cheap to write, slow to read.

**Use both:** push for normal accounts, pull for the few very big ones, and merge when reading. Skip pushing to people who have not opened the app for a month; build theirs when they return.

**Numbers:** 300 million users a day open it 10 times: 35,000 reads per second. 100 million posts a day × 200 followers = 20 billion list writes a day, 230,000 per second. That is why inactive users matter.

**Ranking** is a second step: take about 500 candidates, score them, show 20. If the scorer is slow, show them by time. Full version: [S06 · Social feed](#s06).

### Design search suggestions (typeahead). *
**Needs:** top 5 suggestions for each letter typed, under 100 ms including the network.

**Numbers:** 10 million users × 10 searches × 6 letters = 600 million calls a day, 7,000 per second, 20,000 at peak.

**Idea:** do not calculate, **look up**. For each prefix store its top 5, worked out in advance: `"sys" → [system design, system of a down, …]`. A trie with the top list saved in each node, or simply a key-value table.

- Build it every hour from search logs. Let older searches count less.
- Add a small live layer for things that became popular in the last minutes.
- Cache short prefixes in the browser and CDN: there are few, and they get most of the traffic.
- The browser waits about 100 ms after the last letter, and ignores answers that arrive out of order.
- Filter rude and private suggestions **before** saving.

### Design a web crawler. *
**Numbers:** 1 billion pages a month is about 400 per second. At 100 KB each, 100 TB a month.

```draw
 start links ──▶ **frontier** ──▶ fetcher ──▶ parser ──▶ page store
                    ▲     (one queue per site)  │
                    └── new links ◀── seen it? ◀┘
                                      (Bloom filter)
```

- **Politeness:** one queue per site and a wait between requests. Read `robots.txt` and cache it.
- **Importance:** news every few minutes, an old page every few months. Change the rate by how often it really changed.
- **Repeats:** clean up the address first (remove tracking parts), then check. Compare page content with a **fingerprint** for near copies.
- **Traps:** endless calendars. Limit depth and pages per site.
- **DNS** is a surprise bottleneck, so cache it yourself.

Full version: [S15 · Web crawler](#s15).

### Design a video platform like YouTube. *
**Numbers:** 500 hours uploaded per minute. One hour in all sizes is about 5 GB, so 2.5 TB per minute. A billion hours watched per day is about 40 million watching at once.

**Upload:** straight to object storage in pieces, so a lost connection continues. A job cuts the video into parts of some seconds, encodes them **in parallel** in several sizes, and writes a playlist.

**Watch:** the player fetches the playlist, then each piece from a **CDN**, and changes quality by how fast pieces arrive.

- Popular videos go to the edge ahead of time. Rare ones stay in one region, since most videos are hardly ever watched.
- Encode a rare video in two sizes first, and the rest only if people watch it.
- Views go through a stream, not `+1` on a row.

Full version: [S03 · Video streaming](#s03).

### Design a file sync service like Dropbox. *
Cut each file into **pieces of about 4 MB**, named by their hash.

- Change one line in a 1 GB file: only one piece is sent.
- Two people save the same file: stored once.
- A broken upload continues from the last piece.

**Two stores:** pieces in object storage, and metadata (names, versions, which pieces) in a SQL database, because "move folder" must happen completely or not at all.

**Sync:** each account has a change counter. A device says "I have up to 5,120" and gets the rest. A held connection tells it when something is new.

**Conflict:** both changed the same version? Keep **both**: "report (Ana's copy)". Never silently throw one away. Full version: [S07 · File sync](#s07).

### Design a ride-hailing service like Uber. *
**Numbers:** 1 million drivers online send a location every 4 seconds: **250,000 writes per second**. Only the newest matters.

- **Locations:** kept in memory, in cells on a map grid (H3 or geohash). Not in SQL. Move a driver when the cell changes.
- **Match:** look in the rider's cell and its neighbours, take the nearest 20 by straight line, then rank by real **driving time**.
- **One driver, one ride:** the offer takes a hold on the driver with an expiry of 10 to 15 seconds. Only one request can change them from "free" to "offered".
- **Trip:** a state machine in SQL: asked, matched, arrived, started, ended. Each change is checked.
- **Price** in busy areas from requests against free drivers per cell.

Split by **city**: rides rarely cross one, so a fault in one stays there. Full version: [S01 · Ride-hailing](#s01).

### Design a movie ticket booking system. *
**The hard part:** 5,000 people press the same seat.

```sql
UPDATE show_seats
SET status = 'held', held_by = $1, held_until = now() + interval '8 minutes'
WHERE show_id = $2 AND seat_no = $3
  AND (status = 'free' OR (status = 'held' AND held_until < now()));
```

One row changed: you have it. Zero: someone was faster. The database decides, so **no lock service is needed**.

1. Hold the seats (all in one transaction, in the same order so there is no deadlock).
2. Pay, with an idempotency key.
3. Payment succeeded: change "held" to "sold", only if it is still yours.
4. Paid but the hold is gone: **refund automatically**.

**Big releases:** a waiting room lets in as many people as the system can serve. The seat map may be two seconds old, because the hold is what counts. Full version: [S02 · Seat booking](#s02).

### Design an online shop. *
**Parts:** catalogue and search (reads), cart, stock, order, payment, delivery.

- **Catalogue:** 100 reads per write. Database, search index and CDN. A minute old is fine.
- **Cart:** by user in a key-value store, and merge the guest cart after login.
- **Stock:** `UPDATE stock SET free = free - 1 WHERE sku = $1 AND free > 0`. Hold it at checkout for 10 minutes, not when added to the cart.
- **Order:** a saga: hold stock, charge, confirm. Undo on failure. Save the **price and address as they were**, not links to rows that change.
- Everything else (email, invoice, warehouse) listens to "order placed".

Full version: [S08 · E-commerce](#s08).

### Design a hotel booking system. *
A hotel sells **30 double rooms**, not room 204. So keep a count per day:

`room_inventory(hotel_id, room_type, date, total, reserved)`

Three nights means three rows, all or nothing, in one transaction:

```sql
UPDATE room_inventory SET reserved = reserved + 1
WHERE hotel_id = $1 AND room_type = $2
  AND date >= $3 AND date < $4
  AND reserved < total * 1.05;   -- 5% more than it has, agreed with the hotel
-- 3 nights: exactly 3 rows must change, otherwise roll back
```

- The leaving day is not a night, so `<` and not `<=`.
- **Search** reads a slightly old index. The check at booking is the truth.
- **Size:** 1 million hotels × 5 types × 365 days = 1.8 billion rows. Shard by `hotel_id`, and drop past days.
- **Other sites** sell the same rooms: send them changes at once, and have a process for the rare double booking.

### Design a nearby places service. *
A normal index cannot do "near me", since it sorts by one thing at a time. Turn the two numbers into **one**: a grid cell.

| | How | Good for |
| Geohash | Text code, same start means near | Simple, works in any database |
| Quadtree | Split a square when it has too many | Crowded cities and empty deserts |
| S2 / H3 | Numbered cells on a globe | Large systems, even neighbours |

**Search:** take the user's cell **and its 8 neighbours** (you may stand on an edge), then sort by true distance. Nothing found? Take bigger cells.

Places hardly change, so the whole index (200 million × 50 bytes = 10 GB) fits in memory on each server. Full version: [S14 · Nearby & geo](#s14).

### Design a payment system for an online shop. *
The rule: **never charge twice, never lose a payment.**

1. Save the payment as "created", with an idempotency key, **before** calling anyone.
2. Call the card provider with the same key.
3. A timeout does not mean failure. Mark it **unknown** and ask the provider. Never just try again with a new key.
4. The provider's webhook is the real answer. Check its signature, and expect it twice.
5. Write two lines in a **ledger** that add up to zero. Never change a line, only add corrections.
6. Every night compare with the provider's file. It finds what all the above missed.

Card numbers go from the browser directly to the provider, so you never store them. Full version: [S10 · Payments & ledger](#s10).

### Design Instagram's photo posting and profile pages.
- **Upload** with a signed link to object storage. A worker makes sizes and sends "ready".
- **Post row** in a database sharded by `user_id`: the profile page is then one shard, newest first.
- The **id** holds the time and the shard number, so you can find a post from its id alone.
- **Feed:** as in the news feed question. **Likes:** counters in Redis, saved in batches, plus a unique `(post_id, user_id)` row.
- **Images** through a CDN. They are 99% of the bytes and need no login check if the names cannot be guessed.

100 million photos a day × 1 MB for all sizes = 100 TB a day. Move old ones to cheaper storage, as they are rarely opened.

### Design Instagram stories.
Like a feed, but everything dies after 24 hours and you show **who has not been seen**.

- Store stories with a 24-hour TTL. Also check the time on reading, because deletion runs late.
- The tray needs: which of the people I follow have a story, and have I seen it? Keep `active_stories` by author in Redis, and for me `seen:{author}` = last story id.
- **Load ahead:** fetch the next two stories while one is playing. That is what makes it feel instant.
- "Who saw my story": append to a list per story. For a star with 10 million viewers, show a count and the first few hundred names.

### Design a like button for millions of posts. *
Two different questions with different answers:

- **"Did I like it?"** must be right. Row with unique key `(user_id, post_id)`. A double tap then does nothing.
- **"How many likes?"** may be late. Likes go to a stream, a worker adds them up per post for some seconds, and writes one `+340`.

One hot post with 100,000 likes a second would be 100,000 updates to one row. Adding up first makes it one per second. To show the state of 20 posts, fetch all 20 in **one call**. My own like shows at once, because the app adds it on the screen itself.

### Design trending topics. *
**Needs:** the top 10 hashtags in the last hour, per country, fresh within a minute.

1. Posts ──▶ stream, split by **hashtag** so each tag is counted in one place.
2. Count per tag **per minute**. The last hour is the sum of 60 small counts.
3. Each worker sends its top 100, and one merger makes the final 10.

- **Trending is not the same as popular.** "#love" is always big. Compare with its usual count: `(now − usual) ÷ √usual`.
- Too many tags for memory? A **count-min sketch** counts roughly in fixed space.
- **Cheating:** count people, not posts. New accounts count less.

### Design a system to collect logs from 10,000 servers. *
**Numbers:** 10,000 servers × 100 lines a second × 300 bytes = 300 MB per second, **26 TB a day**.

```draw
 agent on each server ──▶ **Kafka** ──▶ worker (parse, hide secrets)
 (keeps on disk if cut off)           ├──▶ hot:  7 days, searchable
                                      └──▶ cold: object storage, 1 year
```

- The agent sends in batches and compressed, about 10 times smaller, and keeps on disk if the network is gone.
- Kafka takes the spikes. Logs **grow during an outage**, exactly when you need them.
- Index by time, service and level. Indexing every word costs more than storing the logs.
- Limit per service, so one noisy service does not drown the rest.

### Design a metrics page for website owners, like simple Google Analytics.
- A small script sends events to a collector. It answers at once and puts them in Kafka.
- A stream job adds up **per site, page and minute**. Raw events go to object storage.
- A **column database** (ClickHouse, Druid) holds the sums. "Visitors by country, 30 days" then reads a few columns and not whole rows.
- Roll up: minutes for 2 days, hours for 90, days for ever.
- **Unique visitors** cannot be added up: the person on Monday and Tuesday is one person. Store a **HyperLogLog** per day and merge them.
- Days are in the **site owner's time zone**, so store hours and add up when asked.

### Design a job scheduler, like cron for a company. *
**Needs:** run jobs at a time or repeating, never miss one, hardly ever twice.

**Table:** `jobs(id, next_run, status, locked_until, …)` with an index on `next_run`.

```sql
UPDATE jobs SET status = 'running', locked_until = now() + interval '5 minutes'
WHERE id IN (
  SELECT id FROM jobs WHERE next_run <= now() AND status = 'waiting'
  ORDER BY next_run LIMIT 100 FOR UPDATE SKIP LOCKED)
RETURNING *;
```

`SKIP LOCKED` lets many schedulers work side by side without blocking. They put jobs on a queue and workers run them.

- **Worker dies:** `locked_until` passes and the job goes out again. So jobs must be safe to run twice.
- **Everyone picks midnight:** spread starts over some minutes.
- **After an outage:** decide per job whether to run all missed times, or only the last.

### Design a coding judge like LeetCode. *
Running strangers' code is the whole problem.

- **Submit** ──▶ queue ──▶ runner. Answer with an id, and the page asks or listens for the result.
- **Safety:** a small virtual machine or locked container. **No network**, no disk except a small temp folder, limits on time, memory and number of processes, not root, thrown away after use.
- **Fair results:** measure CPU time, not clock time. Do not overfill machines. Give slower languages more time.
- **Tests:** stored in object storage, cached on runners, stop at the first failure.
- **Contests:** 50,000 people submit in the first minutes. Start runners **before** it begins. Contest submissions go first.
- **Ranking:** sorted set by points, then time.

### Design Stack Overflow or a question site.
- Reads are about 100 times more than writes, and most come from search engines without login: **cache whole pages at the CDN** for a minute.
- **SQL** is enough: questions, answers, votes, tags. Votes unique on `(user_id, post_id)`.
- **Search** index fed from the database's changes. Suggest similar questions while typing, which saves the most duplicates.
- **View counts** in Redis, saved in batches.
- **Reputation** as a list of events with points, so it can be recalculated when cheating is found.

The real Stack Overflow ran on a handful of strong servers for years. Saying "this does not need 50 services" is a good answer.

### Design Reddit: posts, votes and ranking.
**Hot order:** `log10(votes) + age_bonus`. The first 10 votes count as much as the next 90, and newer posts start higher. The score changes only when someone **votes**, not as time passes, so you never recalculate the whole list.

- Each community has a sorted set of hot posts. A vote goes to a queue, a worker updates the score.
- My page: merge the top of my communities, then take the best 25.
- **Comments:** load the top part of the tree sorted by score, with "load more". Store a path for each, such as `a/b/c`, so a branch is one range read.
- **Best comments** use the lower end of the likely true share of upvotes, so 5 of 5 does not beat 480 of 500.

### Design Tinder: show profiles and match two people.
- **Candidates:** a search index with age, gender and map cell. Exclude people already seen.
- **Seen list:** can grow to 100,000 per person. A Bloom filter is small, and its mistakes only hide someone by accident, never show them twice.
- **Swipe:** 2 billion a day, 23,000 per second. Write to a wide-column store by `(me, them)`.
- **Match:** when I like you, check whether you already liked me. If both happen at the same moment, each may miss the other. So send both to the **same partition** with a key made of the two ids in sorted order, where one worker handles them one by one.
- Prepare a stack of 50 to 100 profiles so that swiping never waits.

### Design live sports scores for 10 million viewers. *
One change, ten million readers: **it is all sending out, with hardly any writing**.

```draw
 scorer ──▶ score service ──▶ **pub-sub** ──▶ 100 edge servers ══ SSE ══ viewers
                                 │                          (100,000 each)
                                 └──▶ snapshot in CDN (1 second)
```

- **SSE** is enough, since viewers only listen.
- New viewers get the current state from the CDN, then changes with a number. If a number is missing, fetch the state again.
- Simplest version: everyone fetches a CDN file every 2 seconds. Ten million viewers is 5 million requests a second, but the **CDN** answers them and you get about one per edge. Offer this first, and ask if 2 seconds late is acceptable.
- When the match ends all 10 million leave or reload at once. Spread reconnects with random waits.

### Design a calendar like Google Calendar.
- **Event:** start, end and **time zone name**. Store `Europe/Paris`, not `+01:00`, because the offset changes in summer and 9 o'clock must stay 9 o'clock.
- **Repeating:** save the **rule** once ("every Monday"), and work out dates when someone looks. Never save a row for each, since it has no end.
- **One date changed:** save an exception: this rule, that date, new time. "This and all after" ends the old rule and starts a new one.
- **Invites:** one event, with a row per guest and their answer.
- **Find a free time:** fetch busy times of all guests, sort, merge, and return the gaps. Code in the [LLD chapter](#lld-medium).
- **Reminders:** a job fills a queue with those due in the next hour.

### Design a quiz game where 1 million people answer the same question together.
- **The question must appear at the same time.** Send it some seconds early, locked, then send the key. Or send a start time and let phones count down against the server's clock.
- **Answers:** 1 million in 10 seconds is 100,000 per second, most in the last two. Servers check the time, put them in a stream and reply "received".
- The deadline is decided by the **server's** arrival time plus a small allowance.
- **Scores:** count answers per choice in each worker, then merge. Ranking among a million: count how many players have each score, then "rank = number of people above" comes from a small table.
- Give each phone only its own result and the top 10, not everything.

### Design a coupon system where 10,000 coupons go to the first 10,000 people.
- **No more than 10,000:** put it in Redis: `DECR coupons_left`. If the result is 0 or more, you have one. It is atomic, so nobody can slip through.
- **One per person:** `SADD claimed user_id` answers 1 only the first time. Do both in **one script**, or a person who already has one could use up another.
- Then write to the database through a queue, with a unique key on `(campaign, user)`.
- When none are left, remember "finished" in each server's memory and refuse at once. 99% of requests end there.
- **If Redis restarts** and loses some writes, count from the database before opening again.
- **Bots:** logged-in accounts only, limits per device, older accounts first.

### Design an ad click counter that advertisers are billed from. *
Views may be roughly right. **Money may not.**

1. The click goes to our server, is **written to Kafka** with an id, and only then do we send the user on.
2. A stream job removes repeats by click id and adds up per ad and minute.
3. Totals are saved with "minute 10:31, ad 7 = 412", **replacing** what was there. Running it twice gives the same result. Adding would not.
4. Late clicks: wait two minutes, then correct.
5. Raw clicks stay for a year. A nightly batch counts again and **is the bill**.

**Fraud:** many clicks from one device or very regular ones are marked, not deleted, so you can explain the bill. The bigger version is in the [hard chapter](#hld-hard).

### Design a feature flag service.
**Needs:** check a flag in under a millisecond, 100,000 times per second per server, change takes effect within seconds.

So there can be **no network call** in the check. Each server holds all rules in memory, and gets changes over an open stream (SSE), with a fetch every minute in case the stream is dead.

- **10% of users:** `hash(flag_name + user_id) % 100 < 10`. No storage, the same user always gets the same answer, and raising it to 20 keeps the first 10. Including the name means it is not always the same people.
- **Service down:** go on with the last rules, also saved on disk. Defaults in code.
- **History:** who changed what and when. It is the first place to look in an incident.

### Design an API gateway.
Every request passes through, so it must be **fast, boring and stateless**.

- **Steps in order:** TLS, find the route, check the token, check the limit, forward, log.
- **Tokens:** check the signature locally with a cached public key. No call per request.
- **Limits:** local count plus Redis. If Redis is away, use the local count.
- **Config** is pushed to all gateways and checked before use, since a bad route table takes down everything.
- Timeouts and circuit breakers **per route**, with separate pools, so one slow service does not fill the gateway.

Keep business rules out. When each team's special case ends up there, every release waits in line for one shared thing.

### Design an email service like a small Gmail.
- **Receive:** mail server ──▶ spam and virus check ──▶ store ──▶ index ──▶ tell the open browser.
- **Store:** metadata by `(user_id, folder, time)` in a wide-column store. Body and attachments in object storage. The same attachment to 500 colleagues is stored once.
- **Search** is per user, so keep a **small index per user**. No need for one huge one.
- **Labels:** a message can have many. Store ids by label, not copies.
- **Send:** queue per receiving company, because each has its own limits. Retry for up to some days, then tell the sender.
- **Never lose mail:** say "accepted" only after it is saved in two places.

### Design a polling and survey tool used during live events.
**Presenter** opens a question, **audience** of up to 50,000 votes, and bars move live.

- Vote with unique `(question_id, device_id)`. A changed vote replaces the old one, so count by current choice.
- Send **totals** to screens, four times a second at most, never each vote. 5,000 votes a second then cost the same as 5.
- Word clouds: clean the text, count in a sorted set, filter bad words before showing.
- Events start on the hour, so ask for the expected size and prepare.
- Separate **events** from each other: one room's crowd must not slow another's.

### Design a food delivery app. *
Three sides: customer, restaurant, rider.

- **Order** is a state machine: placed, accepted, cooking, ready, picked up, delivered. Each change is an event that others listen to.
- **Which rider?** Not at once. Wait for the kitchen's estimate and choose someone who arrives **when the food is ready**. Look at orders of the last 30 seconds together, which gives better matches than one at a time.
- **Arrival time** = cooking + to the restaurant + to the customer, each learned from the past. Give a range.
- **Menu** is read a lot: cache it. Check price and stock again at order time.
- **Tracking:** rider's location every 5 seconds, sent only to that one customer.
- **Dinner rush:** traffic is 10 times higher for two hours and known in advance, so scale ahead.

Full version: [S05 · Food delivery](#s05).

### Design a parking reservation system for a city.
- **Two kinds:** reserve a **type** for a time (like a hotel), then get a **bay** when you arrive.
- **Free or not** for a time range: count reservations that overlap: `start < my_end AND end > my_start`. Or keep counts per 15-minute slot, which makes it simple row updates, all or nothing.
- **The gate must work without internet.** It holds today's reservations locally and syncs later.
- **Late leavers:** keep 5% in reserve, and charge more for extra time.
- **Sensors** say a bay is taken but no one paid: an event for the staff, not an automatic decision.

### Design a background check on uploads, such as images with banned content.
```draw
 upload ──▶ **hash list** (known bad?) ──▶ model ──▶ sure: allow or block
                                         └─────▶ unsure ──▶ people decide
                                                              └──▶ teach the model
```

- **Publish first or check first?** New accounts: check first. Trusted ones: publish, check within seconds.
- **Known bad images:** compare with a fingerprint that survives resizing. Cheap, and catches most repeats.
- **People's queue:** most viewed and most harmful first, not oldest first.
- **Appeals:** keep the decision, rule and model version, so you can explain it and learn from it.
- **Spread:** if a post is going viral, check it again with more care.
