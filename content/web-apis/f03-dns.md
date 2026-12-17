title: DNS, the Internet's Phone Book

Computers find each other by IP address, but people type names. DNS is the system that turns a name like example.com into an address, and it does it with a chain of servers and a lot of caching.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Domain name | A name people can read, like `www.example.com` |
| IP address | The number a computer is reached at, like `93.184.215.14` |
| Resolver | The server that does the lookup for you (your ISP's, or `8.8.8.8`, `1.1.1.1`) |
| Root server | Knows where each ending (`.com`, `.org`, `.in`) is looked after |
| TLD server | Knows which name servers look after each name under its ending |
| Authoritative server | Holds the real records for a domain and gives the final answer |
| Record | One fact about a name: `A`, `AAAA`, `CNAME`, `MX`, `TXT`, `NS` |
| TTL | Time to live: how many seconds an answer may be kept in a cache |
| Port | DNS uses port 53, over UDP for most questions and TCP for big answers |

> remember Words first: a **name server** is any server that answers DNS questions. A **zone** is the part of the naming tree one organisation looks after, like everything under `example.com`. A **cache** is a short-term memory of answers already found, so the same question is not asked twice.

## What DNS does

Every device on the internet is reached by its **IP address**, a number. Numbers are hard to remember and they change when a site moves to a new server, so we use **names** instead. Before your browser can send a single byte to `example.com`, it must find out which address that name points to. That lookup is DNS.

Think of it as a phone book that nobody keeps in one place. No single server knows every name. Instead the names form a tree, read from right to left:

- the **root** at the top (written as a final dot: `example.com.`)
- the **top-level domains** (TLDs) under it: `com`, `org`, `in`, `dev`
- the **domains** people register under those: `example.com`
- any **subdomains** the owner adds: `www.example.com`, `api.example.com`

Each level only knows who looks after the level below it. Finding an address means walking down the tree.

### Which part of a name is the top-level domain in `api.shop.example.co.uk`?
level: easy
options: `api` | `example` | `co.uk` | `uk`
answer: d
1. DNS names are read from right to left; the right-most label is the top-level domain.
2. The right-most label is `uk`, so `uk` is the TLD. `co.uk` is a second-level name under it that works like an ending for companies.
3. `example.co.uk` is the registered domain, and `shop` and `api` are subdomains its owner added.
why: The tree starts at the right. Each dot moves one level further from the root.

### Why do we need DNS at all, if every server already has an IP address?
level: easy
options: IP addresses are secret | People remember names, and a name can point to a new address without anyone changing what they type | Browsers cannot use IP addresses | DNS makes pages load faster than an IP address would
answer: b
1. Browsers can use IP addresses directly (try `http://93.184.215.14`), so it is not about what is possible.
2. The two real reasons are people and change: names are easy to remember, and a site can move servers by changing its record while everyone keeps typing the same name.
3. A DNS lookup adds time, it never saves it, which is why the answers are cached.
trap: DNS does not make anything faster. Caching makes DNS itself fast.

## A lookup, step by step

When you type `www.example.com`, your computer does not walk the tree itself. It asks one server, the **recursive resolver**, to do it. The resolver may then ask three more servers. Step through it:

```sim flow
title=looking up www.example.com for the first time
parties=Browser|Resolver|Root|.com TLD|example.com NS
steps=Browser: checks its own cache :: The browser, then the operating system, look in their own short-term memory first. Nothing there.|Browser>Resolver: www.example.com? :: Your computer asks its resolver, usually your ISP's or a public one like 1.1.1.1, over UDP port 53.|Resolver: checks its cache :: The resolver has not seen this name recently, so it must find the answer.|Resolver>Root: www.example.com? :: The resolver starts at the top. Its address list of the 13 root names is built in.|Root>>Resolver: ask the .com servers :: The root does not know the answer, but it knows who looks after .com. This is a referral, not an answer.|Resolver>.com TLD: www.example.com? :: The resolver asks a .com server.|.com TLD>>Resolver: ask ns1.example.com :: The TLD knows which name servers the owner of example.com chose when they registered it.|Resolver>example.com NS: www.example.com? :: The resolver asks the authoritative name server, which holds the real records.|example.com NS>>Resolver: A 93.184.215.14, TTL 3600 :: The final answer, with a TTL: keep this for up to an hour.|Resolver>>Browser: 93.184.215.14 :: The resolver stores the answer and passes it on. Now the browser can open a connection to that address.
```

Two kinds of question are hiding in there:

- **Recursive**: "find me the answer, however many servers it takes." Your computer asks its resolver this way.
- **Iterative**: "tell me the answer or tell me who to ask next." The resolver asks the root, TLD and authoritative servers this way, and they reply with **referrals**.

> tip Why it is still fast: the second person who asks for `www.example.com` gets the answer straight from the resolver's cache, and the resolver almost never needs the root, because it already knows where the `.com` servers are.

### In a first-time lookup of `www.example.com`, which server actually holds the A record?
level: easy
options: The root server | The `.com` TLD server | The authoritative name server for example.com | Your recursive resolver
answer: c
1. The root only knows who runs each ending, and gives a referral to the `.com` servers.
2. The `.com` servers only know which name servers example.com uses, and give a referral to them.
3. The authoritative server for example.com is where the owner keeps its records, so it gives the final answer.
4. The resolver passes the answer on and caches it, but it does not own it.

### Your laptop asks its resolver one question and gets one answer. How many name servers did the resolver itself ask, if nothing was cached?
level: medium
options: 1 | 2 | 3 | 4
answer: c
1. With an empty cache the resolver must walk the whole tree.
2. It asks the root (referral to `.com`), then a `.com` TLD server (referral to example.com's name servers), then the authoritative server (the answer).
3. That is 3 servers. The laptop only ever talks to the resolver.
why: Recursive for the client, iterative for the resolver: one question in, three questions out.

## Records: the facts a name can hold

A domain's zone is a list of **records**. Each record has a name, a type, a value and a TTL.

| Type | Points a name to | Example |
| --- | --- | --- |
| `A` | an IPv4 address | `example.com A 93.184.215.14` |
| `AAAA` | an IPv6 address | `example.com AAAA 2606:2800:21f:cb07::1` |
| `CNAME` | another name (an alias) | `www.example.com CNAME example.com` |
| `MX` | the mail servers, with a priority | `example.com MX 10 mail.example.com` |
| `TXT` | any text, often proof of ownership | `example.com TXT "v=spf1 include:_spf.google.com ~all"` |
| `NS` | the name servers for a zone | `example.com NS ns1.example.com` |
| `SOA` | the zone's main details and timers | one per zone |

A few rules that interviews like to ask about:

- A `CNAME` says "this name is really that other name". The resolver then looks up the other name too.
- A name that has a `CNAME` cannot have any other record. That is why the bare domain `example.com` cannot normally be a `CNAME`: it must have `NS` and `SOA` records. Many DNS hosts offer an `ALIAS` or "CNAME flattening" to get around it.
- `MX` records point to **names**, never straight to IP addresses, and the lowest number is tried first.

You can ask DNS yourself with `dig` (or `nslookup` on Windows):

```bash looking up records yourself
dig example.com A +short          # just the IPv4 address
dig www.example.com               # the full answer, with the TTL in the second column
dig example.com MX +short         # the mail servers
dig +trace www.example.com        # walk the tree yourself: root, then .com, then example.com
dig @1.1.1.1 example.com          # ask a particular resolver
```

### A site wants `shop.example.com` to always follow wherever `shops.provider.net` points. Which record fits?
level: easy
options: `A` | `CNAME` | `MX` | `TXT`
answer: b
1. An `A` record would hold one fixed IP address, which goes stale when the provider moves.
2. A `CNAME` makes `shop.example.com` an alias of `shops.provider.net`, so every lookup follows the provider's own records.
3. `MX` is for mail and `TXT` holds text, so neither fits.

### Which of these is not allowed?
level: medium
options: `www.example.com CNAME example.com` | `example.com CNAME other.net`, with example.com also holding NS and SOA records | `example.com MX 10 mail.example.com` | `example.com AAAA 2001:db8::1`
answer: b
1. A name with a `CNAME` may not hold any other record, because a CNAME means "everything about this name lives over there".
2. The bare domain always holds the `NS` and `SOA` records of its zone, so it cannot also be a `CNAME`.
3. The other three are ordinary records.
shortcut: CNAME at the bare domain: no. Use ALIAS or CNAME flattening if your DNS host offers it.

### You change your site's A record. Some users still reach the old server for a while. Why?
level: easy
options: DNS changes need a restart of every server | Resolvers and browsers keep the old answer in their caches until its TTL runs out | The root servers update once a day | The new IP address is not valid yet
answer: b
sim: f03-cache ttl=3600 gap=300 change=yes
1. Every resolver that looked up the name before the change stored the old answer with its TTL.
2. Until that TTL runs out, the resolver keeps handing out the old address without asking anyone.
3. So the change "spreads" only as caches expire. This is what people call DNS propagation.

## Caching and the TTL

Every answer carries a **TTL** in seconds. Anyone who stores the answer (the browser, the operating system, the resolver) may keep it for that long and must then ask again. Move the sliders and switch on a move to a new IP:

```sim f03-cache
ttl=300
gap=60
```

The TTL is a trade-off you choose:

| TTL | Good | Bad |
| --- | --- | --- |
| Long (hours, a day) | Fewer lookups, faster pages, less load on your name servers | A change of address takes as long to reach everyone |
| Short (30 to 300 s) | Changes and failovers reach users quickly | More lookups, slightly slower first visits |

> tip Planning a move: lower the TTL to about 60 s a day or two before you change servers, wait for the old long TTL to run out, make the change, then raise the TTL again.

> trap Not everything obeys: some resolvers and apps keep answers longer than the TTL says, so a few users may lag behind even after it runs out. Keep the old server running for a while after a move.

### A record has a TTL of 600. A resolver cached it at 10:00:00. At what time must it ask again?
level: easy
options: 10:06:00 | 10:10:00 | 10:60:00 | 11:00:00
answer: b
1. The TTL is in seconds: 600 s.
2. 600 s is 10 minutes, so the answer may be used until 10:10:00, and must be looked up again after that.

### Visitors arrive every 60 s and the TTL is 300 s. Of 10 visits, how many reach the name servers?
level: medium
options: 1 | 2 | 5 | 10
answer: b
check: len([t for t in range(0, 600, 60) if t % 300 == 0])
sim: f03-cache ttl=300 gap=60
1. The first visit (0 s) finds nothing cached, so it is looked up. The answer is good until 300 s.
2. Visits at 60, 120, 180 and 240 s are answered from the cache.
3. At 300 s the answer has run out, so that visit looks it up again, and the answer lasts to 600 s.
4. Visits at 360 to 540 s are from the cache. That is 2 lookups in 10 visits.

## DNS in real systems

DNS does far more than find one server:

- **Load spreading:** a name can return several `A` records, and clients pick among them (round-robin DNS).
- **Geo DNS and CDNs:** the authoritative server answers with the address of the data centre nearest to the resolver asking.
- **Failover:** health checks remove a dead server's address; a short TTL makes users move off it fast.
- **Ownership proof:** services ask you to add a `TXT` record to prove you control a domain (for TLS certificates, email, search consoles).

And it has weak spots worth knowing:

- Plain DNS is **not encrypted**, so anyone on the path can see which names you look up. **DNS over HTTPS** (DoH) and **DNS over TLS** (DoT) fix that.
- **Cache poisoning** means tricking a resolver into storing a false answer. **DNSSEC** signs records so a resolver can check they are real.

### A company serves users from Mumbai and Frankfurt. How can DNS send each user to the nearer one?
level: medium
options: Two CNAMEs on the same name | The authoritative server answers differently depending on where the question comes from | A longer TTL | Users type a different name for each city
answer: b
1. One name can give different answers to different askers. This is called geo DNS, or latency-based routing.
2. The authoritative server looks at where the resolver is (or the client subnet it passes on) and returns the nearer data centre's address.
3. Two CNAMEs on one name are not allowed, and the TTL only decides how long an answer is kept.

## Interview questions

### What happens, step by step, when you look up a domain name? *
level: easy
Start at the client and walk outwards:

1. The browser checks its own DNS cache, then asks the operating system, which checks its cache and the `hosts` file.
2. If nothing is cached, the OS sends the question to the configured **recursive resolver** (from your network settings, often your ISP's or a public one like `1.1.1.1`), over UDP port 53.
3. The resolver checks its cache. If it has no answer, it asks a **root server**, which replies with a referral to the TLD servers (for `.com`).
4. It asks a **TLD server**, which replies with a referral to the domain's **authoritative name servers**.
5. It asks the authoritative server, which returns the record (say an `A` record) with a **TTL**.
6. The resolver caches the answer for the TTL and returns it; the OS and browser cache it too.

Then mention the two kinds of query: the client's question is **recursive** ("get me the answer"), and the resolver's questions are **iterative** ("answer, or tell me who to ask").

### What is a TTL, and how would you choose one? *
level: medium
A **TTL** (time to live) is the number of seconds a DNS answer may be cached by resolvers, operating systems and browsers before it must be looked up again.

It is a trade-off between **speed and load** on one side and **how fast changes reach users** on the other:

- A long TTL (hours) means fewer lookups and less load on your name servers, but a change of address takes hours to reach everyone.
- A short TTL (60 s or less) lets failover and moves happen quickly, at the cost of more lookups.

A good answer adds the practice: keep stable records at an hour or more, keep records you may fail over at 60 to 300 s, and lower a TTL a day before a planned move, then raise it again afterwards.

### What is the difference between an A record and a CNAME?
level: easy
- An **A record** maps a name straight to an IPv4 address (`AAAA` for IPv6).
- A **CNAME** maps a name to **another name**. The resolver then looks that name up too, so a CNAME costs an extra lookup if the target is not cached.

Use a CNAME when you want a name to follow someone else's addresses, such as pointing `www.example.com` or `shop.example.com` at a CDN or SaaS provider.

Rules worth saying out loud: a name with a CNAME cannot have any other records, so the bare domain (`example.com`, which must hold `NS` and `SOA`) cannot be a CNAME. DNS hosts work around it with `ALIAS`, `ANAME` or "CNAME flattening", which look up the target and serve the result as an `A` record.

### Why does DNS mostly use UDP, and when does it use TCP?
level: medium
Most DNS questions and answers are tiny and fit in one packet. **UDP** sends that one packet with no connection set up, so a lookup takes one round trip instead of the three or more a TCP handshake would add. If a packet is lost, the client simply asks again after a short wait.

DNS switches to **TCP** (still port 53) when:

- the answer is too big for one UDP packet (the server sets a "truncated" flag and the client retries over TCP), which happens with many records or DNSSEC signatures;
- whole zones are copied between name servers (**zone transfers**);
- encrypted DNS is used: DNS over TLS runs on TCP port 853, and DNS over HTTPS runs inside ordinary HTTPS.

### You moved your site to a new server, but some users still reach the old one. Explain and fix it.
level: medium
The old address is still sitting in caches. Every resolver, operating system and browser that looked up the name before the change keeps the old answer until its **TTL** runs out, so the new record reaches users gradually as caches expire. That is what "DNS propagation" means: nothing is pushed out, old answers simply age away.

What to do:

- Check what different resolvers see: `dig @1.1.1.1 example.com` and `dig @8.8.8.8 example.com`, and the authoritative answer with `dig +trace`.
- Keep the old server running (or make it forward to the new one) until the old TTL has passed, plus some margin for resolvers that keep answers too long.
- Next time, lower the TTL to about 60 s a day or two before the move, so the switch takes a minute instead of hours.

### How can DNS help with load balancing and failover, and what are its limits?
level: hard
DNS can spread users across servers in several ways:

- **Round-robin**: return several `A` records; clients use one of them, so load spreads roughly evenly.
- **Weighted** answers send more users to bigger servers.
- **Geo or latency-based** answers send each user to the nearest data centre.
- **Health-checked failover**: the DNS provider stops returning a server's address when its health check fails.

The limits come from caching and from DNS knowing nothing about the connection:

- Caches keep old answers until the TTL expires, and some keep them longer, so failover is never instant.
- DNS cannot see how busy each server is, or move a user who is already connected.
- Clients choose among several records in their own way, so the split is rough.

That is why DNS is usually the first, coarse layer (pick a region or data centre), with a real **load balancer** behind each address doing fine-grained, health-aware balancing.

### What are DNS cache poisoning, DNSSEC and DNS over HTTPS?
level: hard
Plain DNS has two weaknesses: answers are **not signed**, and questions are **not encrypted**.

- **Cache poisoning**: an attacker gets a resolver to accept a forged answer (for example by racing the real reply with guessed transaction IDs), so everyone using that resolver is sent to the attacker's address until the TTL runs out. Resolvers fight it with random source ports and IDs.
- **DNSSEC** adds signatures to records, with a chain of trust from the root down. A validating resolver can prove an answer is real and unchanged. It does **not** hide what you look up.
- **DNS over HTTPS (DoH)** and **DNS over TLS (DoT)** encrypt the path between you and your resolver, so people on your network cannot read or change your lookups. They do **not** prove the resolver's answer is true; that is DNSSEC's job.

Even with a poisoned DNS answer, **HTTPS** still protects you: the fake server cannot show a valid certificate for the real name, so the browser refuses the connection.
