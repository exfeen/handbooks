title: OAuth 2.0, Letting Apps Act for You

OAuth 2.0 lets one app use another service on your behalf without ever seeing your password. You approve a limited set of permissions once, and the app gets a token that can do only that, only for a while, and can be taken back.

## Cheat sheet

| Term | What it means |
| --- | --- |
| OAuth 2.0 | A standard for **delegated access**: an app gets a token to call an API for a user, instead of the user's password |
| Resource owner | The user who owns the data and says yes or no |
| Client | The app that wants access (a web app, a mobile app, a CLI) |
| Authorization server | Signs the user in, asks for consent and issues tokens (`accounts.google.com`, `github.com/login/oauth`) |
| Resource server | The API that holds the data and accepts the tokens |
| Scope | A named permission the app asks for, like `photos.read` or `repo` |
| Grant | A way of getting a token: authorization code, client credentials, device code, refresh token |
| Authorization code | A short-lived, one-time code sent back through the browser, swapped for tokens on the back channel |
| Access token | What the app sends to the API: `Authorization: Bearer <token>`; short-lived (minutes to an hour) |
| Refresh token | A longer-lived token used only at the token endpoint to get new access tokens |
| `redirect_uri` | Where the authorization server sends the browser back to; must exactly match a registered value |
| `state` | A random value the app sends and checks on return, to stop login CSRF |
| PKCE | Proof Key for Code Exchange: a secret `code_verifier` whose hash (`code_challenge`, method `S256`) is sent first |
| Public vs confidential client | A public client cannot keep a secret (mobile, SPA); a confidential one can (a server) |
| Implicit and password grants | Old grants, **deprecated**; removed in OAuth 2.1 |
| OAuth 2.1 | The cleaned-up version: code flow with PKCE for everyone, exact redirect matching, no implicit or password grant |

> remember Words first: **delegated access** means you let someone act for you within limits, like giving a valet a car key that opens the door but not the boot. An **endpoint** is one URL of a server that does one job, like `/authorize` or `/token`. The **front channel** is anything that passes through the browser (URLs, redirects), which leaks easily; the **back channel** is a direct server to server HTTPS call that the browser never sees. A **client secret** is a password for the app itself, not for the user. **Consent** is the screen where the user approves what the app asks for.

## The problem: access without your password

Say you use a printing site, PrintMe, and want it to print photos stored in your photo service. PrintMe needs to read your photos. Before OAuth, the only way was to type your photo service password into PrintMe. That is the **password anti-pattern**, and everything about it is bad:

- PrintMe gets **full power**: it can delete photos, read email, change your password. You only wanted printing.
- PrintMe **stores your password**. If PrintMe is hacked, your account is gone.
- You **cannot take back** access from PrintMe alone. The only way is to change your password, which breaks every other app too.
- Your photo service cannot add **MFA** or tell PrintMe's logins apart from yours.

OAuth fixes this with a **token** instead of a password. The user signs in at the photo service itself, sees "PrintMe wants to see your photos", and clicks Allow. PrintMe gets a token that is:

| Password given to the app | OAuth token |
| --- | --- |
| Can do everything you can | Can do only the **scopes** you approved |
| Works until you change it | **Expires**, often within an hour |
| Shared with every app you gave it to | **One per app**, revoked on its own |
| The app sees it | The app never sees your password |

Think of a hotel key card. The front desk (the authorization server) checks who you are once, then hands out a card that opens one room, for the length of your stay, and can be cancelled at the desk. The door (the API) only checks the card.

> trap OAuth is not a login protocol: OAuth answers "may this app access this data?", not "who is this user?". An access token is meant for an API, and the app is not supposed to read meaning into it. Signing users in is the job of OpenID Connect, which is built on top of OAuth: see [OpenID Connect and SSO](#u10).

### A user typed their email password into a third-party calendar app so it could read their calendar. Which problem would OAuth have avoided?
level: easy
options: The app's requests would have been faster | The user would not need an account | The app would only get calendar access, could be cut off alone, and would never hold the password | The calendar data would be encrypted
answer: c
1. With the password, the app can do everything the user can, keeps a copy of the password, and can only be cut off by changing it.
2. With OAuth, the app gets a token limited to the calendar scope, which expires and can be revoked for that one app.
3. Speed and encryption have nothing to do with it, and the user still needs an account at the calendar service.
why: OAuth replaces "share your password" with "approve a limited, revocable token".

### Which statement about OAuth 2.0 is true?
level: medium
options: It lets an app get limited access to an API on a user's behalf | It tells the app who the user is, through the access token | It is mainly a way to check a user's password | It encrypts data between the app and the API
answer: a
1. OAuth is about **authorization**: an app is granted access to a resource on the user's behalf.
2. The access token is meant for the API. Its format is not defined by OAuth, and the app is not meant to read identity from it; identity is what OpenID Connect adds with the ID token.
3. Encryption on the wire is TLS's job; OAuth does not encrypt anything itself.
trap: "Log in with OAuth" really means "log in with OpenID Connect", which runs on top of OAuth.

## The four roles

Every OAuth story has the same four parties. Learn them once and every flow reads the same way.

| Role | In the PrintMe story | What it does |
| --- | --- | --- |
| Resource owner | You | Owns the photos, approves or denies access |
| Client | PrintMe | Wants to call the API for you |
| Authorization server | `auth.photos.example` | Signs you in, shows consent, issues tokens |
| Resource server | `api.photos.example` | Holds the photos, checks tokens on every request |

The authorization server has two main endpoints:

- `/authorize`: the browser is sent here. It is the **front channel**: the user signs in and consents, and the browser is redirected back to the app.
- `/token`: the app calls this directly, server to server. It is the **back channel**: codes and refresh tokens are swapped for tokens here.

Before any of this, the developer **registers** the app with the authorization server and gets:

- a `client_id`, which is public, like a username for the app;
- a `client_secret`, only for **confidential clients**, the apps that run on a server where users cannot read the code;
- one or more registered `redirect_uri` values, the only places codes may be sent.

A **public client** is any app whose code runs on the user's device: a mobile app, a desktop app, a single-page app (SPA) in the browser. Anyone can unpack it and read any "secret" inside, so it has no secret at all. That is why public clients need PKCE, which you will meet below.

> tip Big providers play two roles at once: Google's `accounts.google.com` is the authorization server, and `www.googleapis.com` hosts many resource servers (Calendar, Drive, Gmail). In your own system, the authorization server is often a product like Auth0, Okta, Keycloak or Cognito, and your APIs are the resource servers.

### A mobile app ships with `client_secret=abc123` inside its code. What is wrong?
level: medium
options: Nothing, as long as the app uses HTTPS | Secrets must be sent in the URL, not the body | The secret is too short but otherwise fine | Anyone can extract the secret from the app, so it proves nothing; a mobile app is a public client and should use PKCE instead
answer: d
1. A mobile app is installed on millions of phones; its files can be unpacked and the string read in minutes.
2. A secret that everyone can read cannot prove that a request came from the real app.
3. So mobile apps, desktop apps and SPAs are **public clients**: no secret, and they use the authorization code flow with PKCE.
why: Confidential means "runs where users cannot see the code", which in practice means your server.

## Scopes and consent

A **scope** is a short string that names one permission. The app lists the scopes it wants in the `scope` parameter, separated by spaces:

| Provider | Example scopes |
| --- | --- |
| Google | `openid email profile`, `https://www.googleapis.com/auth/calendar.readonly` |
| GitHub | `read:user`, `repo`, `public_repo`, `workflow` |
| Your own API | `orders:read`, `orders:write`, `invoices:read` |

The authorization server turns the scopes into plain words on the **consent screen**. Whatever the user approves is written into the token (or stored next to it), and the resource server checks it on every call. If the token lacks the scope, the API answers `403` with a hint:

```http a call without the right scope
GET /photos/123 HTTP/1.1
Host: api.photos.example
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...

HTTP/1.1 403 Forbidden
WWW-Authenticate: Bearer error="insufficient_scope", scope="photos.read"
```

Tap the scopes PrintMe asks for and watch the consent screen and the token's power change:

```sim u09-scopes
scopes=profile,photos.read,contacts.read
```

Good scope habits:

- **Least privilege**: ask for the smallest set that does the job. Users deny scary consent screens, and a leaked token can only do what its scopes allow.
- **Incremental authorization**: ask for more only when the user reaches the feature that needs it ("connect your calendar" asks for calendar scope then, not at sign-up).
- **Read and write separately**: `orders:read` and `orders:write`, so reporting tools never get write power.
- The user may approve **fewer** scopes than asked. Always read the `scope` in the token response and handle a missing one.

> trap Scopes are not user permissions: a scope limits what the **app** may do for the user. It never lets the app do more than the user could. If an intern's token has `invoices:write`, your API must still check that the intern may edit that invoice. See [Authorization](#u12).

### PrintMe only needs to print photos. Which scope request is best?
level: easy
options: `photos.read photos.write contacts.read` | `photos.read` | `photos.write` | All scopes, to avoid asking twice later
answer: b
sim: u09-scopes scopes=photos.read
1. Printing needs to read photos, nothing more.
2. `photos.write` would let a leaked token delete photos, and `contacts.read` has nothing to do with printing.
3. Asking for everything up front makes the consent screen scary and the token dangerous; ask for more later if a feature needs it.
why: Least privilege: the smallest set of scopes that does the job.

### A token has scope `orders:read`. The user who approved it is an admin. The app calls `DELETE /orders/7`. What should the API answer?
level: medium
options: 200, because the user is an admin | 403, because the token was not granted a scope that allows deleting | 401, because the token is invalid | 404, to hide that the order exists
answer: b
1. The token is valid, so this is not a 401 (that means "who are you?": missing, expired or bad token).
2. The user could delete orders, but they only delegated `orders:read` to this app.
3. What the app may do is the overlap of the user's own rights and the granted scopes, so the answer is 403, ideally with `error="insufficient_scope"`.
why: Scopes narrow the user's power for one app; they never add to it.

## The authorization code flow, step by step

This is **the** OAuth flow. Every app type uses it today: server-rendered web apps, SPAs, mobile and desktop apps. Step through it:

```sim flow
title=authorization code flow with PKCE
parties=Browser|PrintMe|Auth server|Photos API
steps=Browser>PrintMe: clicks Connect photos :: The user is on printme.example and clicks the button.|PrintMe: makes state + verifier :: The app makes two random values and keeps them in the user's session: state (against CSRF) and code_verifier (for PKCE). It hashes the verifier into code_challenge.|PrintMe>>Browser: 302 to /authorize :: The app redirects the browser to the authorization server with response_type=code, client_id, redirect_uri, scope, state, code_challenge and code_challenge_method=S256.|Browser>Auth server: GET /authorize?... :: The browser follows the redirect. Now the user talks to the authorization server directly; PrintMe is out of the picture.|Auth server>>Browser: sign in + consent page :: If needed the user signs in here, with MFA if it is on. PrintMe never sees the password. Then the consent screen lists the scopes.|Browser>Auth server: Allow :: The user approves. The server stores the code_challenge with the new code.|Auth server>>Browser: 302 callback?code&state :: The server redirects to the registered redirect_uri with a one-time code that expires in about a minute, and the same state.|Browser>PrintMe: GET /callback?code&state :: The browser brings the code to the app.|PrintMe: state matches session? :: If the state is not the one in this user's session, the app stops. Otherwise it deletes the stored state so it cannot be used twice.|PrintMe>Auth server: POST /token code + verifier :: Back channel: a direct HTTPS call. It sends the code, the redirect_uri, the code_verifier and the client's own credentials if it has any.|Auth server: SHA256(verifier) = challenge? :: The server hashes the verifier and compares. It also checks the code is unused, unexpired, and was issued to this client for this redirect_uri.|Auth server>>PrintMe: access + refresh token :: JSON: access_token, token_type Bearer, expires_in, refresh_token and the scope actually granted.|PrintMe>Photos API: Authorization: Bearer ... :: The app calls the API with the access token in the header.|Photos API>>PrintMe: 200 photos :: The API checks the token's signature or asks the auth server, then its expiry, audience and scope, and returns the data.
```

Here are the real messages. First the app sends the browser to the authorization server:

```http 1. the redirect to /authorize (line breaks added)
HTTP/1.1 302 Found
Location: https://auth.photos.example/authorize?
    response_type=code
    &client_id=printme
    &redirect_uri=https%3A%2F%2Fprintme.example%2Fcallback
    &scope=photos.read
    &state=af0ifjsldkj
    &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
    &code_challenge_method=S256
```

After the user clicks Allow, the authorization server sends the browser back:

```http 2. back to the app with a code
HTTP/1.1 302 Found
Location: https://printme.example/callback?code=SplxlOBeZQQYbYS6WxSbIA&state=af0ifjsldkj
```

The app swaps the code on the back channel:

```http 3. the token request, server to server
POST /token HTTP/1.1
Host: auth.photos.example
Authorization: Basic cHJpbnRtZTpzM2NyM3Q=
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code&code=SplxlOBeZQQYbYS6WxSbIA
&redirect_uri=https%3A%2F%2Fprintme.example%2Fcallback
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

```http 4. the tokens
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: no-store

{"access_token":"eyJhbGciOiJSUzI1NiIs...","token_type":"Bearer","expires_in":3600,
 "refresh_token":"8xLOxBtZp8","scope":"photos.read"}
```

The `Authorization: Basic` header is the client authenticating itself: `base64(client_id:client_secret)`. A public client sends `client_id` in the body instead, with no secret, and relies on PKCE.

**Why two steps, a code and then a token?** Everything in the front channel passes through the browser, where it can end up in history, server logs, `Referer` headers, browser extensions or a malicious app. So the front channel only carries a **code** that is:

- **one-time**: a second use fails (and good servers then revoke the tokens from the first use);
- **short-lived**: seconds to a few minutes;
- **useless alone**: swapping it needs the client secret or the PKCE verifier, or both.

The real tokens travel only on the back channel, straight from the authorization server to the app over TLS.

Here is the app's side in Express. It uses the session from [Sessions](#u04) to remember the state and verifier between the two requests:

```js routes/oauth.js
import crypto from "node:crypto";
const b64url = (buf) => buf.toString("base64url");

app.get("/connect", (req, res) => {
  const state = b64url(crypto.randomBytes(16));
  const verifier = b64url(crypto.randomBytes(32));            // 43 characters
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  req.session.oauth = { state, verifier };
  const url = new URL("https://auth.photos.example/authorize");
  url.search = new URLSearchParams({
    response_type: "code", client_id: "printme", scope: "photos.read",
    redirect_uri: "https://printme.example/callback",
    state, code_challenge: challenge, code_challenge_method: "S256",
  });
  res.redirect(url.toString());
});

app.get("/callback", async (req, res) => {
  const saved = req.session.oauth;
  delete req.session.oauth;                                    // one use only
  if (!saved || req.query.state !== saved.state) return res.status(400).send("bad state");
  if (req.query.error) return res.status(400).send(req.query.error);   // e.g. access_denied
  const r = await fetch("https://auth.photos.example/token", {
    method: "POST",
    headers: { Authorization: "Basic " + Buffer.from(`printme:${process.env.CLIENT_SECRET}`).toString("base64") },
    body: new URLSearchParams({
      grant_type: "authorization_code", code: req.query.code,
      redirect_uri: "https://printme.example/callback", code_verifier: saved.verifier,
    }),
  });
  if (!r.ok) return res.status(502).send("token exchange failed");
  const tokens = await r.json();
  await saveTokensForUser(req.session.userId, tokens);       // server side, never in the browser
  res.redirect("/print");
});
```

> tip Errors come back the same way: if the user clicks Deny, the browser returns to `/callback?error=access_denied&state=...`. Handle it with a friendly page, not a crash.

Order the flow yourself:

```sim arrange
items=App redirects to /authorize|User signs in and consents|Code comes back to redirect_uri|App checks state|App posts code + verifier to /token|App calls the API with the token
lines=yes
```

### In the authorization code flow, why does the authorization server send a code to the browser instead of the access token itself?
level: medium
options: Codes are shorter, so URLs stay small | It saves one round trip | Access tokens cannot be put in URLs because of their length | The browser path leaks easily, so it carries only a one-time, short-lived code that is useless without the client's secret or PKCE verifier; the token goes on the back channel
answer: d
1. Anything in a redirect URL can end up in browser history, logs, `Referer` headers or the hands of a malicious app.
2. A code is single-use, expires in moments and can only be swapped by the party that proves it is the right client (secret) or the same flow (PKCE verifier).
3. The tokens then travel straight from the authorization server to the app over TLS, never through the browser.
4. It actually costs an extra round trip; security, not speed, is the reason.

### Put the steps of the authorization code flow in order.
level: easy
options: Redirect to /authorize, consent, code back to redirect_uri, token request, API call | Token request, consent, redirect to /authorize, API call | Consent, token request, redirect to /authorize, API call | API call, redirect to /authorize, consent, token request
answer: a
1. The app first sends the browser to `/authorize` with its client_id, scopes, state and code_challenge.
2. The user signs in and consents at the authorization server.
3. The server redirects back to the registered `redirect_uri` with a code and the state.
4. The app swaps the code for tokens at `/token`, then calls the API with the access token.

## state: stopping login CSRF

The callback URL is just a URL, so an attacker can make a victim's browser visit it. The attack, called **login CSRF** or **account linking CSRF**:

1. The attacker starts "connect your cloud drive" at the real app in their own browser, signs in to **their own** drive account, and stops before the callback. They now hold a valid code for their own account.
2. They trick the victim into loading `https://app.example/callback?code=ATTACKERS_CODE` (a hidden image is enough).
3. Without a check, the app swaps the code and links the **attacker's** drive to the **victim's** app account. Everything the victim saves now lands in the attacker's drive.

The fix is `state`: a random, unguessable value made when this user starts the flow, stored in their session, sent to `/authorize`, and compared when the callback arrives. The attacker's forged callback carries no state, or the wrong one, so the app stops. It is the same idea as a CSRF token: see [CSRF](#s04).

> tip Carrying data in state: it can hold a little data, like where to send the user afterwards, but keep it random and check it. Never trust a return URL inside it without checking it against a list of your own paths, or you build an [open redirect](#s07).

### An app's /callback works even when it never sent a `state`. What can an attacker do?
level: medium
options: Read the victim's access token from the URL | Change the scopes on the consent screen | Make the victim's browser finish a flow with the attacker's code, linking the attacker's account to the victim's session | Nothing, PKCE alone always covers this
answer: c
1. The callback accepts any code that arrives, from any flow.
2. The attacker gets a code for their own account, then makes the victim's browser load the callback with it.
3. The app links the attacker's account to the victim's session, so the victim's data flows to the attacker.
4. PKCE also blocks this when the app binds the verifier to the session, but `state` is the classic defence and you should use both.
why: state ties a callback to the browser session that started the flow.

## PKCE: proof the same app finishes the flow

A public client has no secret. So what stops someone who copies its authorization code from swapping it for tokens? Codes do get copied:

- On phones, the redirect often goes to a custom scheme like `com.printme:/callback`. **Another app** can register the same scheme and receive the code.
- Codes leak through logs, proxies, browser history and `Referer` headers.

**PKCE** (said "pixy", RFC 7636) closes the hole with a secret the app makes fresh for each login:

1. The app makes a random `code_verifier`: 43 to 128 characters (32 random bytes in base64url gives 43).
2. It works out `code_challenge = BASE64URL(SHA256(code_verifier))` and sends the challenge with `code_challenge_method=S256` to `/authorize`.
3. The authorization server stores the challenge with the code it issues.
4. At `/token`, the app sends the `code_verifier`. The server hashes it and compares with the stored challenge.

Anyone who sees the front channel sees the code and the challenge, but not the verifier, and a hash cannot be run backwards. So the code alone is worthless.

Play the attacker. Switch PKCE on and off, make the app public or confidential, and try two attacks: redeeming the stolen code yourself, or **injecting** it into your own login at the real app:

```sim u09-pkce
pkce=off
client=public
attack=redeem
```

The second attack is why PKCE is now recommended for **every** client, confidential ones too. A client secret stops a thief from redeeming a code directly, but not from injecting a victim's code into a fresh login at the real app, because then the real app redeems it with its own secret. PKCE stops both, because the verifier belongs to the session that started the flow.

In a browser, the app makes the pair with the Web Crypto API:

```js pkce.js, in the browser
function b64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function makePkce() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return { verifier, challenge: b64url(new Uint8Array(hash)) };
}
```

> trap Avoid `code_challenge_method=plain`: with `plain`, the challenge is the verifier itself, so anyone who sees the `/authorize` URL has it. It exists only for devices that cannot do SHA-256, which today is none. Use `S256`.

### A mobile app uses the code flow without PKCE. A malicious app on the same phone registers the same URL scheme and receives the code. What happens?
level: medium
options: Nothing, codes only work in the browser that asked | The code expires before it can be used | The authorization server spots a different phone and refuses | The malicious app swaps the code for tokens, because a public client has no secret to stop it
answer: d
sim: u09-pkce pkce=off client=public attack=redeem
1. The token request for a public client needs only the code, the redirect_uri and the public client_id.
2. The malicious app has all three, so it gets the user's tokens.
3. With PKCE it would also need the verifier, which never left the real app.
why: PKCE makes a stolen code useless without the secret the real app made for that one login.

### Which value does the app send to /authorize, and which one to /token?
level: easy
options: The verifier to /authorize, the challenge to /token | The challenge to /authorize, the verifier to /token | Both to /authorize | The challenge to both
answer: b
1. The **challenge** is a hash and safe to expose, so it goes in the front channel, to `/authorize`.
2. The **verifier** is the secret, so it is only revealed at the end, on the back channel, to `/token`.
3. The server hashes the verifier and checks it matches the challenge it stored.
shortcut: The hash goes first, the secret goes last.

### A confidential web app with a client secret skips PKCE. An attacker steals a victim's code and pastes it into the callback of their own login at that app. What happens?
level: hard
options: The token endpoint refuses because the attacker lacks the client secret | The state check stops it | The app redeems the code with its own secret, and the attacker is signed in as the victim | The code is bound to the victim's IP address
answer: c
sim: u09-pkce pkce=off client=confidential attack=inject
1. The attacker never calls the token endpoint; the real app does, with its real secret, so the secret check passes.
2. The state in the callback is the attacker's own valid state, so that check passes too.
3. Nothing ties the code to the session that is redeeming it, so the app gets the victim's tokens for the attacker's session.
4. With PKCE, the app would send the verifier from the attacker's session, which does not match the victim's challenge, and the server would refuse.
why: This "code injection" attack is why current guidance (RFC 9700 and OAuth 2.1) asks for PKCE on every client.

## Refresh tokens

Access tokens are short-lived on purpose: if one leaks, it is useful for minutes, not months. To avoid sending the user through the flow every hour, the authorization server can also return a **refresh token**. The app keeps it safe and swaps it for a new access token when the old one runs out:

```http refreshing
POST /token HTTP/1.1
Host: auth.photos.example
Authorization: Basic cHJpbnRtZTpzM2NyM3Q=
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token&refresh_token=8xLOxBtZp8
```

Rules that matter:

- A refresh token is only ever sent to the **authorization server**, never to an API.
- For public clients, use **refresh token rotation**: every refresh returns a new refresh token and the old one dies. If an old one is ever used again, someone copied it, so the server revokes the whole family.
- Some providers only return one if you ask: `offline_access` scope in OpenID Connect, `access_type=offline` at Google.
- Revoking access means revoking the refresh token (RFC 7009 `/revoke` endpoint). Already issued access tokens live until they expire, which is another reason to keep them short.

The details, with a simulation of rotation, are in [Refresh tokens](#u07), and where to keep them is in [Token storage](#u08).

### Why give out a 10 minute access token and a 30 day refresh token, instead of one 30 day access token?
level: medium
options: A leaked access token is only useful for minutes, and the long-lived refresh token is only shown to the authorization server, which can check revocation each time | Refresh tokens are encrypted and access tokens are not | APIs cannot read tokens older than 10 minutes | It halves the number of requests
answer: a
1. The access token is sent on every API call to many servers, so it is the one most likely to leak. Keeping it short limits the damage.
2. The refresh token goes to one place, the authorization server, which checks it is still valid and not revoked every time it is used.
3. So access can be taken away within minutes, without making the user sign in every 10 minutes.

## Client credentials: machine to machine

Sometimes there is no user at all: a nightly billing job calls the invoices API, or one service calls another. The **client credentials** grant is for that. The app authenticates as itself and gets a token for its own access:

```bash a service getting its own token
curl -s https://auth.example.com/oauth/token \
  -u "billing-job:$CLIENT_SECRET" \
  -d grant_type=client_credentials \
  -d scope="invoices:read"
# {"access_token":"eyJ...","token_type":"Bearer","expires_in":3600}
```

- No browser, no consent, no refresh token: when it expires, the service simply asks again.
- The token stands for the **service**, so give each service its own client and only the scopes it needs.
- A stronger option than a shared secret is a signed JWT assertion (`private_key_jwt`) or **mutual TLS**, so no secret is sent at all. [Designing auth for production](#u13) shows where this fits.

### A cron job needs to call your reports API every night. No user is involved. Which grant fits?
level: easy
options: Authorization code with PKCE | Client credentials | Device code | Implicit
answer: b
1. There is no user to sign in or consent, so any flow with a browser does not fit.
2. Client credentials lets the job authenticate as itself (secret, signed assertion or mTLS) and get a token for its own scopes.
3. Implicit is deprecated, and device code is for a user on a second screen.

## Device code: TVs, consoles and CLIs

A smart TV or a command line tool cannot easily show a login page, and typing a password with a TV remote is painful. The **device authorization grant** (RFC 8628) lets the user approve on their phone or laptop instead:

```sim flow
title=device authorization grant on a TV
parties=TV|Auth server|Phone
steps=TV>Auth server: POST /device_authorization :: The TV sends its client_id and the scopes it wants.|Auth server>>TV: device_code + user_code :: Also verification_uri (like example.com/device), expires_in (say 900 s) and interval (say 5 s).|TV: shows WDJB-MJHT and URL :: The TV shows the short code and the address, often as a QR code too.|TV>Auth server: POST /token, polling :: grant_type=urn:ietf:params:oauth:grant-type:device_code with the device_code.|Auth server>>TV: authorization_pending :: Not yet. The TV waits at least interval seconds; if it polls too fast it gets slow_down.|Phone>Auth server: opens URL, types the code :: The user signs in on the phone, with MFA, where typing is easy.|Phone>Auth server: Allow :: The user checks it is the right device and approves the scopes.|TV>Auth server: POST /token, polling :: The next poll.|Auth server>>TV: access + refresh token :: The TV is signed in, and never saw the password.
```

The GitHub CLI (`gh auth login`), the Azure CLI and most TV apps work this way.

> trap Device code phishing: an attacker can start a device flow, send a victim a real-looking message saying "enter code WDJB-MJHT at microsoft.com/devicelogin", and get tokens when the victim approves. The page is genuine, so the victim trusts it. Providers now show which app and device is asking; organisations that do not need the flow often block it.

### In the device code flow, the TV polls /token every 1 second although the server said `interval: 5`. What should the server do?
level: medium
options: Issue the token faster | Nothing, polling speed does not matter | Revoke the device code at once | Answer `slow_down`, and the client must add 5 seconds to its interval
answer: d
1. The device flow is a polling loop, and the server sets the pace with `interval`.
2. A client that polls too fast gets `slow_down`, and the RFC says it must add 5 seconds to its wait.
3. Until the user approves, every poll gets `authorization_pending`; after `expires_in` the code dies with `expired_token`.

## The grants you should not use

Two grants from 2012 are now **deprecated** by the OAuth Security Best Current Practice (RFC 9700, 2025) and left out of OAuth 2.1.

**Implicit grant** (`response_type=token`). It was made for browser apps before browsers had CORS, so they could not call `/token`. The access token came straight back in the URL fragment: `https://app.example/#access_token=eyJ...`. Problems:

- The token sits in the browser's address bar and history, and can leak through `Referer`, extensions and open redirects.
- There is no code to bind, so no PKCE, and token injection is easy.
- No refresh tokens, so apps used hacks to stay signed in.

**Resource owner password grant** (`grant_type=password`). The app collects the user's username and password itself and posts them to `/token`. That brings back the very anti-pattern OAuth was made to kill: the app sees the password, users learn to type passwords into other apps, and MFA, passkeys and SSO cannot work.

| Grant | Use it for | Status |
| --- | --- | --- |
| Authorization code + PKCE | Any app with a user: web, SPA, mobile, desktop | Recommended |
| Client credentials | Machine to machine, no user | Recommended |
| Device code | TVs, consoles, CLIs | Recommended where needed |
| Refresh token | Keeping a user's access going | Recommended, with rotation for public clients |
| Implicit | Nothing | Deprecated |
| Password | Nothing (a legacy migration at most) | Deprecated |

> trap An outdated rule: "SPAs must use the implicit flow" is advice from before 2019. Today a single-page app uses the code flow with PKCE, or, even better, a small server of its own (a **backend for frontend**, BFF) that does the OAuth flow and gives the browser only a session cookie. See [Token storage](#u08).

### A team building a React SPA plans to use `response_type=token` because "there is no backend". What should you tell them?
level: medium
options: That is correct for SPAs | Use the password grant so users stay inside the app | Use the authorization code flow with PKCE (or a BFF); the implicit flow is deprecated because tokens in URLs leak and cannot be bound | Store the client secret in the bundle and use the code flow
answer: c
1. Modern browsers support CORS, so an SPA can call `/token` itself, and PKCE works without a secret.
2. The implicit flow puts the token in the URL fragment, where it leaks, and offers no way to bind it to the client.
3. The password grant teaches users to give passwords to apps, and a secret in a bundle is readable by anyone.
4. A BFF is better still: the tokens stay on the server and the browser holds only an `HttpOnly` cookie.

## Redirect URIs and other attacks

The redirect URI is where codes are delivered, so it is the most attacked parameter in OAuth.

- **Exact match**: the authorization server must compare the `redirect_uri` against the registered list as an exact string. Prefix or wildcard matching (`https://app.example/*`) has led to many real code thefts: if any page under the prefix has an [open redirect](#s07), the code is forwarded to the attacker along the way.
- **HTTPS only**, except `http://127.0.0.1:port` for native apps on the same machine.
- Send the same `redirect_uri` to `/token`, and the server checks it matches the one used at `/authorize`.

Other attacks worth knowing by name:

| Attack | What happens | Defence |
| --- | --- | --- |
| Code interception | Another app or a log grabs the code | PKCE |
| Code injection | A stolen code is pasted into the attacker's own login | PKCE |
| Login CSRF | The victim's browser finishes the attacker's flow | `state` (and PKCE) |
| Open redirect on the client | The redirect chain forwards the code to the attacker | Exact redirect URI matching |
| Token leak via `Referer` | A token in a URL is sent to third-party sites | Never put tokens in URLs |
| Mix-up | A client talking to several auth servers sends a code to the wrong one | The `iss` parameter in the response (RFC 9207), one redirect URI per provider |
| Consent phishing | A malicious app asks for broad scopes with a trustworthy name | Admin approval of apps, verified publishers, small scopes |
| Stolen bearer token | Anyone holding it can use it | Short lifetimes, sender-constrained tokens (DPoP, mTLS) |

### An authorization server accepts any redirect URI that starts with `https://app.example/`. The app has an open redirect at `/go?to=`. What can an attacker do?
level: hard
options: Send the victim to `/authorize` with `redirect_uri=https://app.example/go?to=https://evil.example`, so the code is forwarded to the attacker | Nothing, the domain is still the app's own | Change the user's password | Read the client secret
answer: a
1. Prefix matching accepts `https://app.example/go?to=https://evil.example` because it starts with the registered value.
2. After consent, the browser is sent there with the code in the URL, and the open redirect forwards it (in the URL or the `Referer`) to evil.example.
3. With a public client and no PKCE, the attacker swaps the code for tokens. Exact string matching would have refused the redirect URI at step one.
why: Two small weaknesses, loose matching and an open redirect, chain into account takeover.

## OAuth 2.1 and what comes next

OAuth 2.0 (RFC 6749, 2012) was a framework with many options, and years of attacks showed which options were unsafe. **OAuth 2.1**, nearly final as an IETF draft, folds the lessons in:

- The authorization code flow **requires PKCE**.
- The **implicit** and **password** grants are removed.
- Redirect URIs use **exact string matching**.
- Bearer tokens may not be sent in query strings.
- Refresh tokens for public clients must be **sender-constrained** or **one-time use** (rotation).

Newer pieces you will see in serious systems:

- **DPoP** (RFC 9449): the client holds a private key and signs a small proof for each request, so a stolen access token is useless without the key.
- **PAR**, pushed authorization requests (RFC 9126): the app posts the authorization parameters to the server first and puts only a reference in the browser URL, so they cannot be read or changed on the way.
- **RAR**, rich authorization requests (RFC 9396): permissions richer than scope strings, such as "pay 45 euros to this account".
- **Token introspection** (RFC 7662) and **revocation** (RFC 7009): APIs ask the authorization server whether an opaque token is live; apps tell it to kill one.

### A security review asks you to "move to OAuth 2.1". Which change is required?
level: easy
options: Switch every token to JWT | Put access tokens in the URL for speed | Replace scopes with roles | Use PKCE on every authorization code flow and stop using implicit and password grants
answer: d
1. OAuth 2.1 makes PKCE mandatory for the code flow and removes the implicit and password grants.
2. It says nothing about token format; opaque tokens and JWTs are both fine.
3. Tokens in URLs are exactly what it forbids.

## Interview questions

### What is OAuth 2.0, and what problem does it solve? *
level: easy
OAuth 2.0 is a standard for **delegated authorization**: it lets an application access a user's resources at another service, on the user's behalf, **without the user giving the application their password**.

The problem it solves is the password anti-pattern. If an app holds your password, it has all your power, it stores a secret it can leak, and you cannot cut it off without changing your password everywhere.

With OAuth:

- the user signs in at the service itself (the **authorization server**) and approves specific **scopes**;
- the app (the **client**) receives an **access token** limited to those scopes, which expires, and usually a **refresh token**;
- the API (the **resource server**) checks the token on each call;
- the user or an admin can revoke one app's access alone.

Worth adding: OAuth is about authorization, not authentication. To sign users in you use **OpenID Connect**, which adds an ID token on top of OAuth.

### Walk me through the authorization code flow with PKCE. *
level: medium
1. The app makes a random `state` and a random `code_verifier`, keeps both in the user's session, and computes `code_challenge = BASE64URL(SHA256(verifier))`.
2. It redirects the browser to `/authorize` with `response_type=code`, `client_id`, `redirect_uri`, `scope`, `state`, `code_challenge` and `code_challenge_method=S256`.
3. The user signs in at the authorization server (the app never sees the password) and approves the scopes.
4. The server redirects to the registered `redirect_uri` with a short-lived, one-time `code` and the same `state`.
5. The app checks `state` against the session, then POSTs to `/token` on the back channel: `grant_type=authorization_code`, the `code`, the `redirect_uri`, the `code_verifier`, and its client authentication if it is confidential.
6. The server checks the code (unused, unexpired, same client and redirect URI) and that `SHA256(verifier)` equals the stored challenge, then returns `access_token`, `expires_in`, often a `refresh_token`, and the granted `scope`.
7. The app calls the API with `Authorization: Bearer <access_token>`.

```sim flow
title=the short version
parties=Browser|App|Auth server|API
steps=App>>Browser: 302 /authorize + challenge :: state and code_challenge go out through the browser.|Browser>Auth server: sign in + consent :: The user deals with the authorization server only.|Auth server>>Browser: 302 callback?code&state :: A one-time code comes back.|Browser>App: code + state :: The app checks state.|App>Auth server: POST /token code + verifier :: Back channel.|Auth server>>App: access + refresh token :: After checking the code and the verifier.|App>API: Bearer token :: Then the API checks the token.
```

Follow-ups to expect: why a code and not the token (the front channel leaks; the code is useless alone), what `state` is for (login CSRF), and why PKCE even for confidential clients (code injection).

### What is PKCE and why is it needed? *
level: medium
**PKCE** (Proof Key for Code Exchange, RFC 7636) binds an authorization code to the app instance and session that asked for it.

How it works:

- The app makes a fresh random **code_verifier** (43 to 128 characters) for each login.
- It sends `code_challenge = BASE64URL(SHA256(code_verifier))` with `code_challenge_method=S256` to `/authorize`.
- At `/token` it sends the verifier; the server hashes it and compares it with the stored challenge.

Why it is needed:

- **Public clients** (mobile apps, SPAs, desktop apps) cannot keep a client secret. Without PKCE, anyone who intercepts the code (a malicious app on the same custom URL scheme, a log, a proxy) can swap it for tokens.
- **Code injection**: even with a client secret, an attacker can paste a stolen code into their own login at the real app, and the app redeems it with its own secret. The verifier from the attacker's session will not match, so PKCE stops this.

Because of both, the OAuth Security BCP (RFC 9700) and OAuth 2.1 require PKCE for all clients. Always use `S256`, not `plain`.

### Is OAuth an authentication protocol? What is the difference between OAuth and OpenID Connect?
level: medium
No. OAuth 2.0 is an **authorization** framework: it answers "may this app call this API for this user?". It gives the app an **access token** meant for the API. The app is not supposed to read who the user is from it; the format is not even defined by OAuth, and a token issued to some other app could be replayed to "log in" as the user.

**OpenID Connect (OIDC)** is a thin identity layer on top of OAuth:

| | OAuth 2.0 | OpenID Connect |
| --- | --- | --- |
| Question answered | What may this app access? | Who is this user? |
| Main token | Access token, for the API | ID token (a signed JWT), for the app |
| Key extras | Scopes | `openid` scope, `nonce`, `/userinfo`, discovery, JWKS |
| Audience | The resource server | The client itself (`aud` is the client_id) |

"Sign in with Google" is OIDC. Using a bare OAuth access token to log users in is a known mistake that led to real account takeovers. See [OpenID Connect and SSO](#u10).

### Why was the implicit flow deprecated, and what replaces it?
level: medium
The implicit flow returned the **access token directly in the redirect URL fragment**. It existed because, in 2012, browser apps could not make cross-origin calls to the token endpoint.

Its problems:

- The token is exposed in the front channel: browser history, `Referer` leaks, extensions, open redirects.
- No code exchange means no PKCE and no way to bind the token to the client, so token injection is easy.
- No refresh tokens, so apps used long-lived tokens or hidden iframes.

Browsers now support CORS, so a browser app can do the **authorization code flow with PKCE** itself. Better still for security is a **backend for frontend (BFF)**: a small server does the OAuth flow as a confidential client and gives the browser only an `HttpOnly`, `Secure`, `SameSite` session cookie, so no token ever reaches JavaScript. RFC 9700 deprecates implicit, and OAuth 2.1 removes it.

### Which grant would you use for each of these: a server-rendered web app, a React SPA, a mobile app, a nightly batch job, a smart TV app, a CLI?
level: medium
| Client | Grant | Notes |
| --- | --- | --- |
| Server-rendered web app | Authorization code + PKCE | Confidential client with a secret or `private_key_jwt`; tokens stay on the server |
| React SPA | Authorization code + PKCE, ideally through a BFF | Public client if done in the browser; the BFF keeps tokens off the page |
| Mobile app | Authorization code + PKCE | In the system browser (`ASWebAuthenticationSession`, Custom Tabs), never an embedded web view; claimed HTTPS links as redirect URIs |
| Nightly batch job | Client credentials | No user; its own scopes; secret, signed assertion or mTLS |
| Smart TV app | Device code | User approves on a phone |
| CLI | Device code, or code + PKCE with a `127.0.0.1` redirect | `gh auth login` uses device code |

The rule of thumb: a user is involved, so use the code flow with PKCE; no user, so client credentials; no browser or keyboard, so device code. Never implicit or password.

Follow-up: why not an embedded web view in a mobile app? The app could read the password typed into it, and users cannot see the real address bar, which trains them to be phished.

### What is the difference between an access token and a refresh token, and how do you revoke access?
level: medium
| | Access token | Refresh token |
| --- | --- | --- |
| Sent to | The API (resource server), on every call | Only the authorization server's `/token` |
| Lifetime | Short: 5 to 60 minutes | Long: days to months, often sliding |
| Format | Often a signed JWT the API can check alone, or an opaque string | Usually opaque, looked up in a database |
| If stolen | Useful until it expires | Useful until revoked; rotation detects reuse |

Revoking access:

- Revoke the **refresh token** at the authorization server (RFC 7009 `/revoke`, or the user removing the app in their account settings). No new access tokens can be made.
- Access tokens already issued are a harder problem. A **self-contained JWT** stays valid until `exp`, so keep it short, or keep a deny list of token ids for emergencies. An **opaque token** checked by **introspection** (RFC 7662) on each call can be killed at once, at the cost of a call to the authorization server (usually cached for seconds).

So the trade-off is: JWT access tokens are fast to check but slow to revoke; opaque tokens are instant to revoke but cost a lookup. See [JWT](#u06) and [Refresh tokens](#u07).

### What security mistakes do you see in OAuth implementations, and how do you prevent them?
level: hard
On the **authorization server**:

- Loose `redirect_uri` matching (prefix, wildcard, any subdomain). Fix: exact string matching, HTTPS only.
- Codes that are reusable or live long. Fix: one-time codes that expire in about a minute; on reuse, revoke tokens already issued from that code.
- Allowing `plain` PKCE, or not requiring PKCE. Fix: require `S256`.

On the **client**:

- No `state` check, so login CSRF links the attacker's account. Fix: random state bound to the session, checked once.
- Tokens in URLs, `localStorage` or logs. Fix: keep tokens server side (BFF) or in memory; never log them.
- Using the access token for login, or trusting an ID token without checking `aud`, `iss`, `exp` and `nonce`. Fix: OIDC done properly.
- Embedded web views in mobile apps. Fix: the system browser.
- A client secret inside a mobile app or SPA bundle. Fix: public client with PKCE.
- Asking for broad scopes. Fix: least privilege and incremental consent.

On the **resource server**:

- Not checking the token's audience, so a token for another API is accepted. Fix: check `aud`, issuer, expiry and scope on every call.

Mention the newer defences: DPoP or mTLS to sender-constrain tokens, PAR to protect the authorization request, and the `iss` response parameter against mix-up.

### You run an API and want third-party developers to build apps that use your users' data. How would you design it?
level: hard
You become an **OAuth provider**. A strong answer covers:

1. **Authorization server**: use a mature product (Keycloak, Auth0, Okta, Ory Hydra) rather than writing one. It serves `/authorize`, `/token`, `/revoke`, `/introspect` and a JWKS URL for signing keys.
2. **Client registration**: a developer portal where apps get a `client_id`, choose public or confidential, and register **exact** redirect URIs. Review apps that ask for sensitive scopes; show a verified publisher badge.
3. **Scopes**: a small, readable set split by resource and read/write (`orders:read`, `orders:write`), with consent text users understand. Sensitive scopes need extra review.
4. **Flows**: authorization code with PKCE required for all clients; client credentials for an app's own data; device code only if you have TV or CLI partners. No implicit or password grant.
5. **Tokens**: access tokens of 15 to 60 minutes (JWT with `aud` set to your API, or opaque with introspection); refresh tokens with rotation and reuse detection.
6. **Resource server**: verify the token on every request (signature with the cached JWKS, `iss`, `aud`, `exp`), check the scope, then still check the **user's** own permission on the object.
7. **User control**: a "connected apps" page where users see what each app can do and revoke it; email users when a new app is connected.
8. **Operations**: per-client rate limits, audit logs of grants and token use, key rotation through JWKS, and a kill switch to disable a misbehaving client.

Trade-offs to mention: JWT access tokens scale without a lookup but revoke slowly; opaque tokens revoke instantly but need introspection. Consent screens need care, because consent phishing by look-alike apps is a real attack.
