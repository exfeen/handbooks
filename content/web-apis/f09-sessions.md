title: Sessions: Adding Memory to a Stateless Web

HTTP treats every request as a stranger. A session gives the server a memory: a random ID in a cookie points to what the server knows about you, from the moment you log in until you log out or go quiet for too long.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Stateless | The server keeps nothing between requests; each one must carry all it needs |
| Session | What the server remembers about one visitor: who they are, their cart, when they arrived |
| Session ID | A long random value that names one session; the browser holds it in a cookie |
| Session store | Where sessions live on the server side: memory, Redis or a database |
| Idle timeout | The session ends after this long with no requests (sliding expiry) |
| Absolute timeout | The session ends this long after login, however active the user is |
| Regenerate | Give the session a new ID at login, to stop session fixation |
| Destroy | Delete the session on the server at logout, not just the cookie |
| Sticky sessions | The load balancer sends a user to the same server every time |
| Shared store | Every server reads sessions from one place, such as Redis |
| Stateful vs stateless auth | Server keeps sessions (look up an ID) or the client carries a signed token (check a signature) |

> remember Words first: **state** is anything remembered between one moment and the next, like "this user is logged in". A **store** is any place data is kept. **Redis** is a very fast in-memory key-value database, often used for sessions and caches. A **load balancer** spreads requests over several servers. **Entropy** is how unpredictable a value is, counted in bits: 128 random bits means 2 to the power 128 possible values.

## HTTP is stateless

Every [HTTP](#f04) request is handled on its own. When `GET /cart` arrives, nothing in the protocol says "this is the same person who just logged in". That design is deliberate: a server that remembers nothing can answer anyone, crash and restart, and be copied onto a hundred machines without trouble.

But applications need memory: who is logged in, what is in the cart, which step of a form you are on. Something has to connect one request to the next.

Ways that do not work well:

- **The IP address**: many users share one (an office, a mobile network behind NAT), and one user's address changes as their phone moves between networks.
- **Data in the URL** (`?user=42`): anyone can change it, and it leaks through links, logs and the `Referer` header.
- **Sending the username and password with every request**: it works (HTTP Basic auth), but the secret travels everywhere and checking a password hash on every request is slow on purpose.

The answer most of the web uses is the **session**: the server remembers you, and the browser carries a **ticket number** for that memory in a [cookie](#f08).

### Why can't a server just recognise returning users by their IP address?
level: easy
options: Many users can share one IP address, and one user's IP changes as they move between networks | IP addresses are encrypted | Servers cannot see the client's IP | IP addresses are too long to store
answer: a
1. Homes, offices and mobile networks put many devices behind one public address (NAT), so one IP can be hundreds of people.
2. A phone moving from Wi-Fi to mobile data gets a new address mid-visit.
3. So the IP neither picks out one person nor stays the same for one person.
why: Identity must travel with the browser, not the network. That is what the session cookie does.

## How a session works

```sim flow
title=log in, use the site, log out
parties=Browser|App server|Session store
steps=Browser>App server: POST /login (email, password) :: The user signs in over HTTPS.|App server: check password hash :: The server compares the password with the stored hash.|App server>Session store: save a3f9 → user 42 :: It creates a session with a new random ID and stores who it belongs to.|App server>>Browser: Set-Cookie: sid=a3f9 :: The browser gets only the ID, in an HttpOnly, Secure, SameSite cookie.|Browser>App server: GET /orders, Cookie: sid=a3f9 :: Every later request carries the cookie automatically.|App server>Session store: who is a3f9? :: The server looks the ID up.|Session store>>App server: user 42, expires 10:30 :: Found and not expired: the request is user 42's. The expiry is pushed forward.|App server>>Browser: 200, user 42's orders|Browser>App server: POST /logout :: The user logs out.|App server>Session store: delete a3f9 :: The session is destroyed on the server, so the ID is now worthless.|App server>>Browser: Set-Cookie: sid=; Max-Age=0 :: And the browser is told to drop the cookie.
```

The important idea: **the cookie holds no data**, only a random reference. Everything about the user stays on the server, where the user cannot read or change it. This is **stateful** authentication: the server keeps state and looks it up on each request.

## The session ID

The session ID is the only thing standing between an attacker and the user's account. Anyone who has it **is** the user, as far as the server can tell. So:

- **Random and long**: generated by a cryptographically secure random generator with at least 64 bits of entropy (OWASP's minimum); 128 bits or more is the usual choice. Never a counter, a timestamp, a user ID or a hash of the email.
- **Meaningless**: it names a session; it does not contain who the user is.
- **Kept in a cookie** with `Secure`, `HttpOnly` and `SameSite=Lax`, ideally named with the `__Host-` prefix. Never in the URL, where it leaks into history, logs, shared links and `Referer` headers.
- **New at every login**: if the ID stayed the same from before login to after, an attacker who planted a known ID in the victim's browser would be logged in as the victim the moment they sign in. That is **session fixation**, and regenerating the ID at login stops it. Regenerate when privileges change too (becoming an admin, for example).

```js generating an ID yourself in Node
import { randomBytes } from "node:crypto";
const sessionId = randomBytes(32).toString("base64url");   // 256 random bits, safe in a cookie
```

> tip Store a hash: keep `sha256(sessionId)` in the database instead of the ID itself. If the sessions table leaks, the attacker gets hashes, which cannot be put in a cookie.

### Which of these is a good session ID?
level: easy
options: The user's ID, like `1042` | `base64(email + login time)` | 32 bytes from a cryptographically secure random generator | An incrementing counter
answer: c
1. A user ID or a counter can be guessed: try 1043 and you are someone else.
2. Base64 is an encoding, not a secret; anyone can decode it, and the email and time are guessable.
3. 32 random bytes from a secure generator (`crypto.randomBytes`) cannot be guessed or worked out from anything.
why: A session ID must be unguessable and carry no meaning.

### An attacker visits the site, gets session ID `x7`, and tricks the victim's browser into using `x7` too. The victim then logs in. What stops the attacker from now being logged in as the victim?
level: medium
options: The HttpOnly flag | A longer idle timeout | Storing the session in Redis | Regenerating the session ID at login, so `x7` is thrown away
answer: d
1. This is session fixation: the attacker knows the ID before the victim logs in.
2. If the server keeps the same ID after login, `x7` becomes a logged-in session that the attacker also holds.
3. If the server issues a brand-new ID at login and drops the old one, `x7` is worthless.
why: Always regenerate the session ID when the user logs in or gains privileges.

### Why is `https://shop.com/orders?sid=a3f9` a bad way to carry a session ID?
level: easy
options: URLs cannot hold letters and numbers together | It makes the page slower to load | The ID leaks into browser history, server logs, shared links and the Referer header | Cookies are always faster than URLs
answer: c
1. URLs are copied everywhere: history, bookmarks, proxy and server logs, analytics, and the `Referer` header sent to other sites.
2. A user who pastes the link to a friend hands over their session.
3. A cookie is kept out of all of those and can be `HttpOnly` and `Secure`.

## Where sessions live

The server needs somewhere to keep sessions. Three common choices:

| Store | Speed | Survives a restart | Shared by many servers | Good for |
| --- | --- | --- | --- | --- |
| Server memory | fastest | no | no | development, one small server |
| Redis (or Memcached, Valkey) | about 1 ms | yes, with persistence | yes | most production apps |
| Database table | a few ms | yes | yes | durable sessions, "log out everywhere", audit |

Redis fits sessions well because each key can expire by itself: set a TTL of 30 minutes and Redis deletes the session when it runs out, which is the idle timeout for free.

```js server.js sessions in Redis with express-session
import express from "express";
import session from "express-session";
import { RedisStore } from "connect-redis";
import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();

const app = express();
app.set("trust proxy", 1);                   // the load balancer ends TLS; trust its X-Forwarded-Proto
app.use(express.urlencoded({ extended: false }));
app.use(session({
  store: new RedisStore({ client: redis, prefix: "sess:" }),
  secret: process.env.SESSION_SECRET,        // signs the cookie so it cannot be forged
  name: "__Host-sid",
  resave: false,
  saveUninitialized: false,                  // no session until there is something to keep
  rolling: true,                             // each response pushes the expiry forward: an idle timeout
  cookie: { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 60 * 1000 },
}));
```

```sql sessions in a database table
CREATE TABLE sessions (
  id_hash     TEXT PRIMARY KEY,               -- sha256 of the session ID
  user_id     BIGINT NOT NULL REFERENCES users (id),
  data        JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX sessions_user ON sessions (user_id);

-- "log out of all devices"
DELETE FROM sessions WHERE user_id = 42;
```

### An app keeps sessions in its server's memory. After every deploy, all users are logged out. Why?
level: easy
options: The sessions lived in the old process's memory, which was thrown away on restart | Deploys change the cookie names | Browsers delete cookies when a site is updated | The new code cannot read old cookies
answer: a
1. Memory belongs to the running process. A deploy stops the old process and starts a new one with empty memory.
2. The browsers still send their session IDs, but the new process has no record of them.
3. Every ID is unknown, so everyone looks logged out.
why: Put sessions in a store outside the app process (Redis or a database) and deploys stop logging people out.

## A session's life: create, refresh, expire, destroy

1. **Create** at login: a new ID, stored with the user's ID, the creation time and the last-seen time.
2. **Refresh** on each request: update the last-seen time and push the expiry forward (a **sliding** expiry). This is what keeps an active user logged in.
3. **Expire**, two ways that work together:
   - **Idle timeout**: no request for, say, 30 minutes ends the session. It protects a computer left unlocked.
   - **Absolute timeout**: the session ends, say, 8 hours after login, however active the user is. It caps how long a stolen session ID stays useful, and forces a fresh login now and then.
4. **Destroy** at logout: delete the session **on the server**, then clear the cookie. Clearing only the cookie leaves the session alive for anyone who copied the ID.

Move the timeouts and pick a kind of day:

```sim f09-timeout
idle=30
absolute=8
day=lunch
```

An absolute timeout needs a little code, because "rolling" cookies only give you the idle one:

```js the absolute timeout and logout
const ABSOLUTE = 8 * 60 * 60 * 1000;

app.post("/login", async (req, res, next) => {
  const user = await checkPassword(req.body.email, req.body.password);
  if (!user) return res.status(401).send("wrong email or password");
  req.session.regenerate((err) => {          // a brand-new ID: stops session fixation
    if (err) return next(err);
    req.session.userId = user.id;
    req.session.createdAt = Date.now();
    res.redirect("/");
  });
});

app.use((req, res, next) => {
  if (req.session.createdAt && Date.now() - req.session.createdAt > ABSOLUTE) {
    return req.session.destroy(() => res.status(401).send("session expired, please log in again"));
  }
  next();
});

app.post("/logout", (req, res, next) => {
  req.session.destroy((err) => {             // gone from Redis: the ID is worthless now
    if (err) return next(err);
    res.clearCookie("__Host-sid", { path: "/", secure: true, httpOnly: true, sameSite: "lax" });
    res.redirect("/login");
  });
});
```

> trap A client-side logout is not a logout: removing the cookie with JavaScript, or only sending `Max-Age=0`, leaves the session valid on the server. Anyone who copied the ID earlier (from a shared computer, a log, malware) can keep using it until it times out.

### Idle timeout 30 minutes, absolute timeout 8 hours. A user logs in at 9:00 and clicks something every few minutes all day without a break. When are they logged out?
level: medium
options: 9:30 | 13:00 | 17:00 | Never, while they stay active
answer: c
sim: f09-timeout idle=30 absolute=8 day=steady
1. They are never idle for 30 minutes, so the idle timeout never fires.
2. The absolute timeout counts from login, regardless of activity: 9:00 plus 8 hours is 17:00.
3. At 17:00 the session ends and they must log in again.
why: Idle protects against walking away; absolute caps the life of any session, even a busy one.

### Idle timeout 30 minutes. The user's last request was at 12:00, and their next is at 12:40. What happens?
level: easy
options: The request works and the expiry moves to 13:10 | The session expired at 12:30, so they must log in again | The session expired at 12:40 | Nothing, idle timeouts only apply overnight
answer: b
sim: f09-timeout idle=30 day=lunch
1. With a sliding expiry, each request moves the end to 30 minutes after it: 12:30.
2. Nothing arrived before 12:30, so the session ended then.
3. The 12:40 request carries a dead ID, so the server asks them to log in again.

### A user clicks "log out". The app only deletes the cookie in the browser. What is the risk?
level: medium
options: None, without the cookie the session is gone | The user cannot log in again | The server runs out of memory | Anyone who copied the session ID earlier can keep using it until it times out
answer: d
1. The session still exists in the server's store, and the ID still points to it.
2. The user's own browser no longer sends it, but a copy (from malware, a shared computer, a leaked log) still works.
3. A real logout deletes the session on the server first, then clears the cookie.

## Scaling sessions across many servers

With one server, sessions in memory just work. Add a [load balancer](#f07) and two more servers, and a request may land on a server that has never seen your session. There are two fixes:

| | Sticky sessions | Shared session store |
| --- | --- | --- |
| How | the load balancer sends each user back to the same server (by a cookie it sets, or a hash of the IP) | every server reads and writes sessions in one place (Redis, a database) |
| A server dies or is redeployed | its users lose their sessions | nothing happens; another server answers |
| Load spread | uneven: heavy users stay stuck to one server | even: any server can take any request |
| Extra parts | none | the store, which must itself be highly available |
| Used for | legacy apps, WebSocket connections | most modern apps |

Try it: watch each request, then make server A die:

```sim f09-cluster
store=memory
```

> tip Stateless servers: once sessions live in a shared store, the app servers keep nothing between requests, so you can add, remove and restart them freely. That property is what makes autoscaling and rolling deploys easy.

### Three servers, round-robin load balancing, sessions in each server's memory. A user logs in on server A. Of their next requests, roughly how many find the session?
level: medium
options: All of them | About 1 in 3 | About 2 in 3 | None of them
answer: b
sim: f09-cluster store=memory
1. Round-robin sends requests to A, B, C, A, B, C in turn.
2. Only A has the session in memory; B and C have never seen it.
3. So about one request in three works, and the user flips between logged in and logged out.

### You use sticky sessions with sessions in memory. One server crashes. What do its users see?
level: medium
options: Nothing, the load balancer copies their sessions | Their requests queue until it restarts | They are logged out, because their sessions existed only on that server | They are logged out of every site
answer: c
sim: f09-cluster store=sticky fail=yes
1. Sticky sessions route each user to one server, but the session still lives only in that server's memory.
2. When it crashes, the load balancer sends its users elsewhere, where their session IDs are unknown.
3. Every user of that server is logged out and loses any session data, such as a cart.
why: Sticky sessions hide the problem until a server dies or is redeployed. A shared store removes it.

### Sessions live in a single Redis server shared by all app servers. What happens if Redis goes down?
level: hard
options: No server can check any session, so every logged-in request fails or looks logged out | Nothing, app servers cache every session | Only half the users are affected | Users stay logged in until they log out
answer: a
1. The app servers keep nothing themselves; every request asks Redis "who is this ID?".
2. With Redis down, no lookup works, so the whole site behaves as if nobody is logged in (or errors).
3. The shared store is now a single point of failure: run Redis with replicas and automatic failover (Sentinel or a managed service), and decide whether a store outage should fail closed.
why: Moving state out of the app servers does not remove it; it moves the availability problem to the store.

## Stateful sessions and stateless tokens

There is a second way to remember a user: instead of the server keeping a session and the browser keeping an ID, the server gives the browser a **signed token** that itself says who the user is, such as a JWT. Each server checks the signature with a key, and needs no lookup at all.

| | Server-side session | Signed token (stateless) |
| --- | --- | --- |
| The client holds | a random ID | the data itself, signed |
| Each request | one lookup in the store | one signature check, no lookup |
| Log out or ban a user right now | delete the session: instant | hard: the token stays valid until it expires, unless you add a denylist (which is a lookup again) |
| Scaling | needs a shared store | any server with the key can check it |
| Size on each request | a short ID | a larger token |
| Fits | web apps on one domain | APIs, mobile apps, service-to-service calls |

Neither is better everywhere. Many systems combine them: short-lived tokens (minutes) for speed, and a server-side record of the longer-lived refresh token so that logout and bans still work. The [Session authentication](#u04) and [Tokens](#u05) chapters go deeper.

### An account is compromised, and you must sign the user out of every device immediately. Which design makes this simplest?
level: medium
options: Stateless JWTs that last 30 days | Sessions in each server's memory with sticky routing | Keeping the user ID in a plain cookie | Server-side sessions: delete every session for that user
answer: d
1. With server-side sessions in a shared store, `DELETE FROM sessions WHERE user_id = 42` (or the Redis equivalent) ends them all at once.
2. A 30-day JWT stays valid until it expires; you would need a denylist checked on every request.
3. Memory sessions are spread over servers with no easy way to find them all, and a plain user ID cookie is not a session at all.
why: Instant revocation is the big strength of stateful sessions.

## Interview questions

### HTTP is stateless. How do sessions add state? *
level: easy
**Stateless** means each HTTP request is independent: the protocol does not link one request to the next. A **session** adds that link:

1. At login, the server creates a session record (user ID, creation time, expiry, any data) in a **session store**, under a long random **session ID**.
2. It sends the ID to the browser in a cookie: `Set-Cookie: __Host-sid=...; Secure; HttpOnly; SameSite=Lax`.
3. The browser sends the cookie with every request; the server looks the ID up and knows who is asking.
4. Each request refreshes the expiry; logout or a timeout deletes the record.

Points that show depth: the cookie carries **only a reference**, so the user cannot read or change their own data; the ID must be **unguessable** and **regenerated at login**; and the store must be **shared** once there is more than one server. The alternative is a stateless signed token, where the client carries the data and the server only checks a signature.

### How do you scale sessions across many servers? *
level: medium
The problem: with sessions in each server's memory, a load balancer may send a request to a server that has never seen the session.

Two answers:

- **Sticky sessions** (session affinity): the load balancer pins each user to one server, using a cookie it sets or a hash of the client IP. Simple, no new parts. But a crash or deploy logs out everyone on that server, load gets uneven, and autoscaling is awkward. IP hashing also breaks when many users share an IP.
- **Shared session store**: sessions live in Redis (or Memcached, or a database) that every server reads. Any server can answer any request, servers can come and go freely, and deploys log nobody out. The cost is a network hop (about a millisecond) per request and a store that must be **highly available**: Redis with replicas and failover, or a managed service.

The modern default is a shared store with stateless app servers. Sticky routing is still used where a connection itself is stateful, such as WebSockets, often together with a shared store. Mentioning the third option, stateless signed tokens, and its revocation trade-off rounds the answer off.

### Compare session-based and token-based (JWT) authentication. *
level: medium
| | Session | Token (JWT) |
| --- | --- | --- |
| What the client holds | random ID | signed claims (user, expiry, roles) |
| Server work per request | look the ID up in the store | verify the signature |
| Revocation | instant: delete the session | hard until expiry; needs a denylist or short lifetimes |
| Scaling | shared store needed | any server with the key; no store |
| Size | small cookie | larger, sent on every request |
| Data freshness | always current (roles changed? next request sees it) | stale until the token is reissued |
| Typical home | server-rendered web apps, same-site SPAs | APIs, mobile apps, microservices, third-party access |

How to choose: for a browser app on your own domain, server-side sessions in an `HttpOnly` cookie are simple and safe. Tokens shine when many independent services must check identity without sharing a store, or for non-browser clients. Common hybrid: a short-lived access token (5 to 15 minutes) plus a refresh token that is tracked on the server, so logout still works. Pitfalls to name: storing tokens in `localStorage` exposes them to XSS, and a long-lived JWT cannot be taken back. See [Session authentication](#u04) and [Tokens](#u05).

### What is session fixation, and how do you prevent it?
level: medium
In **session fixation**, the attacker chooses the victim's session ID **before** the victim logs in:

1. The attacker gets a valid, not-logged-in session ID from the site.
2. They make the victim's browser use it: a link with the ID in the URL on sites that accept that, or a cookie planted from a compromised subdomain.
3. The victim logs in. If the server keeps the same ID, the session is now authenticated, and the attacker holds the same ID.

Prevention:

- **Regenerate the session ID on login** (and on any privilege change), destroying the old one. In Express: `req.session.regenerate()`.
- Accept session IDs **only from cookies**, never from URLs.
- Use the `__Host-` cookie prefix, so a subdomain cannot plant a cookie for your host.
- Reject IDs the server did not issue (strict session handling), and keep idle and absolute timeouts.

### How do you choose idle and absolute session timeouts?
level: medium
They protect against different things and are used together:

- **Idle (inactivity) timeout**: ends a session after a period with no requests. Protects a device left unattended. Implemented as a sliding expiry: each request pushes it forward.
- **Absolute timeout**: ends a session a fixed time after login, whatever the activity. Limits how long a stolen ID is useful and forces regular re-authentication.

Typical values (OWASP's guidance): idle 2 to 5 minutes for high-value apps such as banking, 15 to 30 minutes for ordinary ones; absolute around 4 to 8 hours, a working day. Consumer apps with "remember me" use much longer sessions but require a fresh login (**re-authentication**) before sensitive actions like changing the password or email.

Implementation notes: enforce both **on the server** (the cookie's own expiry is only a hint); store the creation time in the session for the absolute check; warn users before an idle logout in apps with long forms; and expire sessions in the store automatically (a Redis TTL, or a cleanup job for a database table).

### How do you implement logout correctly, including "log out of all devices"?
level: medium
**Single logout:**

1. Delete the session from the **server-side store**, so the ID stops working everywhere, including any copies.
2. Clear the cookie with the same name, Path and Domain: `Set-Cookie: __Host-sid=; Path=/; Secure; HttpOnly; Max-Age=0`.
3. Optionally send `Clear-Site-Data: "cookies", "storage"` to wipe what the site stored in the browser.
4. Make logout a **POST** (with CSRF protection), so another site cannot log users out with an image tag.

**Log out everywhere:** keep sessions findable by user: a `user_id` column in a sessions table, or a Redis set `user:42:sessions` holding the IDs. Then delete them all. Do it automatically when the password changes or an account is reported compromised.

With stateless tokens, logout is harder: the token stays valid until it expires, so you need short lifetimes plus server-tracked refresh tokens you can revoke, or a denylist of token IDs.

### Where would you store sessions: memory, Redis or a database?
level: easy
| Store | Pros | Cons |
| --- | --- | --- |
| Process memory | fastest, no setup | lost on restart and deploy, not shared between servers, grows with users |
| Redis (or Valkey, Memcached) | about 1 ms, shared, built-in expiry per key | another service to run and keep highly available; Memcached loses data on restart |
| Database | durable, easy to query (all sessions of a user), audit trail | slower, adds load to the main database, needs a cleanup job for expired rows |

The usual production answer is **Redis**, with TTLs matching the idle timeout and replication for availability. A database is a good fit when sessions must survive anything, when you need to list and revoke a user's sessions, or when traffic is modest. Memory is only for development or a single small server. Whatever the store, keep session data small (an ID and a few fields), and consider storing a hash of the session ID rather than the ID itself.

### What makes a session ID secure?
level: easy
- **Unpredictable**: from a cryptographically secure random generator (`crypto.randomBytes`, not `Math.random`), with at least 64 bits of entropy and usually 128 or more, so guessing is hopeless.
- **Meaningless**: no user ID, email, timestamp or counter inside it.
- **Transported safely**: only in a cookie with `Secure`, `HttpOnly`, `SameSite=Lax` and the `__Host-` prefix; never in URLs; HTTPS everywhere with HSTS.
- **Short-lived**: idle and absolute timeouts enforced on the server.
- **Rotated**: a new ID at login and on privilege changes (stops fixation).
- **Destroyed** on logout, on the server.
- **Stored carefully**: ideally only a hash of it on the server, so a leaked sessions table cannot be replayed.

Frameworks often also **sign** the cookie (express-session's `secret`), which lets the server reject made-up IDs before even asking the store.
