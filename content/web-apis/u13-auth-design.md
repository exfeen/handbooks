title: Designing Authentication for Production

You now know every piece: passwords, sessions, tokens, JWT, OAuth, OpenID Connect, MFA, passkeys and authorization. This chapter puts them together into real systems: which design fits which app, how a request is checked from the browser to the database, how keys rotate and sessions end, and what to build or buy. It ends with three complete designs you can give as interview answers.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Identity provider (IdP) | The one service that signs users in and issues tokens: your own auth service, or Auth0, Cognito, Keycloak, Okta, Clerk |
| BFF | Backend for frontend: a small server for one web app that does the OAuth flow and gives the browser only a session cookie |
| API gateway | The front door for APIs: verifies tokens, rate limits, routes to services |
| Zero trust | Every service verifies every request; nothing is trusted for being "inside the network" |
| Token exchange | Swapping one token for another with a narrower audience (RFC 8693) |
| mTLS | Mutual TLS: both sides of a connection show certificates, so services prove who they are |
| Workload identity | An identity given to a running service by the platform (SPIFFE, Kubernetes service accounts, cloud IAM roles) |
| JWKS / `kid` | The public key set verifiers download; `kid` in each token names the key that signed it |
| Key rotation | Replacing signing keys on a schedule, with old and new keys overlapping |
| Revocation | Ending a session or token before it expires |
| Idle / absolute timeout | Ending a session after inactivity, or after a fixed time whatever happens |
| Credential stuffing | Trying leaked email and password pairs from other sites, at scale |
| Audit log | An append-only record of sign-ins, changes and admin actions |
| Build vs buy | Writing auth yourself, or using an identity product |

> remember Words first: **architecture** means the parts of a system and how requests flow between them. A **service** (or microservice) is one separately deployed program with one job, like orders or payments. A **sidecar** is a helper process deployed next to each service, often to handle TLS or policy. **Lifetime** is how long a token or session stays valid. A **signing key** is the private key an IdP uses to sign tokens; the matching public key verifies them.

## Start from the kind of app

There is no single best design. The right one depends on who the clients are and where tokens can be kept safe. This table is the heart of the chapter:

| App type | Recommended design | Why |
| --- | --- | --- |
| Server-rendered web app (Rails, Django, Next.js server) | Server sessions in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie; login via password + MFA, passkeys, or OIDC | The server holds all state; nothing readable by JavaScript; logout is instant |
| Single-page app with its own API | A **BFF**: same-site cookie session to your backend, which holds any tokens | Tokens never reach JavaScript, so XSS cannot steal them; avoid tokens in `localStorage` |
| SPA calling third-party APIs directly | Authorization code + PKCE in the browser, access token in memory, refresh token rotation | Only when a BFF is impossible; accept the XSS risk |
| Mobile app | OIDC code + PKCE in the system browser; short access token, rotating refresh token in the Keychain / Keystore | Public client; secure OS storage; no embedded web views |
| Public API for developers | OAuth 2.0 provider: code + PKCE for user data, client credentials for app data; or API keys for simple server-to-server use | Delegated, scoped, revocable access per app |
| Microservices behind a gateway | Gateway verifies the user's token; services verify a signed token too; service-to-service with mTLS or client credentials | Zero trust: each service checks for itself |
| B2B SaaS | OIDC/SAML SSO per customer, SCIM provisioning, roles per tenant, MFA enforced by the customer's IdP | Enterprises require their own IdP and offboarding |
| Internal company tools | SSO through the company IdP behind an identity-aware proxy | No separate passwords; access tied to employment |
| TV, console, CLI | Device authorization grant | No keyboard or browser on the device |

> tip The rule underneath the table: keep long-lived credentials (refresh tokens, client secrets, session ids) where an attacker's script cannot reach them: on a server, or in the OS's secure storage. Give the most exposed place (the browser's JavaScript) nothing, or only something short-lived.

### A team builds a React SPA and a Node API on the same site. Which auth design gives the smallest damage from an XSS bug?
level: medium
options: JWT access and refresh tokens in localStorage | The password in sessionStorage | A BFF: the Node server holds the session (and any tokens), the browser gets only an HttpOnly, SameSite cookie | A long-lived JWT in a readable cookie
answer: c
1. Script injected by XSS can read `localStorage`, `sessionStorage` and any cookie without `HttpOnly`, and send the contents anywhere.
2. With a BFF, the browser holds only an `HttpOnly` cookie that scripts cannot read; tokens stay on the server.
3. XSS can still make requests while the page is open, but it cannot carry a token away to use later.
why: Put secrets where scripts cannot read them. See [Token storage](#u08).

### Which login design fits a smart TV app best?
level: easy
options: The device authorization grant: the TV shows a code, the user approves on their phone | Username and password typed with the remote | Implicit flow | A client secret stored in the TV app
answer: a
1. Typing a password with a remote is painful, and the TV app should not handle passwords at all.
2. The device grant moves sign-in, MFA and consent to the phone, and the TV polls for its token.
3. The implicit flow is deprecated, and a secret inside an app is readable by anyone.

## Sessions at the edge, tokens inside

The old argument "sessions or JWT?" has a common answer in production: **both, in different places**.

- **At the edge** (browser to your backend): a **session cookie**. Easy to revoke, nothing for scripts to steal, small. See [Sessions](#u04).
- **Inside** (gateway to services, service to service): short-lived **signed tokens** (JWTs), so each service can verify identity without calling a central session store on every request. See [Tokens](#u05) and [JWT](#u06).

The BFF or gateway translates: it looks up the session, then forwards the request with a short-lived token (minutes) that names the user, the tenant and the permissions the services need.

### Why do many systems use a session cookie for the browser but JWTs between internal services?
level: medium
options: JWTs cannot be sent by browsers | Services cannot read cookies | Cookies are faster than JWTs | The browser side benefits from instant revocation and no script-readable secret; internal services benefit from verifying a signed token locally without a shared session store
answer: d
1. Browsers are exposed to XSS and theft; an `HttpOnly` session cookie keeps the secret out of reach and can be ended at once on the server.
2. Dozens of services checking a central session store on every call would add latency and a single point of failure.
3. A short-lived signed token lets each service check identity alone, and its short life limits the revocation problem.

## The reference architecture

Here is a typical production system, and one request through it:

```text the parts
Browser
  │  session cookie only
  ▼
BFF / API gateway ◀── JWKS (cached) ── Identity provider
  │  JWT, aud=orders                   (login, MFA, tokens, keys)
  ▼
Orders service
  │  mTLS + JWT, aud=payments
  ▼
Payments service
```

- **Identity provider (IdP)**: the only place that sees passwords and passkeys, runs MFA and issues tokens. It publishes its public keys as a JWKS.
- **BFF or gateway**: terminates TLS, turns the session cookie into a short-lived token (or verifies the client's token), checks expiry, signature and coarse scopes, and rate limits.
- **Services**: verify the token **again** (signature with the cached JWKS, `iss`, `aud` = this service, `exp`), then make the fine-grained authorization decisions on their own data ([Authorization](#u12)).
- **Service to service**: a service calling another uses its **own identity** (mTLS certificate, client credentials token) and, when acting for a user, passes a token for the **next service's audience** (token exchange), not the user's original broad token.

```sim flow
title=one request through a production system
parties=Browser|Gateway|Orders|Payments
steps=Browser>Gateway: GET /orders/7 + cookie :: Only an HttpOnly session cookie leaves the browser.|Gateway: session → short JWT :: The gateway (or BFF) looks up the session and gets a 5 minute token from the IdP: sub, tenant, roles, aud=orders.|Gateway>Orders: request + JWT :: Over TLS inside the network.|Orders: verify sig, iss, aud, exp :: With the IdP's public key from the cached JWKS. It does not trust the gateway blindly.|Orders: may user see order 7? :: The fine check: tenant and ownership, on its own data.|Orders: gets a payments token :: Token exchange (or client credentials) at the IdP gives a narrow token with aud=payments. It is cached until it nearly expires.|Orders>Payments: mTLS + JWT :: The certificate proves the caller is the orders service; the token says for which user.|Payments: verify, check scope :: Same checks, with aud=payments.|Payments>>Orders: 200 payment status :: Payments answers orders.|Orders>>Gateway: 200 order :: Orders builds its answer.|Gateway>>Browser: 200 JSON :: The browser never saw a token.
```

## Verify at every hop

Why should a service check a token that the gateway already checked? Because "inside the network" is not a security boundary. Attackers reach internal services through server-side request forgery (SSRF) bugs, a compromised container, a leaked internal URL or a misconfigured load balancer. If services trust any request that reaches them, or trust an `X-User-Id` header, one foothold opens everything.

Play the attacker: send bad tokens through the gateway, then go straight to a service:

```sim u13-gateway
token=expired
verify=gateway
path=direct
```

Rules for passing identity between services:

- Pass a **signed token**, not plain headers like `X-User-Id`. If you must use headers from the gateway, strip any such header arriving from outside and make the hop authenticated (mTLS), so only the gateway can set it.
- Each token has an **audience** for the service it is meant for. A token stolen from one service cannot be replayed at another.
- Keep internal tokens **short-lived** (minutes) and **narrow** (only the claims the service needs).
- Verification is cheap: checking an ES256 or RS256 signature with a cached key takes well under a millisecond.

```js verify in every service (Express + jose)
import { createRemoteJWKSet, jwtVerify } from "jose";
const JWKS = createRemoteJWKSet(new URL("https://id.example.com/.well-known/jwks.json"));

export async function requireUser(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: "https://id.example.com", audience: "orders", algorithms: ["ES256"], clockTolerance: 30,
    });
    req.user = { id: payload.sub, tenantId: payload.tid, scopes: String(payload.scope || "").split(" ") };
    next();
  } catch {
    res.status(401).set("WWW-Authenticate", 'Bearer error="invalid_token"').end();
  }
}
```

### Only the API gateway verifies tokens; internal services trust an `X-User-Id` header. An attacker finds an SSRF bug in one service. What can they do?
level: hard
options: Nothing, the gateway blocks them | Send requests from inside the network straight to other services with any `X-User-Id`, acting as any user | Only read public data | Only call the gateway
answer: b
sim: u13-gateway token=none verify=gateway path=direct
1. SSRF lets the attacker make the vulnerable server send requests to internal addresses.
2. Those requests never pass the gateway, and the services believe whatever `X-User-Id` says.
3. So the attacker can act as any user on any service. If every service verified a signed token with its own audience, the forged header would be worthless.
why: Zero trust: being inside the network proves nothing.

### A token issued for the analytics API is sent to the payments service. Its signature and expiry are fine. What should payments do?
level: medium
options: Accept it, the IdP signed it | Reject it, because its audience is not payments | Accept it but log a warning | Forward it to analytics
answer: b
sim: u13-gateway token=wrong-aud verify=everyone path=through
1. A valid signature says the IdP made the token; the audience says which API it was made for.
2. Accepting tokens meant for other APIs lets any service that receives a token (or anyone who steals one there) use it everywhere.
3. So each service checks `aud` equals its own name and refuses everything else.

## Service-to-service authentication

When no user is involved, or a service must prove **which service** is calling, use a workload identity, not a shared password in a config file:

| Method | How it works | Fits |
| --- | --- | --- |
| OAuth client credentials | The service gets a token from the IdP with its own client id and a secret, or better a signed JWT assertion (`private_key_jwt`) | Any platform; scopes per service |
| mTLS | Each service has a certificate; both sides check each other's | Service meshes (Istio, Linkerd) automate it |
| SPIFFE / SPIRE | Each workload gets a short-lived identity document (`spiffe://example.org/ns/prod/sa/orders`) as a certificate or JWT | Multi-cluster, multi-cloud platforms |
| Cloud IAM roles | The platform injects short-lived credentials (AWS IAM roles, GCP workload identity, Azure managed identities) | Calling cloud services; no stored keys |

The common thread: **short-lived, automatically rotated credentials** that the platform hands out, instead of long-lived secrets copied into environment variables. When a user is involved, combine the two: mTLS proves the calling service, and a token for the next audience carries the user.

### Which is the weakest way for the orders service to authenticate to the payments service?
level: easy
options: mTLS certificates issued and rotated by a service mesh | Cloud workload identity | Client credentials with a signed JWT assertion | A static shared API key in an environment variable, never rotated
answer: d
1. A static key can be copied from logs, images or a developer's laptop, works from anywhere, and lives for ever.
2. The other options use short-lived credentials that the platform issues and rotates automatically.
3. Static keys are common in small systems; if you use them, scope them, store them in a secrets manager and rotate them.

## Keys: JWKS, kid and rotation

Tokens are only as safe as the key that signs them. Production rules:

- **Asymmetric keys** (ES256, RS256, EdDSA): the IdP signs with a private key; every service verifies with the public key. Avoid HS256 (a shared secret) across services, because then every verifier could also mint tokens.
- Keep the private key in a **KMS or HSM** (AWS KMS, Google Cloud KMS, Azure Key Vault, an HSM), so it cannot be copied even by an admin.
- Publish public keys as a **JWKS** at a well-known URL. Each token's header carries a `kid` naming its key.
- Verifiers **cache** the JWKS and refetch when they meet an unknown `kid` (with a rate limit).
- **Rotate** on a schedule (for example every 90 days) and have a tested **emergency rotation** for a leaked key.

A safe rotation has three phases:

1. **Publish** the new key K2 in the JWKS, but keep signing with K1. Wait at least the verifiers' cache time so everyone knows K2.
2. **Switch**: sign new tokens with K2.
3. **Retire** K1 from the JWKS only after every token it signed has expired: wait at least the longest token lifetime.

Move the sliders and watch which tokens survive the change:

```sim u13-rotation
life=8
overlap=2
```

```json a JWKS during rotation: both keys listed
{"keys":[
  {"kty":"EC","crv":"P-256","kid":"2026-09","use":"sig","alg":"ES256","x":"f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU","y":"x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0"},
  {"kty":"EC","crv":"P-256","kid":"2026-12","use":"sig","alg":"ES256","x":"...","y":"..."}
]}
```

> trap Emergency rotation is different: if a private key **leaks**, you cannot wait for tokens to expire, because the attacker can mint new ones with any expiry. Remove the leaked key from the JWKS at once, accept that every user signed in with it must sign in again, and make sure verifiers refetch the JWKS quickly (a short cache, or a push to flush caches).

### Access tokens live 1 hour and verifiers cache the JWKS for 10 minutes. After switching signing from K1 to K2, when can K1 be removed from the JWKS at the earliest?
level: medium
options: After 1 hour | After 10 minutes | Immediately | After 1 hour and 10 minutes
answer: a
sim: u13-rotation life=1 overlap=1
1. The last token signed with K1 was issued just before the switch and stays valid for 1 hour.
2. Until it expires, verifiers must still find K1 to accept it, so K1 must stay published for at least 1 hour after the switch.
3. The 10 minute cache matters at the other end: K2 must be published at least 10 minutes **before** the switch, so verifiers know it when the first K2 token arrives.
why: Old key: keep it for the token lifetime. New key: publish it a cache time early.

### An IdP signs tokens with HS256 using a secret shared with 30 services. What is the main problem?
level: medium
options: HS256 is too slow | HS256 tokens cannot have a kid | Any of the 30 services (or anyone who breaks into one) can mint valid tokens for any user, because verifying and signing use the same secret | HS256 does not work with JSON
answer: c
1. With a symmetric algorithm, the key that checks a signature is the key that makes one.
2. Every service holding it can forge tokens, and the secret is copied 30 times, so it leaks 30 times as easily.
3. With ES256 or RS256, services hold only the public key, which cannot sign anything.

## Session and token lifetimes

Lifetimes are a trade-off between **security** (a stolen credential dies soon) and **friction** (users signing in again). Sensible starting points:

| Thing | Typical lifetime | Notes |
| --- | --- | --- |
| Authorization code | 30 to 60 seconds | One use |
| Access token (JWT) | 5 to 15 minutes | Short, because hard to revoke |
| ID token | 5 minutes to 1 hour | Only for the login itself |
| Refresh token | 1 to 90 days, sliding | Rotated on every use; reuse means theft |
| Web session, sensitive app (banking, admin) | 15 to 30 minutes idle, 8 to 12 hours absolute | Re-authenticate after |
| Web session, consumer app | Days to weeks, "remember me" up to 30 to 90 days | With step-up for risky actions |
| Step-up freshness | 5 to 15 minutes | For changing email, payouts, deleting data |
| Password reset link | 15 to 60 minutes | One use, hashed |
| Email verification link | 24 hours to a few days | One use |
| JWKS cache in verifiers | 5 to 60 minutes | Refetch on unknown `kid` |

> tip Idle and absolute timeouts together: an **idle** timeout ends a session nobody is using (a laptop left open); an **absolute** timeout ends even an active session after a while, so a stolen session cookie cannot be kept alive for ever by an attacker using it.

### A banking web app keeps users signed in for 30 days with no other checks. What would you change?
level: easy
options: Nothing, users like it | Store the session in localStorage | Make it 90 days | Add a short idle timeout and an absolute limit, and require step-up authentication for transfers and profile changes
answer: d
1. High-value apps limit how long a stolen or abandoned session can be used: idle timeouts (minutes) and absolute limits (hours).
2. Risky actions such as transfers need a fresh proof (step-up), whatever the session's age.
3. localStorage would make the session readable by scripts, which is worse.

## Logout and revocation across services

Ending access is the hardest part of distributed auth, because copies of identity live in many places. Layer the tools:

| Tool | Ends | Speed |
| --- | --- | --- |
| Delete the server session | The browser's session at the edge | Instant |
| Revoke the refresh token (and its family) | Future access tokens for that app | Instant for new tokens |
| Short access tokens | Tokens already issued | Within their lifetime (minutes) |
| Deny list of token ids (`jti`) or session ids (`sid`) | Specific tokens before expiry | Instant, at the cost of a lookup (cache it) |
| A per-user "valid after" time | Every token issued before a moment ("log out everywhere", password change) | Instant, if services check it |
| Back-channel logout / security events | Sessions in other apps and services | Seconds, if delivered |

A "log out of all devices" feature, done properly:

1. Delete all of the user's server sessions.
2. Revoke all their refresh tokens.
3. Set `users.tokens_valid_after = now()`; services (or the gateway) reject tokens with `iat` before it. Cache this per user for a few seconds.
4. Send back-channel logout to connected apps; notify the user by email.

```js the gateway's extra check
const validAfter = await cache.getOrLoad(`valid_after:${payload.sub}`, 30, () => users.validAfter(payload.sub));
if (payload.iat < validAfter) return res.status(401).end();      // issued before "log out everywhere"
```

Password changes, MFA resets, account recovery and an admin disabling an account should all trigger the same steps.

### A user clicks "log out everywhere" after losing a laptop. The API uses 15 minute JWT access tokens. Without anything else, how long might the laptop keep working?
level: medium
options: 0 minutes | Up to 15 minutes, until its last access token expires | Up to 15 days | For ever
answer: b
1. Revoking refresh tokens stops new access tokens from being minted.
2. But a JWT already issued is checked only by its signature and `exp`, so it works until it expires.
3. To close that gap, services check a per-user "valid after" time or a deny list, which makes the cut instant.
why: Short access tokens bound the damage; a revocation check removes it.

## Protecting the login itself

The sign-in endpoint is the most attacked URL you own. Bots try leaked email and password pairs from other sites (**credential stuffing**), try one common password against many accounts (**password spraying**), and probe which emails exist (**enumeration**).

- **Rate limit** by IP, by account and by device fingerprint, with growing delays; prefer **throttling** to hard lockouts, which attackers can use to lock real users out.
- **Check new passwords against known breaches** (the Have I Been Pwned range API sends only 5 characters of the hash). See [Passwords](#u03).
- **Bot defences** at the edge (a WAF or bot management) and a challenge only when risk is high.
- **Same response and timing** for "no such user" and "wrong password", on sign-in, sign-up and password reset.
- **MFA or passkeys**, which make stolen passwords far less useful.
- **Monitoring**: alert on spikes of failures, logins from new countries, and many accounts from one IP.

### Attackers try 2 million leaked email and password pairs against your login from 50,000 IP addresses. Which defence helps least?
level: hard
options: Checking passwords against breach lists at sign-up and login | Requiring MFA or passkeys | Rate limiting by IP alone | Bot detection at the edge with risk-based challenges
answer: c
1. With 50,000 IPs, each sends only about 40 tries, which stays under any sensible per-IP limit.
2. MFA makes a correct password useless on its own; breach checks force reused passwords to be changed; bot detection looks at behaviour, not just IP.
3. Per-IP limits are still worth having, but they cannot stop a distributed attack alone.

## Audit logs and monitoring

Record every security-relevant event, in a structured, append-only log kept apart from the app's database:

- sign-in success and failure (with reason), MFA challenges, passkey registrations;
- password, email, phone and MFA changes; recovery flows;
- token issuance and refresh-token reuse (a theft signal);
- session revocations and "log out everywhere";
- role and permission changes, admin impersonation, API key creation;
- SSO configuration changes in B2B tenants.

Never log passwords, tokens, codes or full session ids. Alert on anomalies: refresh-token reuse, impossible travel, many failures, new admin grants.

## Build or buy

Authentication is full of details that are easy to get almost right, and "almost" is how breaches happen. Most teams should buy or adopt the identity provider, and build only the parts specific to their product.

| Option | Kind | Good for |
| --- | --- | --- |
| Auth0 / Okta | Hosted, very complete | Fast start, enterprise SSO, many features; cost rises with users |
| Amazon Cognito | Hosted on AWS | AWS-native apps; cheap at scale; less flexible UX |
| Keycloak | Open source, self-hosted | Full control, OIDC and SAML, no per-user fees; you run and patch it |
| Clerk, Stytch, Descope | Hosted, developer-focused | Polished UI components for web and mobile apps, passkeys built in |
| Firebase Auth / Supabase Auth | Part of a backend platform | Apps already on that platform |
| WorkOS | Hosted, B2B focused | Adding enterprise SSO and SCIM to a SaaS quickly |
| Ory, Zitadel, Authentik | Open source or hosted | Self-hosting with modern APIs |

How to decide:

- **Buy** when you need enterprise SSO, compliance (SOC 2, HIPAA), many login methods, or a small team.
- **Self-host open source** when you need data control, have strict residency rules, or face huge user counts where per-user pricing hurts, and you have people to run it.
- **Build** only the thin layer: your user table, roles, sessions in your app. Never write your own crypto, JWT library or SAML parser.
- Watch **lock-in**: user export (with password hashes, in a standard format), custom domains for login pages, and standard protocols (OIDC, SAML, SCIM) so you can move later.

### A 4 person startup needs email login, Google login and, within a year, SAML SSO for enterprise customers. What is the most sensible plan?
level: easy
options: Use a hosted identity provider that supports OIDC and SAML, and keep roles and app data in their own database | Write their own OAuth server and SAML parser | Use only API keys | Store passwords in plain text for now and fix it later
answer: a
1. Four people should spend their time on the product, not on protocol details with sharp edges.
2. A hosted IdP covers email, social login, MFA and SAML, and the app keeps its own users table linked by `sub`.
3. Writing a SAML parser is a known source of critical bugs, and plain-text passwords are never acceptable.

## Three worked designs

**1. A consumer app: web and mobile.** Requirements: email and social sign-in, a web app and iOS and Android apps, one API.

- IdP: a hosted one (or Keycloak) with email + password, Google and Apple, and passkeys; MFA optional, step-up for payments.
- Web: a BFF on the same site; session cookie `HttpOnly; Secure; SameSite=Lax`, 30 minute idle / 14 day absolute with "remember me".
- Mobile: OIDC code + PKCE in the system browser; 10 minute access tokens; rotating refresh tokens in the Keychain / Keystore.
- API: verifies JWTs (ES256, JWKS cached), checks scopes and ownership on every object.
- Account: email verification, breach checks, password reset by one-time link, "log out everywhere" with a valid-after time, audit events.

**2. A B2B SaaS with enterprise SSO.** Requirements: many customer companies, each wants its own IdP, admins manage their users.

- Tenants as a first-class concept: every user membership, role and row carries a `tenant_id`; RLS in the database.
- Login: email first; home realm discovery routes `@acme.com` to Acme's OIDC or SAML connection; others use email + passkey or password + MFA.
- Provisioning: SCIM from the customer's IdP creates and removes users; groups map to roles per tenant.
- Policy per tenant: "SSO only", session length, allowed domains (proved with a DNS TXT record).
- Sessions: short (8 hours) with silent re-checks at the customer IdP, so offboarding takes effect quickly; back-channel logout where supported.
- Admin features: audit log export, support impersonation only with customer consent and full logging.

**3. A microservices platform with a public API.** Requirements: 30 services, a web app, and third-party developers using the API.

- IdP and OAuth authorization server (bought or Keycloak) issuing ES256 JWTs; keys in a KMS; JWKS rotation every 90 days with overlap.
- Edge: a gateway verifying tokens, rate limiting per client, and routing; the web app through a BFF.
- Third parties: developer portal, OAuth code + PKCE with consent and small scopes, client credentials for app-level data, per-client quotas, revocation.
- Inside: every service verifies tokens with its own audience; service-to-service over mTLS from a mesh, with token exchange to narrow tokens per hop.
- Authorization: coarse scopes at the gateway, fine checks in services, a policy engine (OPA or OpenFGA) for shared rules.
- Revocation: 5 minute internal tokens, a valid-after check at the gateway, refresh-token rotation for third parties; audit logs centralised.

## Interview questions

### Design authentication for a new product with a web app, mobile apps and a public API. *
level: hard
Start by asking: who are the users (consumers, businesses), which clients, which compliance rules, and the expected scale. Then:

1. **Identity provider**: buy or adopt one (Auth0, Cognito, Keycloak, Clerk) that does OIDC, MFA, passkeys and social login; the app keeps a `users` table linked by (`iss`, `sub`) and its own roles.
2. **Web**: a BFF with an `HttpOnly; Secure; SameSite=Lax` session cookie; no tokens in JavaScript; CSRF defences for state-changing requests.
3. **Mobile**: authorization code + PKCE in the system browser; short access tokens; rotating refresh tokens in the Keychain or Keystore.
4. **Public API**: OAuth provider for third parties (code + PKCE, client credentials), small scopes, consent, per-client rate limits.
5. **Tokens**: ES256 JWT access tokens of 5 to 15 minutes, with `aud` per API; keys in a KMS; JWKS with `kid` and scheduled rotation.
6. **Every service** verifies tokens and does object-level authorization; tenant or owner filters in queries.
7. **Login protection**: rate limits, breach checks, bot defence, uniform errors; MFA and passkeys; step-up for risky actions.
8. **Lifecycle**: email verification, reset links, recovery with backup codes, "log out everywhere" with a valid-after time, account deletion.
9. **Audit and monitoring** of every auth event.

Draw the request path (browser, BFF/gateway, services, IdP) and explain the trade-offs you chose: sessions at the edge for revocation, JWTs inside for scale.

### How do you revoke JWTs before they expire? *
level: medium
A JWT is checked by its signature and `exp`, so by default it cannot be revoked. Options, usually combined:

- **Keep access tokens short** (5 to 15 minutes), so the problem is bounded.
- **Revoke the refresh token** (and its rotation family) so no new access tokens are issued.
- **Deny list**: store revoked `jti` or session `sid` values until their tokens would expire anyway; check it at the gateway or in services with a fast cache (Redis). Only revoked tokens are stored, so it stays small.
- **Valid-after per user**: store `tokens_valid_after`; reject tokens with an older `iat`. One value handles "log out everywhere", password changes and account disabling.
- **Opaque tokens with introspection** for high-risk APIs: every check asks the authorization server, so revocation is instant, at the cost of a call (cache it for seconds).
- **Events**: OpenID back-channel logout or Shared Signals (CAEP) to tell services at once.

The trade-off: every revocation check reintroduces some state and latency that stateless JWTs were meant to avoid, so check it where it matters (gateway, sensitive services) and keep tokens short everywhere.

### How would you rotate the signing keys of your token service without logging everyone out? *
level: medium
Use asymmetric keys, a JWKS with `kid`, and overlap:

1. **Generate** K2 in the KMS or HSM.
2. **Publish** K2 in the JWKS alongside K1, while still signing with K1. Wait at least the verifiers' maximum JWKS cache time, so every verifier knows K2.
3. **Switch** the signer to K2. New tokens carry `kid: K2`.
4. **Keep K1** in the JWKS until every token signed with it has expired: at least the longest token lifetime (plus clock skew).
5. **Remove** K1, and destroy it after a retention period.

Verifiers cache the JWKS and refetch on an unknown `kid` (rate-limited), so even a missed step heals quickly.

```sim u13-rotation
life=12
overlap=6
```

Also: automate it on a schedule (90 days is common), alert if the JWKS endpoint fails, and rehearse **emergency rotation** for a leaked key, where you remove the key immediately and accept forced re-login, because the attacker could mint tokens with any expiry.

### How do services authenticate to each other in a microservices system?
level: medium
Two separate questions: **which service** is calling, and **for which user**.

Which service:

- **mTLS** with certificates issued and rotated automatically (a service mesh like Istio or Linkerd, or SPIFFE/SPIRE). Policies then say "only orders may call payments".
- Or **OAuth client credentials**, ideally with `private_key_jwt` instead of a shared secret, giving a token with the service's own scopes.
- In the cloud, **workload identity** (IAM roles, GCP workload identity) for calling cloud APIs without stored keys.

For which user:

- Pass a **signed token**, never a bare `X-User-Id` header that any caller could set.
- Use **token exchange** (RFC 8693) or have the gateway mint per-audience tokens, so each hop gets a short-lived token with `aud` set to the next service and only the claims it needs.
- Each service verifies the token itself (zero trust).

Avoid long-lived static API keys between services; if unavoidable, keep them in a secrets manager, scope them and rotate them.

### Should we build our own authentication or use a provider? How would you decide?
level: medium
Criteria:

| Factor | Points to buy | Points to self-host or build |
| --- | --- | --- |
| Team size and skills | Small team, no identity experts | A platform team that can run it |
| Features needed | Enterprise SSO, SCIM, MFA, passkeys, compliance | Simple needs, or very custom flows |
| Cost | Few users or high-value users | Millions of users where per-user pricing is huge |
| Data control | Fine with a vendor | Strict residency or sovereignty rules |
| Time to market | Weeks matter | Can invest months |

My default: buy or adopt a standard IdP (Auth0, Cognito, Clerk, or self-hosted Keycloak), and build only what is product-specific (roles, tenancy, user profile). Never build cryptography, JWT parsing, SAML parsing or an OAuth server from scratch.

Reduce lock-in with standard protocols (OIDC, SAML, SCIM), a custom domain for the login page, your own user table keyed by `sub`, and a tested export of users including password hashes.

### A security review finds tokens in localStorage in your SPA. What do you propose, and what are the trade-offs?
level: medium
The risk: any XSS bug, or a compromised third-party script, can read `localStorage` and send the tokens away, to be used later from anywhere.

Proposal, in order of preference:

1. **BFF**: a small server on the same site does the OAuth flow as a confidential client, keeps tokens server side, and gives the browser an `HttpOnly; Secure; SameSite=Lax` session cookie. API calls go through the BFF. Add CSRF protection for unsafe methods (SameSite plus a token or a custom header check).
2. If a BFF is impossible: keep the access token **in memory** only, make it short-lived, use **refresh token rotation** with reuse detection, and consider **DPoP** to bind tokens to a key the page holds.
3. Either way: a strict **Content Security Policy** and dependency hygiene to make XSS harder.

Trade-offs: a BFF adds a server hop and you must run it; in-memory tokens are lost on reload (so a silent refresh is needed); nothing makes an app safe while XSS runs in the page, but the BFF stops tokens from being stolen and reused elsewhere. See [Token storage](#u08).

### How would you protect a login endpoint against credential stuffing?
level: medium
Credential stuffing uses leaked email/password pairs from other breaches, at scale, from many IPs. Layers:

- **Make stolen passwords useless**: MFA, passkeys, and breach checks (HIBP's k-anonymity range API) at sign-up, password change and login, forcing a reset for exposed passwords.
- **Slow the bots**: rate limits per IP, per account, per device fingerprint and per ASN; progressive delays; risk-based challenges; edge bot management. Avoid hard lockouts, which attackers use for denial of service.
- **Give nothing away**: identical responses and timing for unknown users and wrong passwords.
- **Detect**: dashboards of failure rates, alerts on spikes, many accounts from one device, logins from new countries; notify users of new-device sign-ins.
- **Respond**: when an account is accessed with a known-breached password, force a reset and revoke sessions.

Mention metrics: a sudden jump in failed logins with a low success rate spread over many IPs is the signature of stuffing.

### Walk me through what happens when a user clicks "log out" in a system with SSO and microservices.
level: hard
1. **App session**: the BFF or app deletes its server-side session and clears the cookie (`Set-Cookie` with an expired date).
2. **Refresh tokens**: it revokes the refresh tokens it held for that session at the IdP.
3. **IdP session**: it redirects the browser to the IdP's `end_session_endpoint` with `id_token_hint` and a `post_logout_redirect_uri`, so the IdP ends its session too (otherwise the next visit signs in silently).
4. **Other apps**: the IdP sends **back-channel logout** tokens to other apps that shared the session (`sid`), which delete their sessions.
5. **Access tokens in flight**: short-lived JWTs held by services expire within minutes; for instant effect, the gateway checks a deny list of `sid`s or a per-user valid-after time.
6. **Audit**: the logout is logged.

Trade-offs to mention: front-channel logout is unreliable with third-party cookies blocked; perfect global logout is expensive, so production systems combine back-channel logout, short token lifetimes and checks at the gateway. "Log out everywhere" goes further and ends every session of the user, not just this one.
