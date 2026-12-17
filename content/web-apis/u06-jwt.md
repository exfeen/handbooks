title: JWT Inside Out

A JSON Web Token is three pieces of text joined by dots: a header, a payload of claims, and a signature over both. Anyone can read the first two; only the holder of the key can make the third, and that one fact is what every JWT check rests on.

## Cheat sheet

| Term | What it means |
| --- | --- |
| JWT | JSON Web Token (RFC 7519): `header.payload.signature`, each part base64url-encoded |
| JWS | A signed JWT (RFC 7515): readable by anyone, tamper-evident. What people usually mean by "JWT" |
| JWE | An encrypted JWT (RFC 7516): five parts, contents hidden |
| base64url | Base64 with `-` and `_` instead of `+` and `/`, and no `=` padding. An encoding, not encryption |
| Header | `{"alg":"ES256","typ":"JWT","kid":"2026-12"}`: how it was signed and with which key |
| Payload | The claims: `{"sub":"42","exp":1797495300,...}` |
| Signature | Made over `base64url(header) + "." + base64url(payload)` with the key |
| `iss` | Issuer: who made the token, such as `https://auth.shop.example` |
| `sub` | Subject: who the token is about, usually the user ID |
| `aud` | Audience: which API the token is for |
| `exp` / `nbf` / `iat` | Expires at / not valid before / issued at, in seconds since 1970 (Unix time) |
| `jti` | JWT ID: a unique ID for this token, used for deny lists and replay checks |
| HS256 | HMAC with SHA-256: one shared secret both signs and verifies |
| RS256 / ES256 | RSA or elliptic-curve signatures: a private key signs, a public key verifies |
| JWKS | JSON Web Key Set: a URL publishing the public keys, such as `/.well-known/jwks.json` |
| `kid` | Key ID in the header: which key in the JWKS to verify with |
| Leeway | A few seconds of tolerance on `exp` and `nbf` for clocks that disagree |

> remember Words first: **encoding** turns data into another form anyone can turn back (base64); **encryption** hides data from anyone without the key; **signing** proves who made data and that nobody changed it, without hiding it. A **hash** is a fixed-size fingerprint of data (SHA-256 gives 32 bytes). **HMAC** is a hash mixed with a secret key, so only key holders can make it. A **public key** can be shared with everyone; its **private key** must never leave the server that signs. **Unix time** counts seconds since 1 January 1970 UTC: 1797494400 is 17 December 2026, 08:00 UTC.

## Three parts and a dot

Here is a real JWT (split across lines to read it; it is one string):

```text a JWT, coloured by part in the simulation below
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9
.eyJzdWIiOiI0MiIsIm5hbWUiOiJBc2hhIiwicm9sZSI6InVzZXIiLCJpc3MiOiJodHRwczovL2F1dGguc2hvcC5leGFtcGxlIiwiYXVkIjoic2hvcC1hcGkiLCJpYXQiOjE3OTc0OTQ0MDAsImV4cCI6MTc5NzQ5NTMwMH0
.hPOVvfmql_lCREOrGerKt3nIru_CGWmB_9-8bug70fY
```

Each part is **base64url**: plain base64 made safe for URLs and headers (`-` and `_` instead of `+` and `/`, no `=` padding). Decode the first two and you get plain JSON:

```bash decode a JWT yourself: no key needed
TOKEN='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsIm5hbWUiOiJBc2hhIn0.sig'
node -e 'const [h, p] = process.argv[1].split("."); for (const x of [h, p]) console.log(Buffer.from(x, "base64url").toString())' "$TOKEN"
# {"alg":"HS256","typ":"JWT"}
# {"sub":"42","name":"Asha"}
```

| Part | Holds | Example |
| --- | --- | --- |
| Header | The algorithm, the type, and often the key ID | `{"alg":"HS256","typ":"JWT"}` |
| Payload | The claims | `{"sub":"42","role":"user","exp":1797495300}` |
| Signature | `HMAC-SHA256(secret, header + "." + payload)`, or an RSA or EC signature | 32 bytes for HS256, 64 for ES256, 256 for RS256 |

The signature covers the first two parts **exactly as encoded**. The server does not trust anything in the payload until it has recomputed (or verified) the signature over those exact characters.

> trap Readable by anyone: the payload of a signed JWT is encoded, not encrypted. Every browser extension, proxy log and curious user can read it. Never put passwords, secrets, card numbers or private data in it. If it must be hidden, use JWE, or an opaque token.

### How many dot-separated parts does a signed JWT (JWS in compact form) have?
level: easy
options: 2 | 3 | 4 | 5
answer: b
1. A signed JWT is header, payload and signature, each base64url-encoded, joined by dots.
2. So it has 3 parts. With `alg: none` the third part is empty, but the last dot is still there.
3. An encrypted JWT (JWE) has 5 parts: header, encrypted key, IV, ciphertext and tag.

### A developer says: "Our JWT is safe to hold the user's home address, because it is base64 and signed." What is wrong?
level: easy
options: Nothing, signed data is hidden | The address makes the signature invalid | Base64 cannot hold addresses | Base64url is reversible by anyone and signing does not hide data, so the address is readable by whoever sees the token
answer: d
1. Base64url is an encoding: one line of code turns it back into the JSON.
2. A signature proves who made the data and that it was not changed; it does not hide anything.
3. Keep only what the API needs (user ID, scopes, expiry) in the token, and look up private details on the server.

## The claims

The payload is a JSON object of **claims**. RFC 7519 reserves a few short names; all are optional, but a good access token uses most of them:

| Claim | Meaning | The verifier must |
| --- | --- | --- |
| `iss` | Issuer | Check it equals the auth server it trusts |
| `sub` | Subject, the user (or client) ID | Use it as the identity; never an email that can change |
| `aud` | Audience: one API or a list | Check its own name is in it, or the token was meant for someone else |
| `exp` | Expiry, Unix seconds | Refuse if now is at or after it (with a small leeway) |
| `nbf` | Not before, Unix seconds | Refuse if now is before it |
| `iat` | Issued at, Unix seconds | Optionally refuse tokens that are too old |
| `jti` | Unique token ID | Use for deny lists and to stop a token being used twice |

Anything else is a **custom claim**: `role`, `scope`, `tenant_id`, `email_verified`. Keep them few and small, because the token travels on every request. For access tokens there is a standard profile (RFC 9068) that sets `typ` to `at+jwt` and expects `iss`, `sub`, `aud`, `exp`, `iat`, `jti` and `client_id`.

```json a well-formed access token payload
{
  "iss": "https://auth.shop.example",
  "sub": "42",
  "aud": "https://api.shop.example",
  "client_id": "shop-web",
  "scope": "orders:read profile",
  "iat": 1797494400,
  "exp": 1797495300,
  "jti": "a9f1c3e0-6c7d-4d0a-9b52-1e0f3f8a2b11"
}
```

### The orders API accepts any token signed by the company's auth server. A token issued for the analytics API (with `aud: analytics`) works on the orders API too. Which check is missing?
level: medium
options: `exp` | `iat` | `aud` | `jti`
answer: c
1. Both APIs trust the same issuer, so the signature and `iss` checks pass.
2. `aud` says which API the token was made for. The orders API must refuse tokens whose audience does not include it.
3. Without it, a token leaked from a less protected service, or one granted for a smaller purpose, can be replayed against a more sensitive one.
why: Signature says "our auth server made this". Audience says "for me". You need both.

## Signing and verifying: HS256, RS256 and ES256

There are two families of algorithm, and the choice decides **who can make tokens**:

| | HS256 (HMAC) | RS256 / ES256 / EdDSA (asymmetric) |
| --- | --- | --- |
| Signs with | A shared secret | A private key, only on the auth server |
| Verifies with | The same secret | The public key, which anyone may have |
| Who can mint tokens | Every service that can verify | Only the auth server |
| Good for | One app that issues and checks its own tokens | Many services, other teams, other companies |
| Signature size | 32 bytes (43 characters) | ES256: 64 bytes (86 characters). RS256: 256 bytes (342 characters) |

With HS256, giving the secret to ten services means any one of them, if hacked, can forge tokens for all the others. With ES256 or RS256, a hacked API only leaks a public key, which was public anyway.

Making keys:

```bash keys for each algorithm
openssl rand -base64 32                                   # HS256: 32 random bytes, at least
openssl ecparam -name prime256v1 -genkey -noout | openssl pkcs8 -topk8 -nocrypt -out es256-private.pem
openssl ec -in es256-private.pem -pubout -out es256-public.pem   # ES256 public key, safe to share
```

Signing and verifying with the `jose` library (works in Node, Deno, Bun, browsers and edge runtimes):

```js issue.js: the auth server signs with its private key
import { SignJWT, importPKCS8 } from "jose";
import crypto from "node:crypto";

const privateKey = await importPKCS8(process.env.JWT_PRIVATE_KEY, "ES256");

export async function issueAccessToken(user) {
  return new SignJWT({ scope: user.scopes.join(" "), client_id: "shop-web" })
    .setProtectedHeader({ alg: "ES256", kid: "2026-12", typ: "at+jwt" })
    .setIssuer("https://auth.shop.example")
    .setSubject(String(user.id))
    .setAudience("https://api.shop.example")
    .setIssuedAt()
    .setExpirationTime("15m")
    .setJti(crypto.randomUUID())
    .sign(privateKey);
}
```

```js verify.js: any API checks with the public keys from the JWKS
import { jwtVerify, createRemoteJWKSet } from "jose";

const JWKS = createRemoteJWKSet(new URL("https://auth.shop.example/.well-known/jwks.json"));

export async function requireAuth(req, res, next) {
  const token = /^Bearer (.+)$/.exec(req.get("authorization") ?? "")?.[1];
  if (!token) return res.status(401).set("WWW-Authenticate", "Bearer").end();
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      algorithms: ["ES256"],                      // never trust the header's alg
      issuer: "https://auth.shop.example",
      audience: "https://api.shop.example",
      typ: "at+jwt",
      clockTolerance: 30,                         // seconds of leeway for exp and nbf
    });
    req.user = { id: payload.sub, scope: String(payload.scope ?? "").split(" ") };
    next();
  } catch {
    res.status(401).set("WWW-Authenticate", 'Bearer error="invalid_token"').end();
  }
}
```

The same with the older `jsonwebtoken` package and a shared secret:

```js jsonwebtoken with HS256
const jwt = require("jsonwebtoken");
const SECRET = process.env.JWT_SECRET;           // 32+ random bytes, never in the code

const token = jwt.sign({ role: "user" }, SECRET, {
  algorithm: "HS256", expiresIn: "15m", issuer: "shop", audience: "shop-api", subject: "42",
});

const claims = jwt.verify(token, SECRET, {
  algorithms: ["HS256"], issuer: "shop", audience: "shop-api", clockTolerance: 30,
});
// jwt.decode(token) only reads it: it checks NOTHING. Never use it to make decisions.
```

### Eight microservices must check tokens issued by one auth server. Why prefer ES256 or RS256 over HS256?
level: medium
options: With HS256 every service holds the signing secret, so one hacked service can forge tokens for all; with ES256 services hold only a public key | Asymmetric signatures are shorter | HS256 cannot hold an exp claim | ES256 tokens are encrypted
answer: a
1. HMAC uses one secret to both sign and verify, so every verifier can also sign.
2. With an asymmetric algorithm, the private key stays on the auth server and the services get the public key, which cannot make signatures.
3. A breach of one service then cannot become a breach of all of them. Key distribution is also easier: publish a JWKS URL.
why: Asymmetric signatures separate "can check" from "can create". That is the whole point.

### Code calls `jwt.decode(token)` and, if `payload.role === "admin"`, shows the admin panel. What can an attacker do?
level: easy
options: Nothing, decode checks the signature | Write their own token with role admin and any signature, and get in | Only read the payload | Crash the server
answer: b
1. `decode` only base64url-decodes the parts. It does not check the signature, the expiry or anything else.
2. So an attacker can build a token with `{"role":"admin"}` by hand, put any junk as the signature, and pass.
3. Always use `verify` (or `jwtVerify`) with pinned algorithms, issuer and audience before trusting a single claim.

## Tamper with a token

This is a real HS256 token, signed by real code: copy it into any JWT decoder and it decodes the same way. The server issued it with `"role":"user"`. Now play the attacker: change the role, keep the old signature or re-sign it, try `alg: none`, make the server's secret weak, or swap in a naive verifier:

```sim u06-jwt
```

What to take from it:

- **Any change breaks the signature.** One character of the payload changes the whole HMAC, and the attacker cannot recompute it without the secret.
- **The secret is everything.** A short or common HS256 secret (`secret`, `changeme`, the app's name) can be found offline: the attacker needs only one token, and tools like hashcat try billions of guesses per second against it. Use at least 32 random bytes.
- **The algorithm must come from you, not the token.** A verifier that reads `alg` from the header lets the attacker choose `none`, or switch algorithms (below).

### An attacker changes `"role":"user"` to `"role":"admin"` in a token's payload and keeps the original signature. A correctly configured server will:
level: easy
options: Accept it, because the signature is still there | Ask the auth server | Accept it but log a warning | Reject it, because the signature no longer matches the changed payload
answer: d
sim: u06-jwt role=admin sig=kept
1. The server recomputes the signature over the header and payload it received.
2. The payload changed, so the recomputed signature is completely different from the one in the token.
3. The mismatch means "not made by us, or changed since": 401.

### A team signs HS256 tokens with the secret `shopapp2026`. Why is that dangerous even if nobody can read the server's config?
level: medium
options: One captured token lets an attacker guess the secret offline, then sign any token they like | Short secrets make tokens longer | HS256 needs a number as its secret | The secret appears in the token
answer: a
sim: u06-jwt role=admin sig=re-signed secret=weak
1. A token contains both the signed input (header and payload) and its HMAC, so an attacker can test guesses at home, with no rate limit and no logs.
2. Human-chosen secrets fall to wordlists and rules within minutes to hours on a GPU.
3. Once the secret is found, the attacker can mint admin tokens that pass every check. Use 32+ random bytes from `openssl rand`, kept in a secret manager.

### A token arrives with header `{"alg":"none"}` and an empty signature. When is it accepted?
level: medium
options: Always, `none` is a valid algorithm | Only if the payload has no exp | Only by a verifier that takes the algorithm from the token's header instead of a fixed allow list | Never, no library has ever accepted it
answer: c
sim: u06-jwt role=admin sig=alg-none verifier=naive
1. `none` is in the JWT standard for tokens protected some other way, but a server checking bearer tokens must never accept it.
2. Libraries that read `alg` from the header and obey it accepted unsigned tokens; this was a real, widespread bug in 2015.
3. Pin the algorithms you accept (`algorithms: ["ES256"]`), and the header can no longer choose.

## How a server must verify a JWT

Verification is a fixed list of checks, in a fixed order. Libraries do most of it, but only if you pass the options. Put the steps in order:

```sim arrange
title=put a verifier's checks in order
items=Split into three parts and decode the header|Check alg is on your own allow list|Pick the key by kid from your trusted JWKS|Verify the signature over header.payload|Check exp and nbf, with a small leeway|Check iss and aud are what you expect|Only now read sub, scope and roles
lines=yes
```

1. **Parse**: exactly three parts, valid base64url, valid JSON. Reject anything else.
2. **Algorithm**: compare `alg` to the list *you* configured. Never let the token choose.
3. **Key**: find the key by `kid` in a key set you trust (your JWKS URL, fetched and cached). Never fetch keys from a URL inside the token (`jku`, `x5u`).
4. **Signature**: verify it over the exact `header.payload` text. Use a constant-time comparison for HMAC.
5. **Time**: `exp` in the future, `nbf` in the past, each with a leeway of a few seconds.
6. **Who and for whom**: `iss` equals your auth server; `aud` contains this API; `typ` is what you expect (such as `at+jwt`) so an ID token cannot be used as an access token.
7. **Then authorize**: read `sub`, `scope` and roles, and check this user may do this thing.

## Keys, kid and JWKS

The auth server publishes its public keys at a well-known URL, and puts a `kid` in each token's header saying which key signed it:

```json https://auth.shop.example/.well-known/jwks.json
{
  "keys": [
    { "kty": "EC", "crv": "P-256", "kid": "2026-12", "use": "sig", "alg": "ES256",
      "x": "f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU", "y": "x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0" },
    { "kty": "EC", "crv": "P-256", "kid": "2026-11", "use": "sig", "alg": "ES256",
      "x": "WKn-ZIGevcwGIyyrzFoZNBdaq9_TsqzGl96oc0CWuis", "y": "y77t-RvAHRKTsSGdIYUfweuOvwrvDD-Q3Hv5J0fSKbE" }
  ]
}
```

That is how **key rotation** works without downtime: publish the new key in the JWKS first, start signing with it a while later, and remove the old key only after every token signed with it has expired.

```sim flow
title=verifying an ES256 token with a JWKS
parties=App|API|Auth server
steps=App>API: GET /orders + Bearer eyJ... :: The token header says alg ES256, kid 2026-12.|API: kid 2026-12 not cached :: The first time the API sees this kid it has no key for it.|API>Auth server: GET /.well-known/jwks.json :: The URL is in the API's config, never taken from the token.|Auth server>>API: keys 2026-12, 2026-11 :: Public keys only. The API caches them for minutes to hours.|API: verify signature with key 2026-12 :: ES256, as the API's allow list requires.|API: check exp, nbf, iss, aud :: All good: user 42, scope orders:read.|API>>App: 200 the orders :: Later tokens with the same kid need no network call at all.
```

### Why do JWT headers carry a `kid`?
level: medium
options: To encrypt the payload | To say which of the issuer's keys signed the token, so keys can be rotated without breaking tokens already issued | To identify the user | To set the token's lifetime
answer: b
1. During a rotation, tokens signed with the old key and the new key are both alive.
2. The `kid` tells the verifier which public key in the JWKS to use for this token.
3. The verifier must only look the `kid` up in its own trusted key set, never use it as a file path or a database query.

## Time: exp, nbf, iat and clock skew

`exp`, `nbf` and `iat` are compared with **the verifier's clock**, not the issuer's. If the two servers disagree by a minute, a fresh token can look "not yet valid", or an expired one can look alive. That is why verifiers allow a small **leeway** (also called clock tolerance), usually 30 to 60 seconds. Move the real time, the API's clock error and the leeway:

```sim u06-exp
now=300
skew=0
leeway=30
```

- Keep every server on NTP (network time) so skew stays under a second.
- Keep leeway small: every second of leeway is a second of extra life for every token, including stolen ones.
- `exp` is a hard rule; `iat` is information, but some APIs refuse tokens older than a maximum age even if `exp` is far away.

### A token has `exp` = 10:15:00. The API allows 30 s of leeway and its clock is correct. Which request is accepted?
level: medium
options: 10:15:20 | 10:15:40 | 10:16:00 | None after 10:15:00
answer: a
sim: u06-exp now=620 skew=0 leeway=30
1. With leeway, the API treats the token as valid until `exp` + 30 s = 10:15:30.
2. 10:15:20 is before that, so it is accepted; 10:15:40 and 10:16:00 are after it.
3. Without leeway, nothing after 10:15:00 would pass.

### Right after deploying a new server, some users get "token not yet valid" errors on fresh logins. Tokens use `nbf` = the issue time and no leeway. What is the likely cause?
level: medium
options: The token's signature is wrong | The aud claim is missing | The tokens are too long | The new server's clock runs a little behind the auth server's, so freshly issued tokens look like they come from the future
answer: d
sim: u06-exp now=10 skew=-60 leeway=0
1. A token made at 10:00:00 on the auth server carries `nbf` = 10:00:00.
2. If the new server's clock says 09:59:30, that token is "not valid before 10:00:00" for another 30 s.
3. Fix the clock with NTP and allow a small leeway, 30 to 60 s, for the skew that always remains.

## The common mistakes

Most JWT security bugs come from the same short list:

| Mistake | What goes wrong | Fix |
| --- | --- | --- |
| Trusting `alg` from the header | `alg: none` passes unsigned tokens | Pin `algorithms` in the verifier |
| Algorithm confusion | Server expects RS256; attacker sends HS256 signed with the **public key** as the HMAC secret | Pin algorithms; use typed key objects so a public key can never be an HMAC secret |
| `decode` instead of `verify` | No check at all | Always verify before reading claims |
| Weak HS256 secret | Cracked offline from one token | 32+ random bytes, or use ES256 |
| Not checking `aud` and `iss` | Tokens for another API or another issuer are accepted | Configure both in the verifier |
| Long lifetimes | A stolen token works for days; bans wait for expiry | 5 to 15 minute access tokens plus [refresh tokens](#u07) |
| Secrets or private data in the payload | Anyone holding the token reads them | Only IDs and permissions; look the rest up |
| Huge tokens | Every request carries kilobytes; cookies over 4 KB are dropped; proxies reject big headers | Keep claims few; put permissions on the server |
| Keys from the token | `jku`, `x5u` or `kid` pointing at the attacker's key or a file path | Only keys from your own configured JWKS |
| No revocation plan | Logout does nothing; a stolen token lives to `exp` | Short tokens, deny list by `jti`, token versions |

The **algorithm confusion** attack deserves a closer look, because it is subtle. The API is set up to verify RS256 tokens with the auth server's public key. A naive library call looks like `verify(token, key)`, and the library reads the algorithm from the header. The attacker changes the header to `HS256` and signs the token with HMAC, using the public key's text as the HMAC secret. The public key is, of course, public. The library sees `HS256`, uses the "key" it was given as an HMAC secret, and the signature matches.

### An API verifies RS256 tokens with `verify(token, publicKeyPem)`, letting the library pick the algorithm from the header. What attack does this allow?
level: hard
options: None, RSA cannot be forged | Replay of expired tokens | Algorithm confusion: an HS256 token signed with the public key as the HMAC secret passes | Reading the private key
answer: c
1. The attacker knows the public key, because it is published in the JWKS.
2. They make a token with `"alg":"HS256"` and compute its HMAC using the public key text as the secret.
3. The library sees HS256 and runs HMAC with the key it was handed, which is that same public key text, so the signatures match.
4. Fix: pass `algorithms: ["RS256"]`, and use libraries that bind a key to one algorithm.

### Users of a service complain that requests fail with "431 Request Header Fields Too Large" after the team added every permission to the JWT. Why?
level: easy
options: The signature algorithm changed | The token grew so big that headers exceed the server's or proxy's limit (often 8 to 16 KB, and 4 KB for a cookie) | 431 means the token expired | Permissions cannot be in a JWT
answer: b
1. A JWT is sent on every request, inside a header or a cookie.
2. Servers and proxies cap header sizes, and browsers drop cookies over about 4 KB, so a token with hundreds of permissions breaks.
3. Keep the token small (user ID, a few scopes or roles) and look up detailed permissions on the server, with a cache.

## JWS, JWE and when to encrypt

"JWT" is the family name. What people pass around as `eyJ...` tokens are almost always **JWS** (signed). There is also **JWE** (encrypted):

| | JWS (signed) | JWE (encrypted) |
| --- | --- | --- |
| Parts | 3: header.payload.signature | 5: header.encrypted key.IV.ciphertext.tag |
| Who can read the payload | Anyone holding it | Only the holder of the decryption key |
| Proves who made it | Yes | Only if you also sign (sign, then encrypt: a nested JWT) |
| Typical use | Access tokens, ID tokens | Tokens that pass through clients but carry data they must not see |

Most systems never need JWE. If clients must not read what is inside, an **opaque token** is simpler: keep the data on the server.

### A partner API must receive a token from your users' browsers carrying a customer number the user must not see. What fits best?
level: hard
options: A signed JWT (JWS) | A base64-encoded JSON string | An encrypted JWT (JWE), or an opaque token the partner looks up | Put it in the URL
answer: c
1. A JWS payload is readable by anyone holding the token, including the user and their browser extensions.
2. A JWE encrypts the payload so only the partner, holding the key, can read it. Sign it too (a nested JWT) if the partner must know who made it.
3. An opaque reference token avoids the problem entirely: there is nothing in it to read.

## Interview questions

### What is a JWT and how is it structured? *
level: easy
A **JSON Web Token** (RFC 7519) is a compact, URL-safe way to pass **claims** between parties. The common signed form (JWS) is `header.payload.signature`:

- **Header**: `{"alg":"ES256","typ":"JWT","kid":"2026-12"}`, the algorithm and key ID.
- **Payload**: claims such as `iss`, `sub`, `aud`, `exp`, `iat`, `jti`, plus custom ones like `scope`.
- **Signature**: computed over `base64url(header).base64url(payload)` with a secret (HS256) or private key (RS256, ES256).

Each part is base64url-encoded, so the header and payload are readable by anyone; the signature makes them **tamper-evident**, not secret. A strong answer adds: "the server never trusts a claim until it has verified the signature with a pinned algorithm and checked `exp`, `iss` and `aud`".

### Walk me through verifying a JWT on an API. *
level: medium
1. Take the token from `Authorization: Bearer ...`; reject if missing.
2. Split into three base64url parts; parse the header.
3. Check `alg` against **your own allow list** (for example only `ES256`).
4. Select the key by `kid` from **your trusted JWKS** (cached); never from URLs in the token.
5. Verify the signature over the exact `header.payload` bytes.
6. Check `exp` and `nbf` with a small leeway (30 to 60 s), and optionally a maximum age from `iat`.
7. Check `iss` equals your auth server and `aud` includes this API; check `typ` if you use `at+jwt`.
8. Optionally check revocation: `jti` on a deny list, or a token version on the user.
9. Only now read `sub` and scopes, and do the authorization check for this specific resource.

```js
const { payload } = await jwtVerify(token, JWKS, {
  algorithms: ["ES256"], issuer: "https://auth.shop.example",
  audience: "https://api.shop.example", clockTolerance: 30,
});
```

### HS256 or RS256/ES256: how do you choose? *
level: medium
| | HS256 | RS256 / ES256 |
| --- | --- | --- |
| Keys | One shared secret | Private key signs, public key verifies |
| Who can create tokens | Everyone who can verify | Only the issuer |
| Distribution | Secret copied to every verifier | Public JWKS URL |
| Speed and size | Fastest, 43-character signature | ES256: small and fast; RS256: 342-character signature |

Choose **HS256** only when the same service issues and verifies (a single monolith), with a 256-bit random secret. Choose **ES256** (or RS256 for compatibility, or EdDSA where supported) whenever more than one service verifies, or another party does: verifiers then hold nothing that can forge tokens, and keys rotate through the JWKS with `kid`.

### What are the common JWT vulnerabilities? *
level: hard
- **`alg: none`** accepted by libraries that trust the header.
- **Algorithm confusion**: RS256 expected, HS256 sent, signed with the public key as an HMAC secret.
- **Weak HMAC secrets** cracked offline from one captured token.
- **Missing claim checks**: no `aud` (token for another API accepted), no `iss`, no `exp`.
- **`decode` used instead of `verify`.**
- **Key injection**: trusting `jku`, `x5u` or `jwk` headers, or using `kid` in a file path or SQL query.
- **Sensitive data in the payload**, which anyone can read.
- **Long lifetimes and no revocation**: stolen tokens stay useful; logout does nothing.
- **Storage**: tokens in `localStorage` stolen by XSS (see [token storage](#u08)).

Defences: pin algorithms; use a maintained library (`jose`); configure issuer, audience and leeway; strong keys, preferably asymmetric; short access tokens with refresh rotation; minimal claims.

### Is a JWT encrypted? What is the difference between JWS and JWE?
level: easy
A normal JWT is a **JWS**: signed, not encrypted. The header and payload are base64url, which anyone can decode; the signature only proves integrity and origin.

A **JWE** is encrypted: five parts (header, encrypted content key, IV, ciphertext, authentication tag), and only the key holder can read the claims. To get both secrecy and proof of origin you sign first and then encrypt (a nested JWT).

In practice, if a client must not read the contents, most teams use an **opaque token** instead and keep the data on the server.

### How do you rotate JWT signing keys without logging everyone out?
level: medium
1. Generate the new key pair and **publish its public key** in the JWKS alongside the old one, with a new `kid`.
2. Wait at least as long as verifiers cache the JWKS, so every API knows the new key.
3. **Start signing** new tokens with the new key (new `kid` in the header).
4. Keep the old public key in the JWKS until every token it signed has expired (the maximum access-token lifetime, plus leeway).
5. Remove the old key.

Verifiers should refresh the JWKS when they see an unknown `kid` (with a rate limit, so junk `kid`s cannot make them hammer the auth server). If a private key leaks, skip the waiting: remove it at once and accept that its tokens fail.

### How do exp, nbf and iat work, and how do you handle clock skew?
level: medium
They are Unix timestamps in seconds: **`exp`** (reject at or after), **`nbf`** (reject before), **`iat`** (when it was issued). The verifier compares them with **its own clock**, so if servers disagree, fresh tokens can be refused or expired ones accepted.

- Keep clocks synced with NTP.
- Allow a small **leeway** (`clockTolerance: 30` in jose, `clockTolerance` in jsonwebtoken), usually 30 to 60 s.
- Do not use large leeways: each second extends every token's life, stolen ones included.
- Some APIs also enforce a maximum age based on `iat`.

```sim u06-exp
now=590
skew=60
leeway=30
```

### Can you log a user out when using JWTs?
level: hard
Not by deleting anything, because the server keeps nothing per token. The options:

- **Delete it on the client** and let it expire: fine only if access tokens are short (minutes), and the **refresh token** is revoked on the server at logout, so no new access tokens are issued.
- **Deny list** the `jti` until its `exp` (in Redis with a TTL); every API checks the list.
- **Token version** on the user: logout or "log out everywhere" bumps it; tokens with an older version are refused.
- **Introspection** or opaque tokens where instant logout matters.

The honest summary for an interviewer: JWTs make logout and bans harder by design. Keep them short-lived, keep a stateful refresh token, and add a lookup only where the business really needs instant revocation (see [refresh tokens](#u07)).

### What should and should not go in a JWT payload?
level: easy
Should:

- `iss`, `sub`, `aud`, `exp`, `iat`, `jti` (and `nbf` if needed).
- What the API needs on every request to authorize: scopes, a role or two, a tenant ID.

Should not:

- Passwords, secrets, API keys, or anything private: the payload is readable.
- Data that changes often (profile details), because the token keeps the old value until it expires.
- Long permission lists that make the token kilobytes long; look those up server-side with a cache.
- Email addresses as the identifier: use a stable `sub`, because emails change and can be reassigned.
