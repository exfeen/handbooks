title: Cross-Site Request Forgery

Cross-site request forgery (CSRF) tricks a logged-in user's browser into sending a request they never meant to send, such as "transfer money" or "change my email". It works because browsers attach cookies to requests automatically; the defences make sure a request really came from your own pages.

## Cheat sheet

| Term | What it means |
| --- | --- |
| CSRF | Another site makes the victim's browser send a request to your site, cookies and all |
| Ambient credentials | Credentials the browser adds by itself: cookies, HTTP basic auth, client certificates |
| State-changing request | One that changes data: POST, PUT, PATCH, DELETE. GET must never change data |
| Same site | Same scheme and same registrable domain: `app.bank.example` and `bank.example` are the same site |
| `SameSite=Strict` | The cookie is never sent on a request that starts on another site |
| `SameSite=Lax` | Sent only on top-level GET navigations from other sites; Chromium's default when none is set |
| `SameSite=None` | Sent on every cross-site request; must also be `Secure` |
| Synchroniser token | A random token stored in the session, put in each form, checked on every POST |
| Double-submit cookie | The token is in a cookie and in the request; the server checks the two match |
| Origin / Referer check | Refuse a state-changing request whose `Origin` header is not your own |
| `Sec-Fetch-Site` | A header the browser adds: `same-origin`, `same-site`, `cross-site` or `none` |
| Custom header | A header like `X-CSRF-Token` that a form cannot send and a cross-site fetch cannot send without CORS |
| Login CSRF | Forcing the victim to log in to the attacker's account |

> remember Words first: a **session cookie** is the cookie that proves you are logged in (see [cookies](#f08)). A **forged** request is one made to look like the user sent it. The **same-origin policy** stops one site from **reading** another site's responses, but it does not stop it from **sending** requests. An **origin** is scheme + host + port; a **site** is wider: scheme + registrable domain (like `bank.example`), so all subdomains of one domain are one site.

## Why cookies make CSRF possible

When your browser sends a request to `bank.example`, it attaches every cookie it holds for `bank.example`, **whoever asked for the request**. It does not matter whether the request came from the bank's own page, a link in an email, or a hidden form on `evil.example`.

So if you are logged in to your bank in one tab, and you open an attacker's page in another, that page can make your browser send:

```html evil.example/prize.html
<form action="https://bank.example/transfer" method="POST" id="f">
  <input type="hidden" name="to" value="eve">
  <input type="hidden" name="amount" value="1000">
</form>
<script>document.getElementById("f").submit();</script>
```

The bank receives a normal-looking POST with a valid session cookie. Unless it checks something more, it moves the money. Step through it:

```sim flow
title=the classic CSRF attack
parties=Victim's browser|evil.example|bank.example
steps=Victim's browser>bank.example: log in :: The victim logs in to the bank. The bank sets a session cookie.|bank.example>>Victim's browser: Set-Cookie: session=abc :: The browser stores it and will send it on every request to bank.example.|Victim's browser>evil.example: GET /prize :: Later, the victim opens a link to the attacker's page in another tab.|evil.example>>Victim's browser: page with hidden form :: The page holds a hidden form aimed at the bank, and a script that submits it at once.|Victim's browser>bank.example: POST /transfer + cookie :: The browser sends the form to the bank and attaches the session cookie by itself.|bank.example>>Victim's browser: 200 transfer done :: The bank sees a valid session and does what it was asked. The attacker never saw the cookie and did not need to.
```

Three things are needed for CSRF to work:

1. **An action worth forging**: transfer money, change the email or password, add an admin.
2. **Cookie-based (ambient) authentication**: the browser adds the proof by itself.
3. **No unpredictable value** in the request: the attacker can write every field in advance.

> trap The attacker cannot read the response. The same-origin policy stops evil.example from seeing what the bank sends back, but CSRF does not need to read anything: the damage is the request itself.

### Why can a page on evil.example make the victim's browser send a request that carries the bank's session cookie?
level: easy
options: The attacker stole the cookie first | Browsers attach a site's cookies to every request to that site, whoever started it | The bank shares cookies with other sites | Cookies are sent only by the bank's own JavaScript
answer: b
1. Cookies belong to the site they were set for, and the browser adds them to requests to that site.
2. Without SameSite rules, it does not matter which page started the request: a form on another site counts.
3. The attacker never sees the cookie; the browser uses it on their behalf. That is why it is called request **forgery**, not theft.

### Your API authenticates only with `Authorization: Bearer <token>`, which your front-end reads from memory. Is it open to CSRF?
level: medium
options: Yes, every API is | Yes, if the token is a JWT | No, but only if you use HTTPS | No: browsers never add an Authorization header by themselves, so a forged request carries no credentials
answer: d
1. CSRF relies on credentials the browser adds automatically, which means cookies (and basic auth or client certificates).
2. A bearer token is added by your own JavaScript. A form on evil.example cannot add it, and the attacker cannot read your page's memory.
3. So the request arrives with no credentials and fails. The trade-off is that a token JavaScript can read is exposed to [XSS](#s03); see [token storage](#u08).

## GET must never change data

The simplest CSRF needs no form at all:

```html
<img src="https://bank.example/transfer?to=eve&amount=1000">
```

If `GET /transfer` moves money, loading this "image" does it. HTTP says GET is a **safe** method: it reads and never changes anything. Keep to that and a whole class of attacks (images, links, prefetching, crawlers) can do no harm.

```js routes.js
app.get("/transfer", showTransferForm);     // reads only
app.post("/transfer", requireCsrf, doTransfer);   // changes data, and is protected
```

### A forum lets users post images by URL. Soon after, users find their accounts deleted. The delete link is `GET /account/delete`. What happened?
level: easy
options: Someone posted an "image" whose URL was the delete link, so every viewer's browser sent that GET with their cookies | The forum was hacked with SQL injection | The images were too large | The session cookies expired
answer: a
1. An `<img src>` makes the browser send a GET to that address, with the cookies of that site.
2. Because the delete action is a GET, simply viewing the post deleted each viewer's account.
3. Fix: make destructive actions POST (or DELETE) and protect them; GET must only read.

## SameSite cookies

The **SameSite** attribute tells the browser when to leave a cookie off a request that starts on another **site**.

| Value | Cross-site POST form | Cross-site image, iframe, fetch | Top-level link (GET) from another site |
| --- | --- | --- | --- |
| `Strict` | not sent | not sent | not sent |
| `Lax` | not sent | not sent | **sent** |
| `None` (needs `Secure`) | sent | sent | sent |

```http
Set-Cookie: session=abc; Secure; HttpOnly; SameSite=Lax; Path=/
```

- **Strict** is the safest, but a user who follows a link to your site from an email arrives looking logged out, because the first request has no cookie.
- **Lax** is the usual choice for session cookies: links from other sites keep you logged in, while cross-site POSTs, images and fetches carry no cookie.
- **None** is for cookies that must work inside other sites (an embedded widget), and it gives no CSRF protection.

Try the attacks against each setting:

```sim s04-forge
samesite=Lax
request=form-POST
```

### Why does `SameSite=None` need the `Secure` flag?
level: easy
options: Browsers refuse a `SameSite=None` cookie without `Secure`, so it is only ever sent over HTTPS | Secure makes it SameSite=Lax | It encrypts the cookie value | It is only a recommendation
answer: a
1. Browsers reject a cookie set with `SameSite=None` unless it also has `Secure`.
2. A cookie sent on every cross-site request is valuable, so it must at least never travel over plain HTTP.
3. Remember that `None` gives no CSRF protection at all; it opts the cookie out.

## The limits of SameSite

SameSite is a strong layer, but not a whole defence:

- **Same-site is not same-origin.** `blog.bank.example` and `bank.example` are the same site, so SameSite does nothing against an attack from a subdomain, for example one an attacker took over or one that hosts user content. Switch the simulation's attacker to `sub.bank.example` and watch every cookie get sent.
- **Lax still sends top-level GETs**, so any GET that changes data is still exposed.
- **Defaults differ.** Chromium browsers treat a cookie with no SameSite attribute as `Lax`, and other browsers have their own rules, so always set the attribute yourself. Chrome also lets such default-Lax cookies ride on cross-site top-level POSTs for the first two minutes after they are set, a known gap.
- **Older browsers** ignore it.

> trap "We set SameSite=Lax, so we do not need CSRF protection": that holds only if no GET changes data, no subdomain can be abused, and you set the attribute explicitly. Most teams keep a token or an Origin check as well.

### A session cookie is `SameSite=Lax`. Which attack still gets the cookie sent from evil.example?
level: medium
options: A hidden form that auto-submits a POST | An `<img>` pointing at the bank | A link the victim clicks, taking them to `GET /transfer?to=eve` | A `fetch()` with `credentials: "include"`
answer: c
sim: s04-forge samesite=Lax request=link-GET defence=none attacker=evil.example
1. Lax leaves the cookie off cross-site POSTs and off sub-requests such as images, iframes and fetches.
2. It still sends the cookie on a top-level navigation with a safe method, which is what clicking a link is.
3. So the link works, but only because the bank changes data on a GET. Make GET read-only and even this fails.

### An attacker controls `forum.bank.example`. The bank's session cookie is `SameSite=Strict`. Can a hidden form on the forum forge a POST to `bank.example`?
level: hard
options: Yes: the forum is the same site as the bank, so SameSite does not apply | No, Strict blocks every request from another page | Only with SameSite=None | No, subdomains cannot send POSTs
answer: a
sim: s04-forge samesite=Strict request=form-POST defence=none attacker=sub.bank.example
1. SameSite compares **sites** (scheme + registrable domain), not origins.
2. `forum.bank.example` and `bank.example` share the registrable domain `bank.example`, so the request is same-site.
3. The cookie is sent whatever its SameSite value. Only a token or an exact Origin check stops this.

## Anti-CSRF tokens

The classic defence adds a value to every state-changing request that the attacker **cannot know**. The attacker's page can make the browser send a request, but it cannot read your pages (the same-origin policy), so it cannot copy the token.

**Synchroniser token.** The server makes a random token, keeps it in the user's session, and puts it in every form. On each POST, it compares the two.

```js csrf.js, synchroniser token with express-session
import crypto from "node:crypto";

app.use((req, res, next) => {
  req.session.csrf ??= crypto.randomBytes(32).toString("hex");
  res.locals.csrf = req.session.csrf;                 // the template puts it in a hidden field
  next();
});

function requireCsrf(req, res, next) {
  const sent = Buffer.from(String(req.body._csrf || req.get("X-CSRF-Token") || ""));
  const want = Buffer.from(req.session.csrf);
  if (sent.length !== want.length || !crypto.timingSafeEqual(sent, want)) return res.status(403).send("bad CSRF token");
  next();
}
// <form method="POST" action="/transfer"><input type="hidden" name="_csrf" value="<%= csrf %>"> ...
```

```sim flow
title=a synchroniser token stops the forged form
parties=Browser|bank.example|evil.example
steps=Browser>bank.example: GET /transfer :: The user opens the real transfer page.|bank.example>>Browser: form with _csrf=7f3a... :: The server puts the session's token in a hidden field.|Browser>bank.example: POST + cookie + _csrf=7f3a :: The real form sends the cookie and the token. They match the session, so the transfer goes through.|evil.example>Browser: hidden form, no token :: The attacker's page builds a form, but it cannot read the bank's page, so it has no token.|Browser>bank.example: POST + cookie, no _csrf :: The browser still adds the cookie.|bank.example>>Browser: 403 bad CSRF token :: The token is missing, so the bank refuses.
```

**Double-submit cookie.** For servers that keep no session state: the server sets a random value in a cookie (not HttpOnly, or sent in the page), and the front-end copies it into a header or field. The server checks that the cookie and the header match. An attacker on another site can neither read nor set your cookies, so cannot make them match.

> trap Naive double-submit can be beaten: it breaks if an attacker can **write** cookies for your domain, for example from a subdomain (`Domain=bank.example`) or over plain HTTP. Use the `__Host-` cookie prefix (which forbids a Domain attribute and requires Secure) and, better, **sign** the token with the session ID (an HMAC), as OWASP recommends.

Try both against an attacker on a subdomain:

```sim s04-forge
samesite=None
request=form-POST
defence=double-submit
attacker=sub.bank.example
```

> tip Do not write your own if your framework has it: Django, Rails, Laravel, Spring Security and ASP.NET all have CSRF protection built in. In Express the old `csurf` package is deprecated; use a maintained one such as `csrf-sync` (synchroniser) or `csrf-csrf` (signed double-submit).

### Why can the attacker's page not just read the CSRF token from the bank's form first?
level: medium
options: The token is encrypted | Tokens are only sent over HTTP/2 | The same-origin policy stops evil.example from reading responses from bank.example | The bank checks the user's IP address
answer: c
1. The attacker can make the browser **send** requests to the bank, but it cannot **read** what comes back.
2. Reading the bank's form from evil.example (with `fetch` or an iframe) is blocked by the same-origin policy, unless the bank's CORS rules allow it.
3. So the token stays secret, and the forged request arrives without it. This is also why an XSS hole on the bank defeats tokens: script on the bank's own origin can read them.

### A team uses double-submit cookies without signing them. Their marketing site runs on `promo.shop.example` and gets hacked. Why does this matter for `shop.example`?
level: hard
options: It does not; cookies are per origin | The hacked subdomain can set a `csrf` cookie for `shop.example` with a value it knows, and send the same value in the form | The subdomain can read HttpOnly cookies | It can turn off SameSite
answer: b
sim: s04-forge samesite=None request=form-POST defence=double-submit attacker=sub.bank.example
1. A page on a subdomain may set cookies with `Domain=shop.example`, which the browser then sends to `shop.example`.
2. The attacker plants `csrf=known` and submits a form with `_csrf=known`, so the two match.
3. Fixes: a `__Host-` prefixed cookie (cannot be set with a Domain), and a token signed with the session so a planted value fails.

## Checking Origin, Referer and Sec-Fetch-Site

Browsers tell the server where a request came from, and a page cannot change these headers:

- **`Origin`**: sent on POST, PUT, PATCH and DELETE requests and on CORS requests: `Origin: https://evil.example`.
- **`Referer`**: the address of the page that made the request (it may be trimmed or removed by a Referrer-Policy).
- **`Sec-Fetch-Site`**: a **fetch metadata** header sent by all current browsers: `same-origin`, `same-site`, `cross-site`, or `none` when the user typed the address.

```js origin-check.js
const ALLOWED = new Set(["https://bank.example"]);

function sameOriginOnly(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();   // safe methods only read
  const site = req.get("Sec-Fetch-Site");
  if (site && site !== "same-origin" && site !== "none") return res.status(403).end();
  const origin = req.get("Origin");
  if (origin && !ALLOWED.has(origin)) return res.status(403).end();
  if (!site && !origin) return res.status(403).end();   // or fall back to a token for very old browsers
  next();
}
```

This is cheap, needs no state, and works for APIs as well as forms. Points to get right:

- Compare the **whole origin** exactly; `origin.endsWith("bank.example")` also matches `evilbank.example`.
- Decide what to do when the header is missing or `null` (privacy tools and some redirects send `Origin: null`): for state-changing requests, refuse.
- It does not help a GET that changes data, because a top-level GET carries no Origin.

```sim s04-forge
samesite=None
request=form-POST
defence=Origin-check
```

### A server checks `if (req.get("Origin").includes("bank.example"))` before a transfer. What is wrong?
level: medium
options: Origin headers can be set by any page | Nothing, it is correct | It should check the Host header instead | `https://bank.example.evil.net` and `https://notbank.example` pass the check too
answer: d
1. `includes` (or `endsWith`) matches any origin that contains the text, including ones the attacker can register.
2. The attacker registers `bank.example.evil.net` and sends the form from there.
3. Compare the full origin against an exact allow list: `ALLOWED.has(origin)`.

### A `POST /settings/email` arrives with the session cookie and `Sec-Fetch-Site: cross-site`. Your app has no cross-site integrations. What should the server do?
level: easy
options: Accept it, the cookie is valid | Refuse it: a state-changing request started on another site is what CSRF looks like | Redirect to the login page and then accept it | Accept it but log a warning
answer: b
sim: s04-forge samesite=None request=form-POST defence=Origin-check attacker=evil.example
1. The browser sets `Sec-Fetch-Site` itself, and a page cannot fake it.
2. `cross-site` means the request was started by a page on another site, and your own pages never do that.
3. For a state-changing request, refuse with 403. A valid cookie proves only that the browser is logged in, not that the user meant this.

## Custom headers, CORS and JSON APIs

A plain HTML form can only send a few content types (`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`) and cannot set headers. A cross-site `fetch` that adds a **custom header** (or sends `Content-Type: application/json`) is not a "simple request", so the browser first sends a [CORS](#s02) **preflight** `OPTIONS` request and only sends the real one if your server allows that origin.

So an API that **requires** a custom header such as `X-CSRF-Token` or `X-Requested-With`, or strictly requires `Content-Type: application/json`, cannot be called by a forged form, and cannot be called by a cross-site fetch unless your CORS rules let it.

```sim s04-forge
samesite=None
request=fetch-JSON
```

> trap CORS does not stop CSRF by itself. CORS controls who may **read** responses and who may send **non-simple** requests. A simple POST form is sent without asking, CORS or not. And a CORS policy that reflects any Origin with `Access-Control-Allow-Credentials: true` throws the protection away.

> trap Loose JSON parsing: a JSON API that also accepts `text/plain` (or parses the body whatever its type) can be hit by a form with `enctype="text/plain"` whose field is shaped like JSON. Check `Content-Type` strictly; `express.json()` only parses `application/json` by default.

### A JSON API only accepts `Content-Type: application/json` and has strict CORS (no other origins). Why can a hidden form on evil.example not forge a request to it?
level: medium
options: Forms cannot send POST requests | JSON is encrypted | Forms cannot send `application/json`, and a cross-site fetch with that type needs a preflight the server refuses | Cookies are never sent to APIs
answer: c
sim: s04-forge samesite=None request=fetch-JSON defence=none attacker=evil.example
1. An HTML form can only send urlencoded, multipart or `text/plain` bodies, which the API refuses.
2. To send JSON, the attacker needs `fetch`, and a cross-site request with that content type triggers a CORS preflight.
3. The server does not allow evil.example in its CORS rules, so the browser never sends the real request.

## Login CSRF

CSRF is usually about actions on the victim's account, but it can also **log the victim in to the attacker's account**. The attacker's page submits your login form with the attacker's username and password. The victim now uses the site as the attacker, perhaps saving a card or searching for private things, and the attacker later reads it all from their own login.

Defences: protect the **login form** too (a pre-session CSRF token, or an Origin/Sec-Fetch-Site check), and give the user a fresh session ID on login.

### Why does a login form need CSRF protection when the user is not even logged in yet?
level: hard
options: It does not need any | To stop password guessing | To hide the password in transit | To stop the attacker logging the victim in to the attacker's account and later reading what they do
answer: d
1. A forged login request with the attacker's credentials makes the victim's browser hold the attacker's session.
2. The victim does not notice, and enters data (cards, addresses, searches) into the attacker's account.
3. The attacker logs in later and reads it. Protect the login form with a token or an Origin check.

## Interview questions

### What is CSRF, and how does it work? *
level: easy
**Cross-site request forgery** makes a logged-in user's browser send a state-changing request to a site, from a page the attacker controls.

1. The victim is logged in to `bank.example`; their browser holds its session cookie.
2. They visit `evil.example`, which has a hidden form (or image, or script) aimed at `bank.example/transfer`.
3. The browser sends it and attaches the bank's cookie automatically.
4. The bank sees a valid session and does the action.

It needs three things: an action worth forging, authentication the browser adds by itself (cookies), and no unpredictable value in the request. The attacker never reads the response or the cookie; the harm is the request itself.

### How do you prevent CSRF? *
level: medium
Use more than one layer:

| Defence | How it works | Watch out for |
| --- | --- | --- |
| SameSite cookies | `Lax` or `Strict` keep the cookie off cross-site POSTs | Same-site subdomains; top-level GETs with Lax; set it explicitly |
| Anti-CSRF token | Unpredictable value in each form or header, checked by the server | Must be per session, compared in constant time; XSS can read it |
| Origin / `Sec-Fetch-Site` check | Refuse state-changing requests that are not same-origin | Exact matching; decide what to do when missing |
| Custom header or strict JSON | Forms cannot set headers; cross-site fetch needs a CORS preflight | Only if CORS is strict |
| Safe GETs | GET never changes data | |

For a sensitive action (change password, wire money) add **re-authentication** or a confirmation step. A strong answer also says that CSRF protection is useless if there is XSS, because a script on your own origin can read tokens and send same-origin requests.

### How do SameSite Lax, Strict and None differ, and is SameSite enough? *
level: medium
- **Strict**: the cookie is never sent on a request started by another site. Safest, but users arriving from a link look logged out.
- **Lax**: sent on top-level navigations with safe methods (clicking a link), not on cross-site POSTs, images, iframes or fetches. Chromium uses it as the default for cookies that do not say.
- **None**: always sent, must be `Secure`. For embedded, third-party use. No CSRF protection.

It is not enough on its own because:

- it works on **sites**, so any subdomain of your domain can still forge requests;
- Lax lets top-level GETs through, so a GET that changes data is exposed;
- browser defaults differ, and older browsers ignore it.

So set `SameSite=Lax` (or Strict) explicitly, and keep a token or Origin check for state-changing endpoints.

### Explain the synchroniser token and double-submit cookie patterns.
level: hard
**Synchroniser token** (stateful):

1. On session start, the server creates a random token and stores it in the session.
2. It puts the token in every form (hidden field) or gives it to the SPA to send in a header.
3. On every state-changing request, it compares the sent token with the session's, in constant time.

**Double-submit cookie** (stateless):

1. The server sets a random token in a cookie.
2. The client copies it into a header or field.
3. The server checks the cookie and the header are equal.

Trade-offs: the synchroniser token needs server-side session state but is very robust. Naive double-submit needs no state, but fails if an attacker can **set** cookies for your domain (a hacked subdomain, or plain HTTP). Harden it with the `__Host-` prefix and by **signing** the token with the session ID (HMAC), so a planted value does not verify.

### Does CORS protect against CSRF?
level: medium
Not by itself. CORS relaxes the same-origin policy for **reading** responses, and gates **non-simple** requests behind a preflight.

- A **simple** request (a form POST with a urlencoded body) is sent immediately, with cookies; CORS only decides whether the attacker's script can read the reply, which CSRF does not need.
- A **non-simple** request (JSON body, custom header, PUT or DELETE) triggers a preflight; if your server does not allow the origin, the real request is never sent.

So an API that **requires** JSON or a custom header, with a strict CORS allow list, is protected as a side effect. But a CORS config that reflects any Origin with `Access-Control-Allow-Credentials: true` opens the door wide. See [CORS](#s02).

### Is a REST API that uses JWTs vulnerable to CSRF?
level: medium
It depends on **how the token travels**, not on it being a JWT:

- In an `Authorization: Bearer` header added by JavaScript: **not** CSRF-able, because the browser never adds it by itself. But the token must be readable by JavaScript, so it is exposed to [XSS](#s03).
- In a **cookie**: exactly as CSRF-able as a session cookie. You need SameSite plus a token or Origin check.

Many apps keep the token in an HttpOnly cookie to protect it from XSS, and so take on CSRF defences. That is a reasonable trade, as long as they actually add them. See [token storage](#u08).

### What is login CSRF?
level: hard
A forged request that logs the victim in to the **attacker's** account. The attacker's page auto-submits the site's login form with the attacker's credentials. The victim then uses the site thinking it is their own account: they save a card, add an address, upload files, or search. The attacker later logs in and sees it all. (A similar trick with OAuth is why the `state` parameter exists.)

Defences:

- CSRF-protect the login form: a token issued before login, or an Origin / `Sec-Fetch-Site` check.
- Issue a fresh session ID on every login.
- Show the logged-in account name clearly, so users notice.

### What are fetch metadata headers, and how would you use them?
level: hard
Modern browsers add **fetch metadata** headers to every request, describing its context. The page cannot change them:

| Header | Example values |
| --- | --- |
| `Sec-Fetch-Site` | `same-origin`, `same-site`, `cross-site`, `none` |
| `Sec-Fetch-Mode` | `navigate`, `cors`, `no-cors`, `same-origin` |
| `Sec-Fetch-Dest` | `document`, `image`, `script`, `iframe`, `empty` |

A **resource isolation policy** on the server uses them to drop cross-site requests early:

```js
app.use((req, res, next) => {
  const site = req.get("Sec-Fetch-Site");
  if (!site || site === "same-origin" || site === "same-site" || site === "none") return next();
  if (req.method === "GET" && req.get("Sec-Fetch-Mode") === "navigate" && req.get("Sec-Fetch-Dest") === "document") return next();
  res.status(403).end();
});
```

It allows the site's own requests and normal link clicks, and refuses cross-site POSTs, images and fetches. That stops CSRF and several cross-site leaks in one place. Keep a fallback (a token, or an Origin check) for clients that do not send the headers, and tighten `same-site` to `same-origin` if you do not trust your subdomains.
