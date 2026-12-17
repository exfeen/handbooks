title: CORS: Cross-Origin Resource Sharing

The same-origin policy stops a page from reading responses from other origins. CORS is how a server says "this other origin may read me", with a handful of response headers and, for some requests, a question the browser asks first.

## Cheat sheet

| Term | What it means |
| --- | --- |
| CORS | Cross-Origin Resource Sharing: response headers that let other origins read a response |
| `Origin` | Request header the browser adds: the origin of the page making the request |
| Simple request | GET, HEAD or POST with only safelisted headers and a form or text content type: sent straight away |
| Preflight | An `OPTIONS` request the browser sends first, asking permission for a non-simple request |
| `Access-Control-Request-Method` / `-Headers` | In the preflight: the method and extra headers the real request will use |
| `Access-Control-Allow-Origin` | The origin allowed to read the response: one exact origin, or `*` |
| `Access-Control-Allow-Methods` | Methods allowed for the real request (answer to a preflight) |
| `Access-Control-Allow-Headers` | Request headers allowed for the real request (answer to a preflight) |
| `Access-Control-Allow-Credentials: true` | The response may be read even though cookies or auth were sent |
| `Access-Control-Max-Age` | Seconds the browser may remember a preflight answer |
| `Access-Control-Expose-Headers` | Response headers, beyond the basic few, that JavaScript may read |
| `Vary: Origin` | Tells caches the response differs by `Origin`, so they keep one copy per origin |
| Credentials | Cookies, HTTP auth and client certificates; sent cross-origin only with `credentials: "include"` |
| Opaque response | What `mode: "no-cors"` gives you: a response you can pass on but not read |

> remember Words first: an **origin** is scheme + host + port (see [security basics](#s01)). **Cross-origin** means the page and the URL it calls have different origins. A **safelisted** header is one the standard treats as harmless, such as `Accept` or `Content-Language`. To **reflect** a header is to copy a value from the request into the response unchanged. A **preflight** is named after the checks a pilot does before take-off: nothing real happens until it passes.

## Why CORS exists

Your front end at `https://app.example.com` calls your API at `https://api.example.com`. Those are different origins, so the [same-origin policy](#s01) lets the request go out but stops the script from reading the reply. That is exactly right for a random site trying to read your bank, and exactly wrong for your own app.

Before CORS, developers worked around it with tricks: **JSONP** (loading data as a `<script>`, which runs whatever the other server sends) or proxying every call through their own server. CORS replaced them with a clean agreement:

1. The **browser** tells the server where the request comes from, in the `Origin` header.
2. The **server** answers with headers saying which origins may read the response.
3. The **browser** enforces it: if the response allows the page's origin, the script gets it; if not, the script gets a network error.

```http the simplest CORS exchange
GET /products HTTP/1.1
Host: api.example.com
Origin: https://app.example.com

HTTP/1.1 200 OK
Content-Type: application/json
Access-Control-Allow-Origin: https://app.example.com
Vary: Origin

[{"id": 1, "name": "Lamp"}]
```

Notice who does what: the server only **declares**; the browser **enforces**. CORS loosens the same-origin policy. It never adds a restriction that was not there.

> trap CORS errors come from the browser: the server answered, possibly with a `200`, and the browser refused to hand the answer to your script. The same call from `curl`, Postman or another server works fine, because they do not implement the same-origin policy at all.

### A request works in Postman and in `curl`, but the same request from your web page fails with a CORS error. What does that tell you?
level: easy
options: The API is down | Postman uses a different HTTP version | The request needs to be sent over HTTP instead of HTTPS | The browser is enforcing the same-origin policy and the response lacks the CORS headers that allow your page's origin
answer: d
1. Postman and `curl` are not browsers. They do not apply the same-origin policy, so they never check CORS headers.
2. The browser sent the same request (and probably got an answer), then looked for `Access-Control-Allow-Origin` matching your page's origin and did not find it.
3. The fix is on the server: add the right CORS headers. Nothing in the front-end code can turn the check off.

## Simple requests

Some requests are sent straight away, with just an `Origin` header added. They are called **simple requests**, and they are the requests a plain HTML form could already send before CORS existed, so allowing them adds no new risk. A request is simple when all of these hold:

- The method is `GET`, `HEAD` or `POST`.
- The only headers set by your code are safelisted: `Accept`, `Accept-Language`, `Content-Language`, `Content-Type` (and `Range`).
- `Content-Type`, if set, is one of: `application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`.

Everything else needs a preflight: `PUT`, `PATCH`, `DELETE`, a JSON body (`application/json`), an `Authorization` header, any custom header like `X-Request-Id`.

> trap A blocked simple request still ran: for a simple request, CORS is checked **after** the server has answered. If your API changes something on a cross-origin `POST` with a form body, the change happens even when the browser then hides the response. CORS protects what scripts can read, not what servers do.

### Which of these requests from `https://app.example.com` to `https://api.example.com` needs a preflight?
level: easy
options: `GET /items` with an `Accept: application/json` header | `POST /search` with `Content-Type: application/x-www-form-urlencoded` | `POST /items` with `Content-Type: application/json` | `HEAD /items`
answer: c
sim: s02-check method=POST type=json
1. GET, HEAD and POST are simple methods, and `Accept` is a safelisted header, so the first, second and fourth are simple.
2. `Content-Type` is only safelisted for the three form-style values. `application/json` is not one of them.
3. So the JSON POST needs a preflight. That is why almost every modern API call (JSON bodies, bearer tokens) is preflighted.

## Preflighted requests

For anything a form could not send, the browser asks first. It sends an `OPTIONS` request describing the real request, without its body and **without cookies**, and only sends the real one if the answer allows it:

```sim flow
title=a preflighted PUT with a JSON body and a bearer token
parties=Script|Browser|API
steps=Script>Browser: fetch PUT /items/7, JSON :: The script calls fetch with method PUT, Content-Type: application/json and an Authorization header.|Browser: not a simple request :: PUT is not a simple method, and both headers are outside the safelist, so it must ask first.|Browser>API: OPTIONS /items/7 :: The preflight: Origin, Access-Control-Request-Method: PUT, Access-Control-Request-Headers: authorization,content-type. No body, no cookies, no token.|API>>Browser: 204 + Allow headers :: Allow-Origin: https://app.example.com, Allow-Methods: GET, PUT, DELETE, Allow-Headers: Authorization, Content-Type, Max-Age: 600.|Browser: checks the answer :: Origin matches, PUT is listed, both headers are listed: permission granted, and remembered for 600 s.|Browser>API: PUT /items/7 + body :: Now the real request goes, with its body and Authorization header.|API>>Browser: 200 + Allow-Origin :: The real response must carry Access-Control-Allow-Origin as well.|Browser>>Script: response :: Both checks passed, so the script can read the result.
```

On the wire, the preflight and its answer look like this:

```http the preflight
OPTIONS /items/7 HTTP/1.1
Host: api.example.com
Origin: https://app.example.com
Access-Control-Request-Method: PUT
Access-Control-Request-Headers: authorization,content-type

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Authorization, Content-Type
Access-Control-Max-Age: 600
Vary: Origin
```

Rules of the preflight:

- Its answer must be a success (`2xx`). A `401`, `404` or redirect fails it.
- It never carries cookies or an `Authorization` header, so your authentication middleware must let `OPTIONS` through.
- If it fails, the real request is **never sent**. Nothing happens on the server.
- `Access-Control-Max-Age` lets the browser cache the answer per URL. Without it the browser keeps it for 5 s; browsers also cap it (Chrome at 2 hours, Firefox at 24).

> tip Preflights cost a round trip: an API called from a browser with JSON and a token pays an extra `OPTIONS` before uncached calls. A sensible `Max-Age` (10 minutes to 2 hours) removes most of them; serving the API from the same origin removes all of them.

### Your preflight requests fail with status 401, but the API works from Postman with the same token. What is the most likely cause?
level: medium
options: The authentication middleware runs before CORS and rejects the OPTIONS request, which never carries the token | The token has expired | The browser does not support PUT | Access-Control-Max-Age is too low
answer: a
1. The browser never sends `Authorization` or cookies with a preflight: it is asking for permission to send them.
2. An auth middleware that rejects every request without a token rejects the preflight with `401`, and a preflight must succeed with a `2xx`.
3. Answer `OPTIONS` before authentication (put the CORS middleware first), and keep checking the token on the real request.

### Your page sends 100 identical `PUT` requests to the same URL in one minute. The preflight answer has `Access-Control-Max-Age: 600`. How many preflights are sent?
level: medium
options: 1 | 2 | 50 | 100
answer: a
check: 1
1. The first `PUT` needs a preflight; its answer is cached for 600 s for this origin, URL, method and headers.
2. The other 99 requests fall within those 600 s, so the browser reuses the cached permission and sends no more `OPTIONS`.
3. Without `Max-Age` the cache lasts only 5 s, and you would see about one preflight every 5 s instead.

## Every CORS header

Response headers, set by the server:

| Header | In | Example | Meaning |
| --- | --- | --- | --- |
| `Access-Control-Allow-Origin` | Every response | `https://app.example.com` or `*` | Which origin may read this. One value only: no lists |
| `Access-Control-Allow-Methods` | Preflight answer | `GET, POST, PUT, DELETE` | Methods allowed for the real request |
| `Access-Control-Allow-Headers` | Preflight answer | `Authorization, Content-Type` | Request headers allowed for the real request |
| `Access-Control-Allow-Credentials` | Both | `true` | The script may read it even though credentials were sent |
| `Access-Control-Max-Age` | Preflight answer | `600` | Seconds to cache the preflight answer |
| `Access-Control-Expose-Headers` | Real response | `X-Total-Count, ETag` | Extra response headers JavaScript may read |
| `Vary` | Every response | `Origin` | Caches must key on `Origin` when the answer depends on it |

Request headers, set by the browser (your code cannot fake them in a browser):

| Header | Meaning |
| --- | --- |
| `Origin` | The calling page's origin. On a sandboxed iframe or a `file:` page it is the literal word null |
| `Access-Control-Request-Method` | Preflight only: the real request's method |
| `Access-Control-Request-Headers` | Preflight only: the real request's non-safelisted headers, lower case |

By default a script can read only a few **safelisted response headers**: `Cache-Control`, `Content-Language`, `Content-Length`, `Content-Type`, `Expires`, `Last-Modified` and `Pragma`. Anything else, such as a pagination header, must be listed in `Access-Control-Expose-Headers`.

### Your API returns `X-Total-Count: 240` for pagination. In the browser, `res.headers.get("X-Total-Count")` returns nothing, though the Network tab shows the header. What is missing?
level: medium
options: `Access-Control-Allow-Headers: X-Total-Count` | `Vary: X-Total-Count` | `Access-Control-Expose-Headers: X-Total-Count` | `Access-Control-Allow-Credentials: true`
answer: c
1. The response reached the browser, which is why the Network tab shows it. The question is what the script may see.
2. Cross-origin scripts can read only the safelisted response headers unless the server lists others in `Access-Control-Expose-Headers`.
3. `Allow-Headers` is about **request** headers in a preflight, the opposite direction, which makes it an easy one to confuse.

## Credentials, and why the star is not allowed

By default, cross-origin `fetch` does **not** send cookies, and does not let the script read a response to a request that had them. To include them, the page must ask, and the server must agree in two ways:

```js browser: ask for cookies to go along
const res = await fetch("https://api.example.com/me", { credentials: "include" });
```

```http the server must answer with an exact origin and the credentials flag
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Credentials: true
Vary: Origin
```

With credentials, four wildcards stop working:

- `Access-Control-Allow-Origin: *` is **refused**. It must name the exact origin.
- `*` in `Allow-Methods`, `Allow-Headers` and `Expose-Headers` is read as a literal header or method called `*`, not "all".

Why so strict? `*` means "this is public, anyone may read it". A response produced with the user's cookies is not public: it is that user's data. If `*` worked with credentials, any site the user visited could read their account through their own browser. Forcing the server to name each trusted origin makes it a deliberate choice.

Two more details:

- The `Authorization` header is never covered by `Allow-Headers: *`, even without credentials; it must be named.
- Cookies themselves must also be allowed to travel: a cross-**site** request only carries cookies marked `SameSite=None; Secure`. A request from `app.example.com` to `api.example.com` is cross-origin but **same-site**, so `Lax` cookies go along. See [cookies](#f08).

Try every combination in one place: the first four controls set the request, the last four the API's response headers. Watch the preflight and the final decision.

```sim s02-check
method=PUT
type=json
auth=no
creds=omit
acao=exact
acam=GET,POST,PUT
acah=unset
```

Things to try: add `Content-Type` to Allow-Headers to make it pass; switch credentials to include and watch it fail until Allow-Credentials is `true`; set Allow-Origin to `*` with credentials; turn on the Authorization header with Allow-Headers set to `*`; and pick a simple GET with Allow-Origin unset, and notice the request was still sent.

### A page calls `fetch(url, { credentials: "include" })`. The API answers `Access-Control-Allow-Origin: *`. What happens?
level: medium
options: It works: * allows every origin | The browser sends the request without cookies instead | The server rejects the request | The browser blocks it: with credentials, Allow-Origin must be the exact origin, plus Allow-Credentials: true
answer: d
sim: s02-check method=GET type=none creds=include acao=*
1. `*` declares the response public. A response to a request carrying the user's cookies is personal, so the browser refuses to treat it as public.
2. The server must echo the page's exact origin in `Access-Control-Allow-Origin` and send `Access-Control-Allow-Credentials: true`.
3. The browser does not quietly drop the cookies; the request goes, and the script gets a CORS error.

### No credentials are sent. The preflight asks for `authorization`, and the API answers `Access-Control-Allow-Headers: *`. Does the request go through?
level: hard
options: Yes: * allows every header | No: the * wildcard never covers Authorization, which must be listed by name | Yes, but only for GET | No: * is never allowed in Allow-Headers
answer: b
sim: s02-check method=GET type=none auth=yes acao=* acah=*
1. Without credentials, `*` in `Allow-Headers` does mean "any header", with one exception the standard spells out: `Authorization`.
2. Because the token is so sensitive, the server must name it: `Access-Control-Allow-Headers: Authorization, Content-Type`.
3. So this preflight fails, and the real request is never sent.

## Reading CORS errors

The browser hides the details from your script (it only gets `TypeError: Failed to fetch`), but prints the reason in the console. The common ones, and what they mean:

| Console message (Chrome's wording, shortened) | Cause | Fix |
| --- | --- | --- |
| No 'Access-Control-Allow-Origin' header is present | The response has no CORS headers at all, often because it was an error page | Add the header, including on errors (nginx: `always`) |
| The 'Access-Control-Allow-Origin' header has a value ... that is not equal to the supplied origin | It names a different origin | Echo the caller's origin when it is on your allowlist |
| Must not be the wildcard '*' when the request's credentials mode is 'include' | `*` with credentials | Echo the exact origin, add `Allow-Credentials: true` |
| Response to preflight request doesn't pass access control check: It does not have HTTP ok status | The `OPTIONS` got `401`, `404`, `405` or `500` | Answer `OPTIONS` with `204` before auth and routing |
| Request header field authorization is not allowed by Access-Control-Allow-Headers | Header missing from the preflight answer | Add it to `Allow-Headers` |
| Method PUT is not allowed by Access-Control-Allow-Methods | Method missing from the preflight answer | Add it to `Allow-Methods` |
| Redirect is not allowed for a preflight request | The `OPTIONS` was redirected (`http` to `https`, a missing slash) | Call the final URL directly |

How to debug one, in order:

1. Open the **Network** tab, not just the console. Find the `OPTIONS` request (if there is one) and the real request.
2. Look at the **status**. A CORS error on a `500` is really a server error whose error page had no CORS headers.
3. Compare the request's `Origin` and `Access-Control-Request-*` headers with the response's `Access-Control-Allow-*` headers, one by one.

> trap no-cors does not fix CORS: `fetch(url, { mode: "no-cors" })` makes the error go away by giving you an **opaque** response: status 0, no headers, an empty body. It is only useful for fire-and-forget requests or caching in a service worker. It never lets you read the data.

### Your console shows a CORS error on `POST /orders`. The Network tab shows the response status is 500. What should you look at first?
level: medium
options: Add more origins to the allowlist | Switch the fetch to mode: "no-cors" | The server error: the 500 error page has no CORS headers, so the browser reports CORS instead of the real problem | Increase Access-Control-Max-Age
answer: c
1. Many frameworks and proxies only add CORS headers to successful responses. When the handler crashes, the error page goes out without them.
2. The browser then cannot let the script read it, so the console blames CORS, while the real failure is the `500`.
3. Fix the server error, and make CORS headers go out on error responses too, so future errors are readable.

## CORS is not a server-side security control

CORS protects **users' browsers** from other sites reading data with the user's credentials. It does nothing to protect your server:

- Anyone can call your API with `curl` or a script; CORS headers are just ignored.
- A blocked **simple** request still reached your server and ran. Only the reading was blocked.
- It is not authentication or authorisation. Your API must still check who is calling and what they may do.

And badly configured, CORS **creates** holes:

- **Reflecting any origin with credentials.** Copying the request's `Origin` into `Access-Control-Allow-Origin` and adding `Allow-Credentials: true` lets **every** site read your users' data through their browsers. Always compare against an allowlist.
- **Loose matching.** `origin.endsWith("example.com")` also accepts `https://evilexample.com`; a regex like `/example.com/` accepts `https://example.com.attacker.io`. Compare exact strings.
- **Allowing the null origin.** Sandboxed iframes and local files send the literal origin null, and any attacker can produce one. Never put it on an allowlist.
- **`*` on internal APIs.** An intranet service with `Access-Control-Allow-Origin: *` can be read by any website open in an employee's browser, because the browser is inside your network.

### An API checks `if (origin.endsWith("example.com"))` and, if true, reflects the origin with `Access-Control-Allow-Credentials: true`. Which origin can steal users' data?
level: hard
options: `https://app.example.com` | `https://evilexample.com` | `https://example.com.evil.io` | `http://localhost:3000`
answer: b
1. `https://app.example.com` and `https://example.com` are the ones the check was meant to allow.
2. `https://evilexample.com` also ends with `example.com`: anyone can register that domain, host a page, and read your users' data with their cookies.
3. `example.com.evil.io` ends with `evil.io`, so this particular check rejects it (a careless regex would not). Use an exact list of allowed origins.

### Which statement about CORS is true?
level: easy
options: It decides whether a browser lets a page's script read a cross-origin response | It stops attackers from calling your API with curl | It encrypts cross-origin requests | It replaces authentication for APIs
answer: a
1. CORS is enforced only by browsers, so `curl` and servers ignore it.
2. It does not encrypt anything (that is TLS) and does not identify callers (that is authentication).
3. It answers exactly one question for the browser: may this origin's script read this response?

## Configuring CORS

**Express**, with the widely used `cors` package. Put it before authentication and routes, so preflights are answered first:

```js server.js
const express = require("express");
const cors = require("cors");
const app = express();

const allowed = new Set(["https://app.example.com", "https://admin.example.com"]);

app.use(cors({
  origin: (origin, done) => done(null, !origin || allowed.has(origin)),   // no Origin: not a browser CORS call
  credentials: true,                                                      // Access-Control-Allow-Credentials: true
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["X-Total-Count"],
  maxAge: 600,
}));
// app.use(requireAuth) and the routes come after this

app.listen(3000);
```

The package echoes the caller's origin only when it is allowed, adds `Vary: Origin`, and answers `OPTIONS` with `204` by itself. Written by hand, the same idea is short:

```js the same, without a package
app.use((req, res, next) => {
  const origin = req.get("Origin");
  if (origin && allowed.has(origin)) {
    res.set({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true" });
  }
  res.vary("Origin");
  if (req.method === "OPTIONS") {
    res.set({
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "600",
    });
    return res.sendStatus(204);
  }
  next();
});
```

**nginx**, in front of the app. A `map` turns the allowlist into a variable that is empty for unknown origins (and nginx skips headers with empty values). `always` adds the headers to error responses too:

```nginx cors in nginx
map $http_origin $cors_origin {
    default                      "";
    "https://app.example.com"    $http_origin;
    "https://admin.example.com"  $http_origin;
}

server {
    listen 443 ssl;
    server_name api.example.com;

    location / {
        if ($request_method = OPTIONS) {
            add_header Access-Control-Allow-Origin      $cors_origin always;
            add_header Access-Control-Allow-Credentials "true" always;
            add_header Access-Control-Allow-Methods     "GET, POST, PUT, DELETE" always;
            add_header Access-Control-Allow-Headers     "Content-Type, Authorization" always;
            add_header Access-Control-Max-Age           600 always;
            add_header Vary                             Origin always;
            return 204;
        }
        add_header Access-Control-Allow-Origin      $cors_origin always;
        add_header Access-Control-Allow-Credentials "true" always;
        add_header Access-Control-Expose-Headers    "X-Total-Count" always;
        add_header Vary                             Origin always;
        proxy_pass http://127.0.0.1:3000;
    }
}
```

> tip Often you need no CORS at all: serve the front end and the API from the same origin, with a reverse proxy sending `/api/` to the API service. No preflights, no CORS headers, no credential rules. In development, the dev server's proxy (Vite's `server.proxy`) does the same.

> trap Set CORS in one place: if both nginx and the app add `Access-Control-Allow-Origin`, the response carries the header twice, and browsers reject a doubled value as invalid.

### A CDN caches `GET /products` from your API, which echoes allowed origins in `Access-Control-Allow-Origin`. Users of `admin.example.com` suddenly get CORS errors saying the header is `https://app.example.com`. What is missing?
level: hard
options: `Access-Control-Max-Age` | `Access-Control-Allow-Credentials: true` | `Vary: Origin`, so the CDN stores a separate copy for each origin | A longer cache lifetime
answer: c
1. The first request came from `app.example.com`, so the stored response says `Access-Control-Allow-Origin: https://app.example.com`.
2. The CDN keys its cache on the URL only, and serves that same copy to a request from `admin.example.com`, whose origin does not match.
3. `Vary: Origin` tells every cache that the response depends on the `Origin` header, so each origin gets its own copy. Without it, any cache can mix them up.

### Your front end at `app.example.com` and API at `api.example.com` suffer from slow preflights and confusing CORS bugs. Which change removes CORS from the picture entirely?
level: easy
options: Set Access-Control-Allow-Origin: * | Use mode: "no-cors" in every fetch | Move the API to `api.example.org` | Serve the API under the same origin, such as `app.example.com/api`, through a reverse proxy
answer: d
1. CORS only applies to cross-origin requests. If the page and the API share an origin, the same-origin policy already allows everything.
2. A reverse proxy (nginx, the CDN, or the hosting platform) routes `/api/` to the API service while the browser sees one origin.
3. `*` breaks credentials, `no-cors` hides the responses, and a different domain makes it cross-site as well.

## Interview questions

### What is CORS, and why does it exist? *
level: easy
**CORS** (Cross-Origin Resource Sharing) is a set of HTTP headers that lets a server tell browsers which other origins may read its responses.

Why it exists: the **same-origin policy** stops a page's script from reading responses from other origins. That protects users (a random site cannot read their bank data through their logged-in browser), but it also blocks legitimate cases, like a front end on `app.example.com` calling an API on `api.example.com`. CORS is the controlled exception.

How it works:

1. The browser adds `Origin: https://app.example.com` to cross-origin requests.
2. For non-simple requests it first sends an `OPTIONS` **preflight** asking whether the method and headers are allowed.
3. The server answers with `Access-Control-Allow-Origin` (and for preflights, `Allow-Methods` and `Allow-Headers`).
4. The browser enforces the answer: the script reads the response, or gets a network error.

Key points to add: it is enforced only by browsers; it only **relaxes** the same-origin policy; and it is the modern replacement for JSONP and ad hoc proxies.

### What is the difference between a simple request and a preflighted request? *
level: medium
A **simple request** is one an HTML form could already send before CORS existed:

- method `GET`, `HEAD` or `POST`;
- only safelisted headers (`Accept`, `Accept-Language`, `Content-Language`, `Content-Type`, `Range`);
- `Content-Type` only `application/x-www-form-urlencoded`, `multipart/form-data` or `text/plain`.

It is sent at once with an `Origin` header; the browser checks `Access-Control-Allow-Origin` on the response.

Anything else (`PUT`, `PATCH`, `DELETE`, JSON bodies, `Authorization`, custom headers) is **preflighted**: the browser first sends `OPTIONS` with `Access-Control-Request-Method` and `Access-Control-Request-Headers`, no body and no credentials. Only if the answer (a `2xx` with matching `Allow-Origin`, `Allow-Methods`, `Allow-Headers`) permits it does the real request go out.

Consequences worth saying:

- A failed preflight means the real request **never reaches** the server; a failed simple request **did** reach it and ran.
- Preflights add a round trip; `Access-Control-Max-Age` caches them (browsers cap it, Chrome at 2 hours).
- Auth middleware must let `OPTIONS` through, since preflights carry no token.

### Why can't you use Access-Control-Allow-Origin: * with credentials? *
level: medium
`*` means "this response is public: anyone may read it". A request with **credentials** (cookies, HTTP auth, client certificates) produces a response specific to that user. If `*` were allowed, any website the user visited could call your API with their cookies and read their private data.

So with `credentials: "include"` the browser requires:

```http
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Credentials: true
Vary: Origin
```

- The origin must be named exactly; the server picks it from an **allowlist** and echoes it back.
- `*` in `Allow-Methods`, `Allow-Headers` and `Expose-Headers` also stops being a wildcard.
- `Vary: Origin` is needed because the response now differs by caller.

The follow-up trap: "then I'll just echo whatever `Origin` comes in". That is the same as `*` with credentials, and a real vulnerability. Echo only origins on the list.

### Is CORS a security mechanism for your API? *
level: medium
It is a security mechanism for **users' browsers**, not for your **server**.

What it protects: a user's private data from being **read** by other sites' scripts running in the same browser.

What it does not do:

- Stop anyone calling your API directly: `curl`, scripts, mobile apps and other servers ignore it.
- Stop requests from **running**: simple cross-origin requests reach the server and execute even when the browser hides the response, so CORS does not prevent CSRF.
- Authenticate or authorise: you still need tokens or sessions, and per-request permission checks.

It can also **weaken** security when misconfigured: reflecting any origin with credentials, matching origins with `endsWith` or loose regexes, allowing the null origin, or putting `*` on internal services reachable from employees' browsers.

So: your API's protection is authentication, authorisation, rate limiting and CSRF defences. CORS should be as narrow as possible, and is never the thing standing between an attacker and your data on the server side.

### How do you debug a CORS error?
level: medium
1. **Read the console message**: it names the failing check (missing header, wrong origin, `*` with credentials, method or header not allowed, preflight not ok).
2. **Open the Network tab**: look for an `OPTIONS` preflight and the real request separately.
3. **Check the status codes**: a CORS error on a `401`, `404` or `500` is often a different problem. The preflight was rejected by auth or routing, or an error page went out without CORS headers.
4. **Compare headers side by side**: request `Origin` against `Access-Control-Allow-Origin`; `Access-Control-Request-Method` against `Allow-Methods`; `Access-Control-Request-Headers` against `Allow-Headers`; credentials mode against `Allow-Credentials`.
5. **Look for doubled headers** (proxy and app both adding them), redirects on the preflight, and cached responses missing `Vary: Origin`.
6. **Reproduce with curl** by sending the preflight yourself:

```bash
curl -i -X OPTIONS https://api.example.com/items/7 \
  -H "Origin: https://app.example.com" \
  -H "Access-Control-Request-Method: PUT" \
  -H "Access-Control-Request-Headers: authorization,content-type"
```

And never "fix" it with `mode: "no-cors"` (an unreadable response) or a browser extension that disables the check: those hide the problem on your machine only.

### How would you configure CORS for an API used by several front ends, with cookies?
level: hard
- Keep an **allowlist** of exact origins, ideally from configuration per environment: `https://app.example.com`, `https://admin.example.com`, and `http://localhost:5173` only in development.
- For each request, if `Origin` is on the list, echo it in `Access-Control-Allow-Origin` and add `Access-Control-Allow-Credentials: true`. Otherwise send no CORS headers.
- Always send `Vary: Origin`, so caches do not serve one origin's answer to another.
- Answer `OPTIONS` with `204`, listing only the methods and headers you use, and a `Max-Age` of 10 minutes to 2 hours. Put this **before** authentication.
- List any custom response headers clients need in `Access-Control-Expose-Headers`.
- Make sure CORS headers are added to **error** responses too.
- Configure it in **one** layer (the app or the proxy), never both.
- The cookies must be allowed to travel as well: same-site front ends (subdomains of one domain) can use `SameSite=Lax`; truly cross-site ones need `SameSite=None; Secure`, and then the API needs CSRF protection.

Better still, ask whether the front ends can reach the API on their own origin through a reverse proxy, which removes CORS and cross-site cookies from the design.

### What does Vary: Origin do, and when is it needed?
level: medium
`Vary` tells caches (browsers, CDNs, proxies) which **request** headers change the response, so they become part of the cache key.

It is needed whenever `Access-Control-Allow-Origin` is not the same for everyone, that is, when the server echoes the caller's origin from an allowlist:

- Without it, a cache stores the response made for `app.example.com` and serves it to `admin.example.com`. The header names the wrong origin, so the browser blocks it: intermittent CORS errors that depend on who asked first.
- Worse, a response for an allowed origin could be served where the origin was not allowed, or a response without CORS headers could be served to an allowed origin.

With `Vary: Origin`, each origin gets its own cached copy. Send it on every response from a route that may vary by origin, including responses to disallowed origins. If the API answers `*` to everyone (a public API without credentials), the response does not vary, and `Vary: Origin` is not needed.

### What were JSONP and proxies, and why is CORS better?
level: easy
Before CORS, developers worked around the same-origin policy in two ways:

- **JSONP**: the page adds `<script src="https://api.example.com/data?callback=show">`, and the server answers with JavaScript: `show({...})`. Scripts may be loaded from any origin, so the data arrives. But only `GET` works, errors are invisible, and above all the page **runs whatever code the other server sends** with its full privileges. A compromised or malicious API owns your page. Any site could also include the URL, so JSONP endpoints with cookies leaked data to everyone.
- **Server-side proxies**: your own server calls the other API and passes the result back, same-origin. This is safe and still useful, but adds a hop, load and code.

**CORS** is better because the browser fetches **data, not code**; every method and header works; errors are explicit; and the server decides precisely which origins may read, with or without credentials. JSONP should not be used today, while a same-origin reverse proxy remains a good way to avoid CORS entirely.
