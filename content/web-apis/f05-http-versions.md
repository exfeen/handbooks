title: HTTP Versions and Connections

The meaning of HTTP has hardly changed since the 1990s: a method, a path, headers and a body. What changed is how those messages travel. Each new version, from HTTP/1.0 to HTTP/3, removes a round trip or a queue that made pages wait.

## Cheat sheet

| Term | What it means |
| --- | --- |
| HTTP/1.0 | One request per TCP connection, then close |
| HTTP/1.1 | Keep-alive by default: many requests, one after another, on one connection |
| Keep-alive | Leaving a connection open to reuse it for the next request (also: persistent connection) |
| Pipelining | Sending several HTTP/1.1 requests without waiting; answers must come back in order; switched off in browsers |
| 6 per host | Browsers open up to about 6 HTTP/1.1 connections to one host at once |
| HTTP/2 | One TCP connection, binary frames, many requests at once (multiplexing) |
| Stream | One request and its response inside an HTTP/2 or HTTP/3 connection, with its own number |
| Frame | The binary unit of HTTP/2: HEADERS, DATA, SETTINGS and others, each tagged with a stream number |
| HPACK, QPACK | Header compression for HTTP/2 and HTTP/3: repeated headers are sent as small table references |
| Server push | HTTP/2's way to send files before they were asked for; removed from browsers |
| HTTP/3 | HTTP over QUIC (on UDP): no TCP head-of-line blocking, faster setup |
| ALPN, Alt-Svc | How a client and server agree on HTTP/2 during TLS, and how a server announces HTTP/3 |
| Content-Encoding | The body is compressed: `gzip`, `br` (Brotli), `zstd` |
| Chunked transfer | HTTP/1.1 sends a body in pieces, each with its own length, when the total is not known in advance |

> remember Words first: **multiplexing** means carrying many separate conversations over one line at the same time, by cutting them into labelled pieces and mixing the pieces. **Latency** is the waiting time of one round trip; **throughput** is how much data gets through per second. A **round trip** is one message there and its answer back.

## HTTP/1.0 and HTTP/1.1: reusing connections

In **HTTP/1.0**, every request opened a new TCP connection, and the server closed it after its response. A page with 10 images paid for 11 TCP handshakes, and every new connection also started slowly because of TCP's slow start (see [TCP](#f02)).

**HTTP/1.1** (1997) made connections **persistent** by default: after a response, the connection stays open for the next request. This is **keep-alive**. Either side can still end it: the server after an idle timeout, or anyone by sending `Connection: close`.

```http two requests on one HTTP/1.1 connection
GET /index.html HTTP/1.1
Host: example.com

HTTP/1.1 200 OK
Content-Type: text/html
Content-Length: 5120

...5,120 bytes of HTML...
GET /style.css HTTP/1.1
Host: example.com

HTTP/1.1 200 OK
Content-Type: text/css
Content-Length: 2048

...2,048 bytes of CSS...
```

Notice what keep-alive needs: since the connection is not closed after the body, the client must know where each body **ends**. So every response states its length with `Content-Length`, or uses **chunked** transfer (below). HTTP/1.1 also made the `Host` header required, which lets one IP address serve many sites.

### A page and its 10 images are loaded over HTTP/1.0. How many TCP handshakes does that take?
level: easy
options: 1 | 10 | 11 | 20
answer: c
check: 1 + 10
1. HTTP/1.0 closes the connection after each response, so each request needs its own new connection.
2. There are 11 requests: the page and 10 images.
3. So 11 handshakes. With HTTP/1.1 keep-alive, a single connection could carry all 11, one after another.

### Why does keep-alive make a page faster even when each request still waits for the one before it?
level: medium
options: It compresses the headers | It makes each round trip shorter | It lets the server send files before they are requested | It skips a new TCP (and TLS) handshake and slow start for every request after the first
answer: d
1. A new HTTPS connection costs one round trip for TCP and one or two for TLS before any request can go.
2. A new connection also starts with a small congestion window and must ramp up.
3. Reusing an open, warmed-up connection skips both, so each later request costs only its own round trip. Round trips do not get shorter; there are just fewer of them.

## Pipelining, and the 6 connections

HTTP/1.1 keep-alive still has one big limit: on one connection, requests go **one at a time**. The client sends a request, waits a full round trip for the whole response, then sends the next.

HTTP/1.1 offered **pipelining**: send several requests at once without waiting. It failed in practice, because the responses must come back **in the same order** as the requests. If the first response is slow (a big file, a slow database query), every response behind it waits, even ones that are ready. This is **head-of-line blocking** at the HTTP level. Buggy proxies made it worse, so browsers never turned pipelining on.

Instead, browsers open **about 6 connections per host** and spread requests over them. A page with 60 small files still needs about 10 rounds of request and response on each connection. Sites in the HTTP/1.1 era fought this with hacks:

| Hack | What it did | Cost |
| --- | --- | --- |
| Domain sharding | Serve files from `img1.example.com`, `img2.example.com` to get 6 connections each | Extra DNS lookups and handshakes |
| Bundling | Join all scripts into one file, all styles into one | Change one line, and users download the whole bundle again |
| Image sprites | Put many icons into one image, show parts of it with CSS | Hard to maintain, wastes memory |
| Inlining | Put small images and CSS straight into the HTML | Cannot be cached on their own |

Watch the staircase that one-at-a-time requests on 6 connections make, then compare HTTP/2 and HTTP/3:

```sim f05-load
ver=HTTP/1.1
files=24
```

### Why did browsers never switch on HTTP/1.1 pipelining?
level: medium
options: It was not part of the HTTP/1.1 standard | It needed HTTPS | Responses had to come back in request order, so one slow response held up all the others, and many proxies broke it | It used too many connections
answer: c
1. Pipelining lets the client send requests without waiting, which sounds like it removes the queue.
2. But HTTP/1.1 has no way to label which response belongs to which request, so they must come back in order. A slow first response blocks every response behind it.
3. Many proxies and servers also mishandled pipelined requests, so browsers left it off and opened several connections instead.

## HTTP/2: many streams on one connection

**HTTP/2** (2015) keeps the meaning of HTTP and changes how it travels:

- **Binary frames** instead of text lines. Each message is cut into **frames**: a HEADERS frame for the method, path and headers, then DATA frames for the body.
- **Streams:** every request and its response is a numbered **stream**. Each frame carries its stream number, so frames from many streams can be **interleaved** on one connection and sorted out at the other end.
- **One connection per origin:** all requests to a site share one TCP connection, so there is one handshake and one congestion window that warms up properly.

Step through a page asking for three files at once:

```sim flow
title=three requests multiplexed on one HTTP/2 connection
parties=Browser|Server
steps=Browser>Server: HEADERS 1: GET / :: Stream 1 asks for the page. Streams the client starts have odd numbers.|Browser>Server: HEADERS 3: GET /app.css :: No waiting for stream 1: the second request goes straight away.|Browser>Server: HEADERS 5: GET /logo.png :: And the third. All three are in flight on the same TCP connection.|Server>>Browser: HEADERS 3: 200 :: The CSS was ready first, so its answer starts first. Nothing forces responses into request order.|Server>>Browser: DATA 3 (end) :: The whole CSS file; the end flag closes stream 3.|Server>>Browser: HEADERS 1: 200, DATA 1 :: The start of the page.|Server>>Browser: DATA 5 :: Part of the logo, mixed in between the page's frames.|Server>>Browser: DATA 1 (end) :: The rest of the page. Every file came over one connection, in pieces, in parallel.
```

This **multiplexing** fixes HTTP-level head-of-line blocking: a slow response no longer holds up the others. It also makes the old hacks harmful: sharding now splits traffic across connections that each start slowly, and huge bundles throw away the chance to cache small files separately.

**HPACK header compression.** HTTP/1.1 repeats the same headers (cookies, user agent, accept lists) as plain text on every request, often 500 bytes to several KB each. HPACK keeps a table of headers already sent on the connection, on both sides. A repeated header is sent as a small number pointing into the table, and new ones are shortened with Huffman coding:

```sim f05-hpack
requests=10
cookie=1000
```

**Server push** let a server send files the browser had not asked for yet ("you will need `app.css`"). It mostly backfired: servers pushed files the browser already had in its cache, wasting bandwidth. Chrome removed it in 2022 and other browsers followed. Its replacement is the **`103 Early Hints`** response, which tells the browser early which files to fetch, and lets the browser decide using its cache.

In browsers, HTTP/2 is only used over **TLS**. The client and server agree on it inside the TLS handshake with **ALPN** (application-layer protocol negotiation): the client offers `h2` and `http/1.1`, the server picks one, at no extra round trip.

> tip What to change when moving to HTTP/2: stop domain sharding, keep bundles moderate so small changes do not bust the whole cache, and let the one connection do the work. Requests are cheap now; round trips and bytes still are not.

### How does HTTP/2 send several responses at once over a single TCP connection?
level: easy
options: It cuts each message into frames tagged with a stream number, and interleaves the frames | It opens one TCP connection per response, hidden from the browser | It sends responses in the order the requests were made, but faster | It compresses all responses into one file
answer: a
1. Every request and response pair in HTTP/2 is a numbered stream.
2. Messages travel as binary frames, each tagged with its stream number, so frames from different streams can be mixed freely.
3. The receiver sorts the frames back into streams. That is multiplexing, and it needs only one TCP connection.

### A site moves to HTTP/2 but keeps serving images from `img1.` to `img4.example.com` (domain sharding). What is the effect?
level: medium
options: It is still faster, because more connections are always better | It makes no difference at all | It is now slower than it needs to be: four extra DNS lookups, handshakes and slow starts, and the streams no longer share one warmed-up connection | HTTP/2 refuses to work with more than one host
answer: c
1. Sharding existed to get past the limit of about 6 HTTP/1.1 connections per host.
2. HTTP/2 already sends every request at once on one connection, so that limit no longer applies.
3. Each extra host now costs a DNS lookup, a TCP and TLS handshake and a fresh slow start, and its streams cannot share HTTP/2's prioritising with the rest. Serve them from the main host, or one CDN host.

### A page sends 30 requests to one site, each with a 2,000-byte cookie. Why does HTTP/2 cut the bytes sent for headers so much?
level: medium
options: HTTP/2 does not send cookies | HPACK sends the cookie once, then refers to it by a small table index in every later request | HTTP/2 compresses the bodies, not the headers | HTTP/2 sends the cookie only on even-numbered streams
answer: b
sim: f05-hpack requests=30 cookie=2000
1. In HTTP/1.1 the full 2,000-byte cookie travels as text with every one of the 30 requests: 60,000 bytes for that header alone.
2. HPACK stores headers already sent in a table that both sides keep. The first request sends the cookie; every later one sends just its table index, a byte or two.
3. Only headers that change, like the path, need sending in full.

## HTTP/3: HTTP over QUIC

HTTP/2 fixed head-of-line blocking at the HTTP level, but not underneath. All its streams share one **TCP** connection, and TCP delivers bytes strictly in order. When one packet is lost, every stream waits for it to be resent, even streams whose own data arrived safely. On a lossy mobile network, HTTP/2 can then do **worse** than HTTP/1.1, whose 6 connections at least fail separately.

**HTTP/3** (2022) moves HTTP onto **QUIC**, which runs over UDP (see [TCP, UDP and QUIC](#f02)):

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
| --- | --- | --- | --- |
| Transport | TCP | TCP | QUIC over UDP |
| Format | Text | Binary frames | Binary frames |
| Requests per connection at once | 1 | Many | Many |
| Connections per site | About 6 | 1 | 1 |
| Header compression | None | HPACK | QPACK |
| Head-of-line blocking | HTTP and TCP level | TCP level | None between streams |
| Round trips to set up with TLS 1.3 | 2 | 2 | 1 (0 on return visits) |
| Survives a change of network | No | No | Yes, by connection ID |

Turn up the round trip and the packet loss, and switch between the versions:

```sim f05-load
ver=HTTP/2
files=20
loss=4
```

A browser does not know a server speaks HTTP/3 until told. The first visit goes over TCP, and the server announces HTTP/3 with a header (or with an `HTTPS` record in [DNS](#f03)):

```http announcing HTTP/3
HTTP/2 200
alt-svc: h3=":443"; ma=86400
```

That says "HTTP/3 is available on UDP port 443, remember this for a day". Later connections try QUIC, and fall back to TCP if UDP is blocked, which some company and hotel networks do.

```bash checking which version a site uses
curl -sI --http2 https://example.com -o /dev/null -w "%{http_version}\n"   # 2
curl -sI --http3 https://cloudflare.com -o /dev/null -w "%{http_version}\n"   # 3, if your curl was built with HTTP/3
```

### On a mobile network losing 3% of packets, a page with 40 files loads slower over HTTP/2 than over HTTP/3. Why?
level: hard
options: HTTP/3 compresses images better | HTTP/2 uses more connections, which crowd each other | HTTP/3 never loses packets because it uses UDP | Each lost packet stalls every HTTP/2 stream on the one TCP connection; in HTTP/3 a loss only delays its own stream
answer: d
sim: f05-load ver=HTTP/2 files=30 loss=5
1. HTTP/2 puts all 40 files on one TCP connection, and TCP hands over bytes only in order.
2. So each lost packet holds up every file behind it until it is resent, a round trip or more each time.
3. QUIC keeps each stream's order separately, so a lost packet only delays the one file it belonged to. Packets are lost just the same; their damage is contained.

### How does a browser find out that a server supports HTTP/3?
level: medium
options: It tries UDP first on every site | It is written in the TLS certificate | The server says so in an `Alt-Svc` response header, or in an `HTTPS` DNS record | HTTP/3 is used whenever the URL starts with `https3://`
answer: c
1. On a first visit, the browser usually connects over TCP, since it does not yet know whether QUIC will work.
2. The server's response carries `alt-svc: h3=":443"`, or the site publishes an `HTTPS` record in DNS listing `h3`.
3. The browser remembers that and uses QUIC next time, falling back to TCP if UDP is blocked. There is no special URL scheme.

## Connection reuse in practice

Reusing connections matters just as much **between your own servers** as between the browser and your site. A backend that calls a database, a cache or another API thousands of times a second should not pay for a handshake on every call.

- **Connection pools:** database drivers keep a pool of open connections and lend them out (`pg.Pool`, `mongoose` with `maxPoolSize`). Size it to what the database can handle, not to the number of requests.
- **HTTP agents:** in Node, `fetch` and, since Node 19, `http.globalAgent` keep connections alive by default. Older code may create a new connection per call.
- **Idle timeouts must line up.** Each side closes an idle connection after its own timeout. If the server closes it while the load balancer still thinks it is open, the balancer may send the next request into a dead connection and return **502 Bad Gateway** to the user.

```js server.js
const server = app.listen(3000);
// The load balancer keeps idle connections open for 60 s (AWS ALB's default).
// Node's default keep-alive timeout is 5 s, so Node would close them first: random 502s.
server.keepAliveTimeout = 65_000;   // longer than the load balancer's idle timeout
server.headersTimeout = 66_000;     // and this a little longer still
```

> remember The rule: the side that **sends** requests on a reused connection (the load balancer, the client) must give up on idle connections **before** the side that answers (your server) does.

### Your Node API behind a load balancer returns a few random 502 errors, always on requests that come after a quiet moment. The app logs show no errors. What is the likely cause?
level: hard
options: The database pool is too large | Node closes idle keep-alive connections after 5 s while the load balancer keeps them for 60 s, so the balancer sometimes sends a request into a connection Node just closed | HTTP/2 is not enabled | The requests are too large
answer: b
1. The load balancer reuses connections to Node and thinks idle ones stay usable for its own timeout, 60 s.
2. Node's default `keepAliveTimeout` is 5 s, so Node closes them much sooner.
3. A request sent at the moment Node closes the connection fails, the balancer reports 502, and the app never even saw it, so it logs nothing.
4. Set Node's `keepAliveTimeout` (and `headersTimeout`) above the balancer's idle timeout.

## Compression

Text compresses very well: HTML, CSS, JavaScript and JSON often shrink by 70 to 90%. HTTP compresses response bodies by agreement:

1. The client lists what it can decode: `Accept-Encoding: gzip, deflate, br, zstd`.
2. The server compresses with one of them and says which: `Content-Encoding: br`.
3. The client decompresses before anything else sees the body.

```http a compressed response
HTTP/1.1 200 OK
Content-Type: application/javascript
Content-Encoding: br
Vary: Accept-Encoding
Content-Length: 41210
```

| Encoding | Notes |
| --- | --- |
| `gzip` | Supported everywhere; fast; the safe default |
| `br` (Brotli) | About 15 to 25% smaller than gzip for text; slow at its highest levels, so compress static files ahead of time |
| `zstd` | Newer; close to Brotli's size, much faster to compress; supported by recent Chrome and Firefox |

- `Vary: Accept-Encoding` tells caches that the body depends on that request header, so a gzip copy is never given to a client that asked for none.
- **Do not compress** JPEG, PNG, WebP, video, ZIP or PDF: they are compressed already, so it only burns CPU and can even make them bigger.
- Compression in HTTP covers only the **body**; headers are compressed separately by HPACK or QPACK.

### Which pair of headers is used to agree on compressing a response?
level: easy
options: `Content-Type` and `Accept` | `Transfer-Encoding` and `TE` | `Content-Length` and `Range` | `Accept-Encoding` from the client and `Content-Encoding` from the server
answer: d
1. The client says what it can decode in `Accept-Encoding: gzip, br`.
2. The server picks one, compresses the body and says so with `Content-Encoding: br`.
3. `Content-Type` and `Accept` are about the format of the data (JSON, HTML), not about compression.

### Your server gzips every response. Which responses gain nothing from it?
level: easy
options: JSON API responses | JavaScript bundles | HTML pages | JPEG photos and MP4 videos
answer: d
1. Gzip finds repeated patterns, and text like JSON, HTML and JavaScript is full of them.
2. JPEG and MP4 are already compressed, so there is almost nothing left to find.
3. Compressing them again costs CPU on both ends for little or no saving, so servers usually skip images, video and archives.

## Chunked transfer and streaming

With keep-alive, the client must know where a body ends. `Content-Length` says so, but sometimes the server does not know the length yet: a large export generated row by row, a page streamed as it is built, or a live feed of events.

HTTP/1.1's answer is **chunked transfer encoding**: send the body in pieces, each one starting with its size in hex, and end with a piece of size 0.

```http a chunked response
HTTP/1.1 200 OK
Content-Type: text/csv
Transfer-Encoding: chunked

1a
id,name,email,created_at
25
1,Asha,asha@example.com,2026-01-04
0

```

Here `1a` is 26 bytes (the header row and its line break) and `25` is 37 bytes. In Node you rarely write this by hand: calling `res.write()` before the response is finished makes Node send chunks for you.

```js streaming a large export
app.get("/export.csv", async (req, res) => {
  res.setHeader("Content-Type", "text/csv");
  res.write("id,name,email\n");                 // no Content-Length, so Node uses chunked encoding
  for await (const u of db.users.find().cursor()) {
    res.write(`${u.id},${u.name},${u.email}\n`);  // each row goes out as it is read
  }
  res.end();                                       // the final 0-sized chunk
});
```

HTTP/2 and HTTP/3 do not use chunked encoding at all: their DATA frames already carry the body in pieces, and a flag on the last frame marks the end of the stream.

> tip Streaming helps users as well as memory: the first rows (or the top of a page) arrive while the rest is still being built, instead of after everything is ready. Server-sent events (`text/event-stream`) use the same idea for live updates.

### A server generates a 2 GB CSV export row by row and does not know its size in advance. How can HTTP/1.1 send it without building it all in memory first?
level: medium
options: Use `Transfer-Encoding: chunked` and send each piece with its own length, ending with a zero-length chunk | Set `Content-Length: 0` and send it anyway | Close the connection after each row | Send it as many separate responses
answer: a
1. Without `Content-Length`, a kept-alive connection needs another way to mark where the body ends.
2. Chunked encoding sends each piece with its size in front, and a chunk of size 0 marks the end.
3. The server can write rows as it reads them, so memory stays small and the user's download starts at once.

## Interview questions

### What are the main differences between HTTP/1.1, HTTP/2 and HTTP/3? *
level: medium
| | HTTP/1.1 | HTTP/2 | HTTP/3 |
| --- | --- | --- | --- |
| Year | 1997 | 2015 | 2022 |
| Transport | TCP | TCP (TLS in practice) | QUIC over UDP, TLS 1.3 built in |
| Format | Text | Binary frames | Binary frames |
| Concurrency | One request at a time per connection; browsers open about 6 | Many streams multiplexed on one connection | Many independent streams |
| Headers | Plain text, repeated | HPACK compression | QPACK compression |
| Head-of-line blocking | At HTTP and TCP level | Only at TCP level | None between streams |
| Setup with TLS 1.3 | 2 round trips | 2 round trips | 1, or 0 on a return visit |

The story behind it: HTTP/1.1 wasted connections and round trips, so HTTP/2 multiplexed everything over one connection; that exposed TCP's own head-of-line blocking on lossy links, so HTTP/3 moved to QUIC, where streams are independent and connections survive network changes.

What did not change: methods, status codes, headers and URLs mean the same in all three. Application code rarely notices; servers, proxies and CDNs handle the version. Trade-offs to mention: HTTP/3 needs UDP to get through (browsers fall back to TCP) and costs more CPU.

### What is a persistent (keep-alive) connection, and why does it matter? *
level: easy
A persistent connection stays open after a response so the next request can reuse it. HTTP/1.0 closed the connection after every response; HTTP/1.1 keeps it open by default, until an idle timeout or `Connection: close`.

Why it matters:

- every new HTTPS connection costs a TCP handshake and a TLS handshake: two or three round trips before any data;
- every new TCP connection starts in slow start, sending only about 14 KB in its first round trip;
- every connection uses memory and a socket on both ends.

Reusing a warm connection skips all of that. It requires each message to mark its end clearly, with `Content-Length` or chunked encoding.

It matters between services too: use connection pools for databases and keep-alive agents for HTTP clients, and make sure idle timeouts line up (the client side should give up before the server side), or you get sporadic errors on reused connections.

### What is multiplexing in HTTP/2, and how is it different from HTTP/1.1 pipelining? *
level: medium
**Pipelining** (HTTP/1.1) lets a client send several requests on one connection without waiting, but the server must answer them **in order**. One slow response blocks all those behind it, and buggy proxies broke it, so browsers never enabled it.

**Multiplexing** (HTTP/2) cuts each request and response into binary **frames** tagged with a **stream ID**. Frames from many streams are interleaved on one connection and reassembled at the other end, so:

- responses can come back in any order, as each is ready;
- a slow response does not block others at the HTTP level;
- one connection replaces about six, with one handshake and one well-warmed congestion window;
- the client can give streams priorities, so the CSS comes before the images.

The limit: all the streams still share one TCP connection, so a lost packet stalls all of them until it is resent. HTTP/3 removes that by running over QUIC.

### Why can HTTP/2 be slower than HTTP/1.1 on a bad network, and how does HTTP/3 fix it?
level: hard
HTTP/2 puts every request to a site on **one TCP connection**. TCP guarantees in-order delivery of one byte stream, so when a packet is lost, the receiver holds every later byte, from all streams, until the lost packet is resent, at least a round trip later. On a network that loses a few percent of packets, every loss freezes the whole page's downloads. And TCP's congestion control halves the sending rate of that one connection on each loss.

HTTP/1.1 with six connections suffers less: a loss stalls only one connection, and the other five keep going, each with its own congestion window.

HTTP/3 runs on **QUIC**, which knows about streams: each stream is ordered on its own, so a lost packet only delays the stream it carried, and the others keep flowing. QUIC also recovers from loss with better information (packet numbers are never reused, so it never confuses a resend with the original) and keeps connections alive when the phone switches networks.

### What was HTTP/2 server push, and why was it removed?
level: medium
**Server push** let a server send responses the client had not asked for yet: with the HTML for `/`, push `app.css` and `app.js`, saving a round trip.

Why it failed:

- the server cannot see the browser's cache, so it often pushed files the browser already had, wasting bandwidth on every visit;
- it was hard to get right: push too much and you delay the HTML itself;
- measurements showed little or no gain on real sites, and few sites used it.

Chrome removed it in 2022 and other browsers followed. The replacements let the **browser** decide, using its cache:

- `<link rel="preload">` in the HTML, or a `Link: </app.css>; rel=preload` header;
- **`103 Early Hints`**: an early, informational response sent while the server is still building the page, listing what to preload or preconnect.

### How does HTTP compression work, and what should and should not be compressed?
level: medium
The client advertises what it can decode with `Accept-Encoding: gzip, br, zstd`. The server compresses the **body** with one of them and labels it `Content-Encoding: br`. The client decompresses it transparently. `Vary: Accept-Encoding` tells caches to store separate copies per encoding.

- **gzip** works everywhere and is fast.
- **Brotli** is 15 to 25% smaller for text; compress static assets with it ahead of time at a high level, and use a lower level for dynamic responses.
- **zstd** is newer, nearly as small and much faster to compress.

Compress text: HTML, CSS, JavaScript, JSON, SVG, XML. Do not compress already compressed formats (JPEG, PNG, WebP, MP4, ZIP, PDF), and skip tiny responses, where the work outweighs the saving.

Where to do it: usually at the CDN or reverse proxy (nginx `gzip on; brotli on;`), not in the app, so app servers spend CPU on application work. Security note: compressing responses that mix secrets with attacker-controlled input over HTTPS can leak the secret through the compressed size (the BREACH attack), which is why CSRF tokens are often masked per response.

### What is chunked transfer encoding, and when is it used?
level: medium
In HTTP/1.1 a kept-alive connection needs each body's end marked. Usually `Content-Length` does it, but that requires knowing the size before sending the first byte.

With `Transfer-Encoding: chunked`, the body is sent as a series of chunks, each prefixed by its size in hex, and ended by a chunk of size 0 (optionally followed by trailer headers). The server can start sending before it knows the total.

Used for:

- streaming large or generated responses (exports, reports) without holding them in memory;
- sending the top of an HTML page early (streaming server-side rendering);
- long-lived responses such as server-sent events.

Frameworks do it automatically: in Node, `res.write()` without a `Content-Length` produces chunked output. HTTP/2 and HTTP/3 do not use chunked encoding at all; their DATA frames and end-of-stream flag do the same job. A common bug is setting a wrong `Content-Length` by hand, which truncates or hangs responses.

### Which front-end performance techniques from the HTTP/1.1 era are unnecessary or harmful with HTTP/2 and HTTP/3?
level: hard
| Technique | Why it existed | With HTTP/2 and HTTP/3 |
| --- | --- | --- |
| Domain sharding | Get past 6 connections per host | Harmful: extra DNS, handshakes and slow starts, and streams cannot be prioritised together |
| Big single bundles | Fewer requests | Often harmful: one small change invalidates the whole cached bundle; moderate, cacheable chunks are better |
| Image sprites | Fewer requests | Unnecessary; hard to maintain and wastes memory |
| Inlining CSS and images | Save a request | Only for small critical CSS; otherwise it defeats caching |
| Cookie-free asset domains | Avoid sending big cookies with every asset | Less important with HPACK, though still a separate cache and security boundary |

What still matters: the number of **round trips** (chains of dependencies, like a script that loads a script that loads data), the number of **bytes**, caching, using a CDN near users, and `preconnect` or `preload` for critical resources. Requests became cheap; waiting did not.
