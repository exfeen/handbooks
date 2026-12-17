title: Cookies: How a Website Remembers You

HTTP forgets you after every request. A cookie is a small note the server asks your browser to keep and hand back on later requests, and its attributes decide exactly which requests carry it, which scripts can read it, and how long it lives.

## Cheat sheet

| Term | What it means |
| --- | --- |
| `Set-Cookie` | Response header: the server asks the browser to store a cookie |
| `Cookie` | Request header: the browser sends back the matching cookies, as `name=value` pairs |
| `Expires`, `Max-Age` | When the cookie dies; `Max-Age` (seconds) wins if both are set |
| Session cookie | No `Expires` or `Max-Age`: deleted when the browser session ends |
| Persistent cookie | Has an expiry; survives restarts (Chrome caps it at 400 days) |
| `Domain` | Unset: only this exact host. `Domain=shop.com`: also every subdomain |
| `Path` | Only sent to URLs under this path; not a security boundary |
| `Secure` | Only sent over HTTPS |
| `HttpOnly` | Hidden from JavaScript (`document.cookie`), still sent with requests |
| `SameSite=Strict` | Never sent on requests that start on another site |
| `SameSite=Lax` | Sent on top-level link clicks from other sites, not on their POSTs, images or fetches; Chrome's default |
| `SameSite=None` | Sent on every request, cross-site too; needs `Secure` |
| `Partitioned` | CHIPS: a third-party cookie kept in a separate jar per top-level site |
| `__Host-` prefix | Cookie must be `Secure`, `Path=/`, no `Domain`: locked to one host |
| `__Secure-` prefix | Cookie must be `Secure` and set over HTTPS |
| First-party, third-party | A cookie of the site in the address bar, or of another site embedded in it |
| Size | About 4 KB per cookie; dozens to about 180 per domain, depending on the browser |

> remember Words first: an **origin** is scheme plus host plus port (`https://shop.com:443`). A **site** is looser: the scheme plus the **registrable domain**, the part you buy (`shop.com`, `example.co.uk`), so `api.shop.com` and `shop.com` are the same site but different origins. A **cookie jar** is the browser's store of all its cookies. **CSRF** (cross-site request forgery) is an attack where another site makes your browser send a request, with your cookies, that you never meant to send (see [CSRF](#s04)). **XSS** (cross-site scripting) is an attacker's script running inside your page (see [XSS](#s03)).

## Why cookies exist

[HTTP](#f04) is **stateless**: each request stands alone, and the server does not know that two requests came from the same person. That is fine for a static page, but a shop needs to know whose cart this is, and a bank needs to know you already logged in.

A **cookie** fixes that with a simple deal:

1. The server's response says "please remember this": `Set-Cookie: cart=c81f`.
2. The browser stores it in its cookie jar, under the site that set it.
3. On every later request to that site, the browser adds it automatically: `Cookie: cart=c81f`.

The server never has to ask; the browser does it on its own. That automatic sending is both what makes cookies useful and what makes them dangerous, which is why most of this chapter is about the attributes that limit it.

Cookies are used for three things: **sessions** (who is logged in, see [Sessions](#f09)), **personalisation** (language, theme) and **tracking** (analytics and ads).

## Set-Cookie and Cookie

```sim flow
title=a server sets a cookie, the browser sends it back
parties=Browser|shop.com
steps=Browser>shop.com: POST /login :: The user signs in. No cookie yet.|shop.com: create session a3f9 :: The server checks the password and creates a session with a random ID.|shop.com>>Browser: Set-Cookie: id=a3f9; ... :: The response asks the browser to store the ID, with attributes that say where and how long.|Browser: store id=a3f9 in the jar :: The browser files it under shop.com, with its attributes.|Browser>shop.com: GET /orders, Cookie: id=a3f9 :: On the next request the browser adds the cookie by itself.|shop.com>>Browser: 200, your orders :: The server looks up session a3f9 and knows who is asking.|Browser>shop.com: GET /help, Cookie: id=a3f9 :: And on every request after, as long as the attributes match.
```

The raw headers look like this. One `Set-Cookie` header per cookie; one `Cookie` header with all of them:

```http the response sets two cookies
HTTP/1.1 200 OK
Set-Cookie: id=a3f9; Path=/; Max-Age=3600; Secure; HttpOnly; SameSite=Lax
Set-Cookie: lang=en; Path=/; Max-Age=31536000; SameSite=Lax
```

```http every later request carries them
GET /orders HTTP/1.1
Host: shop.com
Cookie: id=a3f9; lang=en
```

Notice the `Cookie` header carries only `name=value` pairs. The attributes stay in the browser; the server never sees them again, so it cannot tell when a cookie expires or whether it was `HttpOnly`.

```js server.js setting and reading cookies in Express
import express from "express";
import cookieParser from "cookie-parser";

const app = express();
app.use(cookieParser());

app.get("/set", (req, res) => {
  res.cookie("lang", "en", { maxAge: 365 * 24 * 3600 * 1000, sameSite: "lax", secure: true });  // maxAge in ms here
  res.send("saved");
});

app.get("/", (req, res) => res.send(`language: ${req.cookies.lang ?? "not set"}`));
```

### A response has `Set-Cookie: id=a3f9; Path=/; HttpOnly`. What does the next request to the same site send?
level: easy
options: `Cookie: id=a3f9; Path=/; HttpOnly` | `Cookie: id=a3f9` | `Set-Cookie: id=a3f9` | Nothing, until the page calls `fetch` with the cookie
answer: b
1. The browser stores the cookie with its attributes, and uses them to decide which requests get it.
2. On a matching request it sends only the name and value, in the `Cookie` header.
3. It does this automatically; no code on the page is needed.

## How long a cookie lives

| Set-Cookie has | Kind | Lives until |
| --- | --- | --- |
| no `Expires`, no `Max-Age` | session cookie | the browser session ends |
| `Max-Age=3600` | persistent | 3600 seconds from now |
| `Expires=Wed, 01 Jan 2031 00:00:00 GMT` | persistent | that date (by the user's clock) |
| both | persistent | `Max-Age` wins |
| `Max-Age=0`, or an `Expires` in the past | deleted | right away |

- **Deleting** a cookie means setting it again with the **same name, Domain and Path** and an expiry in the past. A different Path creates a second cookie instead.
- **Session cookies** are not as short-lived as they sound: browsers that restore your tabs on restart ("continue where you left off") restore session cookies too.
- Browsers cap lifetimes: Chrome keeps no cookie longer than **400 days**, and Safari caps cookies written by JavaScript at **7 days**.

### A site sends `Set-Cookie: theme=dark; Path=/` and nothing else. The user quits the browser completely (no tab restore) and opens the site the next day. Is the cookie sent?
level: easy
options: No: with no Expires or Max-Age it is a session cookie, and the session ended | Yes, cookies last a year by default | Yes, until the server deletes it | Only if the site uses HTTPS
answer: a
1. With no `Expires` and no `Max-Age`, it is a session cookie.
2. A session cookie is dropped when the browser session ends.
3. Quitting the browser with no tab restore ends the session, so the cookie is gone.
why: Want it to last? Add `Max-Age`. And remember that tab restore can keep session cookies alive.

### The user should be logged out. The server sends `Set-Cookie: id=; Max-Age=0`, but the old cookie, set with `Path=/account`, keeps being sent to `/account` pages. Why?
level: hard
options: Max-Age=0 is not allowed | HttpOnly cookies cannot be deleted | The new header has a different Path (it defaults to the current URL's folder), so it is a different cookie | The browser needs a restart to delete cookies
answer: c
1. A cookie is identified by its name, Domain and Path together.
2. Without a Path, the new cookie gets a default Path from the URL that set it, which may not be `/account`.
3. So the browser deletes a cookie that never existed and keeps the old one.
4. Send exactly the same Path and Domain as when it was set: `Set-Cookie: id=; Path=/account; Max-Age=0`.
why: Always delete with the same attributes you set with. In Express, pass the same options to `res.clearCookie`.

## Which requests get the cookie: Domain and Path

**Domain** decides which hosts:

- No `Domain` attribute: a **host-only** cookie, sent back to exactly the host that set it (`shop.com`, not `api.shop.com`). This is the safest choice.
- `Domain=shop.com`: sent to `shop.com` **and every subdomain** (`api.shop.com`, `blog.shop.com`).
- A site can only name its own domain or a parent of it. `Domain=com` or `Domain=co.uk` is refused because those are on the **public suffix list**, which also lists shared hosts like `github.io` so one user's site cannot set cookies for all the others.

**Path** decides which URLs: `Path=/account` matches `/account` and `/account/orders`, not `/help`.

> trap Path is not a security boundary: a page at `/help` cannot see a `Path=/account` cookie in its own `document.cookie`, but it is the same origin, so it can open `/account` in a hidden iframe and read the cookie from there. Use separate origins (subdomains) to separate things for real.

> tip Fewer hosts is safer: setting `Domain` hands the cookie to every subdomain, including a forgotten marketing site or one an attacker takes over. Leave `Domain` out unless you really need to share it.

### `shop.com` sets `Set-Cookie: id=a3f9; Path=/` with no Domain. Is it sent to `https://api.shop.com/`?
level: easy
options: Yes, subdomains always get it | Only if SameSite=None | Only for GET requests | No: with no Domain it is host-only, so only shop.com gets it
answer: d
sim: f08-jar domain=host-only
1. Leaving out `Domain` makes a host-only cookie.
2. A host-only cookie goes back only to the exact host that set it: `shop.com`.
3. To include `api.shop.com`, the server would set `Domain=shop.com`.

## Secure and HttpOnly

Two attributes guard the value itself:

- **Secure**: the cookie is only sent over HTTPS (and `localhost`). On plain HTTP anyone on the same Wi-Fi could read it. An `http://` page also cannot set or overwrite a `Secure` cookie.
- **HttpOnly**: JavaScript cannot see the cookie. `document.cookie` leaves it out, but the browser still sends it with every matching request.

What `HttpOnly` protects is the **value**. If an attacker gets a script into your page (XSS), they cannot read and steal the session ID to use from their own machine. But their script runs **inside** your page, so it can still make requests that carry the cookie and act as the user while the page is open.

```js in the browser
document.cookie = "theme=dark; Max-Age=31536000; Path=/; SameSite=Lax; Secure";  // sets one cookie
console.log(document.cookie);   // "theme=dark; lang=en"  (HttpOnly cookies are not listed)
```

### A session cookie is `Secure; HttpOnly`. An attacker finds an XSS hole on the site. What can their script still do?
level: medium
options: Read the session ID and send it to their server | Nothing at all, the cookie is safe | Send requests from the victim's page that carry the cookie, acting as the user | Change the cookie's HttpOnly flag
answer: c
1. `HttpOnly` hides the cookie from `document.cookie`, so the script cannot read the ID and take it away.
2. But the script runs on the site's own page, and the browser attaches the cookie to the page's requests by itself.
3. So the script can, for example, `fetch("/api/transfer", { method: "POST", ... })` and the server sees a logged-in user.
why: HttpOnly limits the damage of XSS; it does not stop it. Fix the XSS too.

### `Set-Cookie: id=a3f9; Path=/; Secure` was set by `https://shop.com`. The user later types `http://shop.com/account`. Is the cookie sent?
level: easy
options: No, Secure cookies are only sent over HTTPS | Yes, it is the same host | Yes, but only the name | Only if HttpOnly is also set
answer: a
sim: f08-jar secure=on
1. `Secure` means "only over HTTPS".
2. `http://shop.com` is a plain HTTP request, so the browser leaves the cookie out.
3. That is the point: on plain HTTP anyone on the network could read it. HSTS would turn the request into HTTPS before it is sent.

## SameSite: cookies and other sites

Because the browser attaches cookies by itself, **another site can make your browser send them**: a form on `evil.com` that POSTs to `bank.com/transfer` would arrive with your bank cookie. **SameSite** decides whether a cookie goes on requests that **start on another site**.

| SameSite | Link click from another site (top-level GET) | Form POST from another site | Image, fetch or iframe from another site |
| --- | --- | --- | --- |
| `Strict` | not sent | not sent | not sent |
| `Lax` | sent | not sent | not sent |
| `None` (needs `Secure`) | sent | sent | sent (a third-party cookie) |

- **Same site** means same scheme and same registrable domain: `https://api.shop.com` to `https://shop.com` is same-site. `http://shop.com` to `https://shop.com` is cross-site (browsers now compare the scheme too).
- **Lax is the default** in Chrome and Edge when a cookie has no SameSite, which removed most CSRF attacks overnight. Firefox and Safari do not apply that default, so always set it yourself.
- **Strict** is safest but surprising: a user who clicks a link to your site from an email or a search result arrives **looking logged out**, because the first request carries no cookie.
- **None** is for cookies that must work when your site is embedded in another (a widget, a payment frame). It requires `Secure`; `SameSite=None` without `Secure` is rejected.

Play with it. The cookie is set by `https://shop.com`; each row is a request that might carry it. Tap a row to see why:

```sim f08-jar
samesite=Lax
```

> trap Lax by default has a gap: Chrome lets a cookie with no SameSite ride along on a cross-site top-level POST if the cookie is under 2 minutes old, so that sign-in flows keep working. Set `SameSite=Lax` explicitly and use CSRF tokens on important forms (see [CSRF](#s04)).

### A bank sets its session cookie to `SameSite=Strict`. Users who click a link to the bank in an email arrive logged out, then appear logged in after one more click. Why?
level: medium
options: The email client deletes cookies | Strict cookies expire after one request | The first request comes from another site, so a Strict cookie is not sent; the next click is same-site | The link used http instead of https
answer: c
sim: f08-jar samesite=Strict
1. Clicking a link in a webmail page starts a request from another site.
2. `Strict` cookies are never sent on requests that start on another site, even a plain link.
3. The bank's page loads without the cookie and shows "please log in". Any click after that starts on the bank's own site, so the cookie is sent.
why: A common fix is Lax for the session cookie, plus Strict on a second cookie that guards dangerous actions.

### Which pair of URLs is same-site but not same-origin?
level: medium
options: `https://shop.com` and `https://shop.org` | `https://a.shop.com` and `https://b.shop.com` | `http://shop.com` and `https://shop.com` | `https://alice.github.io` and `https://bob.github.io`
answer: b
1. Same origin needs scheme, host and port all equal. All four pairs differ somewhere, so none is same-origin.
2. Same site needs the same scheme and the same registrable domain. `a.shop.com` and `b.shop.com` share `shop.com`: same site.
3. `shop.com` and `shop.org` are different domains. `http` and `https` differ in scheme.
4. `github.io` is on the public suffix list, so `alice.github.io` and `bob.github.io` are each their own registrable domain: different sites.
why: SameSite is about sites, the browser's same-origin policy is about origins. Do not mix them up.

### A widget embedded on other sites sets `Set-Cookie: w=1; SameSite=None`. The cookie never appears in the browser. Why?
level: medium
options: Widgets cannot set cookies | It needs `HttpOnly` too | It needs a `Domain` attribute | `SameSite=None` requires `Secure`, so the browser rejects it
answer: d
sim: f08-jar samesite=None secure=off
1. A cookie that may go to every site is only allowed if it also only travels over HTTPS.
2. Browsers refuse `SameSite=None` without `Secure` at the moment it is set.
3. Fix: `Set-Cookie: w=1; SameSite=None; Secure` (and `Partitioned` for the reasons in the next sections).

## Cookie prefixes: __Host- and __Secure-

A cookie's name can carry a promise the browser enforces. If the attributes do not match the promise, the browser refuses the cookie:

| Prefix | Must have | Why it helps |
| --- | --- | --- |
| `__Secure-` | `Secure`, set from an HTTPS page | a plain-HTTP attacker cannot plant it |
| `__Host-` | `Secure`, `Path=/`, **no** `Domain`, set from HTTPS | locked to one host; a sibling subdomain cannot overwrite it |

```http the strongest session cookie
Set-Cookie: __Host-sid=8f2a9c41e7; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400
```

The server reading `__Host-sid` knows it was set by this exact host over HTTPS, not injected by `evil.shop.com` with `Domain=shop.com` (an attack called **cookie tossing**).

### Which of these is accepted by the browser from `https://shop.com`?
level: medium
options: `__Host-id=1; Secure; Path=/; Domain=shop.com` | `__Host-id=1; Path=/` | `__Host-id=1; Secure; Path=/app` | `__Host-id=1; Secure; Path=/`
answer: d
1. `__Host-` needs `Secure`, `Path=/` and no `Domain`, and must come from HTTPS.
2. Option a has a Domain, b has no Secure, c has the wrong Path, so all three are refused.
3. Only d keeps every rule.

## First-party and third-party cookies

Whether a cookie is first-party or third-party depends on **where you are**, not on the cookie:

- **First-party**: a cookie of the site in the address bar. Your login on `shop.com` while you are on `shop.com`.
- **Third-party**: a cookie of a different site that is embedded in the page: an ad, a "like" button, an analytics script, a video player from `ads.com` while you are on `news.com`.

Third-party cookies are how **cross-site tracking** works: if `ads.com` is embedded on thousands of sites, its one cookie lets it recognise you on all of them.

```sim f08-tracker
mode=allowed
```

Where browsers are in 2025:

- **Safari** blocks third-party cookies by default (since 2020) and limits other tracking with ITP.
- **Firefox** gives every site its own separate jar for third-party cookies (**Total Cookie Protection**), so they cannot link sites.
- **Chrome** planned to remove them, then reversed course: in 2025 Google said it would keep third-party cookies and not show a new prompt, so they still work by default there, and users can block them in settings.

**CHIPS** (Cookies Having Independent Partitioned State) is the polite middle path: a third-party cookie with the `Partitioned` attribute is stored per top-level site. A chat widget on `shop.com` keeps its state on `shop.com`, but cannot connect it to `news.com`.

```http a partitioned third-party cookie
Set-Cookie: __Host-chat=7c1e; Secure; Path=/; SameSite=None; Partitioned
```

> remember Build for no third-party cookies: even where they still work, many users block them. Embedded widgets should use `Partitioned` cookies, or ask for access with the **Storage Access API**, and sign-in across sites should use redirects (as OAuth does) instead.

### Your support-chat widget is an iframe from `chat.io`, embedded on customers' sites. In Safari, it forgets the user on every page load. What is the right fix?
level: hard
options: Set `Domain=chat.io` on the cookie | Use `SameSite=Strict` | Make it a `Partitioned` cookie (CHIPS), stored per embedding site | Move the cookie to `Path=/`
answer: c
sim: f08-tracker mode=partitioned
1. Inside another site's page, `chat.io`'s cookie is third-party, which Safari blocks.
2. Domain, Path and Strict do not change that; Strict would make it even less likely to be sent.
3. A `Partitioned` cookie (with `Secure` and `SameSite=None`) is allowed because it is kept in a separate jar per top-level site, so it cannot track users across sites.
why: Partitioning keeps the widget working on each site while removing the tracking power.

## Size limits and what JavaScript can see

- Each cookie (name plus value) can be about **4 KB**. A browser keeps at least 50 per domain (Chrome keeps up to 180) and evicts the oldest when there are too many.
- Every matching cookie is sent with **every request**, images and API calls included. Twenty 1 KB cookies add 20 KB to each request, which slows mobile users and can break servers.
- Servers limit header size (often 8 to 16 KB). Too many cookies give `400 Bad Request` or `431 Request Header Fields Too Large`.
- `document.cookie` shows every cookie for the current page that is not `HttpOnly`, as one string of `name=value` pairs. It is synchronous and awkward; newer browsers also offer the asynchronous **Cookie Store API** (`cookieStore.get`, `cookieStore.set`).

> tip Keep cookies tiny: store an ID in the cookie and the data on the server (see [Sessions](#f09)), or in [browser storage](#f10) if it does not need to reach the server.

### After a marketing team adds several tracking tools, some users get `431 Request Header Fields Too Large` on every page of your site. What is the likely cause?
level: medium
options: The URLs got too long | The server ran out of memory | The site's cookies grew so big that the Cookie header passes the server's header limit | HTTP/2 does not allow cookies
answer: c
1. Each tool sets its own cookies on your domain, and the browser sends all of them with every request.
2. The `Cookie` header grows until it is larger than what the server or proxy accepts for headers.
3. The server refuses with 431 (or 400). Clearing cookies "fixes" it until they come back.
4. Real fix: fewer, smaller cookies; put the tools' cookies on a path or subdomain that the main pages do not use.

## Interview questions

### What is a cookie, and how does it work? *
level: easy
A **cookie** is a small piece of data (about 4 KB at most) that a server asks the browser to store and send back. It exists because HTTP is stateless.

1. The server sends `Set-Cookie: name=value; attributes` in a response.
2. The browser stores it in its cookie jar, keyed by name, domain and path.
3. On every later request that matches the cookie's domain, path, scheme and SameSite rules, the browser adds `Cookie: name=value` automatically.

```http
HTTP/1.1 200 OK
Set-Cookie: __Host-sid=8f2a9c41e7; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400
```

Uses: sessions (logins), preferences, and tracking. Then list the attributes that control it: `Expires`/`Max-Age` (lifetime), `Domain` and `Path` (scope), `Secure` (HTTPS only), `HttpOnly` (hidden from JavaScript), `SameSite` (cross-site requests), and `Partitioned` (per-site jars for third-party use). A good closing point: because the browser sends cookies by itself, they are convenient but open to CSRF, which is what SameSite and CSRF tokens defend against.

### Explain SameSite: Strict, Lax and None. What is the default? *
level: medium
**SameSite** controls whether a cookie is sent on requests that **start on another site** (a different registrable domain, or a different scheme).

| Value | Sent on cross-site requests? | Typical use |
| --- | --- | --- |
| `Strict` | never, not even a link click | admin panels, dangerous-action cookies |
| `Lax` | only top-level GET navigations (clicking a link) | session cookies: safe and users arrive logged in |
| `None` | always; must be `Secure` | embedded widgets, payment frames, third-party use |

- **Default**: Chrome and Edge treat a cookie without SameSite as `Lax` (with a short exception allowing a cross-site top-level POST in the first 2 minutes). Firefox and Safari do not enforce that default, so set it explicitly.
- **Why it matters**: it is the main browser-level defence against **CSRF**, because a forged form POST from another site no longer carries the session cookie.
- **Limits**: same-site is not same-origin, so a compromised subdomain is "same site" and gets through; and Lax still allows GET, so a GET must never change data. Keep CSRF tokens for important actions.

### What do `Secure` and `HttpOnly` protect against? *
level: easy
They guard different things:

- **`Secure`**: the cookie only travels over **HTTPS**. Protects against anyone on the network (public Wi-Fi, a hostile proxy) reading or changing it in transit. HTTP pages also cannot set or overwrite `Secure` cookies.
- **`HttpOnly`**: JavaScript cannot read the cookie through `document.cookie`. Protects the value against **theft by XSS**: an injected script cannot copy the session ID and send it away.

What they do **not** do:

- `HttpOnly` does not stop XSS from **using** the session: the script runs inside the page and its requests carry the cookie.
- Neither stops **CSRF**; that is SameSite's and CSRF tokens' job.

A session cookie should have both, plus `SameSite=Lax` (or Strict) and ideally the `__Host-` prefix.

### What is the difference between a session cookie and a persistent cookie?
level: easy
- A **session cookie** has no `Expires` or `Max-Age`. It is deleted when the browser session ends. Note: "session" here means the browser's session, not a login session, and browsers that restore tabs on restart restore session cookies too.
- A **persistent cookie** has `Max-Age` (seconds from now) or `Expires` (a date). It survives restarts until then. If both are set, `Max-Age` wins. Chrome caps any cookie at 400 days.

Which to use: a "remember me" login uses a persistent cookie; a login that should end when the browser closes uses a session cookie, but never rely on the browser alone to end a login: the **server** should expire the session too (see [Sessions](#f09)). Delete any cookie by setting it again with the same name, Domain and Path and `Max-Age=0`.

### What are first-party and third-party cookies, and what is happening to third-party cookies?
level: medium
- **First-party**: set by and sent to the site in the address bar.
- **Third-party**: set by and sent to another site embedded in the page (ads, social buttons, analytics, iframes). The same cookie can be first-party on `ads.com` and third-party when `ads.com` is embedded on `news.com`.

Third-party cookies let one embedded service recognise a user across every site it appears on, which is **cross-site tracking**. Browsers responded:

| Browser | Third-party cookies by default |
| --- | --- |
| Safari | blocked (since 2020) |
| Firefox | partitioned per site (Total Cookie Protection) |
| Chrome | still allowed; Google dropped its removal plan in 2025, users can block them |

Replacements for legitimate uses: **CHIPS** (`Partitioned` cookies stored per top-level site) for embedded widgets, the **Storage Access API** to ask the user for access, and redirect-based sign-in such as OAuth and OpenID Connect instead of hidden iframes. Design as if third-party cookies do not exist.

### How would you set up a secure session cookie?
level: medium
```http
Set-Cookie: __Host-sid=<128+ random bits>; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=86400
```

Each part has a reason:

| Part | Why |
| --- | --- |
| random ID only, no user data | nothing to read or tamper with; the data stays on the server |
| `__Host-` prefix | forces `Secure`, `Path=/`, no `Domain`: one host only, cannot be overwritten by a subdomain |
| `Secure` | never sent over plain HTTP |
| `HttpOnly` | XSS cannot read and steal it |
| `SameSite=Lax` | not sent on cross-site POSTs, images or fetches: blocks most CSRF, users still arrive logged in from links |
| `Max-Age` | a bounded life; the server enforces its own idle and absolute timeouts too |

```js
res.cookie("__Host-sid", sessionId, { path: "/", secure: true, httpOnly: true, sameSite: "lax", maxAge: 24 * 3600 * 1000 });
```

Follow-ups to mention: generate a **new** ID at login (prevents session fixation), delete it on logout on both server and browser, add HSTS so the cookie can never leak over HTTP, and keep CSRF tokens for state-changing forms.

### Should you store an auth token in a cookie or in localStorage?
level: hard
Both have a weak point, so the answer is about which attack you can defend better:

| | `HttpOnly` cookie | `localStorage` |
| --- | --- | --- |
| XSS can read and steal it | no | **yes**, any script can |
| Sent automatically | yes, so **CSRF** is possible | no, your code adds the header |
| Works for server-rendered pages | yes | no, only for API calls your code makes |
| Defence needed | SameSite, CSRF tokens | perfect XSS prevention, which is hard |

The common recommendation for browser apps is an **`HttpOnly`, `Secure`, `SameSite` cookie**, because CSRF is fully solved by SameSite plus tokens, while a single XSS hole empties localStorage. Many teams use a short-lived access token held in memory and a refresh token in an `HttpOnly` cookie, or a backend-for-frontend that keeps tokens on the server. See [Browser storage](#f10), [Session authentication](#u04) and [Tokens](#u05).

### What are the pitfalls of the `Domain` attribute?
level: medium
- **Leaving it out** gives a host-only cookie: only the exact host that set it. That is the safest default.
- **Setting `Domain=example.com`** sends the cookie to every subdomain. Every subdomain, including an old marketing site, a user-content host or one taken over through a dangling DNS record (**subdomain takeover**), receives the session cookie.
- Any subdomain can also **set** cookies for the parent domain (**cookie tossing**), planting a cookie with the same name that the main app may read instead of the real one. The `__Host-` prefix blocks this.
- A site cannot set a cookie for a **public suffix** (`com`, `co.uk`, `github.io`); that is why user sites on shared hosts are isolated from each other.

Rule of thumb: keep session cookies host-only with `__Host-`, put user-uploaded content on a completely separate domain, and only share cookies across subdomains when you control every one of them.

### What are the size limits on cookies, and why keep them small?
level: easy
Browsers allow about **4 KB** per cookie (name plus value) and at least 50 cookies per domain (Chrome allows about 180), evicting the oldest when full. But the real limit is earlier:

- Every matching cookie travels with **every request**, including images, scripts and API calls. Large cookies add kilobytes to each one, which hurts mobile users most.
- Servers and proxies cap total header size (commonly 8 to 16 KB); past it, requests fail with `400` or `431 Request Header Fields Too Large`.
- Cookies are capped in count per domain, so tools that each set several can push out your own.

Good practice: put only a short ID in a cookie and keep the data on the server; use `Path` or a separate domain (for example a cookieless domain for static files) so cookies are not sent where they are not needed; use browser storage for client-only data that the server does not need on each request.
