title: Basic Auth and API Keys

The simplest ways to authenticate an HTTP request are to send a user name and password with every request (Basic auth), or to send one long secret string that identifies a client (an API key). Both are fine in the right place, and both are dangerous when used in the wrong one.

## Cheat sheet

| Term | What it means |
| --- | --- |
| `Authorization` header | Where a request carries its credentials: `Authorization: <scheme> <credentials>` |
| Scheme | The kind of credentials: `Basic`, `Bearer`, `Digest` and others |
| `WWW-Authenticate` | Sent with a 401: which scheme the server wants |
| Basic auth | `Basic` + base64 of `user:password`, on every request |
| Base64 | A way to write bytes as letters and digits; anyone can turn it back |
| Digest auth | An old scheme that sends a hash instead of the password; rarely used now |
| API key | A long random secret that identifies a calling program |
| Key prefix | A readable start like `sk_live_` that says what kind of key it is |
| Entropy | How unguessable a secret is, in bits; 128 bits or more for keys |
| Hash at rest | The server stores only a hash of the key, never the key itself |
| Scope | What a key is allowed to do: read only, one product, one project |
| Rotation | Replacing a key with a new one, with an overlap so nothing breaks |
| Revocation | Making a key stop working at once |
| Secret scanning | Tools that find leaked keys in code, by their prefix and shape |

> remember Words first: **encoding** changes how data is written (base64, URL encoding) and anyone can reverse it. **Encryption** hides data so only someone with the key can read it. **Hashing** turns data into a fixed-size fingerprint that cannot be turned back. A **header** is a `Name: value` line sent before the body of an HTTP request.

## The Authorization header

HTTP has one standard place for credentials:

```http
GET /reports HTTP/1.1
Host: api.example.com
Authorization: Basic YWxpY2U6aHVudGVyMg==
```

The first word is the **scheme**, the rest is the credential. Common schemes:

| Scheme | Credential | Seen in |
| --- | --- | --- |
| `Basic` | base64 of `user:password` | Admin pages, internal tools, package registries |
| `Bearer` | A token or API key: whoever holds it gets in | Most APIs, OAuth access tokens, JWTs |
| `Digest` | A hash computed from a server challenge | Old routers and cameras |
| `AWS4-HMAC-SHA256` | A signature of the whole request | AWS, signed requests |

When a request lacks valid credentials, the server answers **401** and says which scheme it accepts:

```http
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Basic realm="admin", charset="UTF-8"
```

The **realm** is just a name for the protected area, shown to the user. Many APIs also accept the key in a custom header such as `X-API-Key`, which works the same way.

### A request has `Authorization: Bearer sk_live_51Hc...`. What does the word `Bearer` tell the server?
level: easy
options: That the request is encrypted | That the user is an admin | That the credential is a token: whoever bears it is let in, no password needed | That the server should ask for a password
answer: c
1. The first word of the header is the scheme: it tells the server how to read what follows.
2. `Bearer` means "the holder of this string is authorized": an API key or an access token.
3. That is also its risk: anyone who copies the string can use it, so it must travel only over HTTPS and never sit in URLs or logs.

## Basic auth

**Basic auth** joins the user name and password with a colon, **base64**-encodes the result, and sends it in every request:

```sim flow
title=Basic auth in a browser
parties=Browser|Server
steps=Browser>Server: GET /admin :: No credentials yet.|Server>>Browser: 401, WWW-Authenticate: Basic :: The challenge: this area needs Basic auth. The realm names it.|Browser: shows a login box :: The browser draws its own plain pop-up. The site cannot style it.|Browser>Server: GET /admin, Authorization: Basic ... :: base64 of alice:hunter2. The browser remembers it and sends it with every later request to this site.|Server: decode, check password :: The server decodes, splits at the first colon, and checks the password against its stored hash.|Server>>Browser: 200 OK :: Every later request repeats the header; there is no session.
```

Build a header yourself and decode it back:

```sim u02-basic
user=alice
pass=hunter2
```

From the command line:

```bash
curl -u alice:hunter2 https://api.example.com/reports       # curl builds the header for you
echo -n 'alice:hunter2' | base64                            # YWxpY2U6aHVudGVyMg==
echo 'YWxpY2U6aHVudGVyMg==' | base64 --decode               # alice:hunter2
```

And checking it on a server, for one admin account kept in environment variables:

```js basic-auth.js
import { createHash, timingSafeEqual } from "node:crypto";

// compare two strings in constant time (hashing first makes the lengths equal)
const same = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function basicAuth(req, res, next) {
  const [scheme, value] = (req.get("authorization") ?? "").split(" ");
  if (scheme === "Basic" && value) {
    const text = Buffer.from(value, "base64").toString("utf8");
    const i = text.indexOf(":");                           // split at the FIRST colon
    if (i > 0 && same(text.slice(0, i), process.env.ADMIN_USER) && same(text.slice(i + 1), process.env.ADMIN_PASS)) return next();
  }
  res.set("WWW-Authenticate", 'Basic realm="admin", charset="UTF-8"').sendStatus(401);
}
```

With real user accounts, the password check is a password-hash check (argon2id or bcrypt), as in the [passwords chapter](#u03).

The problems with Basic auth:

- **Base64 is not encryption.** Anyone who sees the header has the password. Basic auth is only acceptable over **HTTPS**.
- **The password travels on every request**, so it lands in more places (proxies that log headers, debugging tools), and the server must run a slow password hash on every request.
- **No logout.** Browsers cache Basic credentials and keep sending them until the browser is closed; the site cannot tell the browser to forget them.
- **No MFA, no lockout UI, no styling.** The pop-up belongs to the browser.

> tip When it is fine: an internal admin page behind HTTPS and a VPN, a staging site you want to keep away from search engines, a quick script against an internal service, a private package registry. For anything with real users, use a login form and sessions or tokens.

### A log line shows `Authorization: Basic YWRtaW46cGFzc3dvcmQ=`. What can someone reading the log do?
level: easy
options: Decode it to `admin:password` in one step and log in | Nothing: it is encrypted | Only see the user name | Crack it in a few weeks with a GPU
answer: a
1. Basic credentials are only base64-encoded, and base64 has no key.
2. Decoding `YWRtaW46cGFzc3dvcmQ=` gives `admin:password` at once.
3. That is why logs must redact the `Authorization` header, and why that password must now be changed.

### A small company protects its admin page with Basic auth over plain `http://`. Staff use it from café Wi-Fi. What is the risk?
level: easy
options: None, the password is encoded | Only the café owner can see it | The browser refuses to send it | Anyone on the same Wi-Fi can read the header and the password in it
answer: d
sim: u02-basic wire=HTTP
1. Over plain HTTP every byte of the request, headers included, crosses the network as readable text.
2. Anyone on the same network, or on any router on the way, can capture the request and decode the password.
3. Basic auth must only ever run over HTTPS, which encrypts the whole request.

### Users of an internal tool protected by Basic auth click "Log out" (which just shows the home page), yet they still have access. Why?
level: medium
options: The server keeps a session | The password is stored in a cookie | The browser cached the Basic credentials and sends them with every request until it is closed | HTTPS keeps them logged in
answer: c
1. Basic auth has no session on the server to end; each request carries the password.
2. Browsers remember the credentials for the site and attach them automatically.
3. There is no standard way for a page to make the browser forget them, so "logging out" of Basic auth is unreliable. That is one reason real apps use sessions or tokens.

## Digest, briefly

**Digest auth** (RFC 7616) tried to fix Basic's plain-text password. The server sends a random **nonce**; the client sends back a hash of the user name, password, nonce and request, so the password itself never crosses the network.

It is rarely used today because:

- HTTPS already protects the password in transit, which made Basic over HTTPS simpler and safer in practice.
- The server must keep a value derived directly from the password (so it cannot store a slow, salted password hash such as bcrypt), and older versions rely on MD5.
- Browser and library support is patchy.

You may meet it on old network cameras and routers. Do not choose it for something new.

## API keys

An **API key** is a long random string that identifies a **program** (a customer's server, a script, an integration) rather than a person. The client sends it with each request; the server looks it up, finds the account and its permissions, and lets the call through.

```bash
# SHOP_API_KEY holds a key like sk_live_ followed by about 40 random letters and digits
curl https://api.example.com/v1/charges -H "Authorization: Bearer $SHOP_API_KEY"
```

Doing API keys well comes down to a handful of rules.

**1. Make them unguessable.** Use a cryptographically secure random generator and at least 128 bits, better 256. Never build keys from user ids, timestamps or `Math.random()`.

**2. Give them a prefix.** `sk_live_` (secret, production) or `sk_test_` tells people and tools what a key is. It lets secret scanners (GitHub's included) recognise a leaked key and alert the provider, and it stops someone using a test key in production by mistake. GitHub uses `ghp_`, Stripe `sk_live_`, Slack `xoxb-`.

**3. Store only a hash.** Treat keys like passwords: if your database leaks, the attacker should get nothing usable. Because the key is long and random, a fast hash like SHA-256 is enough (no one can guess back a 256-bit random value); the slow hashes used for passwords are not needed, and they would make every API call slow. Keep the prefix and the last 4 characters in clear text so users can tell keys apart: `sk_live_...gJ0s`.

**4. Show it once.** Display the key at creation and never again. Lost it? Make a new one.

```js api-keys.js
import { randomBytes, createHash } from "node:crypto";
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

export async function createKey(accountId, scopes, env = "live") {
  const key = `sk_${env}_${randomBytes(32).toString("base64url")}`;   // 256 random bits
  await db.query(
    "INSERT INTO api_keys (account_id, key_hash, last4, scopes, created_at) VALUES ($1, $2, $3, $4, now())",
    [accountId, sha256(key), key.slice(-4), scopes]);
  return key;                                                          // shown once, never stored
}

export async function apiKeyAuth(req, res, next) {
  const [scheme, key] = (req.get("authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !key?.startsWith("sk_")) return res.status(401).json({ error: "API key required" });
  const row = await db.one(
    "SELECT account_id, scopes FROM api_keys WHERE key_hash = $1 AND revoked_at IS NULL", [sha256(key)]);
  if (!row) return res.status(401).json({ error: "invalid API key" });
  req.client = row;                                    // the scopes decide what it may do (authorization)
  db.query("UPDATE api_keys SET last_used_at = now() WHERE key_hash = $1", [sha256(key)]);
  next();
}
```

**5. Scope them.** A key that only reads analytics should not be able to issue refunds. Let customers create keys with limited **scopes** and for one project or environment.

**6. Send them in a header, never in the URL.** URLs are saved in server and proxy logs, browser history and analytics, and leak to other sites through the `Referer` header. `?api_key=...` turns every log file into a key store.

**7. Separate environments.** Different keys for test and live, so a leaked test key cannot touch real money or data.

**8. Plan rotation and revocation.** Allow two active keys per client so they can deploy the new one before deleting the old (**rotation** with no downtime). Let them **revoke** a key instantly, show `last_used_at` so they know which keys are dead, and consider expiry dates.

**9. Limit and watch them.** Per-key rate limits ([rate limiting](#a11)) and usage logs make abuse visible and contain it.

Now leak a key and see which of these choices limit the damage:

```sim u02-leak
leak=git
```

> trap A key in client code is public: anything shipped to a browser or a phone can be read by the user. Viewing the page source or unpacking an app takes minutes. Secret keys belong only on servers you control.

### How many bits of randomness are in a key made from `randomBytes(32)`?
level: easy
options: 32 | 64 | 128 | 256
answer: d
check: 32 * 8
1. `randomBytes(32)` gives 32 bytes from the operating system's secure random generator.
2. Each byte is 8 bits, so 32 × 8 = 256 bits.
3. Encoding it as base64url makes it about 43 characters long, but does not add or remove any randomness.

### Your API stores keys as SHA-256 hashes, and a colleague says "use bcrypt, like for passwords". Who is right, and why?
level: hard
options: SHA-256 is fine here, because a 256-bit random key cannot be guessed, and bcrypt would slow every API call | The colleague: SHA-256 can be cracked quickly | Neither: keys should be stored encrypted so they can be shown again | Both are wrong: store keys in plain text for speed
answer: a
1. Slow hashes like bcrypt exist because **passwords** are short and guessable: they slow down trying billions of guesses.
2. A 256-bit random key has 2^256 possibilities. No amount of guessing helps, so a fast hash already makes the stolen hash useless.
3. bcrypt would add tens of milliseconds to every request, since every call must check its key. Storing keys so they can be shown again means a database leak hands them all out.

### A developer finds `?api_key=sk_live_...` in the URLs of the company's API calls. Where can the key leak from?
level: medium
options: Nowhere, HTTPS encrypts the URL | Only from the database | Server and proxy access logs, browser history, analytics tools, and the Referer header sent to other sites | Only if someone guesses it
answer: c
1. HTTPS encrypts the URL on the wire, but both ends write URLs down: web server and load balancer logs, CDN logs, browser history.
2. When a page links to another site, the `Referer` header can carry the URL with its query string.
3. Move the key to the `Authorization` header, which is not logged by default, and rotate the old one, since it is already in those logs.

### A secret API key was pushed to a public GitHub repository an hour ago. What is the first thing to do?
level: medium
options: Revoke or rotate the key immediately, then check its usage logs | Delete the commit | Make the repository private | Email the users
answer: a
sim: u02-leak leak=git prefix=none
1. Bots scan public repositories within minutes of a push; assume the key has been copied.
2. Revoke it (or rotate: make a new key, deploy it, revoke the old one) so the copy stops working.
3. Then read its usage logs for calls you did not make, and only after that clean the history. Deleting the commit does not delete copies.

### A mobile app calls a paid AI API with the company's secret key built into the app. What is the problem?
level: medium
options: None, apps are compiled | The key will expire | Mobile apps cannot send headers | Anyone can extract the key from the app package and spend the company's money; calls should go through the company's own server
answer: d
1. An app package can be downloaded and unpacked; strings inside it, keys included, are easy to find, and its network traffic can be watched.
2. With the key, anyone can call the paid API as the company.
3. Keep the secret key on your backend: the app authenticates its **user** to your server, and your server calls the paid API, with per-user limits.

### Why do providers like Stripe and GitHub put a prefix such as `sk_live_` or `ghp_` on their keys?
level: easy
options: To make keys shorter | Because base64 needs it | So people and secret scanners can recognise what a key is and which environment it belongs to | To encrypt the rest of the key
answer: c
1. A prefix says what kind of key this is (secret or publishable, live or test) and who issued it.
2. Scanners use it to spot leaked keys reliably in code and alert the provider, who can revoke them.
3. It carries no secret and adds no security by itself; the random part after it does.

## Secret keys and publishable keys

Some APIs are meant to be called from browsers, such as a payment form or a map. Providers then give two kinds of key:

| | Secret key (`sk_live_...`) | Publishable key (`pk_live_...`) |
| --- | --- | --- |
| Where | Your server only | Safe in browser and app code |
| Can do | Everything the account can: charges, refunds, data | Only harmless, limited actions: create a payment form token, show a map |
| Protected by | Being secret | Limited powers, plus restrictions like allowed websites or app ids |

A publishable key is an **identifier**, not a real secret: it tells the provider which account to bill or which form to show, and the provider limits what it can do.

## When each fits, and when not

| Situation | Basic auth | API key |
| --- | --- | --- |
| Your server calling another company's API | Rarely | Yes: the common case |
| Internal tools and scripts behind HTTPS | Yes | Yes |
| Your own services calling each other | Possible | Possible; mTLS or short-lived tokens are better at scale |
| A browser app calling your API as a user | No: no logout, ugly prompt, password on every call | No: the key is visible to every visitor |
| A mobile app | No | No: keys can be extracted; authenticate the user instead |
| A third-party app acting for your users | No | No: use OAuth, so users grant limited access they can revoke |

Both identify a **client**, not a **user**, and neither expires by itself. For people, use passwords done right ([u03](#u03)) with sessions ([u04](#u04)) or tokens ([u05](#u05)); for apps acting on behalf of users, use [OAuth](#u09).

### A company wants third-party apps to read their users' calendars. Should each user paste an API key into those apps?
level: medium
options: No: use OAuth, so each user grants a limited, revocable permission to each app without sharing a secret | Yes, API keys are the standard way | Yes, if the keys are long enough | No: use Basic auth with the user's password instead
answer: a
1. An API key pasted into an app gives the app everything the key can do, for as long as the key lives, and the user cannot see or limit it per app.
2. OAuth lets the user approve "read my calendar" for one app, gives that app its own token with that scope only, and lets the user revoke it later.
3. Giving the password to the app is worse still: it gives full access, and the password then sits in someone else's database.

## Interview questions

### How does HTTP Basic authentication work, and what are its weaknesses? *
level: easy
How it works:

1. The client requests a protected URL; the server answers `401` with `WWW-Authenticate: Basic realm="..."`.
2. The client sends `Authorization: Basic <base64(user:password)>` with that request and every later one.
3. The server decodes, splits at the first colon, and checks the password (against a password hash).

Weaknesses:

- **Base64 is an encoding, not encryption**: anyone who sees the header has the password. HTTPS is mandatory.
- The password is sent and checked on **every request**: more exposure, and a slow hash per call.
- **No logout** (browsers cache credentials), no expiry, no MFA, no rate-limit-friendly login flow, an unstyled browser prompt.
- User names cannot contain a colon.

Where it is acceptable: internal tools, staging sites, scripts and machine clients over HTTPS. For user-facing apps, sessions or tokens are better.

### How would you design API key authentication for a public API? *
level: hard
**Generating**: 256 bits from a secure random source (`crypto.randomBytes(32)`), encoded as base64url, with a prefix that names type and environment: `sk_live_...`, `sk_test_...`.

**Storing**: only a **SHA-256 hash** of the key (a fast hash is enough because the key is high entropy), plus the last 4 characters, the owner, scopes, created, last used, expiry and revoked timestamps. Show the full key **once** at creation.

**Checking**: the client sends it in the `Authorization: Bearer` header (never the URL); the server hashes it, looks the hash up by a unique index, rejects revoked or expired keys, then applies the key's **scopes** as authorization.

**Lifecycle**: several active keys per account so customers can **rotate** without downtime; instant **revocation**; optional expiry; `last_used_at` so dead keys can be removed; audit logs of key creation and use.

**Protection**: per-key **rate limits** and quotas, alerts on unusual use, separate test and live keys, and registering the prefix with secret scanning programs (such as GitHub's) so leaked keys are reported automatically.

**Limits** to state: an API key identifies an application, not a user, and it is a bearer secret. Do not ship secret keys in browsers or mobile apps; use OAuth for user-delegated access.

### Why store API keys hashed, and why can that hash be SHA-256 when passwords need bcrypt or argon2?
level: medium
**Why hash**: if the database is copied (a backup, an SQL injection, an insider), plain keys let the attacker call the API as every customer. With hashes, the copy is useless.

**Why a fast hash is enough**: slow password hashes (bcrypt, scrypt, argon2id) exist because passwords come from a small, guessable space; an attacker with the hash tries billions of likely passwords, and a slow hash makes each guess expensive. An API key has 128 to 256 bits of real randomness, so there is nothing to guess: even a trillion SHA-256 guesses per second would never find one.

**Why not slow anyway**: the key is checked on **every request**; bcrypt at 50 ms per check would add 50 ms of CPU to every call. A salt is not needed either, for the same reason (keys are unique and random), and leaving it out lets you find a key by its hash with a simple index lookup.

### What is the difference between API keys and OAuth access tokens? *
level: medium
| | API key | OAuth access token |
| --- | --- | --- |
| Identifies | An application or account | An app acting for a specific user, with the scopes that user granted |
| Who creates it | The developer, in a dashboard | Issued by an authorization server after a user consents (or client credentials for machines) |
| Lifetime | Long, until rotated or revoked | Short (minutes to an hour), renewed with a refresh token |
| Scope | Set when created | Chosen per authorization, shown to the user |
| User can revoke per app | No | Yes |
| Typical use | Server-to-server, your own scripts | Third-party apps, mobile and web apps acting for users |

Rule of thumb: API keys for "my server calls your API as my account"; OAuth when an app acts on behalf of users, or when you want short-lived, standard tokens. Many APIs offer both.

### Where should a client put an API key in a request, and why not in the URL?
level: easy
In a **header**: `Authorization: Bearer <key>` (or a documented custom header such as `X-API-Key`), over HTTPS.

Not in the URL, because URLs are written down in many places that are not built to keep secrets:

- web server, load balancer, CDN and proxy **access logs**,
- **browser history** and bookmarks,
- the `Referer` header sent to other sites,
- analytics and monitoring tools, error trackers, shared links and screenshots.

HTTPS protects the URL on the wire, but not at either end. Headers are not logged by default, and logging tools can be told to redact `Authorization`. If a key has already been used in URLs, rotate it.

### An API key has leaked. Walk through your response.
level: medium
1. **Contain**: revoke the key at once, or rotate (issue a new key, deploy it, revoke the old) if an immediate cut would break production. Speed matters more than tidiness; bots exploit public leaks within minutes.
2. **Assess**: read the key's usage logs since the leak: which endpoints, which IP addresses, what data was read or changed, what was spent.
3. **Repair**: undo fraudulent actions, tell affected customers if their data was touched, and meet any legal reporting duties.
4. **Clean up**: remove the key from code, history, CI logs and chat; move it to a secrets manager.
5. **Prevent**: pre-commit and CI secret scanning, push protection, prefixed keys that scanners recognise, smaller scopes, per-environment keys, and alerts on unusual key usage.

If you are the API provider, add automatic revocation when scanning partners report your keys, and email the key's owner.

### Can you put an API key in a single-page app or a mobile app?
level: medium
A **secret** key: no. Anything shipped to a browser or a phone is in the user's hands. Browser code and network requests are visible in developer tools; mobile apps can be unpacked and their traffic intercepted. Obfuscation only slows a determined person down.

What to do instead:

- **Proxy through your backend**: the app authenticates its user to your server (session or OAuth tokens); your server holds the secret key and calls the third-party API, with per-user limits and checks.
- Use a **publishable key** if the provider offers one: it can only do harmless things, and it can usually be restricted to your website's origin or your app's bundle id.
- For your own API, authenticate **users**, not the app: the app is not a secret-keeping client (OAuth calls it a public client, which is why it uses PKCE).
- App attestation (Play Integrity, App Attest) raises the bar for abuse, but it is not a secret.

### What is the difference between encoding, encryption and hashing? Where does Basic auth fit?
level: easy
| | Reversible? | Needs a key? | Purpose | Examples |
| --- | --- | --- | --- | --- |
| Encoding | Yes, by anyone | No | Represent data safely in another format | base64, URL encoding, UTF-8 |
| Encryption | Yes, with the key | Yes | Keep data secret | AES-GCM, TLS |
| Hashing | No | No (a salt or key may be mixed in) | Fingerprint, integrity, password storage | SHA-256, bcrypt, argon2id |

Basic auth uses **encoding**: base64 lets any bytes travel in a header, but it hides nothing. Its secrecy comes entirely from **TLS encryption** (HTTPS) around the request. On the server, the password should be checked against a stored **hash**. A classic interview trap is calling base64 "encryption".

### How do you rotate API keys without downtime?
level: medium
The trick is an **overlap**: let two keys be valid at once.

1. The account can hold more than one active key (often two, sometimes many with names).
2. Create the new key; the customer adds it to their secret store and deploys.
3. Watch `last_used_at`: once the old key has had no traffic for a while, revoke it.

For your own services' keys, do the same through a secrets manager: write the new version, let services pick it up (on restart or by polling), confirm, then disable the old version.

For signing keys (used to sign tokens or webhooks), publish both keys during the overlap and mark each token or signature with a **key id** so the checker knows which key to use.

Schedule rotation (for example every 90 days for long-lived keys), and practise it, so an emergency rotation after a leak is routine instead of an outage.
