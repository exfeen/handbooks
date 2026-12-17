title: Session-Based Authentication

HTTP forgets you after every request, so a site that keeps you logged in must give your browser something to send back each time. With sessions, that something is a random ID in a cookie, and everything it means lives on the server.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Session | What the server remembers about one logged-in visitor: user ID, when it started, when last used |
| Session ID | A long random string that names one session, like `sid=Gx8vT0q...` |
| Session store | Where the server keeps sessions: memory, Redis, or a database table |
| Session cookie | The cookie that carries the session ID: `Set-Cookie: sid=...; HttpOnly; Secure; SameSite=Lax` |
| `HttpOnly` | JavaScript on the page cannot read the cookie, so an XSS bug cannot steal it |
| `Secure` | The cookie is only sent over HTTPS |
| `SameSite=Lax` | The cookie is not sent on cross-site form posts and background requests (CSRF protection) |
| `__Host-` prefix | A cookie name that forces `Secure`, `Path=/` and no `Domain` |
| Entropy | How unguessable the ID is: at least 64 random bits, 128 or more in practice |
| Session fixation | The attacker makes you use an ID they know, then waits for you to log in |
| Regenerate | Give the session a new ID at login and at every change of privilege |
| Idle timeout | The session ends after this much time with no requests (for example 30 min) |
| Absolute timeout | The session ends this long after login, however busy (for example 8 h) |
| Logout | Delete the session on the server, then clear the cookie |
| Log out everywhere | Delete every session that belongs to the user |
| Sticky sessions | A load balancer that always sends a user to the same server: a workaround, not a store |

> remember Words first: **authentication** is proving who you are (logging in). **Authorization** is deciding what you may do. A **cookie** is a small name and value the server asks the browser to store and send back (see [cookies](#f08)). **State** is anything a server must remember between requests; a system that keeps it is **stateful**. **Redis** is a very fast in-memory key-value database that many apps use for sessions and caches. **XSS** is an attacker's script running on your page ([XSS](#s03)); **CSRF** is another site making your browser send a request to yours ([CSRF](#s04)).

## Why HTTP needs sessions at all

HTTP is **stateless**: every request stands alone. When your browser asks for `/account`, nothing in the protocol says "this is the same person who typed the right password a minute ago". Without help, you would have to send your password with every single request.

Sending the password every time is a bad idea:

- The password would travel and be checked thousands of times, and every check of a slow password hash (bcrypt or argon2id, see [passwords](#u03)) costs about 100 ms of CPU on purpose.
- Every request log, proxy and browser cache would be one more place it could leak.
- There would be no way to log out one device, or to time out a laptop left open.

So the server checks the password **once**, and then hands out a temporary pass. There are two families of pass:

| | Session | Token |
| --- | --- | --- |
| What the client holds | A random ID that means nothing by itself | Either a random ID or a signed piece of data (see [tokens](#u05)) |
| Where the facts live | On the server, in the session store | Opaque: on the server. Self-contained: inside the token |
| How it travels | A cookie, sent by the browser on its own | Usually an `Authorization: Bearer` header |

This chapter is about the first one, the classic and still the most common way websites keep you logged in.

### A site asks for your password once and then lets you browse 50 pages. What lets the server recognise the next 50 requests?
level: easy
options: A session ID in a cookie, which the server looks up in its session store | The browser resends the password in a hidden header | HTTP keeps the connection logged in | The server remembers your IP address
answer: a
1. HTTP has no memory between requests, and one page load can use several connections, so the connection cannot carry the login.
2. Resending the password would mean checking a slow hash on every request and leaking it far more widely, so it is not done.
3. The server creates a session after the password check, puts its random ID in a cookie, and looks that ID up on every request.
4. IP addresses are shared (an office, a mobile network) and change (switching from Wi-Fi to 4G), so they cannot identify a user.
trap: Never treat an IP address as identity. Use it as a signal (a new country) at most.

## The login flow, step by step

Here is the whole life of a session, from the login form to a page that knows who you are. Step through it:

```sim flow
title=log in, then use the session
parties=Browser|Server|Session store
steps=Browser>Server: POST /login (email, password) :: The form is sent over HTTPS. The password is in the body, never in the URL.|Server: check the password hash :: The server finds the user and compares the password with the stored bcrypt or argon2id hash.|Server: make a random ID :: 32 random bytes from a secure random generator, written as text. Nobody can guess it.|Server>Session store: SET sess:Gx8v {user 42} :: The store keeps the facts: user ID, created at, last seen. The browser never sees them.|Server>>Browser: 302 + Set-Cookie: sid=Gx8v :: With HttpOnly, Secure and SameSite=Lax, so scripts cannot read it and other sites cannot ride on it.|Browser>Server: GET /account, Cookie: sid=Gx8v :: The browser attaches the cookie on its own, on every request to this site.|Server>Session store: GET sess:Gx8v :: One fast lookup. Found, not expired: this is user 42.|Session store>>Server: {user 42, last seen 10:02} :: The server also bumps "last seen" for the idle timeout.|Server>>Browser: 200 your account page :: The page is built for user 42. The password was checked once, at login.
```

The same thing as raw HTTP:

```http the login request and its reply
POST /login HTTP/1.1
Host: shop.example.com
Content-Type: application/x-www-form-urlencoded

email=asha%40example.com&password=correct+horse+battery

HTTP/1.1 302 Found
Location: /account
Set-Cookie: __Host-sid=Gx8vT0qL2mWc9yR4kP7sN1eZ5aB3dF6h; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=28800
```

```http every request after it
GET /account HTTP/1.1
Host: shop.example.com
Cookie: __Host-sid=Gx8vT0qL2mWc9yR4kP7sN1eZ5aB3dF6h

HTTP/1.1 200 OK
Content-Type: text/html
Cache-Control: no-store
```

Each part of that `Set-Cookie` line does a job:

| Attribute | Why it is there |
| --- | --- |
| `HttpOnly` | `document.cookie` cannot see it, so an XSS bug cannot read the ID and send it away |
| `Secure` | Never sent over plain HTTP, where anyone on the Wi-Fi could read it |
| `SameSite=Lax` | Not sent on cross-site POSTs and background `fetch` calls, which stops most CSRF |
| `Path=/` | Sent with every page of the site |
| `Max-Age=28800` | The browser drops it after 8 hours. Leave it out to get a cookie that dies when the browser closes |
| `__Host-` name | The browser refuses the cookie unless it is `Secure`, `Path=/` and has no `Domain`, so a sibling subdomain cannot set or overwrite it |

> tip Cache-Control: pages built for one logged-in user should carry `Cache-Control: no-store` (or at least `private`), so a shared proxy or CDN never stores one user's page and serves it to another.

> trap SameSite is not set for you everywhere: Chrome and Edge treat a cookie with no `SameSite` as `Lax`, but other browsers do not all do the same. Always write `SameSite` yourself, and still use CSRF tokens on state-changing forms if any of your cookies must be `SameSite=None`.

### Which cookie attribute stops an XSS bug from reading the session ID with `document.cookie`?
level: easy
options: `Secure` | `SameSite=Strict` | `Max-Age` | `HttpOnly`
answer: d
1. `Secure` only controls HTTPS versus HTTP.
2. `SameSite` controls whether the cookie is sent on requests that start from other sites.
3. `HttpOnly` hides the cookie from JavaScript completely, so `document.cookie` does not include it.
4. `Max-Age` is only how long the browser keeps it.
trap: HttpOnly stops theft, not misuse: an XSS script can still send requests from the page, and the browser attaches the cookie. It must leave the page to be stolen, and HttpOnly prevents that.

### A login works on your laptop but users on HTTP-only test servers are logged out on every page. The cookie has `Secure`. Why?
level: medium
options: `Secure` needs `SameSite=None` | `Secure` cookies expire after one request | `Secure` cookies are only sent over HTTPS, so on plain HTTP the browser never sends it back | The server must also send `HttpOnly`
answer: c
1. The `Secure` flag tells the browser: only send this cookie on HTTPS requests.
2. On an `http://` test server the cookie is either refused or never sent back, so each request looks like a stranger.
3. The fix is to run the test server on HTTPS (even `localhost` with a local certificate), not to drop `Secure` in production.
why: Browsers allow Secure cookies on http://localhost as a special case, which is why it worked on the laptop.

## The session ID: random, long and never in the URL

The session ID is the only thing that stands between an attacker and your account. Anyone who presents it **is** you, as far as the server can tell. So it must be:

- **Unguessable**: made by a cryptographically secure random generator (`crypto.randomBytes`, `secrets.token_urlsafe`), never from a counter, a timestamp or the user ID. OWASP asks for at least **64 bits** of entropy; most frameworks use 128 to 256.
- **Meaningless**: it carries no data. The user ID, role and expiry live in the store, so changing the ID by one character gives an ID that does not exist.
- **Never in the URL**: `https://shop.example.com/account;jsessionid=Gx8v...` leaks through browser history, server logs, the `Referer` header sent to other sites, and screenshots people share.

```js making a session ID by hand (frameworks do this for you)
const crypto = require("node:crypto");

function newSessionId() {
  return crypto.randomBytes(32).toString("base64url"); // 256 random bits, 43 characters
}
```

How big is "unguessable"? With 128 random bits there are 2^128 (about 3.4 × 10^38) possible IDs. Even if a site had a billion live sessions and an attacker tried a billion IDs a second, finding any one of them would take thousands of billions of years.

> trap Signed is not the same as random: express-session signs its cookie (`s:Gx8v....<signature>`) with your `secret`, so a tampered cookie is refused before the store is even asked. That signature is a bonus; the ID must still be random, and the `secret` must be long and kept out of the code.

### A developer makes session IDs with `Date.now() + userId`. What is the real problem?
level: medium
options: The IDs are too long for a cookie | An attacker can predict other users' IDs from the time and a user number, and hijack their sessions | Date.now() is slow | Two servers might give different times
answer: b
1. A session ID is a bearer secret: whoever sends it is treated as the owner.
2. Timestamps and user IDs are easy to guess: an attacker who knows roughly when someone logged in can try a few thousand values.
3. IDs must come from a secure random generator, with no structure an attacker could predict.
why: The length of an ID means nothing if its content is predictable. Randomness is what makes it safe.

### An app puts the session ID in links (`/cart?sid=Gx8v...`) because some users block cookies. Which leak is the worst?
level: medium
options: The URL gets longer | Search engines rank the page lower | The ID ends up in server logs, browser history and the `Referer` header sent to other sites, so others can take over the session | Cookies stop working for everyone else
answer: c
1. Everything in a URL is copied widely: access logs, proxy logs, analytics, history, and the `Referer` header when the user clicks a link to another site.
2. Anyone who sees that URL can paste it and be logged in as the user.
3. IDs in URLs also make **session fixation** trivial: an attacker sends a link with an ID they chose.
trap: "Users block cookies" is not a reason. A first-party session cookie works in every browser; tell those few users the site needs it.

## Session stores: memory, Redis or a database

The server needs somewhere to keep the sessions. Where you put them decides whether you can run more than one server.

| Store | Speed | Survives a restart | Shared by many servers | Use it for |
| --- | --- | --- | --- | --- |
| Process memory | Fastest | No | No | Local development only |
| Redis (or Valkey, Memcached) | About 1 ms | Yes, with persistence on | Yes | Most production apps |
| SQL database table | A few ms | Yes | Yes | Smaller apps, or when you need queries over sessions |
| Signed cookie (no store) | No lookup | Yes | Yes | Small data; but you cannot revoke one session |

**Memory** is where beginners start, and it breaks in two ways: every restart or deploy logs everyone out, and with two servers behind a load balancer, a user who logged in on server A is a stranger to server B.

```sim flow
title=two servers, sessions kept in memory
parties=Browser|Load balancer|Server A|Server B
steps=Browser>Load balancer: POST /login :: The load balancer picks a server for each request.|Load balancer>Server A: POST /login :: Server A checks the password and keeps the session in its own memory.|Server A>>Browser: Set-Cookie: sid=Gx8v :: The browser stores the cookie.|Browser>Load balancer: GET /account, sid=Gx8v :: The next request may go anywhere.|Load balancer>Server B: GET /account, sid=Gx8v :: Server B has never heard of Gx8v.|Server B>>Browser: 302 to /login :: The user is "randomly logged out". A shared store such as Redis fixes this.
```

There are two ways out:

- **Sticky sessions**: the load balancer pins each user to one server. It works until that server restarts or is removed, and then those users are logged out. It also spreads load unevenly.
- **A shared store**: every server reads the same Redis or database. Any server can answer any request. This is the real fix.

A Redis session is just a key with a time to live:

```bash a session in Redis
SET sess:Gx8vT0qL2mWc9y '{"userId":42,"createdAt":1765958400,"ip":"203.0.113.9"}' EX 1800
SADD user:42:sessions Gx8vT0qL2mWc9y     # so we can find all of a user's sessions later
GET sess:Gx8vT0qL2mWc9y                  # on every request
EXPIRE sess:Gx8vT0qL2mWc9y 1800          # slide the idle timeout forward
```

And a database table works the same way:

```sql a sessions table
CREATE TABLE sessions (
  id           TEXT PRIMARY KEY,            -- better: store a SHA-256 hash of the ID
  user_id      BIGINT NOT NULL REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_agent   TEXT,
  ip           INET
);
CREATE INDEX ON sessions (user_id);         -- for "log out everywhere"
```

> tip Store a hash of the ID: if the store keeps `sha256(sessionId)` instead of the ID itself, a leaked database backup gives an attacker nothing they can put in a cookie. The lookup hashes the incoming cookie first. It costs microseconds.

### Users say they are "randomly logged out" since the app moved from one server to three. Sessions are in process memory. What is happening?
level: easy
options: Each server only knows the sessions it created, so requests that land on another server find no session | The cookies are too big | Redis is down | The idle timeout is too short
answer: a
sim: u04-store
1. A session kept in memory exists only inside the process that made it.
2. The load balancer sends each request to any of the three servers, so about two requests in three land on a server that has never seen that ID.
3. Move sessions to a shared store such as Redis, so every server reads the same data. Sticky sessions would hide the problem until a server restarts.

## Session fixation and regenerating the ID

**Session hijacking** means stealing a session ID that already exists. **Session fixation** is sneakier: the attacker never steals anything. They pick an ID first, make your browser use it, and wait for you to log in. If the server keeps the same ID through login, the attacker's ID is now a logged-in one.

Play both versions: move the step slider, then switch on a new ID at login.

```sim u04-fixation
regen=no
step=1
```

How does an attacker plant the ID? A site that accepts IDs in the URL makes it easy (`?sid=A7f3`). Without that, a cookie can be set for the whole parent domain from a sibling subdomain the attacker controls (`evil.example.com` setting a cookie for `.example.com`), or from an XSS bug, or by a person at a shared computer.

The defence is simple and must always be there: **issue a new session ID whenever the privilege level changes**, at login, at logout, and when a user steps up (for example confirming a password before changing their email).

```js login with express-session: regenerate first
app.post("/login", async (req, res, next) => {
  const user = await checkPassword(req.body.email, req.body.password);
  if (!user) return res.status(401).render("login", { error: "Wrong email or password" });

  req.session.regenerate((err) => {          // new ID, old session thrown away
    if (err) return next(err);
    req.session.userId = user.id;
    req.session.createdAt = Date.now();
    req.session.save((err) => (err ? next(err) : res.redirect("/account")));
  });
});
```

> tip The `__Host-` prefix helps too: a cookie named `__Host-sid` cannot have a `Domain` attribute, so a sibling subdomain cannot plant one for your whole site.

### In a fixation attack, what does the attacker need to know about the victim?
level: medium
options: The victim's password | The victim's session ID after login | The server's cookie secret | Nothing secret: only an ID the attacker chose before the victim logged in
answer: d
sim: u04-fixation regen=no step=4
1. The attacker gets a session ID from the site first, as an anonymous visitor, so they already know it.
2. They make the victim's browser use that ID, and the victim logs in with their own password.
3. If the server keeps the same ID, it is now a logged-in session, and the attacker already holds it.
why: That is why fixation is defeated by changing the ID at login: what the attacker knows stops being useful.

### When must a server issue a new session ID? Pick the most complete answer.
level: hard
options: Only when the session expires | At login, at logout and whenever the user's privilege changes, such as stepping up to an admin action | At login only | On every request
answer: b
1. At login the session goes from anonymous to authenticated: the classic fixation point.
2. At logout, the old ID must die so that it cannot be replayed from a shared computer.
3. When privileges rise (an admin re-enters a password, a user confirms a payment), a new ID means any ID captured before that moment stays at the lower level.
4. On every request is possible but causes races when a page fires several requests at once, and gains little.

## Timeouts: idle and absolute

A session must not live forever. Two clocks end it:

- **Idle timeout**: if no request comes for this long, the session ends. It protects a laptop left open in a library. Each request pushes the deadline forward (a **sliding** or **rolling** expiry).
- **Absolute timeout**: however busy the user is, the session ends this long after login. It caps how long a stolen ID can be used, because an attacker could keep a session alive forever by sending a request every few minutes.

Change the timeouts and the user's day, and count how often they must log in:

```sim u04-timeout
idle=30
absolute=8
activity=lunch
```

| Kind of app | Idle | Absolute |
| --- | --- | --- |
| Online banking, admin panels | 2 to 15 min | 1 to 4 h |
| Ordinary web apps (OWASP's guidance) | 15 to 30 min | 4 to 8 h |
| Low-risk apps with "remember me" | days | weeks, with a fresh login for risky actions |

Timeouts must be **enforced on the server**. The cookie's `Max-Age` only tells the browser when to forget; an attacker who copied the cookie does not care. The store's TTL (or a check of `created_at` and `last_seen_at`) is what really ends a session.

```js idle and absolute timeouts in middleware
const IDLE_MS = 30 * 60 * 1000, ABSOLUTE_MS = 8 * 60 * 60 * 1000;

app.use((req, res, next) => {
  const s = req.session;
  if (!s.userId) return next();
  const now = Date.now();
  if (now - s.lastSeen > IDLE_MS || now - s.createdAt > ABSOLUTE_MS) {
    return s.destroy(() => res.status(401).json({ error: "session expired" }));
  }
  s.lastSeen = now;   // slides the idle timeout forward
  next();
});
```

> remember Remember me: a "remember me" box usually means a long-lived second cookie (weeks) holding a separate random token, stored hashed, that can start a new session. Ask for the password again before anything risky, such as changing the email or paying.

### An app's idle timeout is 15 minutes and its absolute timeout is 8 hours. A user logs in at 09:00 and clicks every 5 minutes all day. When must they log in again?
level: easy
options: 09:15 | 12:00 | 17:00 | Never
answer: c
sim: u04-timeout idle=15 absolute=8 activity=steady
1. Clicking every 5 minutes keeps the idle timer from ever reaching 15 minutes.
2. The absolute timeout does not care about activity: 8 hours after 09:00 is 17:00.
3. At 17:00 the session ends and the user logs in again.

### A tester copies a session cookie, waits past its `Max-Age`, puts it back with the browser's dev tools, and is still logged in. What is wrong?
level: medium
options: Nothing, cookies always work like that | HttpOnly is missing | The server only relies on the cookie's expiry and never expires the session itself | The cookie should have a Domain attribute
answer: c
1. `Max-Age` is an instruction to the browser, which the person controlling the browser can ignore.
2. The server must keep its own expiry: a TTL on the Redis key, or a check of the stored timestamps on every request.
3. Once the server has deleted or expired the session, the old ID finds nothing, whatever the browser sends.
why: Never trust the client to enforce security. Any timeout that matters lives on the server.

## Logout, and logging out everywhere

Logging out has to happen **on the server**. Clearing the cookie alone leaves the session alive in the store, and a copy of the ID (in a proxy log, on a stolen laptop, in an attacker's hands) still works.

```js logout with express-session
app.post("/logout", (req, res, next) => {
  req.session.destroy((err) => {             // delete it from the store
    if (err) return next(err);
    res.clearCookie("__Host-sid", { path: "/", httpOnly: true, secure: true, sameSite: "lax" });
    res.redirect("/");
  });
});
```

Make logout a `POST` (a link that does `GET /logout` can be triggered by any image tag on another site), and send `Clear-Site-Data: "cookies", "storage"` if you want the browser to wipe everything for your site.

**Logging out everywhere** needs a way to find all of one user's sessions: an index such as a Redis set `user:42:sessions`, or the `user_id` column in a sessions table. Then delete them all. Tap the controls:

```sim u04-store
```

When to end every session, or every session but the current one:

- the user clicks "log out of all devices";
- the password is changed or reset (otherwise a thief who already has a session keeps it);
- the account is disabled or its role is reduced;
- you see signs of theft, such as the same session used from two countries at once.

This instant, reliable revocation is the biggest strength of sessions, and the hardest thing to get with self-contained tokens like JWTs (see [refresh tokens](#u07)).

### A user changes their password because they think someone else is in their account. The site only updates the hash. Why is that not enough?
level: medium
options: The attacker's existing session stays valid, because nothing deleted it | The new password might be weak | The cookie name stays the same | The user must also clear their cache
answer: a
sim: u04-store
1. The attacker does not need the password any more: they already hold a valid session ID.
2. Changing the hash only stops new logins with the old password.
3. The site must delete every other session of that user (and any remember-me tokens) when the password changes.

### Which logout is safe?
level: easy
options: A link to `GET /logout` that clears the cookie in JavaScript | `POST /logout` that deletes the session in the store and clears the cookie | Setting the cookie's value to an empty string in the browser | Closing the tab
answer: b
1. Anything done only in the browser leaves the session alive on the server, where a copied ID still works.
2. Deleting the session in the store kills every copy of the ID at once.
3. Using `POST` stops other sites from logging your users out with a hidden image or link.

## Sessions in production with Express

Putting it together with `express-session` and Redis:

```js server.js
import express from "express";
import session from "express-session";
import { RedisStore } from "connect-redis";
import { createClient } from "redis";

const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();

const app = express();
app.set("trust proxy", 1);                       // behind a load balancer that ends TLS

app.use(session({
  name: "__Host-sid",
  secret: [process.env.SESSION_SECRET, process.env.OLD_SESSION_SECRET], // first signs, all verify
  store: new RedisStore({ client: redis, prefix: "sess:" }),
  resave: false,                                 // do not rewrite unchanged sessions
  saveUninitialized: false,                      // no store entry until something is saved
  rolling: true,                                 // each response slides the expiry forward
  cookie: { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 60 * 1000 },
}));
```

What each choice buys:

- `trust proxy` lets Express see that the original request was HTTPS, so it agrees to send a `Secure` cookie.
- `saveUninitialized: false` means bots and anonymous visitors do not fill Redis with empty sessions. It also helps with privacy rules.
- A list of `secret`s lets you rotate the signing secret without logging everyone out.
- The default `MemoryStore` prints a warning in production for good reason: it leaks memory and is not shared.

### A team sets `saveUninitialized: true` and the Redis memory grows by gigabytes a day, mostly from crawlers. Why?
level: hard
options: Crawlers log in many times | The secret is too short | Redis does not expire keys | Every visitor without a cookie gets a new empty session saved to Redis, and crawlers never send the cookie back
answer: d
1. With `saveUninitialized: true`, a session is written to the store even when nothing was put in it.
2. Crawlers usually ignore cookies, so every request they make looks like a new visitor, and creates another key.
3. Set `saveUninitialized: false`, so a session is only stored once there is something to keep, such as a logged-in user.

## Interview questions

### How does session-based authentication work, from login to an authenticated request? *
level: easy
1. The user sends their credentials over HTTPS (`POST /login`).
2. The server checks the password against its stored hash (bcrypt or argon2id).
3. It creates a **session**: a record in a store (Redis, a database) holding the user ID and timestamps, named by a long **random ID**.
4. It sends the ID back in a cookie: `Set-Cookie: sid=...; HttpOnly; Secure; SameSite=Lax; Path=/`.
5. The browser attaches the cookie to every request to that site; the server looks the ID up, finds the user, and slides the idle timeout forward.
6. Logout deletes the session in the store and clears the cookie.

Points that show depth: the ID carries no data, so all the facts stay on the server; the ID is **regenerated at login** to stop fixation; timeouts are enforced on the server; and the store must be **shared** when there is more than one server.

### What are HttpOnly, Secure and SameSite, and why do they matter for a session cookie? *
level: easy
| Attribute | Effect | Protects against |
| --- | --- | --- |
| `HttpOnly` | JavaScript cannot read the cookie | XSS stealing the session ID |
| `Secure` | Only sent over HTTPS | Sniffing on open Wi-Fi, downgrade to HTTP |
| `SameSite=Lax` | Not sent on cross-site POSTs, iframes or background requests; sent on top-level link clicks | Most CSRF |
| `SameSite=Strict` | Never sent from another site, even on a link click | All cross-site sends, at the cost of arriving logged-out from links |

Follow-ups an interviewer pushes on:

- HttpOnly does not stop XSS from **using** the session: a script on the page can still call your API and the browser adds the cookie. It only stops the ID from being taken away.
- `SameSite=None` requires `Secure`, and puts CSRF protection back on you (CSRF tokens).
- The `__Host-` prefix forces `Secure`, `Path=/` and no `Domain`, which blocks subdomains from planting or overwriting the cookie.

### What is session fixation and how do you prevent it?
level: medium
In **fixation**, the attacker chooses a session ID before the victim logs in, gets the victim's browser to use it (an ID in a URL, a cookie set from a sibling subdomain, a shared computer), and waits. If the server keeps the same ID through login, the attacker's known ID becomes an authenticated one.

```sim u04-fixation
regen=yes
step=3
```

Prevention:

- **Regenerate the session ID at login** (and at logout and every privilege change). The pre-login ID is destroyed, so knowing it is useless.
- Never accept session IDs from URLs; only from cookies.
- Use the `__Host-` prefix so sibling subdomains cannot set the cookie.
- Reject IDs the server never issued (strict mode in PHP; express-session does this by design).

Fixation differs from **hijacking**, where an existing ID is stolen (by XSS, sniffing or logs); HttpOnly, Secure and short timeouts defend against that.

### Where would you store sessions, and how do sessions work with many servers? *
level: medium
In-memory sessions work for one process only: a restart logs everyone out, and a second server does not know the first one's sessions.

Options for many servers:

| Approach | How | Downside |
| --- | --- | --- |
| Sticky sessions | Load balancer pins a user to one server | Users lose sessions when that server dies; uneven load |
| Shared store (usual answer) | Redis or Valkey cluster, about 1 ms per lookup | One more system to run; must be highly available |
| Database table | `sessions` table indexed by ID and user ID | Slower; adds load to the main database |
| Signed cookie sessions | Data in the cookie itself, signed (and maybe encrypted) | Size limit about 4 KB; no instant revocation |

Good details: give Redis keys a TTL equal to the idle timeout; keep a per-user set of session IDs for "log out everywhere"; store a hash of the ID; and plan what happens when Redis is down (usually fail closed: users must log in again, rather than letting everyone in).

### How do you implement logout, and "log out of all devices"?
level: medium
Single logout:

```js
app.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("__Host-sid", { path: "/", secure: true, httpOnly: true, sameSite: "lax" });
    res.sendStatus(204);
  });
});
```

- Delete the session **on the server**; clearing the cookie alone leaves a copy of the ID usable.
- Use `POST`, so another site cannot log users out with a link or an image.

Log out everywhere:

- Keep an index of sessions per user (`SADD user:42:sessions <id>` in Redis, or a `user_id` column with an index).
- Delete them all; to keep the current device, delete all but the current ID.
- Do it automatically on password change or reset, on account lock, and on role downgrade.
- Also revoke any remember-me tokens and API tokens tied to those sessions.

### What idle and absolute timeouts would you choose, and why both?
level: medium
- **Idle timeout** (for example 15 to 30 minutes for a normal app, a few minutes for banking) ends a session nobody is using, such as a laptop left open.
- **Absolute timeout** (for example 8 to 24 hours) ends a session however active it is. Without it, an attacker holding a stolen ID can keep it alive forever by sending a request every few minutes.

Both must be enforced **on the server** (store TTLs or timestamp checks), never only by cookie `Max-Age`. Mention the trade-off with usability: warn the user before an idle timeout, keep form drafts, and use a separate remember-me token plus re-authentication for sensitive actions instead of very long sessions.

### What are the main attacks on sessions and their defences?
level: hard
| Attack | How | Defence |
| --- | --- | --- |
| Guessing the ID | Weak or predictable IDs | 128+ bits from a secure random generator |
| Sniffing | Reading cookies on plain HTTP | HTTPS everywhere, `Secure`, HSTS |
| XSS theft | Script reads `document.cookie` | `HttpOnly`, output encoding, a Content Security Policy |
| Fixation | Attacker plants a known ID | Regenerate the ID at login; no IDs in URLs; `__Host-` prefix |
| CSRF | Another site makes the browser send a request with the cookie | `SameSite=Lax` or `Strict`, CSRF tokens, checking `Origin` |
| Leaks via logs and URLs | IDs in query strings or logged headers | Cookies only; never log the `Cookie` header |
| Long-lived stolen sessions | ID taken from a device or backup | Idle and absolute timeouts, hashed IDs in the store, logout everywhere |

A strong candidate also mentions detection: alert on a session suddenly used from a new country or browser, and show users a list of their active sessions so they can end one.

### Sessions or JWTs for a normal server-rendered web app?
level: hard
For a first-party web app on one site, **sessions are usually the better choice**:

- The browser handles the cookie with no client code, and `HttpOnly` keeps it away from scripts.
- Revocation is instant: delete the row. Banning a user, changing a password or logging out everywhere just works.
- A Redis lookup costs about a millisecond, so "stateless tokens scale better" rarely matters at this size.

JWTs shine when **other parties** must check a login without calling you: many services or APIs owned by different teams, a third-party API, or an identity provider issuing tokens to many apps (see [tokens](#u05) and [JWT](#u06)). Even then, people usually keep a session (or a refresh token) at the edge and use short-lived JWTs behind it.

The myth to correct: tokens are not "more secure" or "more modern" by default. A JWT kept in `localStorage` is easier to steal than an HttpOnly session cookie, and cannot be revoked before it expires.
