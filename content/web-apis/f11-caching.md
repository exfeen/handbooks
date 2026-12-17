title: Caching, CDNs, Proxies and Load Balancers

The fastest request is the one never sent. This chapter follows a response through every box between a browser and your server: the browser's cache, a CDN, proxies and load balancers, and the headers that tell each of them what it may keep.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Cache | A store of earlier responses, used again instead of asking the server |
| Private cache | One user's cache, in the browser |
| Shared cache | A cache many users go through: a CDN, a company proxy, a reverse proxy |
| Fresh / stale | Fresh: young enough to use without asking. Stale: must be checked first |
| `Cache-Control: max-age=N` | Fresh for N seconds, in any cache |
| `s-maxage=N` | Fresh for N seconds in shared caches only; overrides `max-age` there |
| `no-cache` | May be stored, but must be checked with the server before **every** use |
| `no-store` | Must not be stored anywhere |
| `private` / `public` | Only the browser may store it / shared caches may store it too |
| `immutable` | Will never change while fresh: do not even check on reload |
| `stale-while-revalidate=N` | For N seconds after going stale, serve the old copy and refresh in the background |
| `Expires` | The old way: a fixed date. Ignored when `max-age` is present |
| `ETag` / `If-None-Match` | A version tag for a response / "send it only if the tag changed" |
| `Last-Modified` / `If-Modified-Since` | The same idea with a date |
| `304 Not Modified` | "Your copy is still good": headers only, no body |
| `Vary` | Which request headers change the response, so they become part of the cache key |
| Cache busting | Put a hash of the content in the file name, so a new version is a new URL |
| CDN | Content delivery network: caches in many cities (edges) in front of your server (the origin) |
| Forward proxy | Sits in front of **clients** and acts for them |
| Reverse proxy | Sits in front of **servers** and acts for them |
| Load balancer | Spreads requests across servers: L4 sees connections, L7 sees HTTP |

> remember Words first: the **origin** (in caching) is your real server, the one that makes the response; everything else only copies it. A **hit** means a cache answered; a **miss** means it had to ask further. To **revalidate** is to ask the server "is my copy still current?" and get either a short `304` or a new copy. A **TTL** (time to live) is how long a copy may be used. A **PoP** (point of presence) is one CDN location, a building full of servers in one city.

## Why cache, and where

A response from your server to a user in another country costs a lot: a DNS lookup, a TCP and TLS handshake, a few round trips of 100 ms or more each, your server's CPU and database time, and bandwidth you pay for. If the same response was already fetched once, all of that can be skipped by keeping a copy closer to the user.

Copies can be kept at several places along the way:

| Where | Who shares it | Example |
| --- | --- | --- |
| Browser cache | One user | The memory and disk cache in Chrome or Safari |
| Forward proxy | Everyone in an office or school | A company's outgoing proxy |
| CDN edge | Everyone in a region | Cloudflare, Fastly, CloudFront, Akamai |
| Reverse proxy | Everyone using the site | nginx or Varnish in front of your app |
| Application cache | Your servers | Redis holding database results (not an HTTP cache) |

The first four are **HTTP caches**: they speak HTTP and obey the same headers. The last is a cache your own code manages, and it is a different subject.

Every HTTP cache asks the same two questions about a response:

1. **May I store it?** Decided by `Cache-Control` (`no-store`, `private`), the method (normally only `GET` and `HEAD` are cached) and the status code.
2. **Is my copy fresh?** A copy is fresh while its **age** is less than its **lifetime** (from `max-age`, `s-maxage` or `Expires`). Fresh copies are used at once. Stale copies must be revalidated first.

> trap No header is not the same as "do not cache": if a response has no `Cache-Control` and no `Expires` but has a `Last-Modified` date, caches may guess a lifetime themselves, commonly 10% of the time since it was last modified. A page changed 10 days ago may be kept for a day. Always say what you mean.

### A response has no Cache-Control or Expires header, but has a Last-Modified date 30 days ago. What may a browser do?
level: medium
options: Never store it | Store it, but check with the server before every use | Store it and use it for a while without asking, guessing a lifetime from the Last-Modified date | Store it forever
answer: c
1. With no explicit lifetime, HTTP lets caches work one out themselves. This is called **heuristic freshness**.
2. A common rule is 10% of the time since the last change: 10% of 30 days is 3 days.
3. So the browser may show a 3-day-old copy without asking, which surprises people who forgot to send headers.
why: Missing headers mean "caches decide", not "no caching".

## Cache-Control, directive by directive

The server tells every cache what to do with one header, `Cache-Control`, a comma-separated list of **directives**:

```http a response a CDN and the browser may both keep for an hour
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: public, max-age=3600
ETag: "v7"
```

What each directive means, and who obeys it:

| Directive | Meaning |
| --- | --- |
| `max-age=600` | Fresh for 600 s from when the server made it, in every cache |
| `s-maxage=86400` | Fresh for a day in **shared** caches (CDNs, proxies); browsers ignore it |
| `no-cache` | Store it, but revalidate before every use. Despite the name, it caches |
| `no-store` | Do not write it anywhere: not to memory beyond the request, not to disk |
| `private` | Only a private (browser) cache may store it |
| `public` | Shared caches may store it, even in cases they normally would not (a request with `Authorization`) |
| `must-revalidate` | Once stale, never use it without a successful check, even if the server is down |
| `immutable` | It will not change while fresh: skip the check even when the user reloads |
| `stale-while-revalidate=60` | For 60 s after it goes stale, answer with the old copy and fetch a new one in the background |
| `stale-if-error=86400` | If the server fails, the stale copy may be used for a day |

Build a header and see what each cache does with it:

```sim f11-builder
```

> trap no-cache still caches: `no-cache` does not mean "do not cache". It means "cache, but always ask first". The directive that forbids storing is `no-store`. Mixing them up is one of the most common caching bugs, and a favourite interview question.

`Expires: Wed, 21 Oct 2026 07:28:00 GMT` is the HTTP/1.0 way to give a lifetime: a fixed date and time. It breaks when clocks disagree, so `max-age` (a number of seconds) replaced it, and if both are present, `max-age` wins.

Responses to requests that carry an `Authorization` header are treated as personal: shared caches will not store them unless the response says `public` or `s-maxage`. For pages with personal data, say so anyway: `Cache-Control: private, no-cache` or `no-store`.

### Your API returns each user's account balance. Which header is safest if a CDN sits in front of it?
level: easy
options: `Cache-Control: public, max-age=60` | `Cache-Control: s-maxage=60` | `Cache-Control: private, no-store` | No Cache-Control header at all
answer: c
sim: f11-builder who=no-store
1. A balance is personal and changes often. If a shared cache stored it, the next user to ask the same URL could get someone else's balance.
2. `public` and `s-maxage` both invite the CDN to store it, which is the bug.
3. No header at all lets caches guess, which is not safe either.
4. `private, no-store` keeps it out of every cache. (`no-store` alone is enough; `private` makes the intent clear to a reader.)

### A developer sets `Cache-Control: no-cache` on the home page and complains it is still being cached. What is going on?
level: medium
options: The CDN is ignoring the header | `no-cache` allows storing; it only forces a check with the server before each use | The browser needs `Pragma: no-cache` too | `no-cache` only works with HTTP/2
answer: b
1. `no-cache` tells caches they may keep the page but must revalidate it every time.
2. So a copy sits in the cache, and the browser sends `If-None-Match`; the server can answer `304` and the stored copy is shown.
3. That is usually what you want for HTML: always current, cheap when nothing changed. If storing is truly forbidden, use `no-store`.
trap: The name suggests "do not cache". Read it as "do not use the cache without checking".

### A response says `Cache-Control: max-age=60, s-maxage=3600`. A user's browser and a CDN both fetched it at 12:00. At 12:30, what do they do?
level: medium
options: Both use their copies | The browser checks with the server; the CDN uses its copy | The browser uses its copy; the CDN checks with the server | Both check with the server
answer: b
sim: f11-path cc=s-maxage maxage=60 age=1800
1. The browser ignores `s-maxage` and uses `max-age=60`: after 60 s its copy is stale, so at 12:30 (1,800 s) it must revalidate.
2. The CDN is a shared cache, so `s-maxage=3600` overrides `max-age` for it: its copy is fresh for an hour.
3. So the browser's check goes to the CDN, and the CDN answers it from its fresh copy without bothering the origin.
why: s-maxage lets you cache longer at the CDN, which you can purge, than in browsers, which you cannot.

## Validators: ETag, Last-Modified and 304

When a copy goes stale it is often still correct: the file did not change. Sending the whole thing again would waste bandwidth, so HTTP lets a cache ask "has it changed?" with a **conditional request**. To make that possible, the server gives each response a **validator**:

- `ETag: "v7"`: an opaque tag for this exact version, often a hash of the body. `W/"v7"` is a **weak** tag: "the same meaning", not "the same bytes" (Express sends weak tags by default).
- `Last-Modified: Tue, 15 Dec 2026 10:00:00 GMT`: when it last changed. Only accurate to the second.

The cache sends the validator back, and the server answers `304 Not Modified` with no body if nothing changed:

```sim flow
title=revalidating a stale copy with an ETag
parties=Browser|Server
steps=Browser>Server: GET /app.css :: The first visit. The browser has nothing cached.|Server>>Browser: 200, ETag "v7", 40 KB :: The full file, with Cache-Control: max-age=60 and a version tag.|Browser: keeps it 60 s :: For a minute the browser uses its copy without asking anyone.|Browser>Server: If-None-Match: "v7" :: The copy is now stale. Instead of asking for the file, it asks: is "v7" still the current version?|Server: compares tags :: The current file still hashes to "v7", so nothing changed.|Server>>Browser: 304 Not Modified :: Headers only, no body: a few hundred bytes instead of 40 KB. The copy is fresh again for another 60 s.
```

```http the conditional request and its answer
GET /app.css HTTP/1.1
Host: www.example.com
If-None-Match: "v7"
If-Modified-Since: Tue, 15 Dec 2026 10:00:00 GMT

HTTP/1.1 304 Not Modified
ETag: "v7"
Cache-Control: max-age=60
```

If both validators are sent, the server must use `If-None-Match` and ignore the date. A `304` saves the bytes but not the round trip, which is why long lifetimes still matter.

In Express, static files and `res.send` get an `ETag` automatically, and Express answers `304` by itself when the tags match. You only set the lifetime:

```js server.js
const express = require("express");
const app = express();

// HTML: always checked, cheap when unchanged
app.get("/", (req, res) => {
  res.set("Cache-Control", "no-cache");
  res.sendFile(__dirname + "/public/index.html");   // ETag and 304 handled for us
});

// hashed files like app.3f9c2b.js never change: keep them a year
app.use("/assets", express.static("dist/assets", { maxAge: "1y", immutable: true }));

app.listen(3000);
```

### A stale copy has `ETag: "abc"`. The file on the server has changed. What does the server answer to `If-None-Match: "abc"`?
level: easy
options: `200 OK` with the new file and a new ETag | `304 Not Modified` with no body | `412 Precondition Failed` | `404 Not Found`
answer: a
1. `If-None-Match` means "send the body only if your current tag is not one of these".
2. The current tag is different, so the condition is true and the server sends the full new version with `200` and its new tag.
3. `304` is only for "unchanged". `412` belongs to `If-Match`, which is used to prevent lost updates on writes, not for caching.

### What does a 304 response save, compared with a fresh copy used straight from the cache?
level: hard
options: Nothing: both need the server | The 304 saves the round trip but not the bytes | The 304 is faster than a cache hit | The 304 saves the body's bytes, but still costs a full round trip to the server
answer: d
1. A fresh copy is used without any network at all: 0 round trips, 0 bytes.
2. A stale copy with a validator needs a conditional request: one full round trip (plus a connection if none is open), but only headers come back.
3. So validators save bandwidth, and long `max-age` values save latency. For files that never change you want both: a hashed name and a year-long `max-age`.

## Follow one request through the caches

A request from a browser may be answered at three places: its own cache, the CDN's edge, or the origin. Change the header, how long until the page is asked for again, and whether it is the same user or a new one:

```sim f11-path
cc=max-age
maxage=120
age=60
```

Things to try:

- `max-age`, asked again after 180 s by the same user: the browser's copy is stale, but the CDN's copy (also 180 s old) is too, so the origin gets a conditional request and answers `304`.
- `s-maxage`, a new user: the browser has nothing, but the CDN still holds a fresh copy for 600 s. This is how a CDN takes load off your origin.
- `private`: the CDN may not keep it, so every miss in the browser goes all the way to the origin.
- `no-store`, ETag off: the whole page travels from the origin every time.

Shared caches add an `Age` header to what they serve: how many seconds the copy has spent in caches. A browser takes it into account, so a copy that was 50 s old at the CDN with `max-age=60` is fresh in the browser for only 10 more seconds.

### With `Cache-Control: private, max-age=300`, a second user asks for the same URL a minute after the first. Where is it answered?
level: medium
options: The second user's browser cache | The CDN's edge | The origin server | Nobody: the request fails
answer: c
sim: f11-path cc=private maxage=300 age=60 who=new-user
1. The second user's browser never fetched it, so its cache is empty.
2. `private` forbids the CDN from keeping a copy, so the CDN has nothing either.
3. The request goes all the way to the origin. `private` gives the browser the benefit of caching, but none to other users.

## Cache keys, Vary and cache busting

A cache files each response under a **cache key**, by default the method and the full URL. Two requests with the same key get the same stored response. That raises two problems.

**The response depends on a request header.** If the server sends gzip to browsers that say `Accept-Encoding: gzip` and plain text to others, a cache must not mix them up. The server says which request headers matter with `Vary`:

```http
Vary: Accept-Encoding
```

Now the cache keeps one copy per value of `Accept-Encoding`. `Vary: Origin` does the same for CORS responses that change with the caller (see [CORS](#s02)). `Vary: Cookie` or `Vary: User-Agent` makes so many versions that most CDNs effectively stop caching.

**The file changes, but the cached copy lives on.** Once a browser holds `app.js` with `max-age=31536000`, there is no way to reach in and delete it. The fix is to never change a file at the same URL. Build tools (Vite, webpack, esbuild) put a hash of the content into the name:

```html index.html, served with Cache-Control: no-cache
<link rel="stylesheet" href="/assets/app.3f9c2b.css">
<script type="module" src="/assets/app.8a71e0.js"></script>
```

This is the standard recipe, worth saying in any interview:

| File | Header | Why |
| --- | --- | --- |
| `index.html` | `no-cache` (with an ETag) | Always checked, so a new deploy is seen at once |
| `app.8a71e0.js`, images with hashes | `public, max-age=31536000, immutable` | Never changes; a new version is a new name |
| API JSON that is the same for everyone | `public, max-age=30, s-maxage=300, stale-while-revalidate=60` | Short in browsers, longer at the CDN |
| Personal data | `private, no-cache` or `no-store` | Never in a shared cache |

> tip Hashes beat version numbers: a query string like `app.js?v=42` also busts caches, but some proxies refuse to cache URLs with query strings, and you must remember to change the number. A content hash changes exactly when the content does.

### After a deploy, some users see the new HTML but the old JavaScript, and the page breaks. The JS file is `/app.js` with `max-age=86400`. What is the best fix?
level: medium
options: Put a content hash in the JS file name and reference it from the HTML, which is served with no-cache | Lower max-age on app.js to 60 s | Ask users to clear their cache | Add `Vary: Cookie`
answer: a
1. Browsers that stored `/app.js` may keep using it for a day: the server cannot recall a copy already handed out.
2. A short max-age only shrinks the window and costs a request on every page.
3. With hashed names, the new HTML points to `/app.8a71e0.js`, a URL no cache has seen, so the right code is always fetched, and the old file can keep a year-long lifetime.
why: Never change what lives at a cached URL. Change the URL.

## CDNs: caches in every city

A **CDN** is a network of reverse proxies spread across the world. You point your domain at the CDN (with DNS, see [DNS](#f03)), and each user reaches the nearest **edge**. The edge serves from its cache when it can and asks your server, the **origin**, when it cannot.

```sim flow
title=a CDN edge, a miss and then a hit
parties=User in Paris|Paris edge|Origin
steps=User in Paris>Paris edge: GET /logo.png :: DNS sent the user to the closest edge, a few ms away instead of 150 ms across an ocean.|Paris edge: not in cache :: A miss: nobody in this city asked for it yet, or the copy expired.|Paris edge>Origin: GET /logo.png :: The edge fetches it from the origin over a connection it keeps open.|Origin>>Paris edge: 200, s-maxage=86400 :: The origin says shared caches may keep it for a day.|Paris edge>>User in Paris: 200, X-Cache: MISS :: The edge stores a copy and passes it on.|User in Paris: another user asks :: A second user in Paris asks for the same file a minute later.|Paris edge>>User in Paris: 200, Age: 60, HIT :: Served from the edge. The origin never hears about it.
```

What you control at a CDN:

- **What is cached and for how long**: from your `Cache-Control` (`s-maxage` especially), or rules in the CDN's settings that override it.
- **The cache key**: URL by default; you can ignore some query strings (like `utm_source`), or add a header or cookie. A smaller key means more hits.
- **Purge (invalidation)**: delete copies from every edge after a change, by URL, by prefix or by tag. Fast at modern CDNs, but it cannot touch browser caches.
- **Origin shield**: one middle cache between the edges and your origin, so a miss in 300 cities becomes one request to you.
- **What reaches the origin**: the CDN terminates TLS (it holds your certificate) and opens its own connection to you.

> trap A CDN can see everything: to cache HTTPS content it must decrypt it, so it reads every request, cookie and response that passes through. Choose one you trust, and make sure personal responses are marked `private` or `no-store`.

### Your origin is in Virginia. Users in Mumbai get your 200 KB product image in 900 ms. After putting a CDN in front, the first Mumbai user still waits 900 ms, but later users get it in 40 ms. Why?
level: easy
options: The CDN needed time to start up | The first user had a slower phone | The image was compressed after the first request | The first request was a miss: the Mumbai edge had to fetch it from Virginia, then kept a copy for everyone after
answer: d
1. Every edge starts empty. The first request in a city is a miss and travels to the origin like before (plus a little).
2. The edge stores the response (if headers allow), so later users in that region are served from a few km away.
3. Popular files are almost always hits. An origin shield or pre-warming helps with the first request.

## Proxies: forward and reverse

A **proxy** is a server that sits between two parties and passes messages on, often looking at them on the way. The direction it faces is what matters:

| | Forward proxy | Reverse proxy |
| --- | --- | --- |
| Acts for | Clients | Servers |
| Set up by | The client side: a company, a school, a user | The site's owner |
| The server sees | The proxy's IP, not the user's | Users' requests, as if from the proxy |
| The client sees | Nothing special: it chose the proxy | One server; the real ones are hidden |
| Used for | Filtering, logging, caching, getting around blocks | TLS termination, caching, compression, load balancing, rate limits, hiding the app servers |
| Examples | Squid, a corporate proxy, a VPN-like proxy | nginx, HAProxy, Envoy, Caddy, a CDN |

What each one can see depends on encryption. A forward proxy for HTTPS normally gets a `CONNECT example.com:443` request and then only passes encrypted bytes: it sees the host name, not the URL or the content. Companies that want to read HTTPS install their own root certificate on every work laptop, so the proxy can decrypt and re-encrypt (TLS interception). A reverse proxy holds the site's certificate, so it sees everything.

Because the app behind a reverse proxy only sees the proxy's address, proxies pass on the original details in headers:

```http what the app sees behind nginx
GET /orders HTTP/1.1
Host: shop.example.com
X-Forwarded-For: 203.0.113.9, 10.0.0.5
X-Forwarded-Proto: https
X-Real-IP: 203.0.113.9
```

```nginx nginx in front of a Node app on port 3000
server {
    listen 443 ssl;
    server_name shop.example.com;
    ssl_certificate     /etc/ssl/shop.crt;
    ssl_certificate_key /etc/ssl/shop.key;

    location /assets/ {
        root /var/www;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

> trap `X-Forwarded-For` can be faked: a client can send its own. Only trust the entries your own proxies added. In Express, `app.set("trust proxy", 1)` tells it there is exactly one proxy in front, so `req.ip` uses the right entry; `true` trusts everything and lets anyone spoof their IP, which breaks rate limits and logs.

### A rate limiter behind nginx blocks every user at once after a few requests. What is the likely cause?
level: medium
options: nginx is caching the 429 responses | The users are behind a forward proxy | The app counts requests by `req.ip`, which is nginx's own address for every user, so all users share one limit | The rate limit is too high
answer: c
1. Behind a reverse proxy, every connection the app receives comes from the proxy, so the socket address is the same for everyone.
2. A limiter keyed on that address puts all users in one bucket, which fills at once.
3. The fix: have nginx set `X-Forwarded-For`, and tell the app how many proxies to trust (in Express, `trust proxy`), so `req.ip` is the real client.

## Load balancers

One server has limits, and it can fail. A **load balancer** takes the requests for one address and spreads them over several servers (a pool, or **backends**), and stops sending to any that fail their **health checks**.

They come in two kinds, by how much of the traffic they read:

| | Layer 4 (transport) | Layer 7 (application) |
| --- | --- | --- |
| Sees | IP addresses and ports of TCP or UDP connections | Full HTTP: method, path, headers, cookies |
| Decides | Per connection | Per request |
| TLS | Passes it through untouched | Usually terminates it |
| Can route by | Address and port only | Path (`/api` here, `/images` there), host name, header, cookie |
| Speed | Very fast, little work per packet | More work, more features |
| Examples | AWS NLB, LVS, HAProxy in TCP mode | AWS ALB, nginx, HAProxy, Envoy, Traefik |

How it picks a server for each request, the **algorithm**:

- **Round robin**: each server in turn. Simple, ignores how busy servers are. **Weighted** round robin gives bigger servers more turns.
- **Least connections**: the server with the fewest open requests. Good when requests vary in cost.
- **Least response time**: the fastest-answering server.
- **IP hash** or **consistent hashing**: the same client (or the same key) always goes to the same server. Useful for caches and sticky sessions; consistent hashing moves only a few keys when a server is added.
- **Power of two choices**: pick two at random and use the less busy one. Cheap and close to the best.

Compare them when every third request is slow:

```sim f11-lb
algo=round-robin
n=12
```

Other things load balancers do:

- **Health checks**: call `/healthz` every few seconds and take a failing server out of the pool.
- **Sticky sessions**: send a user back to the same server (by cookie), needed if the server keeps session state in memory. Better: keep sessions in a shared store such as Redis, so any server can answer.
- **Connection draining**: when removing a server, let its open requests finish first.

> tip Load balancers fail too: real setups run them in pairs, and DNS can spread users over several of them, so there is no single box whose loss takes the site down.

### Requests to your API vary from 5 ms to 5 s. Servers are identical. Which algorithm keeps them most evenly busy?
level: easy
options: Least connections | Round robin | IP hash | Random
answer: a
sim: f11-lb algo=least-conn
1. Round robin and random give each server the same number of requests, not the same amount of work: one server can get several 5-second requests in a row.
2. Least connections looks at how many requests each server is working on now, so slow ones naturally spread out.
3. IP hash ties clients to servers, which helps caching but not balance.

### You need to send `/api/*` to one group of servers and `/images/*` to another, on the same domain. Which load balancer can do it?
level: easy
options: A layer 4 load balancer | DNS round robin | Either layer 4 or layer 7 | A layer 7 load balancer
answer: d
1. The path is inside the HTTP request, which is inside an (often encrypted) TCP connection.
2. A layer 4 balancer only sees addresses and ports, so it cannot tell `/api` from `/images`.
3. A layer 7 balancer decrypts and reads the request, so it can route by path, host or header.

### Users get logged out at random after you add a second app server. Sessions are kept in each server's memory. Which change fixes the cause, not the symptom?
level: hard
options: Turn on sticky sessions at the load balancer | Move sessions to a shared store such as Redis, so any server can read them | Use round robin instead of least connections | Lower the session timeout
answer: b
1. Each server only knows the sessions it created. When the balancer sends a user to the other server, it finds no session, so the user looks logged out.
2. Sticky sessions hide it, but a user still loses their session when their server restarts or is removed, and load spreads unevenly.
3. A shared session store (or a signed token the server can check alone) makes the servers **stateless**: any one can answer any request, which is what lets you add, remove and restart servers freely.

## Interview questions

### What is the difference between no-cache, no-store and max-age=0? *
level: medium
| Directive | Stored? | Used without asking? |
| --- | --- | --- |
| `no-store` | No, never written to any cache | Never: every request goes to the server |
| `no-cache` | Yes | No: must revalidate before **every** use |
| `max-age=0` | Yes | No: it is stale at once, so it is revalidated |

- `no-cache` and `max-age=0` behave almost the same in practice. The difference: `no-cache` forbids using the copy without a check in every situation, while a stale `max-age=0` copy could still be served by a cache that is allowed to serve stale content (for example when the origin is down), unless `must-revalidate` is added.
- Use `no-cache` plus an `ETag` for HTML: always fresh, and a cheap `304` when nothing changed.
- Use `no-store` for sensitive data (banking pages, one-time codes) that must not sit on disk.

The follow-up is usually "so how do you make sure users get a new deploy?": HTML with `no-cache`, assets with hashed names and a year-long `max-age` with `immutable`.

### How does HTTP caching work, from the first request to the next? *
level: medium
1. The server's response says what may be cached and for how long: `Cache-Control` (`max-age`, `s-maxage`, `private`, `no-store`) and a validator, an `ETag` or `Last-Modified`.
2. Each cache on the way (the browser, a CDN, a proxy) stores it if it is allowed to, keyed by method and URL (plus any `Vary` headers).
3. On the next request, a cache with a **fresh** copy (age less than the lifetime) answers at once. No network for a browser hit; no origin work for a CDN hit.
4. A **stale** copy is revalidated: the cache sends `If-None-Match` with the ETag (or `If-Modified-Since`). If nothing changed the server answers `304 Not Modified` with no body, and the copy is fresh again; otherwise `200` with the new version.
5. With no validator, a stale copy is simply fetched again in full.

Good additions: `Age` tells how long a copy has been in shared caches; without any lifetime header caches may guess one from `Last-Modified`; `stale-while-revalidate` lets a cache answer at once from a stale copy while it refreshes in the background.

### How do you deploy a new version of a site so users never get a mix of old and new files? *
level: medium
Use **content-hashed file names** for every asset and **revalidated HTML**:

- The build puts a hash of each file's content into its name: `app.8a71e0.js`, `app.3f9c2b.css`.
- Those files are served with `Cache-Control: public, max-age=31536000, immutable`. They never change, so caching them forever is safe.
- `index.html` is served with `Cache-Control: no-cache` and an `ETag`. Every visit checks it, so a deploy is seen at once, and it costs only a `304` when nothing changed.
- The new HTML references new names, so the browser fetches exactly the new files, and old and new never mix.
- Keep the old hashed files on the server for a while after a deploy, so pages still open in tabs can load their chunks.

Trade-offs to mention: a query string (`?v=42`) works but is easy to forget and some proxies do not cache it; a purge at the CDN cannot clear browsers, which is why the URL must change.

### What is a CDN, and what are its benefits and risks?
level: easy
A **CDN** (content delivery network) is a set of caching reverse proxies in many locations (points of presence). DNS or anycast routing sends each user to a nearby **edge**, which answers from its cache or fetches from the **origin**.

Benefits:

- **Latency**: content comes from a few milliseconds away; TLS handshakes end at the edge too.
- **Less origin load and bandwidth**: one origin fetch serves thousands of users.
- **Absorbing spikes and attacks**: DDoS protection, a web application firewall, rate limiting at the edge.
- **Extras**: compression, image resizing, HTTP/3, code running at the edge.

Risks and costs:

- **Stale content**: you depend on correct headers and on **purging** after changes.
- **Leaking personal data**: a personal response cached under a shared URL is served to the next user. Mark them `private` or `no-store`, and be careful with cache keys.
- **Trust**: the CDN terminates TLS and sees all traffic.
- **A new dependency**: when the CDN has an outage, so does your site.

### Forward proxy vs reverse proxy?
level: easy
Both pass traffic between a client and a server. The difference is **whom they act for**:

- A **forward proxy** acts for **clients**. The client is configured to use it (a company proxy, a school filter). The server sees the proxy's IP. It is used to filter, log, cache and control outgoing traffic. For HTTPS it usually only sees the host name in the `CONNECT` request, unless the company installs its own root certificate to intercept TLS.
- A **reverse proxy** acts for **servers**. Clients do not know it is there: they think it is the site. It is used for TLS termination, load balancing, caching, compression, rate limiting, serving static files, and hiding the real servers. nginx, HAProxy, Envoy and every CDN are reverse proxies.

A detail interviewers like: behind a reverse proxy the app sees the proxy's address, so the proxy adds `X-Forwarded-For` and `X-Forwarded-Proto`, and the app must trust exactly its own proxies when reading them.

### What is the difference between a layer 4 and a layer 7 load balancer?
level: medium
- A **layer 4** balancer works on TCP or UDP connections. It sees IP addresses and ports, picks a backend for each connection, and forwards bytes without reading them. It is very fast, can pass TLS straight through, and works for any protocol (databases, game servers). It cannot route by URL or cookie.
- A **layer 7** balancer understands HTTP. It usually terminates TLS, reads each request, and can route by path, host or header, add headers like `X-Forwarded-For`, do sticky sessions by cookie, retry failed requests, compress, and cache. It costs more CPU per request and must hold your certificate.

Large systems often stack them: a layer 4 balancer (or anycast) at the front for raw speed and resilience, then layer 7 proxies behind it for routing.

Follow-ups: algorithms (round robin, least connections, consistent hashing), health checks, connection draining, and WebSockets, which need a balancer that supports long-lived upgraded connections and has long idle timeouts.

### Your CDN serves user A's account page to user B. How could that happen, and how do you prevent it?
level: hard
It happens when a **personal response is stored in a shared cache under a key that other users also hit**. Common causes:

- The response had no `Cache-Control`, or `public`/`s-maxage`, so the CDN stored it; or a CDN rule said "cache everything" and overrode the headers.
- The cache key ignores what makes the response personal: the URL `/account` is the same for everyone, and the session cookie is not part of the key.
- **Web cache deception**: an attacker tricks a victim into visiting `/account/style.css`; the app ignores the suffix and returns the account page, and the CDN caches it because the URL looks like a static file.

Prevention:

- Send `Cache-Control: private, no-store` (or at least `private`) on every personal response, and make that the default for the API.
- Cache only what is explicitly marked cacheable; avoid "cache everything" rules on dynamic paths.
- Have the app return `404` for unexpected suffixes rather than ignoring them, and have the CDN check the `Content-Type` matches the extension.
- When something leaks, purge the CDN at once and check logs for who received what.

### Explain stale-while-revalidate and when you would use it.
level: hard
`Cache-Control: max-age=60, stale-while-revalidate=300` means:

- For the first 60 s the copy is fresh and used as normal.
- From 60 s to 360 s it is stale, but a cache may **still answer with it immediately** and fetch a new version **in the background**. The next request gets the refreshed copy.
- After 360 s it must be revalidated before use, as usual.

Why it helps: the user never waits for the revalidation round trip; the slow path happens off the critical path. It also smooths load, since a popular item is refreshed by one background request instead of many users waiting at once.

When to use it: data where being a little out of date is acceptable, such as product listings, avatars, feeds, public API responses. Not for anything that must be current (stock levels at checkout, permissions). Browsers and most CDNs support it; `stale-if-error` is its sibling for serving old content when the origin fails.

### Walk me through every cache and box a request might pass through on its way to your app.
level: hard
From the user outwards:

1. **Browser memory and disk cache**: private; may answer with no network at all.
2. **Service worker**: if the site installed one, it can answer from its own Cache Storage.
3. **Forward proxy**: on some company or school networks; sees host names, or everything with TLS interception.
4. **DNS** sends the browser to a **CDN edge** (see [DNS](#f03)); the edge terminates TLS and may answer from its shared cache, keyed by URL and `Vary`.
5. **Origin shield**: an optional middle CDN layer that collapses misses from many edges.
6. **Load balancer**: layer 4 or 7, picks a healthy backend by algorithm.
7. **Reverse proxy** (nginx) on or near the app servers: static files, compression, sometimes another cache.
8. **The app**, which may itself use an **application cache** such as Redis before the database.

For each, an interviewer may ask what it can see (everything after TLS ends, so the CDN onwards sees plain HTTP), what it can cache (only what `Cache-Control` allows), and what it changes (`Age`, `Via`, `X-Forwarded-For`). The response headers you choose are the one control that reaches all of them.
