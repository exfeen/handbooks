title: From URL to Page: What Happens When You Press Enter

Typing an address and pressing Enter starts a chain of about a dozen steps across your browser, the network, a data centre and back. Knowing each step, and how long it takes, is the classic interview question and the key to making any site fast.

## Cheat sheet

| Term | What it means |
| --- | --- |
| URL | The address: scheme, host, port, path, query and fragment, like `https://shop.example.com/cart?id=7#top` |
| HSTS | A rule a site sets so the browser always uses HTTPS for it, even if you type `http://` |
| DNS lookup | Turning the host name into an IP address (see [DNS](#f03)) |
| TCP handshake | SYN, SYN-ACK, ACK: one round trip to open a connection (see [TCP and UDP](#f02)) |
| TLS handshake | Agreeing keys and checking the certificate: one round trip in TLS 1.3 (see [TLS](#f06)) |
| RTT | Round-trip time: how long a message takes to get there and back |
| TTFB | Time to first byte: from pressing Enter to the first byte of the response |
| Load balancer | The front door of a site that passes each request to one of many servers |
| DOM | The tree of elements the browser builds from the HTML |
| CSSOM | The tree of style rules the browser builds from the CSS |
| Render tree | DOM plus CSSOM: only what will be shown, with its styles |
| Layout | Working out the size and position of every box (also called reflow) |
| Paint, composite | Filling in the pixels, then stacking the layers on the screen |
| Render-blocking | A file the browser must have before it can show anything: CSS, and scripts in the head |
| `defer`, `async` | Script attributes that let the HTML keep parsing while the script downloads |
| Critical rendering path | The minimum chain of steps from the first byte to the first pixels |

> remember Words first: a **round trip** is one message there and its answer back; on a phone far from the server it can take 100 to 300 ms, and almost every step below costs at least one. **Parsing** means reading text and turning it into a structure a program can use. A **renderer** is the part of the browser that turns HTML and CSS into pixels. **Latency** is delay per message; **bandwidth** is how many bytes per second fit through.

## The whole journey in one picture

Here is every step, in order. The rest of the chapter takes them one at a time.

1. **The browser reads what you typed**: is it a URL or a search? Which scheme, host and path? Is the site on the HSTS list? Is a copy already cached?
2. **DNS** turns the host name into an IP address.
3. **TCP** opens a connection to that address, and **TLS** makes it private and proves the server is who it says.
4. The browser sends the **HTTP request**.
5. **On the server side**, a load balancer picks a server, the app runs, maybe asks a cache and a database, and builds a response.
6. The **HTTP response** comes back: a status, headers and the HTML.
7. The browser **builds the page**: it parses the HTML into the DOM, fetches and parses CSS into the CSSOM, runs scripts, works out the layout, paints and composites.

Step through it. Each arrow is one message across the network; DNS is your resolver, LB the site's load balancer, App an application server and DB its database:

```sim flow
title=pressing Enter on www.example.com
parties=Browser|DNS|LB|App|DB
steps=Browser: parse URL, HSTS, cache :: You typed www.example.com. The browser decides it is an address, not a search, switches to https:// because the site is on its HSTS list, and finds no usable copy in its caches.|Browser>DNS: www.example.com? :: The name is not in the browser or operating system cache, so the browser asks its DNS resolver.|DNS>>Browser: 203.0.113.10 :: The address of the site's load balancer (LB), with a TTL saying how long it may be cached.|Browser>LB: TCP SYN to port 443 :: The first message of the TCP handshake. Port 443 is HTTPS.|LB>>Browser: SYN-ACK :: The server agrees. One round trip has passed.|Browser>LB: ACK + TLS ClientHello :: The last TCP message and the first TLS message travel together.|LB>>Browser: ServerHello, cert, Finished :: TLS 1.3 needs one round trip. The browser checks the certificate is valid for www.example.com and signed by a trusted authority.|Browser>LB: GET / with cookies :: The request, encrypted: method, path, Host, cookies and Accept headers.|LB>App: GET / :: TLS ends at the load balancer. It picks a healthy app server and passes the request on over the private network.|App>DB: SELECT products :: The app reads the session from the cookie, checks its cache, and asks the database for what is not cached.|DB>>App: 20 rows :: The data the page needs.|App>>LB: 200 OK, HTML :: The app fills a template with the data and returns the HTML.|LB>>Browser: 200 OK, compressed HTML :: The HTML streams back, usually compressed with Brotli or gzip.|Browser: parse, fetch CSS and JS, paint :: The parser builds the DOM as bytes arrive, finds the CSS, scripts and images and fetches them, then lays out and paints.
```

Count the round trips before the HTML even starts to arrive: one for DNS, one for TCP, one for TLS and one for the request itself. That is **4 round trips plus the server's own time**, which is why distance matters so much.

## Step 1: the browser reads what you typed

Before anything touches the network, the browser works on the text in the address bar.

**URL or search?** `example.com` looks like a host name, so it is treated as an address. `how to cook rice` has spaces, so it goes to the search engine.

**Parsing the URL.** A full URL has up to six parts:

| Part | In `https://shop.example.com:8443/cart?id=7#reviews` | Notes |
| --- | --- | --- |
| Scheme | `https` | `http` uses port 80 by default, `https` port 443 |
| Host | `shop.example.com` | the name DNS will look up |
| Port | `8443` | left out most of the time, so the default is used |
| Path | `/cart` | which resource on the server |
| Query | `?id=7` | extra parameters, sent to the server |
| Fragment | `#reviews` | a place on the page; **never sent** to the server |

**HSTS.** If you type `http://` (or nothing), the browser checks its **HSTS** list: sites that told it earlier, with a `Strict-Transport-Security` header, to always use HTTPS, plus a **preload list** built into the browser. For those sites it rewrites the URL to `https://` itself, so no plain-text request ever leaves your machine.

**Caches first.** The browser then checks whether it can skip the network: a **service worker** the site installed may answer, the **HTTP cache** may hold a fresh copy (see [Caching](#f11)), and if a connection to the same host is already open it is **reused**, skipping DNS, TCP and TLS altogether.

> trap The first request is the risky one: without HSTS, the very first request to `http://example.com` goes out in plain text and only then gets redirected to HTTPS. An attacker on the same Wi-Fi can intercept that first request. HSTS (and the preload list for the very first visit) closes that gap.

### Which part of `https://shop.example.com:8443/cart?id=7#reviews` is never sent to the server?
level: easy
options: `:8443` | `/cart` | `?id=7` | `#reviews`
answer: d
1. The port decides where the connection goes, and the path and query are written into the request line: `GET /cart?id=7`.
2. The fragment, `#reviews`, only tells the browser which part of the page to scroll to. The browser keeps it to itself.
3. That is why single-page apps that route on `#/page` work without the server knowing the route.
why: Everything after `#` stays in the browser. Never rely on it to carry data to the server.

### Last month `example.com` answered with `Strict-Transport-Security: max-age=31536000`. Today you type `example.com`. What happens first?
level: easy
options: The browser sends an http request and follows the redirect to https | The browser switches to https itself before sending anything | The browser asks DNS for a special HTTPS address | The browser shows a security warning
answer: b
1. The header told the browser to use HTTPS for this site for a year (31,536,000 seconds).
2. So the browser rewrites the URL to `https://example.com/` internally; no plain-text request is sent.
3. DNS is still asked for the same address as before; HSTS changes the scheme, not the server.
why: HSTS turns "redirect from http to https" into "never use http at all", which removes the first insecure request.

## Step 2 and 3: finding the server and connecting

**DNS.** The browser needs an IP address for the host. It checks its own cache and the operating system's, and if they are empty, asks a resolver, which walks the DNS tree. The [DNS](#f03) chapter covers this in full. With a warm cache it takes no time; cold, it costs about one round trip to the resolver, sometimes more.

**TCP.** The browser opens a [TCP](#f02) connection to the address on port 443: SYN, SYN-ACK, ACK. That is **one round trip** before any data can flow.

**TLS.** Over that connection the browser and server run the [TLS](#f06) handshake: they agree on keys and the server shows its **certificate**, which the browser checks is valid, not expired and issued for this exact host name by an authority it trusts. **TLS 1.3 needs one round trip** (TLS 1.2 needed two).

**HTTP/3 shortcut.** With HTTP/3 the connection runs over **QUIC**, on UDP, and the transport and TLS handshakes are merged into **one round trip**. A browser learns a site supports HTTP/3 from an `Alt-Svc` header or an HTTPS DNS record (see [HTTP versions](#f05)). On a repeat visit, TLS **resumption** with **0-RTT** can even send the request in the very first flight.

| Connection | Round trips before the request can go |
| --- | --- |
| TCP + TLS 1.2 | 3 |
| TCP + TLS 1.3 | 2 |
| QUIC (HTTP/3) | 1 |
| QUIC with 0-RTT resumption | 0 |
| An already-open connection | 0 |

> tip Making connections early: `<link rel="preconnect" href="https://cdn.example.com">` tells the browser to do DNS, TCP and TLS for another host before it needs it, so the round trips overlap with other work.

### The round trip to the server is 50 ms. DNS is not cached and costs one round trip; the connection is TCP with TLS 1.3, and the server answers instantly. When does the first byte of HTML arrive, at the earliest?
level: medium
options: 100 ms | 150 ms | 200 ms | 250 ms
answer: c
check: (1 + 1 + 1 + 1) * 50
sim: f07-waterfall rtt=50 server=0
1. DNS: one round trip, 50 ms.
2. TCP handshake: one round trip, now 100 ms.
3. TLS 1.3 handshake: one round trip, now 150 ms.
4. The request goes out and the first byte of the answer comes back: one more round trip, 200 ms.
why: Four round trips before the first byte. On a 250 ms mobile round trip the same page needs a full second before anything arrives.

### With DNS already cached, how many round trips does a brand-new connection need before the GET can be sent: over TCP with TLS 1.3, and over HTTP/3?
level: medium
options: 2 and 1 | 3 and 2 | 2 and 2 | 1 and 0
answer: a
1. TCP needs one round trip for SYN and SYN-ACK; TLS 1.3 adds one more. That is 2.
2. QUIC, which carries HTTP/3, does its transport and TLS 1.3 handshakes together in one round trip. That is 1.
3. Zero is only possible for a repeat visit with 0-RTT resumption, or an open connection.
why: Fewer handshakes is the main reason HTTP/3 feels faster on slow, far-away networks.

## Step 4: the HTTP request

Once the connection is ready, the browser sends the request (see [HTTP](#f04)). Over HTTP/1.1 it is plain text inside the TLS tunnel; HTTP/2 and HTTP/3 send the same information in a compact binary form.

```http the request the browser sends
GET / HTTP/1.1
Host: www.example.com
User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ...
Accept: text/html,application/xhtml+xml,*/*;q=0.8
Accept-Encoding: gzip, br, zstd
Accept-Language: en-IN,en;q=0.9
Cookie: session=8f2a9c41e7
```

- **Host** says which site you want, because one IP address can serve thousands of sites.
- **Cookie** carries the cookies the browser has for this site, which is how the server knows you are signed in (see [Cookies](#f08) and [Sessions](#f09)).
- **Accept-Encoding** says which compression the browser understands.

## Step 5: on the server side

The address DNS returned is rarely a single computer. A large site's request passes through several layers:

| Layer | What it does |
| --- | --- |
| CDN edge | A server near you that may answer from its cache without going further |
| Load balancer | Ends TLS, picks a healthy app server (round-robin, least connections), passes the request on |
| Reverse proxy or web server | nginx or similar: serves static files, compresses, limits request rates |
| App server | Your code: routing, middleware, reading the session, business logic |
| Cache | Redis or Memcached: answers repeated questions in about a millisecond |
| Database | The source of truth: PostgreSQL, MySQL; usually the slowest step |

The app then builds the response: it fills an HTML template with data, or returns JSON for an app that renders in the browser.

> tip Where server time goes: TTFB is network round trips plus server work. If the server work is long, the usual suspects are slow database queries (missing indexes, many small queries), calls to other services, and no caching.

### Users get `502 Bad Gateway` from your site, and the browser shows no certificate warning. Where is the problem most likely?
level: medium
options: The DNS record points to the wrong address | The browser's cache is stale | The app servers behind the load balancer are down or failing | The TLS certificate has expired
answer: c
1. A 502 is a real HTTP response, so DNS, TCP and TLS all worked: the browser reached a server and that server answered.
2. "Bad gateway" means a proxy or load balancer could not get a good answer from the server behind it.
3. An expired certificate would stop the browser before any response, with a warning page.
why: 502 and 504 come from the middle layer about the layer behind it. Check the app servers and their health checks.

### A page's TTFB is 1.8 s, but once the HTML arrives it paints in 200 ms. The round trip is 40 ms. Where should you look first?
level: medium
options: The size of the JavaScript bundle | The images on the page | The server: slow queries or missing caching | The CSS
answer: c
1. Four round trips at 40 ms is about 160 ms. The rest of the 1.8 s is spent before the first byte leaves the server.
2. Bundles, images and CSS are fetched after the HTML arrives, and the page paints 200 ms later, so the front end is fine.
3. Look at the server: profile the request, find slow database queries, add indexes or a cache.
why: Split the time into before the first byte (network plus server) and after (the browser). Fix the bigger half.

## Step 6: the response

```http the response
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Content-Encoding: br
Cache-Control: no-cache
Set-Cookie: session=8f2a9c41e7; Path=/; Secure; HttpOnly; SameSite=Lax
Strict-Transport-Security: max-age=31536000; includeSubDomains

<!doctype html>
<html>
<head>
  <link rel="stylesheet" href="/app.css">
  <script src="/app.js" defer></script>
...
```

- The **status code** says what happened: `200` fine, `301` or `302` go elsewhere, `404` not found, `500` the server broke.
- **Content-Type** tells the browser it is HTML, in UTF-8.
- **Content-Encoding: br** means the body is compressed with Brotli; the browser unpacks it.
- **Cache-Control** and **Set-Cookie** tell the browser what to store.

A **redirect** (`301`, `302`, `307`, `308` with a `Location` header) sends the browser to start again at another URL, which can mean another DNS lookup, connection and request.

### Why do performance guides warn against chains like `http://example.com` to `https://example.com` to `https://www.example.com`?
level: easy
options: Redirects are not cached by browsers | Each redirect is a whole extra request, often with its own DNS and connection | Search engines ignore redirects | Redirects turn off compression
answer: b
1. Every redirect means the browser must send a new request to the new URL and wait for it.
2. When the host changes (`example.com` to `www.example.com`), that can mean another DNS lookup, TCP and TLS too.
3. On a 200 ms round trip, two redirects can easily add half a second before the real page starts.
why: Link straight to the final URL, and use HSTS so the http to https hop never happens.

## Step 7: building the page

Now the browser turns bytes into pixels. This is the **rendering pipeline**:

1. **Parse HTML into the DOM.** Bytes become characters (using the charset), characters become tags, tags become nodes in a tree. This happens as the bytes stream in, not after the whole file arrives.
2. **Parse CSS into the CSSOM.** Every stylesheet the HTML points to is fetched and turned into a tree of rules.
3. **Run JavaScript.** Scripts can read and change both trees, so the browser has to be careful about when it runs them.
4. **Build the render tree.** DOM plus CSSOM, keeping only what will be shown: `display: none` elements and the `<head>` are left out.
5. **Layout** (also called reflow). Work out the exact size and position of every box, from the viewport width down.
6. **Paint.** Fill in the pixels: text, colours, borders, images, shadows, often into several layers.
7. **Composite.** Stack the layers in the right order on screen, usually on the GPU.

Put the steps in order:

```sim arrange
items=download the HTML bytes|parse them into the DOM|fetch the CSS, build the CSSOM|join them into the render tree|layout: sizes and positions|paint: fill in the pixels|composite the layers on screen
lines=yes
```

The pipeline does not run just once. When JavaScript changes the page, the browser redoes the part it has to:

| Change | Steps redone |
| --- | --- |
| `width`, `height`, `top`, font size, adding elements | layout, paint, composite (expensive) |
| `color`, `background`, `visibility` | paint, composite |
| `transform`, `opacity` | composite only (cheap, can run on the GPU) |

> trap Hidden is not removed: `visibility: hidden` and `display: none` are not the same. `display: none` removes the element from the render tree, so it takes no space. `visibility: hidden` keeps it in the layout, taking up space, and only skips painting it.

### Which of these is left out of the render tree?
level: easy
options: A `<p>` with `visibility: hidden` | An image with `opacity: 0` | A `<div>` with `display: none` | A `<span>` of text inside a paragraph
answer: c
1. The render tree holds everything that takes part in layout.
2. `visibility: hidden` and `opacity: 0` elements still take up space, so they stay in.
3. `display: none` removes the element and its children entirely, so it is not in the render tree.

### You want a smooth sliding animation. Animating which property is cheapest?
level: medium
options: `width` | `top` | `margin-left` | `transform`
answer: d
1. `width`, `top` and `margin-left` change geometry, so every frame redoes layout, paint and composite.
2. `transform` moves an already-painted layer, so only the composite step runs, often on the GPU.
3. At 60 frames a second the browser has about 16 ms per frame, and layout on a big page can eat all of it.
why: Animate `transform` and `opacity`; avoid animating anything that changes layout.

## Render-blocking resources and the critical rendering path

The browser could paint the moment it has some DOM, but two kinds of file make it wait:

- **CSS is render-blocking.** Painting without styles would show an ugly unstyled page and then jump, so the browser waits for every stylesheet in the `<head>` before the first paint.
- **Scripts are parser-blocking.** A plain `<script src="app.js">` stops the HTML parser: the script must download and run first, because it might change the document (for example with `document.write`). A script also waits for the CSS before it, because it might read styles.

The **critical rendering path** is the chain the first paint depends on: the HTML, the CSS in the head, and any blocking scripts. Every file in that chain costs at least a round trip. Shortening it is most of front-end performance.

Script attributes change when the script runs:

| Script tag | Download | Runs | Order kept | Use for |
| --- | --- | --- | --- | --- |
| `<script src>` | stops parsing | at once, then parsing resumes | yes | almost never, in the head |
| `<script src defer>` | in parallel | after the HTML is parsed, before `DOMContentLoaded` | yes | your app's code |
| `<script src async>` | in parallel | as soon as it arrives, pausing the parser briefly | no | independent scripts like analytics |
| `<script type="module">` | in parallel | like `defer` by default | yes | modern module code |

The browser has one more trick: a **preload scanner** reads ahead in the raw HTML while the parser is blocked and starts downloading the CSS, scripts and images it finds, so blocked time is not wasted.

Play with a first visit. Every bar is a fetch; orange is handshakes, grey is waiting for the server, blue is bytes arriving. Raise the round trip, switch the script to `defer`, then switch to HTTP/2:

```sim f07-waterfall
rtt=100
images=8
```

Ways to shorten the path:

- Put scripts at `defer` (or `type="module"`), and only `async` for scripts nothing depends on.
- Keep CSS small; inline the few rules the first screen needs (**critical CSS**) and load the rest without blocking.
- Use `preconnect` for other hosts and `<link rel="preload">` for late-discovered files like fonts.
- Cut round trips: a CDN near users, HTTP/2 or HTTP/3, no redirect chains, caching for repeat visits.
- Compress (Brotli, gzip) and set `width` and `height` on images so the layout does not jump.

### A `<script src="app.js">` with no attributes sits in the `<head>`. What does it do to the page?
level: easy
options: The HTML parser stops until the script has downloaded and run | Nothing until the page has loaded | It downloads in parallel and runs when ready, in any order | It is ignored until the user clicks
answer: a
sim: f07-waterfall js=blocking
1. A plain script might change the document, so the parser cannot safely go on past it.
2. The parser stops, the script downloads (and waits for any CSS before it), runs, and only then does parsing continue.
3. Nothing below the script can be shown until then, so the first paint is delayed.
why: Add `defer` and the script downloads in parallel and runs after parsing, without blocking the paint.

### `chart.js` uses a function defined in `lib.js`. Both are in the head and should not block the page. Which tags fit?
level: medium
options: Both `async` | Both `defer`, `lib.js` first | `lib.js` plain, `chart.js` `async` | Both plain, at the top of the head
answer: b
1. `async` scripts run as soon as each arrives, in any order, so `chart.js` might run before `lib.js` and crash.
2. `defer` scripts download in parallel but run in the order they appear, after parsing.
3. A plain script blocks the parser, which is what we wanted to avoid.
why: `defer` keeps order and does not block. `async` is for scripts that depend on nothing and that nothing depends on.

### In the waterfall, with HTTP/1.1, why do some images start late even though the browser found them all at once?
level: hard
options: The server sends images one at a time on purpose | Images always wait for the JavaScript | The CSS hides them until it loads | HTTP/1.1 sends one request at a time per connection, and browsers open at most about 6 connections per host
answer: d
sim: f07-waterfall http=HTTP/1.1 images=18
1. Over HTTP/1.1 a connection carries one request and its response at a time.
2. Browsers open up to about 6 connections per host, and each new one first pays for its own TCP and TLS handshakes.
3. With 18 images, the rest queue until a connection is free.
4. HTTP/2 and HTTP/3 send every request at once on a single connection (multiplexing), so the queue disappears.
why: This queuing was why old sites spread files over several domains; with HTTP/2 that trick now hurts.

## Where the time goes

Split the time into two halves and measure each:

| Phase | Made of | Fix with |
| --- | --- | --- |
| Before the first byte (TTFB) | redirects, DNS, TCP, TLS, request, server work | CDN, fewer redirects, HTTP/3, faster queries, caching |
| After the first byte | download, CSS, blocking JS, layout, paint, images | `defer`, small CSS, preload, compression, image sizes |

Browsers report these in the Network panel of developer tools as a **waterfall** (exactly like the simulation), and in the Performance API. Google's **Core Web Vitals** measure what users feel:

- **LCP** (Largest Contentful Paint): when the biggest thing on the first screen appears. Good: under 2.5 s.
- **INP** (Interaction to Next Paint): how quickly the page reacts to taps and clicks. Good: under 200 ms. It replaced FID in 2024.
- **CLS** (Cumulative Layout Shift): how much things jump around while loading. Good: under 0.1.

```bash timing a request from the command line
curl -o /dev/null -s -w 'dns %{time_namelookup}  tcp %{time_connect}  tls %{time_appconnect}  ttfb %{time_starttransfer}  total %{time_total}\n' https://www.example.com/
```

> tip Two events the page fires: `DOMContentLoaded` when the HTML is fully parsed and deferred scripts have run; `load` when everything, images included, has finished. Neither is what the user sees first; that is the first paint.

### A shop's servers are in London. A user in Sydney has a 280 ms round trip. Which single change speeds up their first visit the most?
level: medium
options: Minify the JavaScript | Give the server a faster CPU | Serve the site through a CDN with edges near Sydney | Compress the images more
answer: c
sim: f07-waterfall rtt=280
1. With a 280 ms round trip, the four round trips before the first byte alone cost over a second.
2. A CDN edge near Sydney does the TCP and TLS handshakes over a short round trip and serves cached files from nearby.
3. Smaller files and a faster CPU help, but they do not remove a single round trip.
why: On long distances, latency dominates. Move the server closer to the user, or cut round trips.

## Interview questions

### What happens when you type a URL into the browser and press Enter? *
level: medium
Walk it end to end, naming each step and what it costs:

1. **Input and URL parsing.** The browser decides whether the text is a URL or a search, and splits it into scheme, host, port, path and query. The fragment stays in the browser.
2. **HSTS and caches.** If the host is on the HSTS list (sent earlier or preloaded), `http` becomes `https` before anything is sent. The browser checks a service worker and its HTTP cache, and reuses an open connection if there is one.
3. **DNS.** Browser cache, OS cache and `hosts` file, then the recursive resolver, which walks root, TLD and authoritative servers if it has nothing cached. Result: an IP address with a TTL.
4. **TCP.** The three-way handshake to port 443: one round trip.
5. **TLS.** TLS 1.3 handshake: key exchange and the certificate check (valid dates, right host name, trusted chain). One round trip. With HTTP/3, QUIC merges steps 4 and 5 into one round trip over UDP.
6. **HTTP request.** `GET /` with `Host`, cookies, `Accept` and `Accept-Encoding` headers.
7. **Server side.** Maybe a CDN edge answers from cache. Otherwise a load balancer ends TLS and picks a server, a reverse proxy passes it on, the app routes the request, reads the session, asks a cache and the database, and renders HTML.
8. **HTTP response.** Status, headers (`Content-Type`, `Cache-Control`, `Set-Cookie`, compression) and the body, streamed. A redirect would restart from the new URL.
9. **Rendering.** The parser builds the **DOM** as bytes arrive; the preload scanner starts fetching CSS, scripts and images; CSS becomes the **CSSOM** and blocks the first paint; plain scripts block parsing. DOM plus CSSOM gives the **render tree**, then **layout**, **paint** and **composite**.
10. **After.** `DOMContentLoaded`, then `load`; scripts may fetch more data and change the page, which reruns layout and paint.

Finish with the cost: about **four round trips plus server time** before the first byte on a cold visit, so latency, redirects and render-blocking files decide how fast the page feels. Interviewers often then dig into one step: be ready to go deep on DNS, TLS or the rendering pipeline.

### What is the critical rendering path, and how do you make it shorter? *
level: medium
The **critical rendering path** is the sequence the browser must finish before it can paint the first pixels: download the HTML, build the DOM, download and parse the CSS into the CSSOM, run any parser-blocking scripts, build the render tree, lay out, paint.

What lengthens it:

- **Render-blocking CSS**: the browser waits for every stylesheet in the head.
- **Parser-blocking scripts**: a plain `<script src>` stops the parser while it downloads and runs.
- **Round trips**: each critical file needs at least one, and files found late (a font named inside CSS, CSS imported by CSS) add more in sequence.

How to shorten it:

| Goal | How |
| --- | --- |
| Fewer critical files | `defer` or `type="module"` scripts, `async` for independent ones, inline critical CSS |
| Fewer bytes | minify, compress with Brotli, split CSS and JS by page |
| Fewer round trips | CDN, HTTP/2 or HTTP/3, `preconnect`, `preload` for late-found files, no redirects |
| Nothing on repeat visits | long cache lifetimes on fingerprinted files (`app.3f9a.js`) |

Measure it with the waterfall in developer tools and with LCP. A good follow-up: server rendering helps here because the HTML itself contains the content, while a client-rendered app must download and run JavaScript before showing anything.

### What is the difference between `async` and `defer`? *
level: easy
Both download the script **in parallel** with HTML parsing, instead of stopping the parser like a plain `<script src>`. They differ in **when the script runs**:

| | `defer` | `async` |
| --- | --- | --- |
| Runs | after the HTML is fully parsed, before `DOMContentLoaded` | as soon as it has downloaded, pausing the parser |
| Order between scripts | kept, in document order | not kept, whichever arrives first |
| Good for | your app's code, scripts that need the DOM or each other | independent scripts: analytics, ads, widgets |

```html
<script src="/vendor.js" defer></script>
<script src="/app.js" defer></script>        <!-- runs after vendor.js -->
<script src="https://stats.example/a.js" async></script>
```

Also worth saying: `type="module"` scripts are deferred by default; `defer` and `async` only apply to scripts with a `src`; and putting a plain script at the end of `<body>` was the old workaround, which still delays the download until the parser reaches it.

### What are reflow and repaint, and how do you avoid doing them too often?
level: medium
- **Reflow** (layout) recalculates the size and position of elements. It is triggered by changing geometry: width, height, margins, fonts, adding or removing elements, or resizing the window. It can spread to parents and siblings, so it is expensive.
- **Repaint** redraws pixels without changing geometry: colours, backgrounds, `visibility`.
- **Composite-only** changes, `transform` and `opacity`, just move or fade already-painted layers and are the cheapest.

The classic mistake is **layout thrashing**: reading a layout value right after writing one, in a loop, forcing a fresh layout each time.

```js
// bad: every read forces a layout because the previous line changed one
for (const el of items) el.style.width = box.offsetWidth + "px";

// good: read once, then write
const w = box.offsetWidth;
for (const el of items) el.style.width = w + "px";
```

Other habits: batch DOM changes (or build them in a `DocumentFragment`), animate `transform` and `opacity` instead of `top` or `width`, use `requestAnimationFrame` for visual updates, and set `width` and `height` on images so their arrival does not move the page (which also keeps CLS low).

### Why can a site with a fast server still feel slow on a phone?
level: medium
Because most of the waiting is **round trips**, not server work or bandwidth.

- A mobile network can have a 100 to 300 ms round trip. A cold visit needs about 4 before the first byte (DNS, TCP, TLS, request), so 0.4 to 1.2 s is gone before the server's speed matters.
- Every redirect, every new host (fonts, a CDN, an API on another domain) and every file found late (a font named inside the CSS) adds more round trips in sequence.
- TCP **slow start** sends only about 10 packets (around 14 KB) in the first round trip, so a big HTML or CSS file needs several round trips to arrive.
- Phones have slower CPUs, so parsing and running a large JavaScript bundle can take seconds by itself.

Fixes: serve from a CDN near users, use HTTP/2 or HTTP/3, avoid redirects, `preconnect` to other hosts, keep the critical HTML and CSS small, ship less JavaScript and `defer` it, and cache aggressively for repeat visits.

### How does HTTPS change this journey, and what are HSTS and the preload list?
level: medium
HTTPS adds the **TLS handshake** after TCP: one more round trip with TLS 1.3 (two with TLS 1.2). In it the server proves its identity with a **certificate** and both sides agree on keys, so everything after is encrypted and cannot be changed in transit. HTTP/3 over QUIC folds TCP and TLS into one round trip, and resumption can make a repeat connection 0-RTT.

The weak spot is the first plain `http://` request a user makes before being redirected: an attacker on the network can intercept it and keep the user on HTTP (**SSL stripping**).

- **HSTS**: the site sends `Strict-Transport-Security: max-age=31536000; includeSubDomains`. From then on, the browser rewrites every `http` URL for that site to `https` before sending, and refuses to let the user click through certificate errors.
- **Preload list**: HSTS only works after the first visit. Sites can add `preload` to the header and submit their domain to a list built into browsers, so even the very first visit is HTTPS-only.

Trade-off: once HSTS is on with a long `max-age`, you cannot go back to HTTP for that domain (and with `includeSubDomains`, for any subdomain) until it expires, so roll it out with a short `max-age` first.

### What is a CDN, and where does it fit in the URL-to-page journey?
level: medium
A **CDN** (content delivery network) is a network of servers spread around the world. DNS for your site points users to a nearby **edge** server (through geo DNS or anycast), so the journey changes at steps 3 to 7:

- **TCP and TLS** finish with the nearby edge, over a short round trip, instead of a server on another continent.
- **Static files** (images, CSS, JS, fonts) are served from the edge's cache, often without reaching your servers at all.
- **Dynamic requests** go on from the edge to your origin over a connection the CDN keeps open and warm, which is still faster than the user connecting directly.

It also absorbs traffic spikes, blocks some attacks (DDoS protection, a web application firewall), and compresses and caches responses based on `Cache-Control` headers (see [Caching](#f11)).

Trade-offs: cached content can be stale until purged, personalised pages must not be cached for everyone (`Cache-Control: private`), and it is one more party that sees your traffic and must be configured correctly.

### What are Core Web Vitals, and what affects each one?
level: hard
Google's three user-centred measures of page experience, measured on real users at the 75th percentile:

| Metric | Measures | Good | Hurt by |
| --- | --- | --- | --- |
| **LCP**, Largest Contentful Paint | when the main content appears | under 2.5 s | slow TTFB, render-blocking CSS and JS, a large hero image found late, client-side rendering |
| **INP**, Interaction to Next Paint | how quickly the page responds to input (replaced FID in March 2024) | under 200 ms | long JavaScript tasks on the main thread, heavy event handlers, big DOM updates |
| **CLS**, Cumulative Layout Shift | how much visible content jumps | under 0.1 | images and ads without set sizes, late-loading fonts, content inserted above what the user reads |

Fixes match the causes: for LCP, a faster server or CDN, `preload` the hero image, `fetchpriority="high"`, less blocking CSS and JS; for INP, break long tasks up, do less work per click, move heavy work to a web worker; for CLS, give images and embeds `width` and `height` (or `aspect-ratio`), reserve space for ads, and use `font-display` with fallback fonts sized to match.

A follow-up: lab tools (Lighthouse) give a repeatable test, but real-user data (the Chrome UX Report, or your own measurement with `PerformanceObserver`) is what counts.

### What is the difference between `DOMContentLoaded` and `load`?
level: easy
Both are events the page fires while loading, at different points:

- **`DOMContentLoaded`** fires on `document` when the HTML has been fully parsed and every `defer` and module script has run. It does **not** wait for images, stylesheets (unless a script was waiting for them) or `async` scripts.
- **`load`** fires on `window` when **everything** is done: images, iframes, stylesheets, fonts and scripts.

```js
document.addEventListener("DOMContentLoaded", () => console.log("DOM ready"));
window.addEventListener("load", () => console.log("all loaded"));
```

Use `DOMContentLoaded` (or simply `defer`) to start code that needs the DOM; waiting for `load` delays your code behind every image. Neither event is when the user first sees something: that is the first paint and LCP, which usually happen in between.
