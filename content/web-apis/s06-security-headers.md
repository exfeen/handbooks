title: Clickjacking, Security Headers and HTTPS Everywhere

A handful of response headers switch on protections the browser already has: against clickjacking, against being downgraded to plain HTTP, against files being run as the wrong type, and against other sites reaching into your window. This chapter explains each one, what it stops, and the baseline set every site should send.

## Cheat sheet

| Header or term | What it does |
| --- | --- |
| Clickjacking | Your page is loaded in a hidden frame on another site, so a user's click lands on your button |
| `frame-ancestors` | CSP directive: which sites may put your page in a frame (`'none'`, `'self'`, a list) |
| `X-Frame-Options` | The older header for the same job: `DENY` or `SAMEORIGIN` |
| HSTS | `Strict-Transport-Security`: "only ever reach me over HTTPS", remembered for `max-age` seconds |
| HSTS preload | A list built into browsers, so even the first visit uses HTTPS |
| `X-Content-Type-Options: nosniff` | Do not guess a file's type; trust `Content-Type` |
| `Referrer-Policy` | How much of the current URL is sent in the `Referer` header to other pages |
| `Permissions-Policy` | Which powerful features (camera, microphone, location) the page and its frames may use |
| COOP | `Cross-Origin-Opener-Policy`: cut the link between your window and windows of other sites |
| COEP | `Cross-Origin-Embedder-Policy`: load only resources that agree to be embedded |
| CORP | `Cross-Origin-Resource-Policy`: who may embed this resource |
| Mixed content | An HTTPS page that loads something over plain HTTP |
| helmet | Express middleware that sets most of these headers with one line |

> remember Words first: a **frame** (an `<iframe>`) shows one page inside another. A **response header** is a `Name: value` line the server sends before the body; browsers act on the security ones by themselves. A **downgrade** is forcing a connection to use a weaker protocol, here plain HTTP instead of HTTPS. **Sniffing** is the browser guessing what kind of file it got by looking at its bytes.

## Clickjacking

Clickjacking does not break any code. It tricks the user's **eyes**. The attacker's page loads your real page in an `<iframe>`, makes it invisible (`opacity: 0`), and lines up one of your buttons exactly under something tempting on their own page. The user thinks they are clicking "Claim prize"; the click goes to the top layer, your frame, where they are logged in.

```html evil.example, the trick
<style>
  iframe { position: absolute; top: 0; left: 0; width: 500px; height: 400px; opacity: 0; z-index: 2; }
  .decoy { position: absolute; top: 210px; left: 160px; z-index: 1; }
</style>
<button class="decoy">Claim prize</button>
<iframe src="https://bank.example/settings"></iframe>
```

Raise the opacity to see the trick, tap the button, then turn on a header:

```sim s06-clickjack
opacity=30
header=none
```

The fix is to tell the browser who may frame your page. The browser then refuses to show it inside anyone else's.

```http
Content-Security-Policy: frame-ancestors 'self'
X-Frame-Options: DENY
```

| Want | `frame-ancestors` (modern) | `X-Frame-Options` (old) |
| --- | --- | --- |
| Never framed | `'none'` | `DENY` |
| Only by my own origin | `'self'` | `SAMEORIGIN` |
| By my site and a partner | `'self' https://partner.example` | not possible (`ALLOW-FROM` is obsolete) |

When a browser supports both, `frame-ancestors` wins. Send both for older browsers.

> trap Frame-busting scripts are not a defence: code like `if (top !== self) top.location = self.location` fails because the attacking page can sandbox the frame so the script cannot navigate the top window. Use the headers.

> trap Header only: `frame-ancestors` cannot be set in a `<meta http-equiv>` tag; browsers ignore it there. It must be a real response header.

### What does clickjacking need in order to work?
level: easy
options: A bug that runs the attacker's script on your site | That your page can be loaded in a frame on the attacker's site, where the user is still logged in | The user's password | A man-in-the-middle position on the network
answer: b
sim: s06-clickjack opacity=0 header=none
1. The attacker never runs code on your site; they only show your real page inside their own.
2. The user is logged in, so the framed page is their real account, and a click on it is a real click.
3. If your page refuses to be framed, the trick has nothing to work with.

### A bank wants its pages to be framed only by its own site and by `https://partner.example`. Which header?
level: medium
options: `X-Frame-Options: ALLOW-FROM https://partner.example` | `X-Frame-Options: SAMEORIGIN` | `Content-Security-Policy: frame-ancestors 'self' https://partner.example` | `Access-Control-Allow-Origin: https://partner.example`
answer: c
1. `X-Frame-Options` can only say DENY or SAMEORIGIN; `ALLOW-FROM` is obsolete and ignored by modern browsers.
2. `frame-ancestors` takes a list of sources, so it can allow both.
3. `Access-Control-Allow-Origin` is CORS, which controls reading responses with `fetch`, not framing.

### A team adds `<meta http-equiv="Content-Security-Policy" content="frame-ancestors 'none'">` to their pages, but the page can still be framed. Why?
level: hard
options: The value needs quotes removed | Meta tags only work in Firefox | `'none'` means no restriction | `frame-ancestors` is ignored when delivered in a meta tag; it must be sent as a response header
answer: d
sim: s06-clickjack opacity=30 header=frame-ancestors:'self'
1. A few CSP directives, `frame-ancestors` among them, only work as an HTTP header.
2. The browser must decide whether to show the page in a frame before it reads the page's HTML, so a meta tag comes too late.
3. Send `Content-Security-Policy: frame-ancestors 'none'` (and `X-Frame-Options: DENY`) from the server.

## HTTPS everywhere and HSTS

Your site may support HTTPS, but users still type `bank.example`, which the browser first tries as `http://bank.example`. That first plain request can be intercepted on a coffee-shop network: an attacker in the middle keeps the user on HTTP and talks HTTPS to you (**SSL stripping**).

**HSTS** (HTTP Strict Transport Security) closes this. Once a browser has seen the header over HTTPS, it **rewrites every `http://` request** for that host to `https://` before sending it, for `max-age` seconds.

```http
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

| Part | Meaning |
| --- | --- |
| `max-age=63072000` | Remember for two years (in seconds). Start small (300) while testing, then raise it |
| `includeSubDomains` | Apply to every subdomain too, so `http://api.bank.example` is upgraded |
| `preload` | You agree to be put on the browsers' built-in HSTS preload list |

```sim flow
title=HSTS: the first visit and the next
parties=Browser|Attacker on Wi-Fi|bank.example
steps=Browser>bank.example: GET http://bank.example :: The first visit, typed without https. It goes out in plain text.|bank.example>>Browser: 301 to https:// :: The server redirects to HTTPS. An attacker could have stopped this redirect, which is the weak first visit.|Browser>bank.example: GET https://bank.example :: Now over TLS.|bank.example>>Browser: 200 + Strict-Transport-Security :: The browser stores: bank.example is HTTPS only, for max-age seconds.|Browser: later, user types bank.example :: The browser upgrades it to https:// itself, before anything leaves the machine.|Browser>bank.example: GET https://bank.example :: No plain request exists for the attacker to catch, and a bad certificate is now a hard error with no click-through.
```

HSTS has rules worth knowing:

- Browsers **ignore it over HTTP**: it only counts when received over a valid HTTPS connection.
- The **first visit** is still exposed. The **preload list** fixes that: browsers ship with your domain already marked as HTTPS-only. To join (at hstspreload.org) you need a valid certificate, an HTTP to HTTPS redirect, every subdomain on HTTPS, and the header on the main domain with `max-age` of at least a year, `includeSubDomains` and `preload`.
- With HSTS, a **certificate error cannot be clicked through**, which removes a common way users get tricked.

> trap HSTS is hard to undo: `includeSubDomains` with a long max-age breaks any subdomain still on plain HTTP, and leaving the preload list takes months. Roll out in steps: a short max-age, then add `includeSubDomains`, then a long max-age, then preload.

> tip HTTPS everywhere also means: redirect all HTTP to HTTPS with a 301, use TLS 1.2 or 1.3 only, renew certificates automatically (Let's Encrypt or your cloud's), and set the `Secure` flag on every cookie.

### A user opens `http://bank.example` for the very first time on a hostile Wi-Fi network. The bank sends HSTS but is not preloaded. Is the user protected?
level: medium
options: Yes, HSTS protects every request | Not on this first request: the browser has never seen the header, so the plain-HTTP request can be intercepted | Yes, because the redirect is a 301 | No, HSTS only works on mobile
answer: b
1. HSTS is learned from a response over HTTPS, so before the first HTTPS visit the browser knows nothing.
2. The first `http://` request goes out in plain text, and an attacker can stop the redirect and keep the user on HTTP.
3. After one good visit, the browser upgrades by itself. Preloading removes even this first-visit gap.

### A site sends `Strict-Transport-Security: max-age=31536000; includeSubDomains`. A week later, `http://legacy.example.com` (no HTTPS) stops working for staff. Why?
level: medium
options: `includeSubDomains` makes browsers that visited the main site force HTTPS on every subdomain, and legacy has no HTTPS | HSTS blocks all subdomains | The certificate expired | max-age is too short
answer: a
1. `includeSubDomains` extends the rule to every name under the domain.
2. Browsers that saw the header now rewrite `http://legacy.example.com` to `https://`, and that host has no working HTTPS.
3. Move every subdomain to HTTPS before adding `includeSubDomains`. The browsers will keep the rule for the whole max-age, a year here.

### Why does the browser ignore a `Strict-Transport-Security` header received over plain HTTP?
level: hard
options: It is too long | HTTP does not support headers | Anyone in the middle could add or remove it on an unencrypted connection, so it cannot be trusted | Only servers can read it
answer: c
1. On plain HTTP, an attacker on the path can change any header.
2. If browsers obeyed HSTS over HTTP, an attacker could set a huge max-age for a site that has no HTTPS, and lock users out (a denial of service).
3. So HSTS only counts over a valid HTTPS connection, where it is known to come from the real server.

## X-Content-Type-Options and mixed content

Browsers used to **guess** a file's type from its contents ("MIME sniffing"). That let an attacker upload a file served as `text/plain` that held JavaScript, then load it with `<script src>` and have it run.

```http
X-Content-Type-Options: nosniff
```

With `nosniff`, the browser trusts `Content-Type` and refuses to run a script or apply a stylesheet whose declared type is wrong. It costs nothing; always send it, and send correct `Content-Type` headers.

**Mixed content** is an HTTPS page that loads something over plain `http://`. Anyone on the path can read or change that piece:

| Kind | Examples | What browsers do |
| --- | --- | --- |
| Active (blockable) | scripts, iframes, `fetch`, stylesheets | Blocked: a changed script would control the whole page |
| Passive (upgradable) | images, audio, video | Tried over HTTPS instead, and blocked if that fails |

Fix it at the source (use `https://` or protocol-relative links to your own files), and add `Content-Security-Policy: upgrade-insecure-requests` to have the browser upgrade old `http://` links in your pages.

### Users can upload files, served from your domain. An attacker uploads `notes.txt` that contains JavaScript and loads it with `<script src>` from a page with an injection bug. Which header makes the browser refuse to run it?
level: easy
options: `X-Content-Type-Options: nosniff` | `Referrer-Policy: no-referrer` | `Strict-Transport-Security` | `Permissions-Policy: camera=()`
answer: a
sim: s06-headers start=helmet
1. The file is served as `text/plain`.
2. With `nosniff`, the browser refuses to run anything as a script unless its `Content-Type` is a JavaScript type.
3. Better still, serve user uploads from a separate domain, with `Content-Disposition: attachment`.

## Referrer-Policy and Permissions-Policy

When a user follows a link or your page loads a resource, the browser sends a **`Referer`** header (the old misspelling is part of HTTP) saying which page they came from. URLs often hold things that should not leave your site: `/reset?token=...`, `/patients/4821`, search terms.

```http
Referrer-Policy: strict-origin-when-cross-origin
```

| Policy | To your own origin | To other sites |
| --- | --- | --- |
| `no-referrer` | nothing | nothing |
| `same-origin` | full URL | nothing |
| `strict-origin-when-cross-origin` (browser default) | full URL | only the origin, and nothing when going from HTTPS to HTTP |
| `unsafe-url` | full URL | full URL, even over HTTP: never use |

**Permissions-Policy** turns off powerful browser features you do not use, for your page and every frame in it. If an attacker gets script into your page, or an ad frame misbehaves, it cannot ask for the camera.

```http
Permissions-Policy: camera=(), microphone=(), geolocation=(self), payment=()
```

`()` means no one; `(self)` means only your origin; `(self "https://maps.example")` adds a named site.

> trap Secrets in URLs leak in more ways than `Referer`: browser history, server and proxy logs, analytics. A Referrer-Policy helps, but put tokens in POST bodies or headers, not in query strings.

### A password reset page at `/reset?token=abc123` loads an analytics script from another site. What stops the token leaking in the `Referer` header?
level: medium
options: `X-Frame-Options: DENY` | `X-Content-Type-Options: nosniff` | `Referrer-Policy: no-referrer` on that page (or `strict-origin-when-cross-origin`, which sends only the origin) | HSTS
answer: c
1. The request for the script carries a `Referer` header naming the page that asked for it.
2. With a lax policy, that is the full URL, token included.
3. `no-referrer` sends nothing; `strict-origin-when-cross-origin` sends only `https://site.example/`. Better still, do not load third-party scripts on reset pages.

## Cross-origin isolation: COOP, COEP and CORP

These three headers decide how your page relates to **other origins' windows and resources**. In simple terms:

| Header | Question it answers | Common value |
| --- | --- | --- |
| COOP: `Cross-Origin-Opener-Policy` | If my page opens a window, or is opened by one, may that other-origin window keep a handle on mine? | `same-origin`: no |
| COEP: `Cross-Origin-Embedder-Policy` | May my page load other-origin resources that have not agreed to it? | `require-corp` or `credentialless` |
| CORP: `Cross-Origin-Resource-Policy` | Which sites may embed **this** resource (image, script, file)? | `same-origin` or `same-site` |

Why they exist:

- **COOP** stops tricks that use `window.opener` (a page you opened redirects your tab to a fake login, called **reverse tabnabbing**) and attacks that measure your window from another site. It puts your page in its own browsing context group.
- **CORP** stops other sites from pulling your private images or files into their pages with `<img>` or `<script>`, which matters since the Spectre CPU attacks showed a page can sometimes read data loaded into its own process.
- **COOP `same-origin` plus COEP `require-corp`** make a page **cross-origin isolated** (`self.crossOriginIsolated === true`), which unlocks `SharedArrayBuffer` and precise timers, since nothing from another origin can sneak into the process.

> tip For most apps: send `Cross-Origin-Opener-Policy: same-origin` (or `same-origin-allow-popups` if you rely on OAuth or payment popups), `Cross-Origin-Resource-Policy: same-origin` on private resources, and add COEP only if you need cross-origin isolation.

### Your app opens a payment provider in a popup and reads the result through `window.opener` messages. After adding `Cross-Origin-Opener-Policy: same-origin`, it breaks. Why?
level: hard
options: COOP blocks all popups | COOP disables cookies | The provider needs CORS | COOP `same-origin` cuts the link between your window and other-origin windows, so the popup's `window.opener` is null; use `same-origin-allow-popups`
answer: d
1. COOP `same-origin` puts your page in a group of its own: windows of other origins that it opens, or that open it, lose their handle on it.
2. So the popup can no longer reach your window through `window.opener`.
3. `same-origin-allow-popups` keeps the protection for windows that open you, while letting popups you open keep the link.

## A good baseline, and helmet

Tap headers on and off to see what each one adds, then try `app.use(helmet())`:

```sim s06-headers
start=bare
```

A good baseline for an HTML app:

```http
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Content-Security-Policy: script-src 'nonce-{random}' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Cross-Origin-Opener-Policy: same-origin
Set-Cookie: __Host-session=...; Path=/; Secure; HttpOnly; SameSite=Lax
```

A recap of the cookie flags (see [cookies](#f08)):

| Flag | Protects against |
| --- | --- |
| `Secure` | The cookie travelling over plain HTTP |
| `HttpOnly` | Scripts reading it, so [XSS](#s03) cannot steal it |
| `SameSite=Lax` or `Strict` | It riding on cross-site requests ([CSRF](#s04)) |
| `__Host-` prefix | Being set by a subdomain or over HTTP; forces `Secure`, `Path=/` and no `Domain` |

In Express, **helmet** sets most headers with sensible defaults:

```js app.js
import express from "express";
import helmet from "helmet";

const app = express();
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      "script-src": ["'self'", (req, res) => `'nonce-${res.locals.nonce}'`],
      "frame-ancestors": ["'self'"],
    },
  },
}));   // also removes X-Powered-By
```

helmet does **not** set your cookie flags (set them where you create the cookie) and does not send a Permissions-Policy. Its default CSP is a sensible start but usually needs tuning for your scripts.

The same in nginx:

```nginx
server {
    listen 443 ssl;
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    server_tokens off;
}
```

> trap nginx headers can vanish: an `add_header` inside a `location` block **replaces** all the `add_header` lines inherited from `server`, so a location that adds one header silently drops the rest. Repeat them, or use an include file. And add `always` so headers are sent on error responses too.

> remember Retired headers: `X-XSS-Protection` switched on an old browser filter that is gone from modern browsers and could itself be abused; send `X-XSS-Protection: 0` or nothing. `Expect-CT` and `Public-Key-Pins` (HPKP) are obsolete; do not send them.

### A scan of your Express app shows only `X-Powered-By: Express` and `Set-Cookie: sid=...` with no flags. What is the quickest big improvement?
level: easy
options: Add `app.use(helmet())` for the headers, and set `Secure`, `HttpOnly` and `SameSite` where you create the cookie | Add `X-XSS-Protection: 1` | Rename the cookie | Turn off HTTPS to see errors
answer: a
sim: s06-headers start=bare
1. helmet adds HSTS, a default CSP, frame protection, `nosniff`, a Referrer-Policy and COOP, and removes `X-Powered-By`.
2. It does not touch cookies, so set the flags in your session or cookie code.
3. `X-XSS-Protection` is obsolete. Then tune the CSP and add Permissions-Policy.

### In nginx, the `server` block adds four security headers. A `location /api/` block adds `add_header Cache-Control no-store;`. What do responses from `/api/` carry?
level: hard
options: All five headers | Only `Cache-Control`: an `add_header` in a location replaces every inherited one | The four security headers only | None, because of `no-store`
answer: b
1. nginx inherits `add_header` lines from the outer block only if the inner block has none of its own.
2. The location has one, so it inherits none, and its responses lose HSTS, nosniff and the rest.
3. Repeat the security headers in the location (an `include` file keeps it tidy), and check real responses with `curl -I`.

## Interview questions

### What is clickjacking and how do you prevent it? *
level: easy
**Clickjacking** (UI redressing) loads your real page in an invisible `<iframe>` on the attacker's site and places one of your buttons under something the user wants to click. The user is logged in to you, so the click performs a real action: delete account, change settings, approve a payment, allow camera access.

Prevention: tell the browser who may frame you.

```http
Content-Security-Policy: frame-ancestors 'self'
X-Frame-Options: DENY
```

- `frame-ancestors` is the modern control and can list several allowed sites; it must be a header, not a meta tag.
- `X-Frame-Options` (`DENY` or `SAMEORIGIN`) covers old browsers; `ALLOW-FROM` is obsolete.
- Frame-busting JavaScript is not reliable, because a sandboxed frame stops it.
- Extra layers for sensitive actions: re-confirmation, and `SameSite` cookies, which keep the session off pages framed by other sites.

### What is HSTS, and what problem does it solve? *
level: medium
**HTTP Strict Transport Security** tells the browser to use only HTTPS for a host, for a time:

```http
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

It solves **SSL stripping**: users type `example.com`, the browser tries `http://` first, and an attacker on the network can keep them on plain HTTP. With HSTS the browser rewrites `http://` to `https://` itself, before anything is sent, and a certificate error becomes a hard failure with no click-through.

Details interviewers push on:

- It is only honoured over HTTPS, and the **first visit** is unprotected unless the domain is on the **preload list** built into browsers.
- `includeSubDomains` covers every subdomain, so all of them must support HTTPS first.
- It is sticky: roll out with a short max-age, then raise it; leaving the preload list takes months.

### Which security headers would you set on a new web app, and why? *
level: medium
| Header | Why |
| --- | --- |
| `Strict-Transport-Security` | HTTPS only, no SSL stripping |
| `Content-Security-Policy` | A strict policy (nonces, `'strict-dynamic'`) as a second wall against XSS, plus `frame-ancestors` against clickjacking |
| `X-Frame-Options: DENY` | Clickjacking protection for older browsers |
| `X-Content-Type-Options: nosniff` | No MIME sniffing of scripts and styles |
| `Referrer-Policy: strict-origin-when-cross-origin` | Do not leak full URLs to other sites |
| `Permissions-Policy` | Switch off camera, microphone, location if unused |
| `Cross-Origin-Opener-Policy: same-origin` | Cut `window.opener` links to other origins |
| Cookie flags | `Secure`, `HttpOnly`, `SameSite`, `__Host-` prefix |

Also: remove `X-Powered-By` and server version banners, send `Cache-Control: no-store` on pages with private data, and do not send retired headers (`X-XSS-Protection: 1`, HPKP, Expect-CT). In Express, `helmet()` covers most of it; check the result with your browser's network tab or `curl -I`.

### X-Frame-Options or CSP frame-ancestors: what is the difference?
level: medium
Both tell the browser whether your page may be shown in a frame.

- **X-Frame-Options** is older: `DENY` (never) or `SAMEORIGIN` (only your origin). `ALLOW-FROM uri` was never widely supported and is obsolete, so it cannot allow a partner site.
- **frame-ancestors** is part of CSP: `'none'`, `'self'`, or a list of origins and schemes, so it can allow several partners. It checks the **whole chain** of parent frames, not only the top one.

When both are present, modern browsers follow `frame-ancestors`. Send both: `frame-ancestors` for modern browsers and `X-Frame-Options` as a fallback. Neither works from a `<meta>` tag.

### What does `X-Content-Type-Options: nosniff` do?
level: easy
It tells the browser **not to guess** a response's type from its content, and to trust the `Content-Type` header.

Without it, a browser might decide that a file served as `text/plain` or `image/png` "looks like" JavaScript or HTML and treat it as such. Attackers used this with uploaded files: upload something that is both a valid image and valid script, then load it with `<script src>`.

With `nosniff`, a response is refused as a script unless its type is a JavaScript type, and refused as a stylesheet unless it is `text/css`. It has no downside if your server sends correct types, so it belongs in every baseline. For uploads, also serve them from a separate domain with `Content-Disposition: attachment`.

### What are COOP, COEP and CORP?
level: hard
Three headers about how your page shares a browser process and window links with other origins:

- **COOP** (`Cross-Origin-Opener-Policy: same-origin`): your page gets its own browsing context group; other-origin windows that open it, or that it opens, lose `window.opener` and other handles. Stops reverse tabnabbing and some cross-site leaks. `same-origin-allow-popups` keeps popups you open (OAuth, payments) working.
- **CORP** (`Cross-Origin-Resource-Policy: same-origin | same-site | cross-origin`): set on a resource, it says who may embed it with `<img>`, `<script>` and similar no-CORS loads. Protects private files from being pulled into an attacker's process.
- **COEP** (`Cross-Origin-Embedder-Policy: require-corp` or `credentialless`): your page refuses to load other-origin resources unless they opt in with CORP or CORS.

**COOP same-origin + COEP** gives **cross-origin isolation**, which browsers require before allowing `SharedArrayBuffer` and high-precision timers, a response to the Spectre attacks. Most apps need COOP and CORP; COEP only when they need isolation.

### What is mixed content, and how do you get rid of it?
level: easy
**Mixed content** is an HTTPS page loading a resource over plain HTTP. That piece can be read or changed in transit, which undoes the page's HTTPS.

- **Active** mixed content (scripts, iframes, stylesheets, `fetch`) is **blocked**, because a changed script controls the whole page.
- **Passive** mixed content (images, audio, video) is tried over HTTPS instead, and blocked if that fails.

To fix it: serve every resource over HTTPS, change hard-coded `http://` links, check third-party embeds, and add `Content-Security-Policy: upgrade-insecure-requests` so old links in your HTML are upgraded by the browser. A CSP in report-only mode helps find the stragglers.

### How does helmet help, and what does it not do?
level: medium
**helmet** is Express middleware that sets a set of security headers with safe defaults in one line, `app.use(helmet())`:

- `Content-Security-Policy` (a default policy), `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy`, a few legacy ones, `X-XSS-Protection: 0`, and it removes `X-Powered-By`.

What it does not do:

- **Cookies**: `Secure`, `HttpOnly`, `SameSite` are set by your session or cookie code.
- **Permissions-Policy** is not sent by default.
- Its default **CSP** is generic: you still design a strict policy with nonces for your app, and test in report-only first.
- It cannot fix the bugs headers only limit: XSS, CSRF, injection, or HTTP links in your pages.

Headers set by a proxy (nginx, a CDN) may override or duplicate helmet's, so check the final response with `curl -I`.
