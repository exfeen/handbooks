title: Access Tokens, Refresh Tokens, Rotation and Revocation

Short-lived access tokens limit the damage of a leak, but nobody wants to log in every fifteen minutes. A refresh token fixes that, and rotating it on every use turns a stolen copy into an alarm instead of a month of free access.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Access token | Sent to APIs on every call; short-lived (5 to 60 min); often a JWT |
| Refresh token | Sent only to the auth server to get new access tokens; long-lived (days to weeks); usually opaque and stored on the server |
| Refresh flow | `POST /token` with `grant_type=refresh_token`, gets a new access token |
| Rotation | Every refresh returns a **new** refresh token and retires the old one |
| Token family | All the refresh tokens that descend from one login, on one device |
| Reuse detection | An already-used refresh token shows up again: revoke the whole family |
| Revocation | Stopping a token before it expires: delete it (opaque), or deny list it (JWT) |
| Deny list | A list of revoked token IDs (`jti`), kept until those tokens expire |
| Token version | A number on the user, copied into each token; bump it to kill all their tokens |
| Sliding expiry | Each use extends the lifetime (an idle timeout) |
| Absolute expiry | A hard end, counted from login, that no amount of use extends |
| Sender-constrained token | A token bound to a key the client holds (DPoP, mTLS), useless to a thief alone |

> remember Words first: the **auth server** (authorization server) is the service that checks logins and issues tokens; the **resource server** is the API that accepts them. To **revoke** is to cancel early. A **race** is two requests arriving at nearly the same moment, so their order is not certain. **Rotation** means replacing a secret with a new one. Read [tokens](#u05) and [JWT](#u06) first if these words are new.

## Why access tokens are short-lived

A self-contained access token (a JWT) is checked by its signature alone, so once issued it works until its `exp`, whatever happens: the user logs out, is banned, has their role removed, or has the token stolen. The lifetime is a dial with a cost at both ends:

| Access token lifetime | If it leaks | A ban or role change takes effect | Logins and refreshes |
| --- | --- | --- | --- |
| 1 day | A thief has a day | After up to a day | Rare |
| 1 hour | An hour | After up to an hour | Hourly |
| 5 to 15 minutes | Minutes | After minutes | Frequent, so it must be invisible to the user |

Short is clearly safer. The problem is the user: nobody will type a password every fifteen minutes. So we split the job between **two tokens**:

| | Access token | Refresh token |
| --- | --- | --- |
| Job | Prove the user to APIs | Get new access tokens |
| Sent to | Every API, on every call | Only the auth server's token endpoint |
| Lifetime | Minutes | Days or weeks (with an absolute limit) |
| Format | Often a JWT, checked without a lookup | Opaque, looked up and rotated on each use |
| Revocable at once | Not without a lookup | Yes: it lives in the auth server's database |
| Where it lives | Memory, or an HttpOnly cookie | The most protected place available (see [token storage](#u08)) |

Because the refresh token is checked against the database on every use, the auth server gets a chance, every few minutes, to say no: "this user was banned", "this device was logged out", "this password was changed". That is how short JWTs and instant-ish revocation live together.

### Why not simply make the access token last 30 days and skip refresh tokens?
level: easy
options: JWTs cannot hold a 30-day exp | Refresh tokens are faster | A stolen access token would then work for 30 days, sent to every API, and bans would wait up to 30 days | Browsers delete tokens after a day
answer: c
1. An access token travels to every API on every call, so it has the most chances to leak: logs, proxies, browser memory, a compromised service.
2. A self-contained token cannot be revoked without a lookup, so its full lifetime is the worst case for both theft and bans.
3. Splitting into a short access token and a carefully kept refresh token keeps the exposed token's lifetime short without bothering the user.

### A user's role is downgraded from admin to viewer at 14:00. Access tokens last 15 minutes and are JWTs carrying the role. When can you be sure the user can no longer act as admin?
level: medium
options: 14:00 | By 14:15, once every token issued before the change has expired and refreshes issue the new role | At the next login | Only after the refresh token expires
answer: b
sim: u07-revoke strategy=wait-for-exp access=15
1. A JWT issued at 13:59:59 still says `role: admin` and stays valid until about 14:14:59.
2. The next refresh after 14:00 reads the user's current role from the database and issues a token saying `viewer`.
3. So by 14:15 at the latest, no admin token is alive. For instant effect, add a token version or deny list check.

## The refresh flow

When the access token is about to expire, or an API has just answered 401, the client quietly asks for a new one:

```sim flow
title=an access token expires and is refreshed
parties=App|API|Auth server
steps=App>API: GET /orders + Bearer AT1 :: AT1 was issued 15 minutes ago and has just expired.|API: exp is in the past :: The signature is fine, the time is not.|API>>App: 401 invalid_token, expired :: With WWW-Authenticate: Bearer error="invalid_token".|App>Auth server: POST /token, refresh_token RT1 :: Sent only to the auth server, never to APIs.|Auth server: look up RT1 :: Exists, not used, not revoked, family not expired, user still active.|Auth server>>App: AT2 (15 min) + RT2 :: Rotation: a new refresh token too, and RT1 is now marked used.|App>API: GET /orders + Bearer AT2 :: The original call is retried once.|API>>App: 200 the orders :: The user noticed nothing.
```

The request and response, in the OAuth form (your own API may use a cookie instead of a body field):

```http refreshing
POST /oauth/token HTTP/1.1
Host: auth.shop.example
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token&refresh_token=rt_9QfW2kZx4pLm7TbV0sEa3NhR&client_id=shop-web

HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: no-store

{"access_token":"eyJhbGciOiJFUzI1NiJ9...","token_type":"Bearer","expires_in":900,"refresh_token":"rt_Lm0Vb7Qx2sNa9TfK4pWe8ZcR"}
```

A failed refresh (`400 invalid_grant`) means the refresh token is dead: expired, revoked, or reused. The only way forward is a fresh login.

On the client, the subtle part is **many calls failing at once**. A page that fires five API calls when the token has expired gets five 401s. If each one refreshes on its own, they race, and with rotation four of them present a refresh token that was just used. Share one refresh between them:

```js api.js: refresh once, retry once
let accessToken = null;
let refreshing = null;                       // the one refresh in flight, shared by every caller

async function refresh() {
  const res = await fetch("/auth/refresh", { method: "POST", credentials: "include" }); // refresh token in an HttpOnly cookie
  if (!res.ok) { accessToken = null; location.assign("/login"); throw new Error("session over"); }
  accessToken = (await res.json()).access_token;
}

export async function api(url, options = {}) {
  const send = () => fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${accessToken}` } });
  if (!accessToken) await (refreshing ??= refresh().finally(() => (refreshing = null)));
  let res = await send();
  if (res.status === 401) {
    await (refreshing ??= refresh().finally(() => (refreshing = null)));
    res = await send();                      // retry once; a second 401 is a real failure
  }
  return res;
}
```

Watch two hours of calls, with the access token lifetime and the refresh style changing:

```sim u07-timeline
access=15
every=4
refresh=on-401
```

### Five API calls start at once just after the access token expired. With rotation on, only the first refresh succeeds and the user is logged out. What is the client bug?
level: hard
options: Access tokens should never expire | The server should not rotate refresh tokens | Each failed call starts its own refresh, so four of them present a refresh token the first one already used | The client should retry each call five times
answer: c
1. With rotation, the first refresh marks RT1 as used and returns RT2.
2. The other four calls still hold RT1. Presenting it again looks exactly like a stolen copy being reused, so the server may revoke the family.
3. The client must share a single in-flight refresh among all callers, and wait for it. Servers often add a short grace period (a few seconds) for this case too.

### An app refreshes only after a 401, with 15-minute access tokens and a call every 4 minutes. Over 2 hours, about how many calls fail first and are retried?
level: medium
options: 0 | 7 | 30 | 120
answer: b
check: len(range(16, 121, 16))
sim: u07-timeline access=15 every=4 refresh=on-401
1. Calls go out at 4, 8, 12, 16... minutes. The first token expires at 15, so the call at 16 gets a 401, refreshes, and the new token runs from 16 to 31.
2. The next failures are at 32, 48, 64, 80, 96 and 112: one every 16 minutes, because each token starts at the call that refreshed it.
3. That is 7 failed calls (and 7 refreshes) in 120 minutes. Refreshing a little before `exp` removes the failed calls, at the cost of watching the clock.

## Where refresh tokens live

A refresh token is the most valuable token the client holds: it is a login that lasts weeks. Keep it where scripts cannot reach and where it is sent to as few places as possible:

| Client | Store the refresh token in |
| --- | --- |
| Browser app with a backend | Not in the browser at all: the backend keeps it (the BFF pattern, see [token storage](#u08)) |
| Browser single-page app | An HttpOnly, Secure, SameSite=Strict cookie, scoped to the refresh path |
| Mobile app | The iOS Keychain or the Android Keystore |
| Server or CLI | A secret manager or a file only that user can read |

```http a refresh-token cookie sent only to the refresh endpoint
Set-Cookie: __Secure-rt=rt_9QfW2kZx4pLm7TbV0sEa3NhR; Path=/auth/refresh; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000
```

The `Path=/auth/refresh` means the browser attaches this cookie to that one endpoint and nothing else, so it never rides along on ordinary API calls or appears in their logs. (A `__Host-` name would require `Path=/`, so `__Secure-` is used here.)

### Why scope a refresh-token cookie with `Path=/auth/refresh`?
level: medium
options: It makes the cookie encrypted | It makes the cookie last longer | Paths are required for HttpOnly | The browser sends it only to that endpoint, so it is not attached to every other request where it could leak or be misused
answer: d
1. A cookie is sent with every request whose path starts with the cookie's `Path`.
2. With `Path=/`, the refresh token would travel with every page load and API call, and could show up in more logs and more CSRF scenarios.
3. Scoping it to the one endpoint that needs it is the principle of least privilege applied to a cookie.

## Rotation and reuse detection

Without rotation, a refresh token is a long-lived password: copy it once, and you can get fresh access tokens for its whole life, and the server sees nothing odd. **Rotation** changes that: every refresh returns a new refresh token, and the old one is marked **used**. Every refresh token can be used exactly once.

Rotation alone helps only if the real user refreshes first. The real defence is **reuse detection**: if a refresh token that was already used shows up again, someone has a copy. The server cannot tell which caller is the thief, so it **revokes the whole family**: every refresh token descended from that login, and so every access token they could mint. Play it:

```sim u07-reuse
rotation=off
detect=off
first=attacker
step=1
```

| Rotation | Reuse detection | Attacker refreshes first | User refreshes first |
| --- | --- | --- | --- |
| Off | (not possible) | Both keep access for the token's whole life | Both keep access |
| On | Off | Attacker keeps the session; the user is logged out | Attacker is locked out |
| On | On | Family revoked: both out, user logs in again | Family revoked: both out |

On the server, a family is just a column:

```sql refresh_tokens
CREATE TABLE refresh_tokens (
  hash        TEXT PRIMARY KEY,                 -- sha256 of the token, never the token itself
  family_id   UUID NOT NULL,                    -- one per login, per device
  user_id     BIGINT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,             -- the family's absolute end, copied to each child
  used_at     TIMESTAMPTZ,
  revoked_at  TIMESTAMPTZ
);
CREATE INDEX ON refresh_tokens (family_id);
CREATE INDEX ON refresh_tokens (user_id);
```

```js the refresh endpoint, with rotation and reuse detection
app.post("/auth/refresh", async (req, res) => {
  const presented = req.cookies["__Secure-rt"];
  const { rows: [rt] } = await db.query("SELECT * FROM refresh_tokens WHERE hash = $1", [sha256(presented ?? "")]);
  if (!rt || rt.revoked_at || rt.expires_at < new Date()) return res.status(401).end();

  // mark it used, atomically: only one request can win
  const { rowCount } = await db.query("UPDATE refresh_tokens SET used_at = now() WHERE hash = $1 AND used_at IS NULL", [rt.hash]);
  if (rowCount === 0) {                          // already used: someone holds a copy
    await db.query("UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1", [rt.family_id]);
    await alertUser(rt.user_id, "We signed you out of a device because your session was used twice.");
    return res.status(401).end();
  }

  const user = await findUser(rt.user_id);
  if (!user?.active) return res.status(401).end();

  const next = "rt_" + crypto.randomBytes(32).toString("base64url");
  await db.query(
    "INSERT INTO refresh_tokens (hash, family_id, user_id, expires_at) VALUES ($1, $2, $3, $4)",
    [sha256(next), rt.family_id, rt.user_id, rt.expires_at],   // same family, same absolute end
  );
  res.cookie("__Secure-rt", next, { httpOnly: true, secure: true, sameSite: "strict", path: "/auth/refresh", expires: rt.expires_at });
  res.json({ access_token: await issueAccessToken(user), token_type: "Bearer", expires_in: 900 });
});
```

> tip Grace period: real networks drop responses. If the refresh succeeded but the reply was lost, the client retries with the old token and would trip reuse detection. Many servers accept the just-used token again for a few seconds and return the same new token, rather than revoking the family.

> remember The current rule: OAuth's security best practice (RFC 9700, 2025) says refresh tokens given to public clients, such as browser and mobile apps, must be either sender-constrained (DPoP, mTLS) or rotated with reuse detection.

### With rotation and reuse detection on, an attacker steals RT1 and uses it before the user does. What happens next?
level: medium
options: The attacker keeps access for 30 days | The attacker gets RT2; when the user's app later presents RT1, reuse is detected and the whole family, including RT2, is revoked | The user's app keeps working normally | The server bans the attacker's IP only
answer: b
sim: u07-reuse rotation=on detect=on first=attacker step=4
1. The attacker's refresh succeeds: they get a new access token and RT2, and RT1 is marked used.
2. Later the user's app refreshes with RT1, the only token it has. RT1 was already used, so the server knows a copy exists.
3. The server revokes the family: RT2 stops working, so the attacker's chain ends. The user logs in again and starts a fresh family.

### With rotation on but no reuse detection, the attacker refreshes first. Why is this the worst of the rotation cases?
level: hard
options: The attacker's token expires sooner | The access token becomes permanent | The server revokes everything | The attacker now holds the only live token in the chain, and the real user is the one refused, so the theft looks like an ordinary logout
answer: d
sim: u07-reuse rotation=on detect=off first=attacker step=4
1. The attacker's refresh rotates RT1 into RT2, which only the attacker holds.
2. The user's next refresh with RT1 is refused as already used, so the user sees "please log in again" and does.
3. That new login starts a new family; the attacker's family is untouched and carries on until its absolute expiry. Reuse detection is what turns the refusal into a revocation.

## Revoking tokens

Revoking a **refresh token** is easy: it is a row; set `revoked_at`. Revoking **access tokens** depends on their kind:

- **Opaque access tokens**: delete or mark the record. Instant.
- **JWT access tokens**: nothing to delete. Choose a strategy:

```sim u07-revoke
strategy=wait-for-exp
access=15
```

| Strategy | How | Instant | Cost |
| --- | --- | --- | --- |
| Short lifetime | Stop issuing new tokens; wait for `exp` | No: up to one lifetime | None |
| Deny list by `jti` | Store revoked `jti`s in Redis with a TTL equal to their remaining life; every API checks | Yes | A lookup per request, a small list |
| Token version | `token_version` on the user and in each token; bump it to revoke all of a user's tokens | Yes | A cached lookup of the user per request |
| Introspection | Ask the auth server about every token | Yes | A network call per request (cache it) |

```js deny list and token version checks, after the signature check
async function notRevoked(payload) {
  if (await redis.exists(`deny:jti:${payload.jti}`)) return false;           // one token revoked
  const version = await cachedUserVersion(payload.sub);                        // all of a user's tokens
  return payload.ver === version;
}

// revoke one token for the rest of its life
await redis.set(`deny:jti:${jti}`, "1", { EX: Math.max(1, exp - Math.floor(Date.now() / 1000)) });
```

### Why can deny-list entries for JWTs be deleted after a while?
level: medium
options: Redis forgets them anyway | Deny lists only last one day by law | Once a token's exp has passed, it is refused by the expiry check, so its deny-list entry is no longer needed | Because the jti is reused
answer: c
1. A deny list exists only to refuse tokens that would otherwise still pass the signature and expiry checks.
2. After `exp`, the expiry check refuses the token by itself.
3. So each entry needs to live only for the token's remaining lifetime: setting that as the Redis TTL keeps the list small, roughly the number of tokens revoked within one access-token lifetime.

### To log out one user right away, a developer proposes changing the JWT signing key. What is wrong with that?
level: easy
options: It works, but it invalidates every token of every user, logging the whole service out | Nothing, it is the standard way | Signing keys cannot be changed | It only affects refresh tokens
answer: a
1. Every access token was signed with that key, whoever it belongs to.
2. Removing the key makes every signature fail, so every user is logged out at once and every client refreshes at the same moment.
3. Keep key rotation for its real job (routine rotation, or a leaked key) and use a token version or deny list for one user.

## Logout, sliding sessions and many devices

**Logout with JWTs** means three things:

1. Revoke the refresh token (or its whole family) on the server, so no new access tokens can be made.
2. Clear the tokens on the client: drop the access token from memory, clear the refresh cookie.
3. Optionally deny list the current access token's `jti`, if even a few minutes of leftover access matters.

**Sliding sessions**: a refresh token can carry two clocks, exactly like a session ([session timeouts](#u04)). Each refresh can push the **idle** limit forward (for example, unused for 14 days means log in again), while the **absolute** limit from the original login (for example 90 days) never moves. Copy the family's absolute end into each new refresh token so rotation cannot extend it.

**Many devices**: each login on each device starts its own family. That gives you, almost for free:

- a "where you are signed in" page (one row per family, with the device and last use);
- "sign out of this device" (revoke one family) and "sign out everywhere" (revoke every family of the user, and bump the token version);
- automatic sign-out of every other device when the password changes.

### On each rotation, the server gives the new refresh token a fresh 30-day expiry. Why is that a problem?
level: medium
options: Tokens get longer each time | A stolen family can be kept alive forever by refreshing at least once a month, so there is no absolute end | The access token expires sooner | Reuse detection stops working
answer: b
1. Rotation creates a new refresh token on every use; if each one starts a new 30-day clock, the family never ends while it is used.
2. That is a sliding expiry with no absolute limit: an attacker with a working copy can refresh forever.
3. Copy the family's absolute end (fixed at login) into every new token, and let only the idle limit slide.

### A user clicks "sign out of all devices". Access tokens are 10-minute JWTs, refresh tokens are rotated and stored per family. What must the server do so that no device has access after at most 10 minutes, and none at all if needed?
level: hard
options: Nothing, tokens expire | Change the JWT signing key | Delete the user's cookies on the server | Revoke every refresh-token family of the user; for zero delay also bump the user's token version (or deny list live jti values)
answer: d
sim: u07-revoke strategy=token-version access=10
1. Revoking every family stops any device from getting new access tokens, so all access ends within one access-token lifetime, 10 minutes.
2. For instant effect, bump `token_version`: every API comparing versions refuses the old tokens at once.
3. Changing the signing key would also work, but it logs out every user of the service, not just this one.

## Interview questions

### Why use both access tokens and refresh tokens? *
level: easy
They split two jobs that need opposite properties:

- The **access token** goes to every API on every call, so it is exposed often. Keep it short-lived (5 to 15 minutes) and cheap to check (often a JWT with no lookup).
- The **refresh token** goes only to the auth server, rarely. It can live for days or weeks because it is stored more carefully, checked against the database on every use, rotated, and revocable at once.

The result: a leaked access token is useful for minutes; bans and role changes reach APIs within one access-token lifetime; and the user stays logged in for weeks without typing a password.

### Explain refresh token rotation and reuse detection. *
level: medium
- **Rotation**: every successful refresh returns a new refresh token and marks the old one used. Each refresh token works exactly once.
- **Reuse detection**: if a used refresh token is presented again, two parties hold copies of it. The server cannot tell which one is the thief, so it **revokes the whole token family** (every token descended from that login), forcing a fresh login.

```sim u07-reuse
rotation=on
detect=on
first=attacker
step=3
```

Details an interviewer likes: store tokens hashed with a `family_id`; mark "used" atomically (`UPDATE ... WHERE used_at IS NULL`); copy the family's absolute expiry so rotation cannot extend it forever; allow a few seconds of grace for retries and lost responses; and on the client, share one in-flight refresh so parallel 401s do not look like reuse. RFC 9700 requires rotation or sender-constrained refresh tokens for public clients.

### How do you revoke a JWT? *
level: medium
You cannot delete it, because the server keeps nothing. Choose by how fast revocation must be:

| Need | Approach |
| --- | --- |
| Within minutes is fine | Short access tokens; revoke the refresh token so no new ones are issued |
| One token, now | Deny list its `jti` in Redis with TTL = remaining life; every API checks |
| All of a user's tokens, now | `token_version` on the user and in the token; bump it |
| Everything, always central | Opaque tokens or introspection |

Say the trade-off: any instant revocation adds a lookup per request, so cache it, and accept the lookup only where the business needs it. Rotating the signing key revokes everything for everyone: an emergency tool, not a logout button.

### How does logout work in a JWT-based system?
level: medium
1. The client calls `POST /auth/logout`.
2. The server revokes the refresh token, or its whole family, so no new access tokens can be issued; it clears the refresh cookie (`Max-Age=0`, same path).
3. The client drops the access token from memory.
4. If even a few minutes of leftover access is too much, the server also deny lists the current access token's `jti` until its `exp`.

"Log out everywhere" revokes every family of the user and bumps their token version. Without step 2, "logout" only forgets the token on one device while a copy keeps working.

### Where would you store refresh tokens in a web app and in a mobile app?
level: medium
- **Web app with a server**: keep tokens on the server (a backend for frontend) and give the browser only an HttpOnly session cookie. Nothing token-shaped is in reach of JavaScript.
- **Single-page app without a server**: an HttpOnly, Secure, SameSite=Strict cookie scoped to the refresh path (`Path=/auth/refresh`), set by your auth API on the same site; access token in memory only.
- **Mobile**: the iOS Keychain or the Android Keystore (a Keystore key encrypting the stored token), never plain preferences or files.
- **Never**: `localStorage` for refresh tokens, URLs, or logs.

Combine with rotation and reuse detection, and an absolute lifetime. See [token storage](#u08).

### What lifetimes would you choose for access and refresh tokens?
level: medium
Typical starting points, tuned to risk:

| Token | Normal app | High-risk (banking, admin) |
| --- | --- | --- |
| Access token | 5 to 15 min | 1 to 5 min |
| Refresh token, idle | 7 to 30 days | hours, or none (log in each time) |
| Refresh token, absolute | 30 to 90 days | 8 to 24 h |

Reasons to mention: access lifetime is the revocation delay and the theft window; the idle limit ends abandoned devices; the absolute limit caps any stolen family; step-up authentication (asking for the password or a passkey again) protects risky actions regardless of token age.

### Your SPA logs users out randomly, more often on slow networks. Tokens rotate with reuse detection. What do you suspect?
level: hard
Reuse detection is firing on **legitimate** traffic. Likely causes:

- **Parallel refreshes**: several 401s each start a refresh; all but one present a just-used token. Fix: a single shared in-flight refresh on the client.
- **Several tabs** each refreshing on their own. Fix: coordinate across tabs (a `BroadcastChannel` or Web Locks), or keep refresh in a cookie handled by one endpoint.
- **Lost responses**: the server rotated, but the reply never arrived; the client retries with the old token. Fix: a short grace window that returns the same new token for a retried old one.
- **Clock and expiry bugs**: refreshing too late, after the absolute end.

Check the server logs for reuse events by family and time between the two uses: seconds apart from the same device means a client bug, not theft.

### What are sender-constrained tokens, and why do they matter?
level: hard
A bearer token works for anyone who holds it. A **sender-constrained** token works only for the client that holds a particular private key:

- **DPoP** (RFC 9449): the client makes a key pair, and with each request sends a `DPoP` header, a small JWT signed with its private key covering the method, URL and time. The access token carries a hash of the public key (`cnf.jkt`), so a stolen token without the private key is useless.
- **mTLS** (RFC 8705): the token is bound to the client's TLS certificate.

They matter most for refresh tokens and high-value APIs (open banking, FAPI profiles). They do not help if the attacker controls the client itself (XSS running inside your page can use the key), but they stop tokens stolen from logs, backups or network captures.
