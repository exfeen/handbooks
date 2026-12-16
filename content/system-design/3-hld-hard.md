id: hld-hard
part: Part IV · HLD interview questions
num: H3
title: H3 · HLD: hard
heading: HLD interview questions: hard
level: Hard

Senior and staff rounds. Here the diagram is assumed and the marks are in what happens when clocks disagree, a region dies, or one key gets all the traffic. Each design ends with the questions an interviewer asks next.

## Agreement and time

### How does Raft choose a leader and copy data? *
**Choosing.** Every node starts as a follower. If it hears nothing from a leader for a random 150 to 300 ms, it raises the **term** number and asks for votes. Each node votes once per term, and only for someone whose log is at least as new as its own. A majority wins. The random wait stops everyone from standing at once.

**Copying.** All writes go to the leader. It adds the entry to its log and sends it to followers. When a **majority** has it, the entry is committed, and then applied.

```draw
 leader     [1][2][3][4][**5**]     5 is on 3 of 5 nodes: **committed**
 follower   [1][2][3][4][**5**]
 follower   [1][2][3][4][**5**]
 follower   [1][2][3][4]
 follower   [1][2]               catches up later
```

**Why it is safe:** any two majorities share at least one node, so a new leader always has every committed entry.

**Next questions:** five nodes survive two failures. Four nodes also survive only **one**, like three, so use odd numbers. Reading from the leader still needs a check that it is the leader, through a round of heartbeats or a lease.

### Why can't you trust clocks in a distributed system? *
Clocks on different machines differ by some milliseconds, and sometimes by seconds. They can also jump **backwards** when corrected. So "the later timestamp wins" can throw away the newer write.

- For **how long** something took, use the monotonic clock. It only goes forwards.
- For **order**, use counters, not time.
- **Lamport clock:** a counter sent with each message. If A caused B, then A's number is smaller. The reverse is not true.
- **Vector clock:** one counter per node. It can also tell you that two events were **at the same time**, a real conflict.
- **Hybrid clock:** real time plus a counter. Used by CockroachDB and others.

Google's Spanner knows how wrong its clocks can be (a few ms) and **waits that long** before confirming a write.

### What is the difference between linearizable and serializable? *
**Linearizable** is about **one item** and real time: once a write has finished, everyone who reads afterwards sees it. As if there were one copy.

**Serializable** is about **transactions** over many items: the result is as if they ran one by one, in **some** order. That order may not be the real one.

You can have one without the other. A serializable database may let you read a slightly old state. Both together is **strict serializable**, which Spanner offers and pays for in waiting. "Which one do I need?" A lock needs linearizable. A transfer between accounts needs serializable.

### How does a distributed lock go wrong, and what fixes it? *
```draw
 client 1: gets lock ───── **long pause** ──────────────────── writes ✗
 lock:                     expires ─▶ client 2 gets it ─── writes ✓
```

Client 1 does not know its lock has expired. A longer expiry only makes this rarer.

**Fix: a fencing token.** Each lock comes with a number that grows: 33, then 34. The **storage** remembers the highest it has seen and refuses 33 after 34. If the storage cannot check, the lock only **saves work**. It does not make things correct.

So ask what the lock is for. To avoid doing work twice: Redis with an expiry is fine. For correctness: use a consensus store (etcd, ZooKeeper) **and** fencing, or better, let the database's unique key or version check do it and have no lock.

### Can you really have exactly-once processing? *
**Delivery**, no. **Effect**, yes, inside a limited area:

- **The same store holds both** the result and the position. Save "total = 412" and "read up to 9,810" in one transaction. After a crash you carry on from a matching pair.
- **Kafka transactions** do this for Kafka to Kafka.
- **Flink** takes snapshots of its state and the read positions together, and on failure goes back to the last one.
- **Outside the area**, such as an email or a card charge, you need an **idempotency key** at the other side.

"Our queue is exactly once" is a warning sign: ask where that promise ends.

### What are CRDTs, and where do they stop working?
Data types that can be changed in several places without talking, and **always merge to the same result**.

- **Counter:** one number per node, sum them up. Merge takes the larger for each node.
- **Set:** each added item has a unique tag, and removing removes the tags you have seen. So an add at the same moment survives.
- **Text:** each letter has an id and knows its neighbour.

They guarantee everyone **agrees**, not that the result is **what people want**. And they cannot keep a rule like "never below zero": two places each sell the last one, and merging gives minus one. For that you must ask someone, or give each place its own share of the stock in advance.

### How do nodes find out who is alive without a central service?
**Gossip.** Every second each node tells a few random others what it knows. News reaches all nodes in about log n rounds: 1,000 nodes in under ten seconds.

**Detecting failure:** if A cannot reach B, it asks three others to try. Only if they fail too is B "suspected", and B has some time to object. This avoids calling a node dead because of one bad link.

Good for membership and rough load. Not for deciding **who is leader**, since nodes disagree for a while. For that use consensus.

### How do two copies find out what differs without comparing everything?
A **Merkle tree**: hash each small range of rows, then hash pairs of hashes, up to one root. Two copies compare roots. Equal means done. Otherwise go down only where hashes differ.

With a million ranges, one difference is found in about **20 steps** instead of sending a million hashes. Cassandra uses it for repair, Git for commits. The cost is keeping the tree up to date, so it is usually built per range when needed.

### What is PACELC, and why is it more useful than CAP?
CAP speaks only about broken networks, which is perhaps a few minutes a year. **PACELC** adds the rest: if **P**artitioned, choose **A** or **C**; **E**lse, choose **L**atency or **C**onsistency.

The second half is the one you pay every day. Waiting for another continent costs 100 to 150 ms on **every** write. Dynamo and Cassandra: available, then fast (PA/EL). Spanner: consistent in both (PC/EC).

## Failure at scale

### What is a metastable failure? *
The trigger is gone, but the system **stays down**, because something keeps feeding the problem.

Example: a 10-second network hiccup. Clients time out and retry, so load triples. Servers are now so slow that every request times out and is retried. The network is fine again and nothing recovers.

- **What feeds it:** retries, empty caches, queues full of requests nobody waits for.
- **Getting out:** cut load **below** normal. Block most traffic, let it recover, open slowly.
- **Preventing it:** retry budgets, circuit breakers, newest first when overloaded (the oldest have already given up), dropping requests past their deadline, and enough room to survive with an empty cache.

### One request touches 100 servers. How do you keep it fast? *
If each server is slow 1% of the time, then 1 − 0.99¹⁰⁰ = **63%** of requests hit at least one slow one. The rare case becomes the usual one.

- **Send a second request:** if no answer after the p95 time, ask another copy and use whichever comes first. Costs about 5% more load and cuts the tail a lot. Only for reads.
- **Good enough:** return after 98 of 100 answers. Fine for search, not for money.
- **Fewer calls:** store data so that fewer servers are needed.
- **Less noise:** run background work at a lower priority, and move busy pieces to calmer machines.

### What is a cell-based architecture? *
Instead of one big system for all customers, build many small **complete copies** (cells), each with its own servers, database and queue. A thin router knows which customer lives in which cell.

```draw
 users ──▶ **router** (tiny, changes rarely)
             ├──▶ cell 1: app + db + queue   customers 1 to 10,000
             ├──▶ cell 2: app + db + queue   ✗ bad deploy stays here
             └──▶ cell 3: …
```

- A bad deploy, a broken row or a wild customer hurts **one cell** and not everyone.
- Deploy cell by cell.
- You know how much a cell can carry, because you can test **a whole one**. Growing means adding cells.

The price: more to run, moving customers between cells, and questions across all customers need a separate data store.

### How do you run one product in several regions with writes in each? *
First ask if you need it. Reads near the user with writes in one region is **much** simpler.

| Approach | How | Cost |
| Home region per user | Each user's data is written in one region | Travellers are slower. If it dies, move its users |
| Last write wins | Any region, newest time wins | Silently loses changes |
| Merge | CRDT or your own rules | Work for each type of data |
| Agreement on each write | Spanner, CockroachDB | 50 to 150 ms per write |

**Best default: a home region per user.** There are no conflicts, because each record has one owner. Data shared by all (prices, config) has one writer and is copied everywhere.

**Next:** when a region dies, the last second of its writes may be missing elsewhere. Say what happens to them when it comes back: keep them aside, compare, and repair.

### A whole region goes down. What happens, minute by minute? *
1. **0 to 1 min:** checks from **outside** see it. Inside, everything looks fine or everything is silent.
2. **1 to 3 min:** decide. Failing over by mistake also hurts, so many teams have a person press the button, with everything ready.
3. Make the database in region 2 the leader, and **block the old one** with a higher term, so it cannot come back and accept writes.
4. Move traffic with anycast or DNS (short TTL; some users will take longer).
5. **Region 2 now gets double load with a cold cache.** This is where most failovers fail. Have the room, or shed the unimportant.
6. After: compare the lost writes, then go back slowly.

Practise it twice a year with real traffic. If you never have, assume it does not work.

### How do you find and fix a hot partition? *
**Find:** measure load per partition **and** per key. Averages look fine while one is on fire.

**Fix, by type of work:**

- **Reads:** cache the key, add copies, keep it in app memory for a second.
- **Writes that add up** (likes): split the key into `post:9#0` to `#15`, pick one at random, sum when reading.
- **Writes that need order** (one chat): you cannot split. Batch them, or give it a machine of its own.
- **One giant customer:** own shard.

Design for it: in real data a few keys get most of the traffic. Ask in every design "**who is the celebrity here?**"

### The cache tier restarts empty at peak time. What now? *
At 95% hits, the database now gets **20 times** its normal load and dies. Then the cache cannot fill, because every load fails. That is a metastable failure.

**Now:** let in only as many requests as the database can take, and answer the rest with something simple. Raise it as the cache fills. Give each key one loader.

**Before it happens:** restart one node at a time, keep copies, fill a new node from an old one before it takes traffic, and **limit in code** how many misses may reach the database. With that limit, an empty cache makes you slow and not down.

### How do you move from one database to another with no downtime? *
1. **Copy** a snapshot, then follow the change log until it is level.
2. **Compare** all the time: checksums per range, and shadow reads, where each read also goes to the new one and differences are logged.
3. Turn reads over: 1%, 10%, 100%. Writes still go to the old one.
4. **Turn writes over:** stop writes for some seconds, let the copy catch up, switch.
5. Now copy **backwards**, new to old, so you can still go back.
6. Turn the old one off after some weeks.

Writing to both from the app looks simpler and is the trap: one write fails, or two arrive in a different order, and the stores drift apart without anyone noticing.

### How do you break up a monolith that 100 engineers work on?
**Not all at once.** Put a router in front, and move one piece at a time behind it.

1. Choose a piece with a clear border and a real problem, not the core.
2. First make the border **inside** the monolith: a module, no reaching into its tables.
3. Split its **data**. This is the hard part: joins become calls or copies by events.
4. Move traffic gradually, and compare answers of old and new.
5. Delete the old code. If you skip this you have two systems for ever.

Ask what it is for. Slow releases may be fixed by better tests and clear modules, which costs a tenth.

## Data structures for huge data

### Explain Bloom filter, count-min sketch and HyperLogLog. *
| | Question | Error | Size |
| Bloom filter | Have I seen this? | Sometimes a false yes, **never a false no** | 10 bits per item for 1% |
| Count-min sketch | How often? | Sometimes too high, **never too low** | Fixed, some KB to MB |
| HyperLogLog | How many different ones? | About 1% either way | About 12 KB |

All three can be **merged**: count on 100 servers, combine at the end. Uses: skip a disk read (Bloom), find the top tags (count-min plus a heap), count visitors (HyperLogLog). None of them can list what they hold, and a plain Bloom filter cannot delete.

### How do you find the top 100 items in a stream of a billion? *
**Split by item**, so each is counted on one worker. Each worker keeps a hash map, or if there are too many items a **count-min sketch** with a heap of its own top 100. A merger takes all of these and picks the final 100.

Why is this right? All counts of one item are on one worker, so a global top 100 item is always in that worker's top 100. If you split **at random** it is wrong: an item could be 101st everywhere and still first overall. Then you would have to add the full counts first.

### How do you get p99 latency across 1,000 servers?
You **cannot average** p99s. Server A with 10 requests and B with 10 million are not equal, and the average of percentiles means nothing.

Each server counts requests in **buckets** by time: 0 to 1 ms, 1 to 2, 2 to 4 and so on. Add up the buckets over all servers, then walk up to the 99% mark. Buckets that grow by a fixed share keep the error small, about 1 to 2% with DDSketch. This also lets you get p99 for a day from minute data, if you stored the **buckets** and not the p99.

### What are watermarks in stream processing?
Events arrive late: a phone was in a tunnel. When is the count for 10:00 to 10:01 finished?

A **watermark** is the system's claim: "I have probably seen everything up to 10:01". It usually follows the newest event minus an allowance, say 30 seconds. When it passes the end of the window, the result goes out.

Later events: drop, send a correction, or keep aside for the batch. It is a trade between **fast** and **complete**. One partition with no traffic can hold the watermark back for everyone, so mark it idle after a while.

### How do geohash, quadtree, S2 and H3 differ at scale?
- **Geohash:** splits by turns and gives a text. Neighbours mostly share a start, but **not across an edge**, so always look at the 8 around. Cells are narrower near the poles.
- **Quadtree:** adapts to crowding. It lives in memory and must be rebuilt or changed as things move.
- **S2:** a cube around the globe, cells numbered along a curve. Near in space is mostly near in number, so an area is a **few ranges** in a normal database.
- **H3:** hexagons. All six neighbours are equally far, so it is best for movement, demand and prices.

Moving things (drivers): H3 in memory. Areas and shapes: S2. Simple shop search: geohash.

## Storage and messaging systems

### Design a distributed key-value store like Dynamo. *
**Needs:** always takes writes, grows by adding machines, no single leader.

- **Where:** consistent hashing with virtual nodes. Each key is on the next **3** different machines, in different zones.
- **Write:** any node takes the request, sends it to the 3, and answers after 2.
- **Read:** ask, take 2 answers, return the newest, and **repair** the old one on the way.
- **A node is away:** another keeps the write for it and hands it over later.
- **Conflict:** two writes at the same moment. Version vectors show it. Either give both to the app (the cart merges them) or last write wins, which loses one.
- **Long differences:** Merkle trees compare copies in the background.
- **On disk:** LSM tree: log, memory table, sorted files with Bloom filters.
- **Who is in:** gossip.

**Next:** Is R + W > N strongly consistent? Not fully. A failed write can be on one node and show up later. For "only if unchanged" you need consensus per key, which is slower.

### Design a distributed message queue like Kafka. *
**Core idea:** a topic is split in partitions, and each is a **file you only add to**. Writing in a row and reading in a row is what disks do best, and consumers just remember a position.

```draw
 producer ──▶ **partition 0** leader (node 1) ──▶ follower (2), follower (3)
          ──▶ **partition 1** leader (node 2) ──▶ follower (3), follower (1)
 consumer group: each partition read by one member, position saved
```

- **Fast because:** batches, the operating system's file cache, and sending from disk to network without copying through the app.
- **Safe because:** `acks=all` waits for all copies that are **in step**, and at least 2 must be. A leader is only chosen from those.
- **Producer repeats:** a producer id and a number per partition let the broker drop doubles.
- **Keep:** by time or size, or **compaction**, which keeps the newest per key.
- **Control:** partition leaders and config are kept by a small Raft group.

**Numbers:** 1 million messages of 1 KB a second = 1 GB a second in, 3 GB with copies, 260 TB a day stored. With 100 MB per second per disk you need 30 disks for writing alone.

**Next:** a member joins, all stop and share again. Newer versions move only what must move.

### Design an object store like S3. *
**Needs:** billions of objects, hardly ever lose one, cheap.

**Two parts:** metadata (name ──▶ where it is) and data.

- **Writing:** the object is cut in pieces, spread over many machines, and only after that is the metadata row saved. **Saving that row is the moment it exists.** A crash before leaves only garbage, which a cleaner collects.
- **Keeping it safe:** three copies cost 3 times the space. **Erasure coding** 8+4: 8 data pieces and 4 extra, any 8 give the whole back. Loses up to 4 disks for only **1.5 times** the space. Reading when one is missing costs more.
- **Small files:** pack many in one large file with an index, or the disk is busy with file headers.
- **Metadata** is a key-value store sorted by `bucket/key`, split in ranges so that listing is a range read.
- **Rot:** disks change bits silently. Check all checksums in the background all the time, and rebuild what is bad.

**Next:** how fast is repair? Losing data needs a fifth disk to die **before** the first is rebuilt, so spreading pieces over thousands of disks makes repair quick and loss very rare.

### Design a distributed cache like Redis Cluster. *
- **Split:** 16,384 slots, `crc16(key) % 16384`. A map says which node has which slot. The client keeps the map and goes **straight** to the node.
- **Wrong node?** It answers "moved to node 5" and the client updates its map.
- **Moving a slot:** key by key, while asking both during the move.
- **Copies:** each main node has one or two followers. Asynchronous, so a crash can lose the last moment. A cache may.
- **Failover:** other main nodes vote. Nodes without contact to the majority stop taking writes.
- **Memory:** near-LRU. Check 5 random keys and drop the oldest, instead of keeping a full list.
- **Several keys at once** only work in one slot: `{user:42}:cart` and `{user:42}:profile` hash only the part in braces.

**Next:** one thread per shard avoids locks, so one slow command blocks everyone. Forbid `KEYS *`, and break up large values.

### Design a time-series database for metrics. *
**Numbers:** 10 million series every 10 seconds = **1 million points a second**.

- **Squeeze:** times are nearly regular, so store the **change of the change**, mostly 0, one bit. Values are XORed with the last one. 16 bytes become about **1.4**.
- **Write:** to a log and memory, in blocks of 2 hours, then one file that never changes.
- **Find series:** an index from label to series: `service=api` and `region=eu` gives two lists to intersect.
- **Old data:** 10 s for 2 weeks, 5 min for 3 months, 1 h for years. Keep min, max, sum and count, not just the average.
- **Delete:** drop whole blocks.

**The enemy is too many series.** One label with a user id makes millions of series and fills the memory. Set a limit per service and refuse.

### Design a distributed lock and configuration service like ZooKeeper.
Small data, read often, must be **right**. 3 or 5 nodes with Raft, everything in memory plus a log.

- **Write:** through the leader, after a majority. Some thousands per second.
- **Read:** from any node, perhaps slightly old. For certain, ask the leader.
- **Session:** a client sends heartbeats. If it stops, its **temporary keys** vanish. That is how locks are freed and leaders noticed.
- **Watch:** "tell me when this changes", with a version, so a reconnecting client misses nothing.
- **Queue for a lock:** each waiter takes a number and watches only **the one before**. If all watch the lock, 1,000 wake up for one place.
- Each lock has a growing number for **fencing**.

**Next:** why not 100 nodes? Each write needs a majority, so more voters make it slower. Add nodes that only read.

### Design a distributed job scheduler that runs millions of jobs a day. *
**Harder than the simple one:** many at the same second, jobs that depend on others, long ones that die half-way.

- **When:** shard jobs by id. Each shard has a leader that keeps the next ten minutes in a **timing wheel** in memory and reads ahead from the database.
- **Run:** create `(job, planned_time)` with a unique key **before** starting. Two schedulers cannot start the same run twice.
- **Where:** match job needs with free machines. Small queue per priority, fair shares per team.
- **Alive:** the worker renews a lease. If it stops, start again elsewhere with a higher attempt number. The old one, if it wakes, is refused.
- **Steps that depend:** a graph. When a step ends, lower the count of those after it. At zero they start.
- **Long jobs** save their progress, so a restart does not begin at zero.

**Next:** an hour's outage is over and 100,000 runs are late. Run by priority, with a limit per target, and skip those that make no sense any more.

### Design a CDN. *
- **Send the user near:** anycast (the same address everywhere, the network finds the closest) or DNS by location. Anycast also spreads attacks.
- **Inside a site:** consistent hashing on the URL, so each file is on one or two servers and not on all. Memory for hot ones, SSD for the rest.
- **On a miss:** ask a **regional** layer first, then the origin. 200 sites missing one file then cause one request, not 200. Combine equal requests that wait.
- **What to keep:** most files are asked for only once. Store on disk only at the **second** request.
- **Remove everywhere in seconds:** send "version of tag X is now 8" to all sites. Files check it on use, so nothing has to be searched.
- **Large video:** cache in pieces, so jumping forwards loads only what is needed.

**Next:** the origin is down? Keep serving old files. A site is down? It stops announcing its address, and traffic goes to the next one.

### Design DNS, or a service that answers where things are for the whole company.
- **Reads:** millions a second, small, the answer may be a bit old. **Writes:** few.
- Tree with parts in different hands: the root knows who has `.com`, which knows who has `example.com`.
- **Caching at every step** with a TTL does most of the work. "Does not exist" is cached too.
- The main server has the truth and sends changes to many read-only copies, reached by **anycast**.
- **If the source is down,** keep answering with the last known. Wrong for a few seconds beats no answer, since everything depends on it.
- Check every change by machine before it goes out, and roll out in steps. The biggest outages in history were one bad config sent everywhere at once.

## Real-time systems

### Design Google Docs: many people in one document. *
Two people type at position 5 at the same moment. If both just send "insert at 5", their texts differ.

| | How | For | Against |
| Operational transform | The server puts changes in order and **adjusts positions** | Small, proven | Needs a server, rules are hard to get right |
| CRDT | Each letter has an id, so positions do not matter | Works offline, no central order | More data per letter |

```draw
 A: insert "X" at 5 ────────────────▶ server: revision 41
 B: insert "Y" at 5 (based on 40) ──▶ server moves it to **6**: revision 42
                                        └──▶ everyone
```

- **One document, one server process**, found by consistent hashing. It holds it in memory and gives each change its number.
- Save every change to a log first, then confirm. Every 100 or so, save a snapshot, so loading is quick.
- **Your own typing shows at once.** If the server ordered it otherwise, it is adjusted afterwards.
- **Cursors** go by a separate way and are never saved.
- **Offline:** send the waiting changes with the revision they started from.

**Next:** the server dies. Another takes over from snapshot and log, with a higher number so the old one cannot write. 10,000 readers? Only editors are in the live session, others get updates once a second.

### Design a video call service like Zoom. *
| | How | Good for |
| Everyone to everyone | Each sends to all | 2 to 4 people |
| **SFU** | Send once to a server that **passes it on** | Most meetings |
| MCU | Server mixes all into one picture | Weak devices, phone lines. Costly |

**SFU with several qualities:** each person sends low, medium and high. The server gives you high for the one speaking and low for small pictures, depending on your line. In a meeting of 50 you receive about 3 Mbit and not 100.

- **UDP**, since late is useless. Voice gets priority: people accept a frozen picture, not broken sound.
- **Lost packets:** ask again if there is time, or send some extra for repair.
- Servers near the people. Over continents, connect the servers over your own network.
- **Getting through firewalls:** STUN to find the address, TURN to relay for the 10 to 15% where nothing else works.

**Next:** a call with 10,000 listeners: a tree of servers. With 1 million: that is live streaming, some seconds later, over a CDN.

### Design live streaming like Twitch, with chat. *
**Video:** the streamer sends one stream to the nearest server. It is encoded live in several sizes and cut in pieces of 1 to 2 seconds. **CDN** does the rest. Delay is about the length of three pieces; smaller pieces mean less delay and more requests.

**Chat in a room with 500,000 people:**

- Nobody can read 1,000 messages a second. **Sample**: each viewer gets about 20 to 50 per second.
- 5 servers with 100,000 connections each. A message goes once to each **server**, which hands it on.
- Own messages always show. Messages by moderators and paying users always come through.
- Check for bad words before sending out, under 50 ms. Slow mode as a tool for the streamer.

**Numbers:** 500,000 viewers × 5 Mbit = 2.5 Tbit per second. Only possible from the edge.

**Next:** a star goes live and a million people get a message and press it in the same minute. Send those messages spread over some minutes, and put the first pieces at the edges.

### Design a multiplayer game server. *
- **The server decides.** Phones send **what the player does** ("forward, shoot"), never the result. Otherwise people cheat.
- **30 to 60 rounds per second:** collect inputs, calculate, send each player only what is near and what changed. UDP.
- **Hiding delay:** your own movement shows at once and is corrected when the server disagrees. Others are drawn 100 ms in the past, smoothly. For a shot the server **looks back** to what you saw.
- **One match, one process**, all in memory. Placed near the players.
- **Match making:** by skill in a sorted set, with a range that grows as you wait. Groups count as one.
- **Crash:** the match is lost or restarted from a snapshot. Results and bought items are saved properly, by idempotent messages.

**Next:** a world for 10,000 in one place: split into areas with a border where both servers know you, and slow down time if one is overfull.

### Design a system that shows the location of friends live.
- 10 million people share, each every 10 seconds: 1 million changes a second. Only the **newest** counts, in memory with a 5-minute expiry.
- Each user has a **channel**. When I open the map, I listen to my friends' channels. If no one is looking, it costs nothing.
- The sender checks with each friend: is the app open, and are they within a few km? Otherwise do not send.
- Phones save battery: send rarely when still, more often when moving.
- **Privacy is the core:** exact, rough or off per friend. Check when **sending**, not only on the screen. Do not keep a history unless asked to.

### Design a system to send a message to 100 million phones in 10 minutes.
That is **170,000 per second**.

1. Make the list **before**: split users in 10,000 groups of 10,000, saved as files.
2. Put 10,000 small jobs in a queue, not 100 million messages. Each worker takes a group and sends in batches.
3. Apple and Google limit you and sometimes slow down. Adjust the speed to their answers.
4. Save progress per group. After a crash, repeat one group; the message has an id, so the phone shows it once.
5. **The return wave:** if 5% open the app within a minute, that is 80,000 per second. Make the page static, at the CDN, and be ready.
6. A **stop button** that works within seconds. One day you will need it.

## Money and markets

### Design a digital wallet with transfers between users. *
**Rule:** money never appears or disappears, not even in a crash.

**Ledger:** each transfer is two lines that add up to zero. Never change them.

```sql
BEGIN;
UPDATE wallet SET balance = balance - 500 WHERE id = $1 AND balance >= 500;  -- 1 row or stop
UPDATE wallet SET balance = balance + 500 WHERE id = $2;
INSERT INTO ledger (transfer_id, wallet_id, amount)
VALUES ($3, $1, -500), ($3, $2, 500);      -- transfer_id + wallet_id is unique
COMMIT;
```

Lock the **smaller id first**, or A to B and B to A block each other for ever.

**Two wallets on different shards:** take from A into a "**on the way**" account (one shard, one transaction), send an event by outbox, add to B from there, with the transfer id for repeats. At each moment the money is somewhere you can see. If B is closed, it goes back.

**Next:** a shop gets 5,000 payments a second, all on one row. Collect them as ledger lines, and add up to the balance once a second. Adding needs no check; only **taking** does. Amounts are whole numbers in the smallest unit, never floats. A job checks every hour that everything adds up to zero.

### Design a stock exchange. *
**Needs:** answer in under a millisecond, exact order, **the same result every time** you replay it.

```draw
 broker ──▶ gateway ──▶ **sequencer** ──▶ matching engine ──▶ trades
            (limits)    (1, 2, 3 …)   (one thread,          ├──▶ market data
                            │          in memory)           └──▶ clearing
                            │ log, copied
                            └──▶ second engine replays the same orders
```

- **Order book:** for each price a queue, first come first served. Best buy and best sell at the top. Adding, cancelling and matching must not search.
- **One thread per stock.** No locks, no waiting. Millions of orders a second are possible in memory.
- **The sequencer** writes each order in a log with a number. The engine only depends on that log, so a second engine with the same log is in the **same state**, and takes over at once.
- **No clocks and no random** in the engine. Time comes as an input.
- **Fair:** send prices to all at the same moment by multicast.

**Next:** orders that depend on the balance: hold the money **before** the sequencer. Risk limits stop a wild program. A trading halt is also just an order in the log. The order book in code is in the [LLD chapter](#lld-hard).

### Design a flash sale: 1,000 phones, 5 million buyers. *
**999 of 1,000 people must get a no.** So say no early and cheaply.

```draw
 5M users ──▶ CDN: static page with countdown
                 └──▶ **waiting room**: lets in 10,000
                         └──▶ token check ──▶ Redis: **stock − 1** (atomic)
                                                └──▶ queue ──▶ order DB: 1,000 rows
```

1. The page comes from the CDN. The button's address appears only at the start, so nobody calls it before.
2. **Waiting room:** everyone who arrives **before** the start gets a random place. This takes the point out of being a fast bot.
3. `DECR stock`. Below zero: sold out, and all servers remember it locally.
4. Winners have 5 minutes to pay. Otherwise the phone goes back, and the next in line gets it.
5. The database has the last word: `stock > 0` there too, and one per person by a unique key.

**Next:** Redis fails in the middle. Stop the sale, count orders in the database, set the stock to what is left, go on. A pause is better than 1,200 sold. And keep it **apart** from the normal shop.

### Design real-time fraud detection for card payments. *
**You have about 50 to 100 ms**, and every wrong no loses a customer.

- **Facts must be ready:** "payments in the last hour", "new device?", "distance to the last one". A stream job keeps them in a fast store. Asking history at payment time is too slow.
- **Rules, then model:** rules catch the clear cases and can be changed in minutes. A model scores the rest. Result: allow, **ask for proof**, or refuse.
- **Same facts for learning and for use.** Save what the model saw at decision time, otherwise you teach it with knowledge it did not have.
- **The truth comes late:** a complaint arrives after 30 to 60 days. Let a small random share through to learn what would have happened.
- **Too slow or down?** Use rules only, with lower limits.
- **Groups of cheaters:** one device with 40 cards is a graph question. Run it in the background and feed the result back as a fact.

### Design an ad system that picks an ad in 100 milliseconds. *
**Steps:** find fitting ads (100,000 ──▶ 1,000), score quickly (──▶ 100), score well, hold an auction, answer.

- **Find:** an index by place, age and interest, in memory, updated every few seconds.
- **Value:** `chance of a click × price per click`. The highest wins, and often pays just enough to beat the second.
- **Budget:** the hard part. 500 servers each show an ad with ₹100 left. Asking a central counter each time is too slow. Give each server **small slices**, and make them smaller near the end. Going over by 1 to 2% is usual and not billed.
- **Pace:** spread the budget over the day. If it runs too fast, join only some auctions.
- **At most 3 times per person per day:** counter per user and ad in memory.
- **Deadline:** at 80 ms go with the best so far. No ad is better than a slow page.

Clicks go to the ad counter below.

### Design ad click aggregation at 10 billion clicks a day. *
**Numbers:** 115,000 per second, 500,000 at peak. 10 billion × 200 bytes = 2 TB a day.

```draw
 clicks ──▶ **Kafka** ──▶ Flink: remove repeats, count per ad and minute
              │         └──▶ column store ──▶ dashboards
              └──▶ object storage ──▶ nightly batch ──▶ **the bill**
```

- **Time:** use when the **click** happened, not when it arrived. Wait 1 to 2 minutes for late ones, then correct.
- **Repeats:** click id seen in the last 10 minutes, kept in the job's state.
- **Right after a crash:** Flink saves state and position together, and the write **replaces** the row for `(ad, minute, version)`.
- **Hot ad:** count in two steps. First by `ad + random 0 to 15`, then add those up.
- **Questions with many filters** (country, device): store the finest level and add up when asked.

**Next:** stream and batch differ. The batch wins, the difference is watched, and above 0.1% someone looks. A bug in the count? Replay from the raw data into a **new** table, compare, switch.

### Design a global payment provider like Stripe. *
- **One state machine per payment**, stored in one place, each step in a history.
- **Idempotency keys** for customers **and** towards banks.
- **Unknown is a state.** After a timeout, ask the bank; if it does not know, wait for its daily file.
- **Choose the bank** by country, card, price and how well it works right now. If one fails more, move traffic away. A refusal is tried elsewhere only when the reason allows it.
- **Card data** in its own small system with its own network, so strict rules apply to a few servers and not to hundreds.
- **Ledger** with double lines for everything: customer, fee, bank, on the way.
- **Webhooks to customers:** signed, retried for three days, in a list they can fetch.
- **Home region per customer.** For money, waiting 100 ms is better than two truths.

**Next:** a customer's server is slow and their webhooks pile up. One queue per customer, or that one stops all others.

### Design an airline booking system with overbooking and connections.
- **A trip of three flights is sold together or not at all.** Each flight and price class has a count per day. In one database: one transaction, in fixed order. With partner airlines: hold each for some minutes, then confirm, otherwise release. That is a saga.
- **Price classes** are a limit on the same seats: cheap ones stop at 40 even if the plane is empty.
- **Overbooking** is a number per flight from past no-shows. The system allows 186 on 180 seats on purpose.
- **Search** is the heavy part: hundreds of combinations per question, 1,000 searches per booking. Keep prices in a cache and **check again at booking**: "price has changed" is normal.
- **Seat number** is a separate, later step with its own unique key `(flight, seat)`.
- **A cancelled flight** moves 180 people at once. Do it as a job with priorities, not 180 people pressing at once.

## Search, data and machine learning

### Design a web search engine. *
**Index:** for each word a sorted list of pages with positions: `"cat" → [3, 17, 98, …]`.

**Search for two words:** walk both lists together, take pages in both. Start with the shorter.

- **Split by document**, not by word. Each of 1,000 machines has the whole index for its pages. Every search asks all, each returns its top 10, and one merges. Splitting by word would put "the" on one machine.
- **Scoring in steps:** a cheap formula (BM25 plus page importance) for thousands, then a heavy model for the best 200.
- **Stop early:** lists sorted by importance let you stop when nothing better can come.
- **Fresh news:** a small index in memory for the last hour, merged at search time.
- **Tail:** 1,000 machines means always one slow. Send a second request, or go on without it.
- **Cache** of whole results: a third or more of searches are repeats.

**Next:** "people searching for 'apple'": clicks teach what is meant. Results must be worked out again when the index changes, so keep cached ones short.

### Design a recommendation system like the YouTube home page. *
```draw
 100M videos ──▶ **find** 1,000 ──▶ **rank** ──▶ **mix** ──▶ 20
                 several        one      variety,
                 cheap ways     heavy    rules
                                model
```

- **Find:** people like you watched; similar to your last ones; from channels you follow; popular near you; **new ones**. Most use vectors: a user and a video are points, and near means fitting.
- **Rank:** predict several things: will you press, finish, like, or be annoyed? The weights between these are a **product decision**, not a technical one.
- **Mix:** not five of one channel, some surprises, nothing already seen.
- **Facts in real time:** what you watched a minute ago counts more than last month.
- **New user:** country, device, popular. **New video:** show it to some on purpose, and learn.

**How do you know it is better?** Test on old data first, then an **A/B test** on people coming back, not on clicks. Clicks alone reward misleading titles.

**Next:** the model learns from what it showed itself. Keep a small random share, so it sees other things.

### Design vector search over a billion items. *
Comparing with all: 1 billion × 768 numbers = 3 TB to read per question. So accept **nearly right**.

| | Idea | Trade |
| HNSW | Graph with layers, walk towards the target | Very good and fast, needs a lot of memory |
| IVF | Groups; look only in the nearest 20 of 10,000 | Less memory, misses at borders |
| PQ | Squeeze 3 KB to about 64 bytes | 48 times smaller, rough distance |

**At a billion:** IVF + PQ in memory to find 200, then read their full vectors from SSD and sort exactly. Split over machines, ask all, merge.

- **With filters** ("only in stock"): filtering afterwards may leave nothing. If few items fit, filter first and compare all of them.
- **New items** go into a small second index, merged at night. Deleted ones are marked.
- **New model** means all vectors again. Build the new index beside the old one and switch; never mix.
- **Measure recall:** how many of the true top 10 do you find? 95% is typical.

### Design a service that runs a large language model for many users. *
The GPU is the cost, so everything is about keeping it full.

- **Two phases:** reading the prompt (heavy calculation) and writing word by word (heavy memory). The first delays your first word, the second sets the speed after.
- **Changing batches:** requests join and leave **at every word**, not per batch. Several times more throughput, since a short answer does not wait for a long one.
- **Memory:** every running request keeps a cache that grows with its length. That is what limits how many run together. Store it in small pages and reuse the part that is **the same start** in many prompts.
- **Send words as they come** with SSE.
- **Queue:** by priority and expected length. Limit by **tokens**, not by requests.
- **Routing:** send to the server that already has the start of this prompt.
- **When full:** say so early, use a smaller model, or shorten. Do not let people wait a minute in silence.

**Next:** the user closes the page: stop at once, it is costing money. New GPUs need minutes to load a model, so keep some ready.

### Design question answering over a company's own documents (RAG).
1. **Prepare:** read the files, cut into parts of 300 to 800 words at headings, keep title and source, make vectors **and** a normal word index.
2. **Ask:** search both ways (words find names and numbers, vectors find meaning), join, let a second model pick the best 5 to 10.
3. **Answer** only from these, **with sources**. Nothing fits? Say so.

- **Rights:** filter by what this person may read **in the search**, not afterwards. Otherwise the answer tells what the document hides. Update when rights change.
- **Changes** in documents: only the changed parts again, old ones out.
- **Text inside documents can contain orders** to the model. Treat it as data, and give the model no power to act on it.
- **Measure apart:** did search find the right part, and is the answer true to it? Most errors are in the search.

### Design a metrics and alerting system like Datadog. *
```draw
 agents ──▶ gateway ──▶ **Kafka** ──▶ time-series store ──▶ dashboards
                          └──▶ **alert workers** ──▶ join, mute ──▶ phone, chat
```

- **Alerts read the stream**, not the store. They should work even if the store is slow.
- **No data is also an alarm.** A dead server sends nothing, and nothing is never over the limit.
- **Against noise:** must last 5 minutes; a lower limit for going back; group 200 alerts of one cause into one.
- **Duty:** who is on call, confirm within 5 minutes, then the next person.
- **Who watches it?** A small second system in another region. And it must not run on what it watches.
- **Per customer:** limits on series and on heavy questions.

The store is the time-series question above.

### Design a data warehouse pipeline for a company.
- **In:** database changes by CDC, app events by Kafka, outside services by jobs. All raw into object storage, **never changed**. You can always work it out again.
- **Layers:** raw ──▶ clean ──▶ ready for the business, as tables with one meaning of "active customer".
- **Format:** column files (Parquet) in folders by day, with a table format such as Iceberg for safe changes and going back.
- **Jobs replace a whole day**, they do not add. Then running again is safe.
- **Late data:** work out the last 3 days again every night.
- **Tests on data:** number of rows, empties, sums against the source. Stop before wrong numbers reach a report.
- **Personal data:** replace names by keys, and delete one key to forget a person everywhere.

### Design an A/B testing platform.
- **Who sees what:** `hash(test + user) % 1000`, worked out locally. No call, always the same.
- **Several tests at once:** each has its own hash, so they mix evenly. Tests on the same thing share a layer and exclude each other.
- **Log that someone really saw it**, not just that they were in the group. Otherwise the effect is thinned out.
- **Results:** join "saw" with what happened later, per user, then compare. The unit is the **person**, not the click.
- **Check the split:** planned 50/50 but got 50.6/49.4 with a million people? Something is broken. Trust no result.
- **Don't peek:** looking daily and stopping when it looks good makes false winners. Fix the length before, or use methods made for it.
- **Guard numbers:** errors, speed, cancellations. Stop by itself if they get worse.

## Maps, platforms and things

### Design Google Maps: route and arrival time. *
**Map pictures:** cut the world into tiles per zoom level, made in advance, at the CDN. Today the phone draws them from shapes, which is smaller.

**Route:** a plain Dijkstra over a continent visits millions of crossings. Make it faster by **preparing**:

- **Short cuts:** in advance, add direct links that jump over unimportant crossings. A question then looks at some hundred to a thousand, in milliseconds.
- **Areas:** roads are cut in cells, with times between the exits of each cell. When traffic changes, only that cell is worked out again. This fits live traffic better.

**Traffic:** phones send positions without names. Fit them to roads, average per piece of road and minute.

**Arrival time:** sum of pieces, using traffic **as it will be when you get there**, from history. A model corrects the rest.

**Next:** if you send everyone the same way round a jam, you make a new jam. Spread them. And a closed road must be known in minutes: reports plus "nobody is driving here any more".

### Design a system for 10 million IoT devices. *
- **MQTT** over a connection that stays open: small and good on weak lines. 10 million ÷ 100,000 per server = 100 servers.
- **Each device has its own certificate**, may only write to its own topic, and can be blocked alone.
- **Data in:** Kafka ──▶ time-series store and rules ("over 80 degrees").
- **Orders to a device that is asleep:** save **the wanted state** ("on") beside the **reported** one. When it wakes it compares and acts. Better than a queue of old orders.
- **Updates:** signed, 1% first, then more. Two places for software: if the new one does not start, the old one does. You cannot visit 10 million devices.
- **After a power cut** all come back at once. Random waits in the device, and a limit at the door.
- **Clocks** are wrong. Save both the device's time and arrival.

### Design a platform for many business customers (multi-tenant SaaS). *
| | Separation | Cost | For |
| Shared tables, `tenant_id` | In the code | Lowest | Thousands of small ones |
| A schema each | Medium | Medium | Hundreds |
| A database each | Strong | High | Banks, very large ones |

Do **a mix**: most shared, large ones alone, the same code for all. A map says who lives where.

- **Forgetting the filter once is a data leak.** Row-level security in the database, and the tenant from the login, never from the request.
- **The noisy neighbour:** limits per tenant for requests, jobs and heavy questions. Fair queues: take one from each in turn.
- `tenant_id` first in every key and index. It also makes moving and deleting a tenant easy.
- **Own fields:** JSON column with indexes for those that are searched.
- **Own keys:** a customer who can withdraw their key can make their data unreadable.
- Roll out in groups of tenants, large ones last.

### Design a CI/CD system like GitHub Actions.
- **Start:** webhook ──▶ read the file ──▶ a graph of steps ──▶ those ready go in the queue.
- **Runners:** a **new virtual machine per job**, thrown away. Strangers' code. Keep some warm, so it starts in seconds.
- **Secrets** only for trusted branches, never for changes from outside. Hide them in logs, and better: short-lived access for this one job instead of stored keys.
- **Cache** by hash of the lock file. Saved per branch, or someone can poison yours.
- **Logs live:** pieces to a stream and to storage, so a late viewer gets all.
- **Fair:** limit per account, then take turns.
- **Lost runner:** no heartbeat, run again. **Deploy steps** are not safe to run twice, so do not repeat those by yourself.
- **Morning peak** Monday 10 o'clock: scale by length of the queue.

### Design a rate limiter that works across the whole world.
"1,000 a minute per customer", with servers on four continents. Asking a central counter costs 150 ms per request, which is more than the request itself.

- **Each region has a share**, for example 400/300/200/100, adjusted every few seconds by use. Exact enough, and no waiting.
- **Or count locally and tell the others** every second. Allows some too many for a moment. Fine against abuse.
- Inside a region: every server takes **small batches** of permits from Redis, so it does not ask each time.
- **Must never go over** (paid quotas)? Then count from the log for the bill, and use the limiter only as a brake.

Ask: what does it cost if 5% too many get through? Nearly always nothing, so choose the fast one.

### Design unique usernames for a billion people.
- **Truth:** a table with the name in **lower case and normalised** as its key, split by hash of the name. A unique key decides who was first. Nothing else can.
- **"Is it free?" while typing:** a Bloom filter in memory says "certainly free" or "probably taken", without asking the database. The real check is when you press the button.
- **Two people at the same moment:** both see "free", one insert succeeds, the other gets a kind message with suggestions.
- **Changing your name:** insert the new one, point to the user, and **keep the old one blocked** for some weeks, so nobody takes over your identity.
- **Look-alikes:** Cyrillic "а" for Latin "a". Map to one form and check that too.
- Several regions: one home region per name by its hash. Sign-up can wait 150 ms.

### Design TikTok's "for you" feed and why it starts so quickly.
- **Start quickly:** the app has the first seconds of the next 3 to 5 videos **before** you swipe. Start with a low size, then go up.
- **What next:** as in recommendations, but the signal is strong: every video is watched or skipped within seconds. Send this to the facts store in real time, and have the **next list** of 10 reflect it.
- **New videos:** show to about 300 people. If enough watch to the end, 3,000, then 30,000. So an unknown person can become big, and weak ones cost little.
- **Seen:** never twice. Bloom filter per person, for some months.
- **Costs:** traffic is the largest. Best encoding for the most watched only. Less loading ahead on mobile data.
- **Against a narrow view:** mix in other topics on purpose, and let people reset.

### Design a web-based code editor with live collaboration and a terminal.
- **Each project gets a small virtual machine** with a disk. Put to sleep when unused; wake from a memory snapshot in about a second.
- **Files:** shared by CRDT or operational transform as in Google Docs. The machine is one more participant, and writes to disk.
- **Terminal:** WebSocket to a process. Output is kept, so that after a reconnect you see what happened.
- **Language help** runs in the machine, near the files.
- **Show my web page:** `3000-abc.example.dev`, a proxy checks rights and wakes it up. Use a **separate domain**, so strangers' code cannot read your login.
- **Abuse:** mining and attacks. Limits on computing and network, new accounts are watched.
- **Save** every change to a store outside the machine, so that losing it loses nothing.

## Judgement questions

### Design for 10 times the load, with only three months. Where do you start? *
1. **Find what breaks first.** Test with copied real traffic until something gives. It is nearly always the database, a lock, or an outside service, not the app servers.
2. Work out room per part: "database at 35%, good for 2.8 times".
3. **Cheap first:** indexes, caching, larger machines, read copies, jobs out of the request.
4. **Then one large change,** the one for the true limit: for example sharding one table.
5. Agree on what may be **switched off**.
6. Write to providers now: their limits take weeks to raise.
7. Test again every week, and **dress rehearsals** before the date.

Rewriting everything is not on the list. In three months that gives you two half systems.

### The cloud bill doubled and traffic did not. How do you find out why? *
- **Split it up** by service, then by team and feature. Find **when** it began and what was released that day.
- **The usual ones:** traffic between zones and out to the internet; logs at debug level; forgotten test systems; storage nobody cleans; databases sized for one peak; a retry loop.
- **Work out cost per action**, such as per order. If that is steady, you have grown. If not, something is wasteful.
- **Order of work:** turn off the unused, right sizes, expiry rules for storage, long-term prices for the steady part, and only then change the design.
- **So that it stays:** a label on everything, an alert for jumps, and cost shown on the team's own dashboard.

### Build it yourself or buy it?
**Build** what makes you different, **buy** what everyone has. Login, payments and email are solved. Your matching algorithm is not.

Count all costs: building is about a fifth, running it for five years is the rest. Count also the risk of buying: price rises, limits, leaving. Keep an **own thin layer** in front, so changing it touches one place. And ask: if this breaks at 3 in the morning, do we want to be the ones who can fix it?

### The team wants microservices, Kubernetes and Kafka for a product with 500 users. What do you say? *
Ask which **problem** each one solves, and whether you have it now.

For 500 users: one app, one Postgres, one server plus a spare, object storage, a managed host. It costs little, anyone can understand it, and it serves 100,000 users. A jobs table in Postgres is the queue.

Keep the way open **at no cost**: clear modules, no state in the server, ids that work across databases. Write down when to change: "when jobs pass 500 per second, we take a real queue". This answer shows more experience than a large diagram.

### How do you decide between consistency and availability for a real feature?
Ask what each mistake costs.

| Feature | Wrong answer | No answer | Choose |
| Cash machine, offline | Some are overdrawn, with a small limit | Customer is angry, today | Available, up to a limit |
| Last seat | Two people, one seat | Try again | Consistent |
| Shopping cart | An item comes back | Lost sale | Available |
| Change of rights | Someone sees what they should not | Wait a moment | Consistent |

The cash machine shows that even banks choose availability, and **limit the damage** instead. That third way, "go on but with a limit", is often the best answer.

### What would you do differently if you designed this again? *
The interviewer wants to hear that you see the weak points. Have three ready, each with **when** it would hurt:

- **The assumption:** "I assumed 100 to 1 for reads. If writes grow, the feed lists get expensive."
- **The simple part:** "One scheduler with a standby. Above 10,000 jobs a minute I would split it."
- **What you skipped:** "I did not cover deleting a user's data. It touches the index, backups and the warehouse, and it is required by law."

Then say what you would **measure** first in production. Ending with your own criticism is stronger than defending every box.
