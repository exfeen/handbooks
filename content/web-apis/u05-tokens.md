title: Tokens: How Token Authentication Works

A token is a pass the client shows on every request, usually in the `Authorization` header. Some tokens are random strings the server looks up; others carry signed facts the server can check by itself. Knowing which is which, and what each costs, is the heart of API authentication.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Token | A string that proves a login already happened, shown on every request |
| Bearer token | Whoever holds (bears) it may use it, with no other proof: `Authorization: Bearer <token>` |
| Opaque token | A random string with no meaning; the server looks it up to learn who it belongs to |
| Self-contained token | Carries signed facts (claims) such as the user and expiry; checked with a key, no lookup. A JWT is one |
| Claim | One fact inside a token: `sub` (who), `exp` (until when), `scope` (what it allows) |
| Introspection | Asking the auth server "is this token active, and whose is it?" (`POST /introspect`, RFC 7662) |
| Stateful | The server keeps a record per token, so it can revoke at once; needs a lookup per request |
| Stateless | The server keeps nothing per token; no lookup, but cannot easily revoke before expiry |
| Revocation | Making a token stop working before its natural expiry |
| Access token | The short-lived token sent to APIs (minutes to an hour) |
| Refresh token | A longer-lived token used only to get new access tokens (see [refresh tokens](#u07)) |
| `401 Unauthorized` | No valid credentials: the token is missing, wrong or expired |
| `403 Forbidden` | Valid credentials, but not allowed to do this |
| `WWW-Authenticate` | The header a 401 uses to say how to authenticate and what went wrong |

> remember Words first: an **API** is a set of URLs a program calls to get data or do things. A **header** is a named line sent before the body of an HTTP request or response. **Signed** means a cryptographic signature was made with a secret key, so anyone with the matching key can check the data was not changed (see [crypto basics](#s08)). **Stateless** in this chapter means the server keeps no memory per token. **Scope** is a list of permissions a token was granted, such as `orders:read`.

## What a token is, and how it travels

In [session authentication](#u04) the browser sends a cookie by itself. A **token** is the same idea used more broadly: after you prove who you are once, the server hands you a string, and you attach it to every request. The difference is in how it travels and what it can contain.

Most tokens are **bearer tokens**, defined for OAuth in RFC 6750: *whoever holds the token can use it*, like cash or a cinema ticket. The server does not ask who is showing it.

```http a request with a bearer token
GET /v1/orders?limit=10 HTTP/1.1
Host: api.shop.example
Authorization: Bearer 3q2-7wEj4nXk8Lr0Tz5cVb1MhGa9YpQs
Accept: application/json
```

```http no token, or a bad one
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer realm="shop", error="invalid_token", error_description="The access token expired"
Content-Type: application/json

{"error":"invalid_token"}
```

```http a good token that lacks the permission
HTTP/1.1 403 Forbidden
WWW-Authenticate: Bearer realm="shop", error="insufficient_scope", scope="orders:write"
```

In code, the client adds the header itself. Nothing is automatic, unlike a cookie:

```js calling an API with a token from the browser or Node
const res = await fetch("https://api.shop.example/v1/orders", {
  headers: { Authorization: `Bearer ${accessToken}` },
});
if (res.status === 401) {
  // expired or revoked: get a new token (refresh) or send the user to log in
}
```

```bash the same with curl
curl -H "Authorization: Bearer 3q2-7wEj4nXk8Lr0Tz5cVb1MhGa9YpQs" https://api.shop.example/v1/orders
```

Because a bearer token is all an attacker needs, the rules are strict: send it only over HTTPS, never put it in a URL (`?access_token=...` ends up in logs and the `Referer` header), never log it, and keep it short-lived.

> trap 401 versus 403: `401 Unauthorized` really means "unauthenticated": no valid token, so log in or refresh. `403 Forbidden` means "I know who you are, and the answer is no". Returning 401 for a permission problem makes clients refresh and retry forever.

### An API receives a valid token for user 7, who asks to delete user 9's order. What should it return?
level: easy
options: `403 Forbidden` (or `404` to hide that the order exists) | `401 Unauthorized` | `400 Bad Request` | `200 OK` because the token is valid
answer: a
1. The token is valid, so the caller is authenticated: 401 would be wrong, and would make the client refresh its token for nothing.
2. The caller is not allowed to touch another user's order: that is an authorization failure, 403.
3. Many APIs return 404 instead, so that an attacker cannot even learn that order exists.
trap: A valid token says who you are, never what you may do. Every request still needs an ownership or permission check.

### Why is a bearer token in a URL like `/orders?access_token=abc` dangerous?
level: easy
options: URLs cannot hold long strings | URLs are copied into server logs, browser history, analytics and the Referer header, so the token leaks to people who can then use it | Query strings are not encrypted by HTTPS | Search engines will index the token
answer: b
1. HTTPS does encrypt the full URL on the wire, so that is not the problem.
2. The problem is everything that happens to URLs at the ends: access logs, proxy logs, browser history, bookmarks, and the `Referer` header sent when the user follows a link to another site.
3. A bearer token works for whoever has it, so every one of those copies is a working login.
why: Use the Authorization header. RFC 6750 allows a token in the query string only as a last resort, and OAuth's current best practice forbids it.

## Where tokens come from

A token is always the result of proving something first:

| Where it comes from | How | Typical token |
| --- | --- | --- |
| Your own login endpoint | `POST /auth/login` with email and password, returns a token | Opaque token or JWT, plus a refresh token |
| An OAuth or OpenID Connect server | The authorization code flow with PKCE, then `POST /token` (see [OAuth](#u09)) | Access token (often a JWT), refresh token, ID token |
| A developer settings page | The user clicks "create token" | A long-lived personal access token or API key (see [basics](#u01)) |
| Machine to machine | A service sends its own client ID and secret (client credentials) | A short-lived access token |

A token response from an OAuth-style token endpoint always looks like this:

```http a token response
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: no-store

{
  "access_token": "eyJhbGciOiJFUzI1NiIsImtpZCI6IjIwMjYtMTIifQ.eyJzdWIiOiI0MiJ9.MEUCIQ...",
  "token_type": "Bearer",
  "expires_in": 900,
  "refresh_token": "rt_9QfW2kZx4pLm7TbV0sEa3NhR",
  "scope": "orders:read profile"
}
```

The client keeps the access token, sends it until about `expires_in` seconds have passed, then uses the refresh token to get a new one. Where the client should keep them is its own chapter: [token storage](#u08).

```sim flow
title=log in, get a token, call the API
parties=Client|Auth server|API
steps=Client>Auth server: POST /login (email, password) :: Or an OAuth code exchange. The password goes to the auth server only, never to every API.|Auth server: check password, make tokens :: An access token for 15 minutes and a refresh token for longer.|Auth server>>Client: access_token, expires_in 900 :: Plus a refresh token. The client keeps them somewhere safe.|Client>API: GET /orders + Bearer token :: The client adds the Authorization header itself.|API: is this token good? :: Either look it up (opaque) or check its signature and expiry (JWT).|API>>Client: 200 the orders :: Each request is checked on its own: no cookie, no server-side session needed.
```

### Which part of an OAuth token response tells the client how long the access token lasts?
level: easy
options: `token_type` | `scope` | `refresh_token` | `expires_in`, in seconds
answer: d
1. `token_type` says how to send it, almost always `Bearer`.
2. `scope` lists what the token is allowed to do.
3. `expires_in` is the lifetime in seconds: 900 means 15 minutes.
4. The client should refresh a little before that time, and also handle a 401 in case the token was revoked early.

## Opaque tokens: a random key to a server-side record

An **opaque token** is just a long random string, exactly like a session ID. It means nothing to the client or the API; to find out whose it is, someone must **look it up**.

```js issuing and checking an opaque token
import crypto from "node:crypto";

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");

async function issueToken(userId, scope) {
  const token = "tok_" + crypto.randomBytes(32).toString("base64url");
  await db.query(
    "INSERT INTO access_tokens (hash, user_id, scope, expires_at) VALUES ($1, $2, $3, now() + interval '1 hour')",
    [sha256(token), userId, scope],
  );
  return token;                                   // shown once; only the hash is stored
}

async function requireToken(req, res, next) {
  const m = /^Bearer (.+)$/.exec(req.get("authorization") ?? "");
  if (!m) return res.status(401).set("WWW-Authenticate", 'Bearer realm="api"').end();
  const { rows } = await db.query(
    "SELECT user_id, scope FROM access_tokens WHERE hash = $1 AND expires_at > now() AND revoked_at IS NULL",
    [sha256(m[1])],
  );
  if (!rows.length) return res.status(401).set("WWW-Authenticate", 'Bearer error="invalid_token"').end();
  req.user = { id: rows[0].user_id, scope: rows[0].scope.split(" ") };
  next();
}
```

Things worth noticing:

- Only a **hash** of the token is stored, so a leaked database cannot be replayed. A fast hash (SHA-256) is fine here, unlike for passwords, because the token is long and random: there is nothing to guess.
- Revoking is one `UPDATE ... SET revoked_at = now()`. The very next request fails.
- Every request costs a lookup. In practice it goes to Redis or a cache first, with a short cache time.
- A **prefix** like `tok_` (GitHub uses `ghp_`, Stripe uses `sk_live_`) lets secret scanners spot a leaked token in code or logs.

## Self-contained tokens: signed facts

A **self-contained** token carries the facts the API needs (who the user is, what they may do, when the token expires) plus a **signature**. The API checks the signature with a key it already holds, and then trusts the facts without asking anyone. The common format is the **JWT** ([JWT inside out](#u06)):

```json the facts inside a JWT access token (its payload)
{
  "iss": "https://auth.shop.example",
  "sub": "42",
  "aud": "https://api.shop.example",
  "scope": "orders:read profile",
  "iat": 1797494400,
  "exp": 1797495300,
  "jti": "a9f1c3e0-6c7d-4d0a-9b52-1e0f3f8a2b11"
}
```

The trick is the signature. Change one character of the payload (`"sub": "43"`) and the signature no longer matches, so the API refuses it. Only someone with the signing key can make a valid token. With an **asymmetric** algorithm (RS256, ES256), the auth server signs with a private key and every API verifies with the public key, so APIs never hold anything that could mint tokens.

> trap Signed is not secret: the payload of a normal JWT is only base64url-encoded, not encrypted. Anyone holding the token can read it. Never put passwords, personal data you would not show the user, or internal secrets inside.

### A team stores only `sha256(token)` for its opaque API tokens. An attacker steals a copy of the tokens table. What can they do with it?
level: medium
options: Very little: the hashes cannot be sent as tokens, and 256-bit random tokens cannot be guessed from their hashes | Reverse SHA-256 to get the tokens | Use the hashes as tokens directly | Forge new tokens for any user
answer: a
1. The API hashes whatever token it receives and compares hashes, so sending a hash gives `sha256(hash)`, which matches nothing.
2. Reversing a hash means guessing inputs. For a password that works, because people choose guessable ones; for 32 random bytes there are 2^256 inputs to try.
3. Forging is impossible too: valid tokens exist only as rows the server inserted.
why: This is why a fast hash is fine for random tokens but never for passwords: the input, not the hash, decides how guessable it is.

### Which statement about the payload of a signed JWT is true?
level: easy
options: It is encrypted, so only the server can read it | Nobody can read it without the secret | Anyone with the token can read it, but changing it breaks the signature | It is compressed, not encoded
answer: c
1. A signed JWT (a JWS) has three base64url parts. Base64url is an encoding anyone can reverse; paste a token into any decoder and the payload appears.
2. The signature covers the header and payload, so any change makes the signature check fail.
3. If the content must be hidden, use an encrypted JWT (JWE), or an opaque token that keeps the data on the server.

## Introspection: asking the auth server

An API that receives an opaque token from an OAuth server has no table to look in: the auth server issued it. **Token introspection** (RFC 7662) is the standard way to ask:

```http the API asks the auth server about a token
POST /oauth/introspect HTTP/1.1
Host: auth.shop.example
Authorization: Basic YXBpLXNlcnZpY2U6czNjcjN0
Content-Type: application/x-www-form-urlencoded

token=3q2-7wEj4nXk8Lr0Tz5cVb1MhGa9YpQs&token_type_hint=access_token

HTTP/1.1 200 OK
Content-Type: application/json

{"active": true, "sub": "42", "client_id": "shop-web", "scope": "orders:read", "exp": 1797495300}
```

If the token is expired, revoked or unknown, the answer is simply `{"active": false}`, with no reason given, so attackers learn nothing. The API itself must authenticate to the introspection endpoint (here with Basic auth), so random clients cannot probe tokens.

```sim flow
title=an API checks an opaque token by introspection
parties=Client|API|Auth server
steps=Client>API: GET /orders + Bearer 3q2-7wEj :: The token is random: the API cannot read anything from it.|API: check the cache :: A short cache (say 30 s) avoids asking for every request.|API>Auth server: POST /introspect token=3q2-7wEj :: The API proves who it is with its own client credentials.|Auth server: look up the token :: Active, not expired, not revoked, belongs to user 42.|Auth server>>API: active: true, sub: 42, scope :: Or active: false, with no details.|API: cache it for 30 s, check scope :: Revocation now takes at most 30 s to be noticed.|API>>Client: 200 the orders :: The client never knew which kind of check happened.
```

A popular middle way is the **phantom token** pattern: clients outside get opaque tokens (nothing to read, instantly revocable), and the API gateway introspects each one once, caches the result and passes a short-lived JWT to the services behind it, which verify it locally.

### An API caches introspection results for 5 minutes. A token is revoked. For how long might the API still accept it?
level: medium
options: Not at all | Up to 5 minutes | Until the token's own expiry | Up to 30 seconds
answer: b
1. The API asks the auth server only when its cache has no answer for that token.
2. If it cached `active: true` just before the revocation, it keeps trusting that answer until the cache entry expires, up to 5 minutes.
3. The cache time is a dial: shorter means faster revocation and more load on the auth server.
why: Every cache in front of a revocation check turns "instant" into "within the cache time".

## Stateful or stateless: the real trade-off

Everything about the two kinds of token comes down to one question: **does checking a token need a lookup?** Try each kind of token against a slow store, a store that is down, and a user banned a minute ago:

```sim u05-check
kind=opaque
situation=normal
```

| | Opaque (stateful) | Self-contained JWT (stateless) |
| --- | --- | --- |
| Check per request | Lookup in a store or introspection call | Signature and expiry check, in memory |
| Speed | About 1 ms with Redis, more over a network | Microseconds |
| When the store is down | Every logged-in request fails | Still works |
| Revoke one token, log out, ban a user | Instant: delete the record | Hard: it stays valid until `exp`, unless you add a deny list |
| Other services checking it | Must all reach the store or the auth server | Anyone with the public key can verify it |
| Size on every request | 30 to 50 bytes | Often 500 to 1000+ bytes |
| Can a holder read its contents | No, it means nothing | Yes, the payload is only encoded |

The usual answer in real systems is to use **both**: short-lived self-contained access tokens (5 to 15 minutes, so a ban takes effect within minutes) and a stateful refresh token or session (so you can stop issuing new access tokens at once). That is the subject of [refresh tokens](#u07).

> trap "Stateless" rarely survives contact with reality: the moment you add a deny list, a "token version" on the user, or a check that the user still exists, you are doing a lookup again. That is often fine; just do not choose JWTs only to avoid a database you end up calling anyway.

### A user is banned at 10:00. The app uses JWT access tokens that last 1 hour, checked only by signature. Until when might the user keep using the API?
level: easy
options: Up to 11:00, if their token was issued just before the ban | 10:01 | 10:00 | Forever
answer: a
sim: u05-check kind=JWT situation=banned life=60
1. The API trusts any token with a valid signature and an `exp` in the future; nothing in that check reads the ban.
2. A token issued at 09:59:59 carries an `exp` of about 10:59:59.
3. So the banned user keeps access for almost an hour, unless the API also checks a deny list or the token's lifetime is much shorter.
why: The worst case for a stateless token is its full lifetime. That is why access tokens are kept short.

### Redis, which holds all opaque tokens, goes down for two minutes. What do users see?
level: medium
options: Nothing, tokens are checked by signature | Tokens become admin tokens | Only new logins fail | Every logged-in request fails (or is refused) until Redis is back, unless there is a fallback
answer: d
sim: u05-check kind=opaque situation=db-down
1. An opaque token means nothing on its own; the only way to know whose it is, is to look it up.
2. With the store down, the API cannot check any token. It must fail closed (refuse) rather than let unknown tokens in.
3. That is why the token store must be highly available: replicas, failover, and short timeouts so requests fail fast instead of hanging.
trap: Failing open (letting requests through when the check is down) turns an outage into a security hole.

### Which change keeps JWTs fast but lets a ban take effect within about a minute?
level: hard
options: Make access tokens last 1 day | Encrypt the JWT | Give access tokens a 1 to 5 minute lifetime and check the ban when they are refreshed | Remove the exp claim
answer: c
1. A JWT is checked without a lookup, so a ban cannot reach it until it expires; the lifetime is the delay.
2. With very short access tokens, the client must refresh often, and the refresh step does a lookup: it can see the ban and refuse.
3. So a ban takes effect within one access-token lifetime, while ordinary API calls stay lookup-free.
why: Short access token plus stateful refresh is how most large systems get both speed and revocation.

## Sessions vs tokens: the classic question

"Should I use sessions or JWTs?" is asked in almost every backend interview, and most online answers are wrong in the same way. First, the comparison is muddled: a session ID **is** an opaque token, and a JWT **can** travel in a cookie. The real questions are two separate ones:

1. **How does it travel?** A cookie (sent by the browser automatically) or an `Authorization` header (added by your code).
2. **Where do the facts live?** On the server (session, opaque token) or inside the token (JWT).

Pick the app you are building, then tap the rows:

```sim u05-compare
app=web-app
```

Myths to correct, politely, in an interview:

| Myth | Reality |
| --- | --- |
| "JWTs are more secure than sessions" | They are signed, not safer. A JWT in `localStorage` is easier to steal than an HttpOnly session cookie, and harder to revoke |
| "Sessions do not scale" | A Redis lookup takes about a millisecond and Redis handles a hundred thousand or more operations per second per node. Huge sites run on sessions |
| "Tokens are stateless, so no database" | Revocation, logout everywhere and bans all need state. Most real JWT systems keep a refresh-token store |
| "Mobile apps cannot use cookies" | Native HTTP clients can keep cookies; headers are simply more natural for them |
| "JWTs replace sessions" | For a first-party web app, a session cookie is usually simpler and safer. JWTs shine between services and across organisations |

A good rule of thumb: **use sessions for your own website; use tokens for APIs that other programs call; use self-contained tokens when many services or other organisations must check them without calling you.**

### A startup builds one server-rendered web app on one domain. An engineer wants JWTs in localStorage "because they are modern". What is the best reply?
level: medium
options: Agree: JWTs are always better | Use HttpOnly session cookies: simpler, safe from XSS theft, and revocable at once; nothing here needs stateless tokens | Use API keys | Use Basic auth over HTTPS
answer: b
sim: u05-compare app=web-app
1. One app on one domain is exactly the case cookies were designed for: the browser sends them, and `HttpOnly` keeps scripts away.
2. localStorage is readable by any script on the page, so one XSS bug leaks every user's token.
3. A JWT cannot be revoked before it expires without adding a lookup, which removes its only advantage here.
why: Choose by need: tokens earn their complexity when other programs or many services must check a login.

### Ten internal services all need to know who the user is on every request. Which design avoids every service calling the auth server each time?
level: medium
options: Each service queries the main users table | One shared session cookie read by all services | Short-lived signed JWTs that each service verifies with the auth server's public key | Long-lived opaque tokens
answer: c
sim: u05-compare app=microservices
1. Lookups from ten services multiply load on the store or auth server, and add a network hop to every call.
2. A signed JWT can be checked anywhere the public key is known (fetched once from a JWKS URL and cached).
3. Keep the lifetime short (minutes) so that bans and logouts still take effect quickly.

## Interview questions

### What is a bearer token, and what are its risks? *
level: easy
A **bearer token** is a credential that grants access to whoever presents it, with no further proof, sent as `Authorization: Bearer <token>` (RFC 6750).

Risks come from "whoever holds it":

- **Theft**: XSS reading it from JavaScript storage, logs that record headers, tokens put in URLs, a compromised device.
- **Replay**: a stolen token works from anywhere until it expires or is revoked.

Defences:

- HTTPS only; never in URLs; never logged (scrub `Authorization` from logs and error trackers).
- Short lifetimes for access tokens, with refresh tokens for continuity.
- An `aud` (audience) restriction so a token for one API is useless at another.
- For high-value cases, **sender-constrained tokens**: DPoP (RFC 9449) or mutual TLS bind the token to a key the client holds, so a stolen token alone is not enough.

### What is the difference between opaque and self-contained tokens? When would you use each? *
level: medium
| | Opaque | Self-contained (JWT) |
| --- | --- | --- |
| Content | Random string, no meaning | Signed claims: `sub`, `exp`, `scope`... |
| Check | Look up in a store, or introspect | Verify signature and claims locally |
| Revocation | Instant | Only at expiry, or via deny list |
| Cost per request | A lookup (ms) | CPU only (microseconds) |
| Privacy | Reveals nothing | Payload readable by any holder |

Use **opaque** when you need instant revocation and the checking side can reach the store cheaply: first-party apps, public API keys, tokens handed to third parties. Use **self-contained** when many services or other organisations must verify without calling you, and keep them short-lived. Many systems combine them: opaque outside, JWT inside (the phantom token pattern).

### Sessions or JWTs? Compare them and give your recommendation. *
level: medium
Start by untangling the two questions: **transport** (cookie or header) and **where state lives** (server or token).

- Sessions: random ID in an HttpOnly cookie, state in Redis. Instant revocation, small, XSS cannot steal it; needs a store lookup and CSRF protection (SameSite, tokens); awkward across domains and for non-browser clients.
- JWTs: signed claims, usually in a header. No lookup, verifiable by any service with the public key, works across domains and for mobile; cannot be revoked before `exp` without state, larger on every request, and stealable if JavaScript can read it.

```sim u05-compare
app=web-app
```

Recommendation: sessions for a first-party web app; short-lived JWTs plus a stateful refresh token for APIs called by mobile apps and many services; opaque tokens or API keys for public developer APIs. Correct the myth that JWTs are "more secure" or that sessions "do not scale".

### How does token introspection work, and what does it cost?
level: medium
The API sends the token to the authorization server's introspection endpoint (RFC 7662), authenticating itself:

```http
POST /oauth/introspect
Authorization: Basic <api client credentials>
Content-Type: application/x-www-form-urlencoded

token=<the token>
```

The reply is `{"active": true, "sub": "42", "scope": "...", "exp": ...}` or just `{"active": false}`.

Costs and how to manage them:

- A network round trip per request, and load on the auth server. Cache results for a short time (seconds to a minute); the cache time is the revocation delay.
- The auth server becomes critical: if it is down, APIs cannot authenticate anyone. Run it highly available and set short timeouts.
- Benefit: instant, central revocation, and tokens reveal nothing to clients.

### Why are access tokens short-lived?
level: easy
Because a bearer token is valid for whoever holds it, its **lifetime is the size of the damage** if it leaks, and for self-contained tokens it is also the **delay before a revocation takes effect**.

- Short access tokens (5 to 15 minutes, up to an hour) cap both.
- A refresh token (stored more carefully, sent only to the auth server, rotated on use) gets new access tokens without asking the user to log in again.
- At refresh time the server can check the user is still active, still has the same roles, and has not logged out, so changes take effect within one access-token lifetime.

The trade-off is more refresh traffic and the client logic to handle it.

### What is the difference between 401 and 403, and what should WWW-Authenticate contain?
level: easy
- **401 Unauthorized**: the request has no valid credentials (missing, malformed, expired, revoked token). The client should refresh or log in again. The response must include `WWW-Authenticate`, for example `Bearer realm="api", error="invalid_token", error_description="The access token expired"`.
- **403 Forbidden**: credentials are valid, but this caller may not do this. Retrying with the same token will not help. For OAuth scopes, `WWW-Authenticate: Bearer error="insufficient_scope", scope="orders:write"` tells the client what is missing.

Some APIs return **404** instead of 403 for another user's resource, to avoid confirming it exists.

### A JWT-based API must be able to ban a user immediately. How would you do it?
level: hard
Options, from simplest to strongest:

1. **Short access tokens** (1 to 5 minutes) and a refresh step that checks the user's status. A ban takes effect within one lifetime. Often good enough.
2. **Deny list by `jti`** (token ID): on ban or logout, put the token's `jti` in Redis with a TTL equal to its remaining life; every API checks it. Small list, but a lookup on every request.
3. **Token version per user**: store `token_version` on the user and in each token; bump it to invalidate all of that user's tokens at once. Needs a (cacheable) lookup of the user.
4. **Introspection or opaque tokens**: give up statelessness where revocation matters most.

Mention the trade-off out loud: every immediate-revocation scheme reintroduces a lookup, so put it behind a fast cache, and say which delay the business can accept.

### Where should a token not be stored, sent or logged?
level: medium
- **Not in URLs** (query strings or paths): they leak through logs, history, analytics and the `Referer` header.
- **Not in logs or error reports**: scrub the `Authorization` header and token fields in request bodies.
- **Not in localStorage for high-value apps**: any XSS can read it; prefer HttpOnly cookies or a backend-for-frontend (see [token storage](#u08)).
- **Not in source code or mobile app bundles**: long-lived secrets in shipped code are public.
- **Not sent to the wrong API**: set and check `aud`, and only attach a token to requests for the origin it was issued for.
- **Not stored in plain text on the server**: keep a hash of opaque tokens, like passwords but with a fast hash because the token is random.
