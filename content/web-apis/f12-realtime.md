title: The Real-Time Web: Polling, SSE, WebSockets and Webhooks

HTTP was built for the client to ask and the server to answer. Chat, live scores, notifications and dashboards need the opposite: the server speaking first. This chapter covers every way to get there, what each costs, and how to keep it working when you have more than one server.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Short polling | The client asks "anything new?" every few seconds |
| Long polling | The client asks, and the server holds the request open until there is news or a timeout |
| Server-Sent Events (SSE) | One long HTTP response the server keeps writing events into; server to client only |
| `text/event-stream` | SSE's format: `data:`, `event:`, `id:` and `retry:` lines, a blank line after each event |
| `EventSource` | The browser API for SSE; reconnects by itself and sends `Last-Event-ID` |
| WebSocket | A two-way connection that starts as HTTP and is then upgraded; `ws://` and `wss://` |
| Upgrade handshake | `GET` with `Upgrade: websocket`, answered by `101 Switching Protocols` |
| Frame | One unit of WebSocket data: text, binary, ping, pong or close |
| Ping / pong | Heartbeat frames that check the other side is still there and keep idle connections alive |
| Webhook | An HTTP `POST` one server sends to another when something happens |
| HMAC signature | A hash made with a shared secret, proving a webhook really came from the sender |
| WebRTC | Direct browser to browser audio, video and data, with servers only to help them meet |
| Pub/sub | Publish/subscribe: a channel (Redis, NATS, Kafka) that copies each message to every server listening |
| Backoff with jitter | Waiting longer after each failed reconnect, plus a random amount, so clients do not all retry at once |

> remember Words first: **real-time** on the web means "within a fraction of a second", not hard real time. **Latency** is the delay between an event happening and the user seeing it. A **persistent connection** is one that stays open after the first exchange, so later messages skip the setup. A **heartbeat** is a tiny message sent on a timer just to prove a connection is alive. **Fan-out** is sending one message to many receivers.

## The problem: the server cannot speak first

In plain HTTP the client sends a request and the server sends exactly one response. The server has no way to reach a browser on its own: it does not know the browser's address, the browser is usually behind a home router that blocks incoming connections, and there is no open request to answer.

So every real-time technique on the web is one of two tricks:

1. **Ask often** (polling), or ask once and **let the server answer late** (long polling).
2. **Keep a connection open** and let the server write into it whenever it wants (SSE, WebSockets).

Between two **servers** the problem is easier: both have public addresses, so the one with news simply sends an HTTP request to the other. That is a **webhook**.

### Why can a web server not simply send a message to a browser when something happens?
level: easy
options: HTTP only lets a server answer a request, and the browser is not listening for incoming connections | Browsers block all messages from servers | Servers do not know the browser's language | It would be too slow
answer: a
1. HTTP is request and response: one request in, one response out. With no open request there is nothing to answer.
2. The browser is a client, usually behind a router (NAT) that drops unexpected incoming connections, so the server cannot connect to it either.
3. So the browser must open something first, and the techniques in this chapter differ in what it opens and how long it stays open.

## Short polling

The simplest way: ask on a timer.

```js polling every 5 seconds
setInterval(async () => {
  const res = await fetch("/api/notifications?after=" + lastId);
  const items = await res.json();
  for (const n of items) { show(n); lastId = n.id; }
}, 5000);
```

It works everywhere and every proxy understands it. The costs:

- **Delay**: news waits for the next poll, up to a whole interval (on average half of one).
- **Wasted requests**: most polls come back empty, and each one costs headers, maybe a TLS handshake, authentication, and a database query.
- **A bad trade**: halving the delay doubles the load.

> tip Polling is often enough: when updates are rare and a delay is fine, such as checking a report's status every 10 s or refreshing a dashboard every minute, polling is the right answer. Do not build WebSockets for that.

### A client polls every 10 s. A message arrives at the server just after a poll. Roughly how long before the user sees it?
level: easy
options: About 0 s | About 5 s | About 10 s | About 20 s
answer: c
check: 10
sim: f12-timeline every=10
1. The poll just missed it, so the message waits on the server until the next poll.
2. The next poll is 10 s later. That is the worst case; on average a message waits half an interval, 5 s.

### 10,000 users keep a page open that polls every 5 s. How many requests per second does that send to your servers?
level: medium
options: 500 | 2,000 | 5,000 | 50,000
answer: b
check: 10000 / 5
1. Each user sends one request every 5 s, which is 1/5 of a request per second.
2. 10,000 users × 1/5 = 2,000 requests per second, even when nothing at all is happening.
why: Polling load grows with users ÷ interval, whether or not there is news.

## Long polling

Long polling keeps the same requests but stops answering empty ones. The server **holds** the request until it has news or a timeout passes (often 20 to 30 s), then answers. The client immediately asks again.

```sim flow
title=long polling: the server answers only when there is news
parties=Browser|Server
steps=Browser>Server: GET /messages?after=41 :: The client asks for anything after message 41.|Server: nothing yet, so it waits :: Instead of answering "nothing", the server keeps the request open.|Server>>Browser: 200 [message 42] :: Twelve seconds later a message arrives, and the held request is answered at once.|Browser>Server: GET /messages?after=42 :: The client shows it and immediately asks again.|Server: still nothing after 25 s :: No news within the timeout.|Server>>Browser: 204 No Content :: The server answers empty, before a proxy kills the idle request.|Browser>Server: GET /messages?after=42 :: And the client asks again.
```

```js long polling client
async function listen() {
  while (true) {
    try {
      const res = await fetch("/api/messages?after=" + lastId);   // the server holds this up to 25 s
      if (res.status === 200) for (const m of await res.json()) { show(m); lastId = m.id; }
    } catch {
      await new Promise((r) => setTimeout(r, 2000));               // network trouble: wait, then try again
    }
  }
}
```

Better than polling: news arrives almost at once, and there are far fewer empty answers. But:

- Each waiting client holds a request open on the server, so the server must handle many idle connections cheaply (Node and Go do; one thread per request does not).
- A full request, with all its headers, is needed for every message.
- Proxies and load balancers close requests that are idle too long (AWS's default is 60 s), so the timeout must stay below theirs.
- Messages that arrive while the client is between requests must be kept and sent with the next one: the `after=` cursor does that.

### With long polling, what does the server do when a request arrives and there is no news?
level: easy
options: Answers at once with an empty list | Closes the connection | Sends a WebSocket upgrade | Holds the request open until news arrives or a timeout passes
answer: d
1. Answering at once with nothing is short polling.
2. Long polling waits: the response is sent the moment there is news, or empty after a timeout of about 20 to 30 s.
3. Either way the client sends the next request right after, so there is almost always one request waiting on the server.

## Server-Sent Events

**Server-Sent Events** use one ordinary HTTP request whose response never ends. The server sends `Content-Type: text/event-stream` and then writes small text events into the body whenever it likes:

```http an event stream
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache

: a comment line, often sent as a keep-alive

id: 101
event: price
data: {"symbol":"ACME","price":41.20}

id: 102
event: price
data: {"symbol":"ACME","price":41.35}

retry: 5000
```

Each event is a few `field: value` lines and a blank line. `data` is the message, `event` names its type, `id` labels it, and `retry` tells the browser how long to wait before reconnecting.

```js server.js (Express)
app.get("/events", (req, res) => {
  res.set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
  res.flushHeaders();
  const send = (e) => res.write(`id: ${e.id}\nevent: price\ndata: ${JSON.stringify(e.data)}\n\n`);
  const stop = prices.subscribe(send);                              // your own source of events
  const beat = setInterval(() => res.write(": ping\n\n"), 15000);   // keeps proxies from closing it
  req.on("close", () => { clearInterval(beat); stop(); });
});
```

```js browser
const events = new EventSource("/events");
events.addEventListener("price", (e) => update(JSON.parse(e.data)));
events.onerror = () => console.log("connection lost; EventSource will reconnect by itself");
```

What makes SSE attractive:

- It is plain HTTP, so it passes through proxies, works with HTTP/2, and uses normal cookies.
- `EventSource` **reconnects automatically** and sends a `Last-Event-ID` header, so the server can replay what was missed.
- It is very simple on both sides.

Its limits:

- **One direction only**: server to client. The client sends with ordinary `fetch` requests.
- **Text only** (UTF-8); binary must be encoded.
- `EventSource` cannot set custom headers such as `Authorization`, so it relies on cookies (or a fetch-based library).
- Over **HTTP/1.1**, browsers allow only **6 connections per host**, across all tabs. Each open stream takes one. HTTP/2 removes this by carrying many streams on one connection.
- Some proxies buffer responses; nginx needs `proxy_buffering off` (or the header `X-Accel-Buffering: no`) for events to flow at once.

### A live sports page shows scores pushed from the server. Users never send anything back on that page. Which is the simplest good fit?
level: easy
options: Server-Sent Events | WebSocket | Short polling every second | Webhooks
answer: a
1. The data only flows one way, server to browser, and is text: exactly what SSE is for.
2. SSE is plain HTTP, reconnects by itself and resumes with `Last-Event-ID`, with no extra protocol to run.
3. WebSockets would work, but add two-way machinery you do not need. Polling every second wastes requests. Webhooks are server to server.

### A dashboard opens an SSE stream per tab over HTTP/1.1. A user opens a seventh tab and it never loads. Why?
level: medium
options: SSE allows only one stream per user | The server ran out of memory | EventSource does not work in tabs | Browsers allow about 6 connections per host on HTTP/1.1, and six open streams are using them all
answer: d
1. Each SSE stream is a request that never finishes, so it holds a connection for as long as the tab is open.
2. With HTTP/1.1 a browser opens at most about 6 connections to one host, shared by every tab. Six streams use them all, so the seventh tab's requests wait forever.
3. Serving over HTTP/2 fixes it: many streams share one connection. Sharing one stream between tabs (with a SharedWorker or BroadcastChannel) also works.

## WebSockets

A **WebSocket** is a full two-way connection: either side can send a message at any time, with only a few bytes of overhead. It starts life as an HTTP request, so it can use port 443 and pass through the same infrastructure, and then the connection is **upgraded** to a different protocol.

```sim flow
title=opening a WebSocket
parties=Browser|Server
steps=Browser>Server: GET /chat, Upgrade: websocket :: An ordinary HTTP/1.1 GET, with Connection: Upgrade, Sec-WebSocket-Version: 13, a random Sec-WebSocket-Key and the page's Origin.|Server: checks Origin and login :: The server decides whether to accept: is this page allowed, and who is the user (usually from a cookie)?|Server>>Browser: 101 Switching Protocols :: It agrees, with Sec-WebSocket-Accept: a hash of the client's key, which proves it really speaks WebSocket.|Browser: onopen fires :: From here on the same TCP connection carries WebSocket frames, not HTTP.|Browser>Server: text frame: hello :: Either side may send at any time; a frame adds only 2 to 14 bytes.|Server>>Browser: text frame: new message :: The server pushes whenever it has something.|Server>Browser: ping :: Every 30 s or so the server checks the client is still there.|Browser>>Server: pong :: Browsers answer pings automatically.|Browser>Server: close 1000 :: Either side starts a clean close with a code; the other echoes it and TCP closes.
```

The handshake on the wire:

```http the upgrade request and the 101 answer
GET /chat HTTP/1.1
Host: chat.example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://app.example.com

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

`Sec-WebSocket-Accept` is the Base64 of the SHA-1 hash of the key plus a fixed string from the standard. It is not security: it only proves the server understood the upgrade, so an ordinary HTTP server or cache cannot be mistaken for one.

After the upgrade, data travels in **frames**. Each has a type (an **opcode**): text, binary, a continuation of a bigger message, close, ping or pong. Frames from the browser to the server are **masked** with a random key, a defence against old proxies that might cache or misread the bytes, not encryption. For privacy you use `wss://`, which is WebSocket over TLS, exactly like `https://`.

```js server.js (Node, the ws package)
const { WebSocketServer } = require("ws");
const wss = new WebSocketServer({ port: 8080 });

wss.on("connection", (ws, req) => {
  if (req.headers.origin !== "https://app.example.com") return ws.close(1008, "origin not allowed");
  ws.alive = true;
  ws.on("pong", () => { ws.alive = true; });
  ws.on("message", (data) => {
    for (const client of wss.clients) if (client.readyState === 1) client.send(String(data));   // 1 = OPEN
  });
});

// heartbeat: drop connections that stopped answering pings
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 30000);
```

```js browser
const ws = new WebSocket("wss://chat.example.com/chat");
ws.onopen = () => ws.send(JSON.stringify({ type: "join", room: "general" }));
ws.onmessage = (e) => show(JSON.parse(e.data));
ws.onclose = (e) => console.log("closed", e.code);   // 1000 normal, 1006 dropped without a close frame
```

Things to know before you choose WebSockets:

- **No automatic reconnect**: unlike `EventSource`, you write it (see below).
- **CORS does not apply.** Any web page can open a WebSocket to your server, and the browser sends your cookies with it. The server must check the `Origin` header itself, or an attacker's page can talk to your server as the user (cross-site WebSocket hijacking).
- The browser API cannot set headers like `Authorization`. Use a cookie, or fetch a short-lived one-time ticket and pass it in the URL or the first message. A long-lived token in the URL ends up in logs.
- Every proxy and load balancer in the path must support the upgrade and long idle times. nginx needs it spelled out:

```nginx passing WebSockets through nginx
location /chat {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 120s;   # longer than the heartbeat interval
}
```

### What status code does a server send to accept a WebSocket upgrade?
level: easy
options: 200 OK | 201 Created | 101 Switching Protocols | 302 Found
answer: c
check: 101
1. The client's `GET` carries `Upgrade: websocket`, asking to change protocols on this connection.
2. `101 Switching Protocols` means "agreed": after this response the connection speaks WebSocket frames, not HTTP.
3. Any other answer means the upgrade failed, and the browser fires `onerror` and `onclose`.

### Why must a WebSocket server check the Origin header of the upgrade request?
level: medium
options: Because CORS does not protect WebSockets: any site's page can open one, and the browser attaches the user's cookies | To make the handshake faster | Because the Origin header carries the user's password | To choose between ws and wss
answer: a
1. The same-origin policy and CORS govern `fetch` and XHR. The WebSocket constructor is not covered: a page on `evil.example` can connect to `wss://chat.example.com`.
2. The browser sends the user's cookies for `chat.example.com` with the upgrade, so a server that trusts cookies alone would accept the attacker's page as the logged-in user.
3. The browser always sets `Origin` truthfully, so the server must allow only its own origins. This attack is called cross-site WebSocket hijacking.

### Your WebSocket chat works locally, but in production behind a load balancer every idle connection drops after exactly 60 s. What is the most likely cause?
level: medium
options: The browser closes idle WebSockets after 60 s | WebSockets cannot pass through load balancers | The load balancer's idle timeout closes connections with no traffic for 60 s; send a heartbeat more often than that, or raise the timeout | The server's TLS certificate expires every minute
answer: c
1. A drop at exactly the same idle time points to a timer in the path, not to the code or the network.
2. Load balancers and proxies close connections that carry no bytes for a while: AWS load balancers default to 60 s, nginx's `proxy_read_timeout` to 60 s.
3. Pings every 20 to 30 s keep bytes flowing and also detect dead clients. Raising the idle timeout helps, but heartbeats are needed anyway.

## Choosing: a side-by-side race

Here are the four techniques receiving the same minute of messages. Each green dot is a message reaching the browser; compare it with the red mark of when it happened. Move the polling interval:

```sim f12-timeline
every=10
msgs=few
```

| | Short polling | Long polling | SSE | WebSocket |
| --- | --- | --- | --- | --- |
| Direction | Client asks | Client asks | Server to client | Both ways |
| Delay | Up to one interval | About one round trip | About half a round trip | About half a round trip |
| Requests | One per interval, mostly empty | One per message (or timeout) | One, kept open | One upgrade, then frames |
| Overhead per message | Full HTTP request and response | Full HTTP request and response | A few bytes | 2 to 14 bytes |
| Reconnects | Nothing to reconnect | Built into the loop | Automatic, with `Last-Event-ID` | You write it |
| Binary data | Yes | Yes | No, text only | Yes |
| Works through any proxy | Yes | Mostly (timeouts) | Mostly (buffering) | Needs upgrade support |
| Good for | Rare updates, simple status checks | Fallback when nothing else works | Feeds, notifications, AI token streams, prices | Chat, games, collaborative editing |

> trap WebSockets are not always the answer: if the server talks and the client mostly listens, SSE is simpler, reconnects by itself and works with ordinary HTTP tooling. Many live feeds, including streamed answers from chat assistants, are SSE.

### A collaborative whiteboard sends every user's pen strokes to all others, many times a second, in both directions. Which fits best?
level: easy
options: Short polling | Long polling | Server-Sent Events | WebSocket
answer: d
1. Messages flow both ways, often and in small pieces, so per-message overhead matters.
2. Polling and long polling pay a full HTTP request per message. SSE only goes server to client, so every stroke would still need a separate request up.
3. A WebSocket carries both directions on one connection with a few bytes per frame.

## Webhooks: server to server

A **webhook** is how one service tells another that something happened: it sends an HTTP `POST` to a URL the other service registered. A payment provider calls your `/webhooks/payments` when a payment succeeds; GitHub calls your CI server when someone pushes. No connection is kept open; the sender simply makes a request when there is news.

```sim flow
title=a payment webhook, delivered and retried
parties=Payment provider|Your API|Queue
steps=Payment provider>Your API: POST /webhooks/payments :: An event: payment pi_93 succeeded. It carries a timestamp and an HMAC signature header.|Your API: check signature and age :: Recompute the HMAC with the shared secret over the raw body; reject it if it differs or is older than 5 minutes.|Your API>Queue: store event evt_51 :: Save it (the event id is unique, so a repeat is ignored) and hand the work to a queue.|Your API>>Payment provider: 200 OK :: Answer within a few seconds. Slow work happens later, from the queue.|Payment provider: no 2xx? retry later :: If your API had been down or slow, the provider would retry for hours or days with growing gaps.|Payment provider>Your API: POST evt_51 again :: Retries mean the same event can arrive twice: delivery is at least once.|Your API>>Payment provider: 200, already seen :: The unique event id makes the repeat harmless. This is idempotency.
```

Anyone on the internet can `POST` to your webhook URL, so you must prove each call really came from the sender. Providers sign the body with a secret you share:

```js verifying a signed webhook (Express)
const crypto = require("crypto");

app.post("/webhooks/payments", express.raw({ type: "application/json" }), async (req, res) => {
  const ts = req.get("X-Webhook-Timestamp") || "", sig = req.get("X-Webhook-Signature") || "";
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return res.status(400).send("too old");   // stops replays
  const expected = crypto.createHmac("sha256", process.env.WEBHOOK_SECRET).update(`${ts}.${req.body}`).digest("hex");
  const ok = sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!ok) return res.status(401).send("bad signature");

  const event = JSON.parse(req.body);
  const fresh = await db.insertIfNew("webhook_events", event.id);   // unique id: repeats do nothing
  if (fresh) await queue.add("payment-event", event);
  res.sendStatus(200);
});
```

The rules of receiving webhooks well:

- **Verify the signature** over the **raw** body (parsing and re-serialising JSON changes the bytes), compared in constant time.
- **Reject old timestamps** so a captured request cannot be replayed later.
- **Answer 2xx fast**, and do the real work from a queue: senders time out after a few seconds and retry.
- **Be idempotent**: retries and network hiccups mean duplicates will come. Store the event id with a unique constraint.
- **Do not trust order**: events can arrive out of order. When in doubt, fetch the current state from the provider's API.

> tip Testing webhooks locally: the provider cannot reach `localhost`. Use the provider's CLI, which forwards events to your machine, or a tunnel that gives your laptop a temporary public URL.

### A payment provider retries a webhook because your server answered slowly, and a customer's order is shipped twice. What fixes the cause?
level: medium
options: Record each event's id with a unique constraint and skip ids already processed, and answer 2xx quickly | Ask the provider to stop retrying | Process events in a different order | Switch to WebSockets
answer: a
1. Webhooks are delivered **at least once**: if the sender is not sure you got it, it sends it again. Duplicates are normal, not a bug at the provider.
2. Storing the event id and ignoring repeats makes processing **idempotent**: handling it twice has the same effect as once.
3. Answering quickly (and doing the slow shipping work from a queue) also cuts down needless retries.

### How should your server know a webhook really came from the payment provider?
level: medium
options: Check that the request's IP address looks like the provider's | Check that the JSON body has the right fields | Recompute the HMAC signature of the raw body with the shared secret and compare it, and reject old timestamps | Require the provider to use HTTPS
answer: c
1. Anyone can send well-formed JSON to your URL, and HTTPS only protects the connection, not who opened it.
2. An HMAC can only be made by someone who knows the shared secret. If your computed signature matches theirs, the body came from the provider and was not changed.
3. Signing the timestamp too, and rejecting old ones, stops an attacker from replaying a real request they captured. IP allowlists can be an extra layer, but addresses change.

## WebRTC in one paragraph

**WebRTC** lets two browsers send audio, video and data **directly to each other**, usually over UDP, encrypted with DTLS and SRTP. It is what video calls in the browser use. The browsers still need servers to get started: a **signalling** server (often a WebSocket) to exchange connection offers, **STUN** servers to learn their public addresses through home routers, and **TURN** servers to relay the media when a direct path is impossible (strict company firewalls). For calls with many people, a media server (an SFU) receives each stream once and forwards it to the others, because sending your video to every participant separately does not scale.

### Two users on a WebRTC video call are both behind strict company firewalls, and no direct path works. What carries their media?
level: hard
options: The signalling WebSocket | A STUN server | Nothing: the call cannot happen | A TURN server, which relays the media between them
answer: d
1. STUN only tells each browser its public address; it carries no media. It is enough when the routers allow a direct path.
2. When no direct path is possible, WebRTC falls back to a TURN server that relays the encrypted packets between the two.
3. The signalling channel only swaps the setup messages; it is not used for the media itself.

## Scaling real-time connections

Open connections are cheap to start and expensive to keep. A server holding 100,000 WebSockets or SSE streams needs memory for each (tens of KB is common), a file descriptor for each, and heartbeats for each. And the moment you run **more than one server**, a new problem appears: a message arrives at one server, but the users who need it are connected to others.

Tap a user to send a message from them, then add servers and turn pub/sub on:

```sim f12-fanout
servers=2
pubsub=off
```

The usual fix is a **pub/sub** channel that every server subscribes to (Redis pub/sub or streams, NATS, Kafka, or a managed service). The server that receives a message publishes it once; every server gets a copy and writes it to its own connections. Libraries like Socket.IO offer this as an "adapter".

The other things that go wrong at scale:

- **Load balancing**: connections last for hours, so round robin by connection can leave old servers full and new ones empty. Least connections helps.
- **Deploys and crashes drop every connection at once**, and all clients reconnect in the same second (a **thundering herd**). Reconnect with exponential backoff and random **jitter**:

```js reconnecting politely
function connect(attempt = 0) {
  const ws = new WebSocket("wss://chat.example.com/chat");
  ws.onopen = () => { attempt = 0; resync(); };   // after a gap, fetch what was missed
  ws.onmessage = (e) => show(JSON.parse(e.data));
  ws.onclose = () => {
    const wait = Math.min(30000, 1000 * 2 ** attempt) * (0.5 + Math.random() / 2);
    setTimeout(() => connect(attempt + 1), wait);
  };
}
```

- **Missed messages**: anything sent while a client was away is lost unless you can replay it. Give messages ids, keep recent ones (Redis streams, a database), and let the client ask for everything after the last id it saw, as SSE's `Last-Event-ID` does.
- **Sticky sessions**: needed if a library falls back to long polling, so all of a client's requests reach the server holding its state.

### Your chat runs on two servers behind a load balancer. Users say messages reach some people in a room but not others. What is missing?
level: medium
options: Sticky sessions | A pub/sub channel, so a message received by one server is passed to the other server's connected users | A bigger server | HTTP/2
answer: b
sim: f12-fanout servers=2
1. Each server only knows the connections it holds. A message from a user on server 1 is sent to server 1's users and nobody else.
2. Sticky sessions keep one user on one server but do nothing for messages between users on different servers.
3. With pub/sub, server 1 publishes the message and both servers, subscribed to the room's channel, deliver it to their own users.

### After a deploy restarts your WebSocket servers, 50,000 clients reconnect within one second and the servers fall over again. What is the standard fix?
level: hard
options: Exponential backoff with random jitter on the client, so reconnects spread out over time | Reconnect immediately but over HTTP/2 | Make clients poll instead | Turn off heartbeats
answer: a
1. Every client noticed the drop at the same moment, so a fixed retry delay just moves the stampede a few seconds later.
2. Exponential backoff makes each failed attempt wait longer (1 s, 2 s, 4 s...), and jitter adds a random part so clients spread out.
3. On the server side, deploy servers one at a time (draining connections) and rate limit new connections, so a restart never drops everyone at once.

## Interview questions

### Compare short polling, long polling, Server-Sent Events and WebSockets. *
level: medium
| | Short polling | Long polling | SSE | WebSocket |
| --- | --- | --- | --- | --- |
| How | Request on a timer | Request held until news or timeout | One response that never ends | HTTP upgraded to a two-way protocol |
| Direction | Pull | Pull, answered late | Server to client | Both |
| Latency | Up to one interval | About a round trip | Instant | Instant |
| Cost | Many empty requests | One request per message | One open connection | One open connection |
| Reconnect | n/a | Built in to the loop | Automatic, `Last-Event-ID` | Manual |
| Data | Any | Any | UTF-8 text | Text and binary |

How to choose:

- **Polling** when updates are rare and a delay is fine; it is the simplest and most robust.
- **SSE** when the server pushes and the client mostly listens: notifications, feeds, progress, streamed AI output. Plain HTTP, auto reconnect, needs HTTP/2 to avoid the 6-connection limit.
- **WebSocket** when both sides send often: chat, games, collaborative editing, trading screens.
- **Long polling** mainly as a fallback where the others are blocked.

Then mention what all persistent connections share: heartbeats, reconnect with backoff, replaying missed messages, and pub/sub across servers.

### How does a WebSocket connection get established? *
level: medium
1. The client opens a TCP (and, for `wss://`, TLS) connection and sends an HTTP/1.1 `GET` with `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Version: 13`, a random Base64 `Sec-WebSocket-Key`, and the page's `Origin`. Cookies go with it.
2. The server checks the origin and the user, then answers `101 Switching Protocols` with `Sec-WebSocket-Accept`, the Base64 SHA-1 of the key plus a fixed GUID. This proves it understood the WebSocket handshake; it is not authentication.
3. From then on the same connection carries **frames**: text, binary, continuation, ping, pong and close. Client-to-server frames are masked. Frame headers are 2 to 14 bytes.
4. Either side closes with a close frame and a code (1000 normal, 1001 going away, 1008 policy violation); 1006 is reported when the connection dropped without one.

Follow-ups: WebSockets are not covered by CORS, so check `Origin`; the browser cannot set an `Authorization` header, so use cookies or a short-lived ticket; proxies need upgrade support and long idle timeouts; over HTTP/2 the same idea is carried by an extended `CONNECT`.

### How would you scale a WebSocket service to millions of connections? *
level: hard
Split the problem in two: **holding connections**, and **routing messages** between them.

Holding connections:

- Use an event-driven server (Node, Go, Elixir, Rust) that can hold tens or hundreds of thousands of mostly idle sockets per machine; raise file descriptor limits; keep per-connection memory small.
- Put a load balancer in front that supports upgrades and long idle timeouts, balanced by least connections.
- Heartbeat with ping/pong to drop dead connections.
- Keep connection servers thin: they authenticate, subscribe and forward. Business logic lives in ordinary stateless services.

Routing messages:

- A **pub/sub** layer (Redis, NATS, Kafka) with channels per room, user or topic. Each connection server subscribes to the channels its users need and fans messages out locally.
- Track presence (who is online where) in a shared store with expiry.

Surviving failure:

- Clients reconnect with **exponential backoff and jitter**; deploys drain servers one at a time.
- Messages carry ids and are stored briefly, so a reconnecting client asks for everything after its last id.

A strong answer also asks whether WebSockets are needed at all: if the traffic is one-way, SSE over HTTP/2 scales with ordinary HTTP infrastructure.

### What is a webhook, and how do you receive webhooks reliably and securely? *
level: medium
A **webhook** is an HTTP callback: when an event happens in system A (a payment succeeds, code is pushed), A sends an HTTP `POST` with the event to a URL that system B registered. It is push between **servers**, with no connection kept open.

Receiving them well:

- **Authenticate**: verify the HMAC signature header over the **raw** body with the shared secret, using a constant-time compare.
- **Prevent replays**: the signature covers a timestamp; reject anything older than a few minutes.
- **Answer fast**: return `2xx` within a few seconds, and push the real work onto a queue.
- **Expect duplicates**: delivery is at least once, with retries over hours or days. Store event ids with a unique constraint so processing is idempotent.
- **Expect disorder**: do not assume events arrive in order; use timestamps or versions, or fetch the latest state from the sender's API.
- **Operate it**: log every delivery, alert on failures, and be able to replay events (most providers have a "resend" button).

If you are the one **sending** webhooks: sign them, retry with backoff, let customers see delivery logs, and protect yourself from SSRF by refusing URLs that point at internal addresses.

### When would you pick Server-Sent Events over WebSockets?
level: medium
Pick **SSE** when the data flows mainly from server to client and is text:

- Notifications, activity feeds, live scores, prices, progress of a long job, and streaming tokens from a language model.

Why it wins there:

- It is **plain HTTP**: works with existing load balancers, proxies, auth cookies, compression and HTTP/2, with no upgrade step.
- `EventSource` **reconnects automatically** and resumes with `Last-Event-ID`, which you would have to build for WebSockets.
- The server code is a response you keep writing to.

Pick **WebSockets** when the client also sends often and fast (chat with typing indicators, multiplayer games, collaborative editors), when you need binary frames, or when you want one connection for everything.

Caveats of SSE: only UTF-8 text, no custom request headers with `EventSource`, and the HTTP/1.1 limit of about 6 connections per host, which HTTP/2 removes.

### How do you authenticate a WebSocket connection?
level: hard
The browser's `WebSocket` constructor cannot add headers, so the usual `Authorization: Bearer` does not work. The options:

- **Cookies**: the upgrade request carries the site's cookies, so an existing session cookie works. You **must** check `Origin`, since any site can open a socket to you and the cookies go along (cross-site WebSocket hijacking). `SameSite` cookies help when the socket is on the same site.
- **A short-lived ticket**: the client calls an authenticated HTTP endpoint, gets a one-time token valid for, say, 30 s, and passes it in the URL (`wss://.../chat?ticket=...`). The server checks and burns it. Do not put long-lived tokens in URLs: they end up in logs and history.
- **Authenticate in the first message**: accept the connection, require an auth message within a few seconds, and close it otherwise.

Then keep checking: sessions expire and permissions change while a socket stays open for hours, so re-check periodically or close sockets when a session is revoked, and authorise every subscription (may this user join this room?), not just the connection.

### A client was offline for 30 seconds. How do you make sure it does not miss messages?
level: medium
Push protocols only deliver to connected clients, so you need a way to **replay**:

1. Give every message a sortable **id** (a sequence number per room or a stream id).
2. Keep recent messages for a while: a Redis stream, a Kafka topic, or a database table.
3. The client remembers the last id it processed. On reconnect it sends it: SSE does this for you with `Last-Event-ID`; with WebSockets, send it in a "resume" message or fetch `GET /messages?after=<id>` over HTTP.
4. The server sends everything after that id, then switches back to live messages. The client ignores duplicates by id.

If the gap is too old to replay, fall back to fetching the current state from scratch. Combine this with reconnect backoff and jitter so a big outage does not become a stampede.

### What is WebRTC, and why does it still need servers?
level: easy
**WebRTC** is a browser technology for **peer-to-peer** real-time media and data: video calls, voice, screen sharing and data channels, sent directly between browsers, usually over UDP, always encrypted (DTLS and SRTP).

Servers are still needed for:

- **Signalling**: the two browsers must exchange offers, answers and network candidates before they can connect. WebRTC does not define how; a WebSocket server is common.
- **STUN**: tells each browser its public IP and port as seen from outside its router, so peers can try to reach each other.
- **TURN**: relays the media when no direct path works (strict NATs and firewalls). It costs bandwidth, but without it some calls fail.
- **SFUs** for group calls: each participant sends one stream to the media server, which forwards it to the others, instead of everyone sending to everyone.

Compared with WebSockets: WebRTC is for low-latency media between users, can drop late packets instead of waiting for them, and is much more complex to run.
