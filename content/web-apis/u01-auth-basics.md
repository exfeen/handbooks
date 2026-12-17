title: Authentication vs Authorization, and Identity

Before an app can protect anything it must answer two separate questions about every request: who is this, and are they allowed to do this? This chapter separates those questions, names the pieces involved, and maps the login methods the rest of this part explains.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Identification | Claiming who you are: typing a user name or email |
| Authentication (authn) | Proving that claim: a password, a key, a fingerprint |
| Authorization (authz) | Deciding what this proven identity may do |
| Identity | Who someone or something is to a system: a user id and its attributes |
| Principal | Whoever is acting: a person, a service, a device |
| Subject | The identity a token or session is about (`sub` in a JWT) |
| Credential | What is shown as proof: password, API key, token, certificate |
| Factor | A kind of proof: something you know, have, or are |
| MFA | Multi-factor authentication: two or more different kinds |
| 401 Unauthorized | "I do not know who you are": authenticate and retry |
| 403 Forbidden | "I know who you are, and the answer is no" |
| Stateful auth | The server keeps the login (a session) and the client holds a reference to it |
| Stateless auth | The client holds a signed token that carries the login itself |
| RBAC / ABAC | Authorization by role / by attributes of user, object and context |
| Least privilege | Give each identity only the access its job needs |

> remember Words first: a **user** is a person with an account; an **account** is the record a system keeps about them. A **session** is the server's memory that you logged in. A **token** is a string that stands for a login, sent with each request. A **claim** is one fact a token states about its subject, like `role: admin`. An **identity provider** (IdP) is a service whose job is logging people in for other apps (Google, Microsoft Entra ID, Okta, Auth0).

## Three questions: who, prove it, may you

Every protected action goes through the same three steps:

1. **Identification**: you say who you are. "I am asha@example.com."
2. **Authentication**: you prove it. You type the password only Asha should know.
3. **Authorization**: the system decides what Asha may do. She may read her own invoices, not other people's, and she may not open the admin page.

Everyday versions:

| Situation | Identification | Authentication | Authorization |
| --- | --- | --- | --- |
| Hotel | You give your name at the desk | You show your passport | Your key card opens room 214 only |
| Airport | You hand over your boarding pass | Your face is checked against your passport | Your pass lets you board one flight, in one seat |
| Office | You tap your badge | The badge's chip is checked (and maybe a PIN) | The doors your badge opens depend on your team |
| Web app | Email in the login form | Password, then a code from an app | Role `editor`: may edit posts, may not delete users |

Put the steps in the order a request meets them:

```sim arrange
items=Identify: say who you are|Authenticate: prove it|Authorize: check what you may do|Access: use the resource
lines=yes
```

> trap Mixed-up words: "auth" is used for both, which causes real confusion. **Authn** is about identity (who), **authz** is about permission (what). They also fail differently: a perfect login system with no permission checks lets every logged-in user see everyone's data.

### At a hotel, your key card opens your room but not the room next door. Which step is the card's limit?
level: easy
options: Identification | Authentication | Authorization | Encryption
answer: c
1. The desk already knows who you are (identification) and checked your passport (authentication).
2. Which doors your card opens is a decision about what you are **allowed** to do: authorization.

### Which step is a JWT signature check, and which is reading its `role` claim to allow a delete?
level: medium
options: Both are authorization | Both are authentication | The signature check is authorization; the role is identification | The signature check is authentication; using the role to allow the delete is authorization
answer: d
1. Checking the signature proves the token was issued by the server and not changed, so the request really comes from the subject it names: that is authentication.
2. Deciding that `role: admin` may delete is a permission decision: authorization.
3. One token can carry both identity and permissions, but checking it and acting on it are still two different steps.

## 401 or 403: the two gates

A server checks a request in that order: first **authentication**, then **authorization**. Each gate has its own status code:

- **401 Unauthorized**: the request has no valid credentials. Despite its name, it means *unauthenticated*. The response must include a `WWW-Authenticate` header saying how to authenticate. The fix is to log in (again).
- **403 Forbidden**: the credentials are valid, the server knows exactly who this is, and the answer is still no. Logging in again will not help.

Try every mix of credentials, role and action:

```sim u01-gate
creds=valid
role=viewer
action=edit
```

In code, the two gates are usually two middleware functions, always in this order:

```js auth.js
function authenticate(req, res, next) {
  const user = sessionUser(req);                   // from a session cookie, a token, an API key...
  if (!user) return res.status(401).set("WWW-Authenticate", 'Bearer realm="api"').json({ error: "login required" });
  req.user = user;
  next();
}

const MAY = { viewer: ["read"], editor: ["read", "edit"], admin: ["read", "edit", "delete"] };
const allow = (action) => (req, res, next) =>
  MAY[req.user.role]?.includes(action) ? next() : res.status(403).json({ error: "not allowed" });

app.get("/docs/:id", authenticate, allow("read"), readDoc);
app.delete("/docs/:id", authenticate, allow("delete"), deleteDoc);
```

> tip Hide, do not refuse: when even knowing that a thing exists is a leak (someone else's private repository), many APIs answer **404** instead of 403. GitHub does this for private repositories you cannot see.

### A request arrives with no `Authorization` header and no cookie for an endpoint that needs a login. What should the server answer?
level: easy
options: 401, with a `WWW-Authenticate` header | 200 with empty data | 403 | 500
answer: a
sim: u01-gate creds=none
1. With no credentials the server cannot tell who is asking, so the first gate, authentication, fails.
2. That is 401, and the response says how to authenticate in `WWW-Authenticate`.
3. 403 would claim the server knows who you are and refuses you, which it does not.

### Asha is logged in with role `viewer` and sends `DELETE /docs/7`. What should she get?
level: easy
options: 401 | 404 | 403 | 200
answer: c
sim: u01-gate creds=valid role=viewer action=delete
1. Her credentials are valid, so authentication passes: no 401.
2. A viewer may not delete, so authorization fails: 403 Forbidden.
3. Logging in again would not change this; only a different role would.

### A mobile app shows "You do not have permission" whenever a user's session expires, and users are confused. What is the server probably doing wrong?
level: medium
options: Sending 403 for expired sessions, so the app cannot tell "log in again" from "never allowed" | Sending 401 for expired sessions | Sending 200 | Using HTTPS
answer: a
1. An expired session means the server no longer knows who this is: an authentication failure, so 401.
2. If the server sends 403, the app treats it as a permanent refusal and shows a permission message instead of sending the user to log in.
3. Send 401 for missing, invalid or expired credentials, and keep 403 for real permission refusals; the app can then refresh the token or show the login screen on 401.

## Credentials and factors

A **credential** is the thing shown as proof: a password, an API key, a session cookie, a signed token, a client certificate, a passkey. Credentials prove one of three kinds of thing, called **factors**:

| Factor | Examples | Typical weakness |
| --- | --- | --- |
| Something you **know** | Password, PIN, answer to a security question | Can be guessed, phished, reused, leaked in a breach |
| Something you **have** | Phone with an authenticator app, security key, smart card, passkey on a device | Can be lost or stolen; SMS codes can be redirected by a SIM swap |
| Something you **are** | Fingerprint, face | Cannot be changed if copied; usually only unlocks a device |

**Multi-factor authentication** (MFA) asks for two or more **different kinds**. A password plus a security question is still one factor, twice: one phishing page can ask for both. Tap some combinations:

```sim u01-factors
pick=password,question
```

> remember The point of MFA: most account takeovers start with a password stolen in a breach or a phishing page. A second factor of a different kind means a stolen password alone is no longer enough. The [MFA chapter](#u11) covers the methods and which resist phishing.

### A bank asks for a password and then the name of your first pet. Is that multi-factor authentication?
level: easy
options: Yes, two steps make two factors | Yes, because the pet name is secret | Only if it uses HTTPS | No: both are something you know, so it is one factor asked twice
answer: d
sim: u01-factors pick=password,question
1. Factors are kinds of proof, not the number of steps.
2. A password and a security answer are both something you know. Anyone who phishes or guesses one can do the same for the other, and pet names are often on social media.
3. Real MFA adds a different kind: a code from an app on your phone (have), a security key (have), or a fingerprint that unlocks a passkey (are).

### Which pair is real two-factor authentication?
level: easy
options: Password and PIN | Two different passwords | Password and a code from an authenticator app | A PIN and a security question
answer: c
1. Password and PIN, two passwords, and PIN plus security question are all something you know.
2. An authenticator app's code proves you have the phone where the app's secret is stored: something you have.
3. Know plus have is two different factors.

## Principals, subjects and identities

Not everything that logs in is a person. A **principal** is whoever is acting:

- a **user** (Asha in a browser),
- a **service** (the billing service calling the orders service, a nightly job),
- a **device** (an IoT sensor, a smart TV).

The **identity** is how the system knows that principal: a stable id (`user_8f2c`, not the email, which can change) plus attributes like name, email, roles and organisation. When a token is issued, the identity it describes is its **subject**: in a JWT that is the `sub` claim.

```json the claims of a token about Asha (see the JWT chapter)
{
  "iss": "https://login.example.com",
  "sub": "user_8f2c",
  "email": "asha@example.com",
  "roles": ["editor"],
  "exp": 1765963600
}
```

Two ideas follow:

- **One person, many identities**: Asha may have a Google identity, a GitHub identity and a local account. Linking them to one account is called **account linking**; doing it carelessly (merging on an unverified email) lets an attacker take the account over.
- **Federation**: instead of storing passwords, your app trusts an **identity provider** to authenticate people and tell you who they are. That is what "Sign in with Google" (OpenID Connect) and enterprise **single sign-on** (SAML or OIDC) do.

> tip Key accounts by a stable id: store users by an internal id, and keep email as an attribute that can change. The `sub` from an identity provider is stable for that provider; an email address is not.

### A nightly job calls your API to export reports. What kind of principal is it, and how should it authenticate?
level: medium
options: A service principal with its own credential (an API key or OAuth client credentials), scoped to exporting | A user; it should log in with an employee's password | An anonymous caller; no auth is needed | A device; it should use a fingerprint
answer: a
1. No person is acting, so it should not borrow a person's password: when that person leaves or changes it, the job breaks, and the logs blame the wrong person.
2. Give the job its own identity, a service principal, with its own credential and only the access it needs (least privilege).
3. Then the audit log shows exactly what the job did, and its key can be rotated on its own.

## Authorization: deciding what each identity may do

Authentication is mostly solved by good libraries. **Authorization bugs** are where most real breaches of APIs happen, because only your code knows your rules. The OWASP API Security Top 10 (2023) puts **Broken Object Level Authorization** first: an API that checks that you are logged in, but not that the object you asked for is yours.

```js the bug, and the fix
// BUG: any logged-in user can read any invoice by changing the number in the URL
app.get("/invoices/:id", authenticate, async (req, res) => {
  res.json(await db.invoice(req.params.id));
});

// FIX: check that this object belongs to this user (or that their role allows it)
app.get("/invoices/:id", authenticate, async (req, res) => {
  const inv = await db.invoice(req.params.id);
  if (!inv || inv.ownerId !== req.user.id) return res.status(404).json({ error: "not found" });
  res.json(inv);
});
```

The common models for writing the rules:

| Model | Decides by | Example rule |
| --- | --- | --- |
| Ownership | Who the object belongs to | Users may read their own invoices |
| RBAC (role-based) | The user's roles | `editor` may edit posts |
| ABAC (attribute-based) | Attributes of the user, the object and the context | Managers may approve expenses under 1,000 in their own department, in working hours |
| ReBAC (relationship-based) | Relations in a graph | You may view a document if you are in a group it was shared with (Google Zanzibar) |

Rules that hold in every model:

- **Deny by default**: no rule that allows it means no.
- **Check on the server, on every request**: hiding a button in the UI is not a check.
- **Least privilege**: each user, key and service gets only what its job needs.

### A user changes `/invoices/1043` to `/invoices/1044` in their browser and sees another customer's invoice. Which part failed?
level: medium
options: Authentication: the user was not logged in | Encryption: the URL was not encrypted | Rate limiting | Object-level authorization: the server never checked that invoice 1044 belongs to this user
answer: d
1. The user was properly logged in, so authentication worked.
2. The server fetched whatever id was asked for, without checking ownership. This is called IDOR (insecure direct object reference) or BOLA.
3. Fix it on the server: load the object, compare its owner with the logged-in user (or check a permission), and answer 404 or 403 if they differ. Random ids make guessing harder but do not replace the check.

## Stateful and stateless, at a glance

After a login, the app must recognise the user on every later request without asking for the password again. There are two ways to remember:

| | Stateful (sessions) | Stateless (self-contained tokens) |
| --- | --- | --- |
| What the client holds | A random session id, usually in a cookie | A signed token, often a JWT, carrying user id, roles, expiry |
| What the server keeps | The session: who, since when, what roles | Nothing per user; only the key to check signatures |
| Checking a request | Look the id up in a store (memory, Redis, database) | Check the signature and the expiry |
| Logout and revoking | Delete the session: instant | Hard: the token stays valid until it expires, unless you add a deny list |
| Scaling | Every server needs the shared session store | Any server can check any token |
| Typical use | Websites | APIs, mobile apps, service to service |

```sim flow
title=stateful: a session after login
parties=Browser|Server|Session store
steps=Browser>Server: POST /login, email + password :: Authentication happens once, here.|Server>Session store: save s_91c4: user_8f2c :: The server creates a session with a long random id and stores who it belongs to.|Server>>Browser: Set-Cookie: sid=s_91c4 :: The browser keeps the id in a cookie (HttpOnly, Secure, SameSite).|Browser>Server: GET /invoices, Cookie: sid=s_91c4 :: The cookie goes with every later request automatically.|Server>Session store: who is s_91c4? :: One lookup per request.|Session store>>Server: user_8f2c, role viewer :: Now the server knows who this is, and can authorize.|Server>>Browser: 200, Asha's invoices :: Logout later is just deleting s_91c4 from the store.
```

Neither is "better": sessions make revoking easy, tokens make checking cheap. Many systems mix them: a session for the website, short-lived tokens for the API. The [sessions](#u04), [tokens](#u05) and [JWT](#u06) chapters go deep on each.

### A user clicks "log out everywhere" after their laptop is stolen. With 24-hour stateless JWTs and nothing else, what happens to the token on the stolen laptop?
level: medium
options: It stops working at once | The browser deletes it remotely | It keeps working until it expires, up to 24 hours, because the server keeps no record it could delete | It works only for read requests
answer: c
1. A stateless token is checked by its signature and expiry alone. Nothing on the server says "this token is cancelled".
2. So the stolen token keeps working until its `exp`, up to a day.
3. The fixes are short-lived access tokens (minutes) with revocable refresh tokens, or a deny list of revoked token ids, which brings back some state.
why: This is the main trade-off of stateless auth: cheap checks, hard revocation.

## The map: which method fits where

The rest of this part explains each method. Here is where each one fits, so you can place them:

| Method | What it is | Fits | Chapter |
| --- | --- | --- | --- |
| Basic auth | User name and password in a header on every request | Internal tools, quick scripts, behind HTTPS only | [u02](#u02) |
| API keys | A long random secret per client | Server to server, developer access to an API | [u02](#u02) |
| Passwords | The login form, done right | Any app with its own accounts | [u03](#u03) |
| Sessions | Random id in a cookie, state on the server | Websites | [u04](#u04) |
| Tokens | Bearer tokens, access and refresh tokens | APIs, mobile apps | [u05](#u05) |
| JWT | A signed, self-contained token format | Stateless APIs, between services | [u06](#u06) |
| OAuth 2.0 | Letting an app act on your behalf, with limited scope | "Allow this app to read your calendar" | [u09](#u09) |
| OpenID Connect | A login layer on top of OAuth 2.0 | "Sign in with Google", single sign-on | [u10](#u10) |
| SAML | An older XML-based single sign-on standard | Enterprise SSO | [u10](#u10) |
| MFA | A second factor of a different kind | Every account worth protecting | [u11](#u11) |
| Passkeys | Public-key login bound to the site, unlocked by your device | Phishing-resistant, passwordless login | [u11](#u11) |

> trap OAuth is not login: OAuth 2.0 by itself is about **authorization** (an app getting access to your data), not about telling the app who you are. Using a bare OAuth access token as proof of identity has caused real account takeovers; OpenID Connect adds the ID token made for exactly that.

### A partner company's server calls your API every minute to sync orders. No person is involved. Which method fits best?
level: medium
options: An API key or OAuth client credentials issued to the partner, scoped to orders | The partner's employee logs in with a password each time | A session cookie copied from a browser | SAML
answer: a
1. Machine to machine, with no person present, needs a credential that belongs to the partner's system itself.
2. An API key, or OAuth 2.0 client credentials for larger setups, gives it its own identity, its own scope and its own rotation.
3. Borrowed passwords or copied cookies break when people change them, and SAML is for people logging in through a browser.

## Interview questions

### What is the difference between authentication and authorization? *
level: easy
- **Authentication** answers **who are you?** The client proves an identity with credentials: a password, a token, a certificate, a passkey. Result: a verified identity (a user id).
- **Authorization** answers **what may you do?** Given that identity, the server checks rules (ownership, roles, attributes) to allow or deny this action on this resource.

Order: authentication first, because you cannot decide permissions for an unknown caller. Authorization runs on **every request**, for **every object**.

Failure codes: failed authentication is **401** (with `WWW-Authenticate`), failed authorization is **403** (or 404 to hide that the object exists).

An analogy helps: at a hotel, showing your passport at the desk is authentication; your key card opening only your room is authorization.

A strong finish: most API breaches are authorization bugs (OWASP API Top 10 puts broken object-level authorization first), because login is handled by libraries while permission rules are custom code.

### When do you return 401 and when 403? *
level: easy
| | 401 Unauthorized | 403 Forbidden |
| --- | --- | --- |
| Means | Not authenticated: no, invalid or expired credentials | Authenticated, but not allowed |
| Client should | Log in or refresh the token, then retry | Not retry; it will not change without new permissions |
| Must include | `WWW-Authenticate` header describing the scheme | Nothing special |
| Example | No token, bad signature, expired session | A viewer tries `DELETE /docs/7` |

Nuances worth mentioning:

- The name "Unauthorized" is a historical mistake: 401 is about authentication.
- Use **404** instead of 403 when revealing that the resource exists is itself a leak (private repositories, other users' objects).
- Front ends depend on the difference: on 401 they refresh tokens or redirect to login; on 403 they show "no permission". Mixing them up gives broken UX loops.

### What is multi-factor authentication, and what counts as a factor?
level: easy
Factors are **kinds** of proof:

- **Knowledge**: something you know (password, PIN).
- **Possession**: something you have (phone with an authenticator app or passkey, hardware security key, smart card).
- **Inherence**: something you are (fingerprint, face).

**MFA** requires at least two **different** kinds. A password plus a security question is still single-factor, because one phishing page or one breach gets both.

Why it matters: stolen and reused passwords are the most common way into accounts. With a second factor of another kind, a leaked password alone is useless.

Not all second factors are equal: SMS codes can be intercepted by SIM swaps, and codes typed into a page (SMS or authenticator apps) can be phished in real time. Security keys and passkeys are phishing-resistant because they are bound to the real site's domain. Biometrics usually unlock a local key rather than being sent to the server.

### Compare stateful (session) and stateless (token) authentication. *
level: medium
| | Sessions (stateful) | Self-contained tokens such as JWT (stateless) |
| --- | --- | --- |
| Client holds | Random opaque id (cookie) | Signed token with claims |
| Server holds | Session data per user | Only signing keys |
| Per-request cost | A store lookup (Redis, database) | Signature check, no lookup |
| Revoke / logout | Delete the session, instant | Wait for expiry, or keep a deny list |
| Data freshness | Always current (change a role, it applies now) | Claims are as old as the token |
| Scaling | Shared store needed | Any server can verify |
| Size | Small cookie | Larger header on every request |

How to choose: sessions with secure cookies are the simplest safe choice for a website on one domain. Stateless tokens fit APIs used by mobile apps, third parties and many services. The common hybrid: **short-lived access tokens** (5 to 15 minutes) for cheap checks, plus a **revocable refresh token** (stateful) so logout and theft response still work.

Follow-up trap: "stateless JWTs in localStorage are more secure than cookies" is false; tokens in localStorage can be read by any XSS, while HttpOnly cookies cannot.

### What are RBAC and ABAC, and when would you use each?
level: medium
- **RBAC** (role-based access control): permissions attach to roles (`viewer`, `editor`, `admin`), and users get roles. Simple to understand and audit; it fits most business apps. Weakness: "role explosion" when rules depend on details (`editor-of-team-7-in-EU`).
- **ABAC** (attribute-based): a policy looks at attributes of the **user** (department, clearance), the **resource** (owner, sensitivity, amount) and the **context** (time, IP, device) at request time. Example: "a manager may approve expenses under 1,000 in their own department". Flexible and fine-grained, harder to reason about and test.
- **ReBAC** (relationship-based): permissions follow relations in a graph ("member of a group that the folder is shared with"), as in Google's Zanzibar and tools like OpenFGA or SpiceDB. Fits sharing models like Google Drive.

In practice: RBAC for coarse permissions plus **ownership checks** for objects, moving to ABAC or ReBAC when sharing and context rules appear. Keep the policy in one place (a policy module or engine such as OPA or Cedar), deny by default, and test it.

### What is IDOR (or BOLA), and how do you prevent it?
level: medium
**IDOR** (insecure direct object reference), called **BOLA** (broken object level authorization) in the OWASP API Top 10, where it is number one: the API uses an id from the request (`/orders/1044`) to fetch an object without checking that the caller may access **that** object. Any logged-in user can read or change others' data by changing the id.

Prevention:

- On every endpoint that takes an object id, **authorize the object**: compare its owner or tenant with the caller, or check a permission, on the server.
- Scope queries by the caller: `SELECT ... WHERE id = $1 AND owner_id = $2`, so other users' rows are never even loaded.
- Centralize the check (a policy layer or a repository that always filters by tenant), rather than remembering it in every handler.
- Answer **404** for objects the caller may not see.
- Test it: automated tests that log in as user A and request user B's objects.

Random UUIDs instead of sequential ids make guessing harder, but they are **not** a fix: ids leak through URLs, logs and shared links.

### Where should authorization checks live in a web application?
level: medium
On the **server**, for **every request**, as close to the data as is practical.

- The UI may hide buttons the user cannot use, but that is only convenience. Attackers call the API directly with `curl`.
- **Function-level** checks (may this role call this endpoint?) fit in middleware or route guards.
- **Object-level** checks (may this user touch this record?) need the object, so they live in the handler, a service layer or the query itself (filter by owner or tenant).
- **Property-level** checks: which fields of an object this user may see or change (an ordinary user must not be able to set `isAdmin` through a profile update: mass assignment).
- In microservices, the gateway can authenticate and do coarse checks, but each service still enforces its own rules; do not trust that the caller checked.

Principles: deny by default, least privilege, one policy definition reused everywhere, and audit logs of sensitive decisions.

### Which authentication method would you choose for each of these clients: a server-rendered website, a single-page app, a mobile app, a partner's server, and employees of a large company?
level: hard
| Client | Good choice | Why |
| --- | --- | --- |
| Server-rendered website | Session id in an HttpOnly, Secure, SameSite cookie | Simple, revocable, not readable by scripts |
| Single-page app on the same site | Same cookie session, or a backend-for-frontend that holds the tokens | Keeps tokens out of JavaScript, away from XSS |
| Mobile app | OAuth 2.0 authorization code + PKCE through the system browser; short access token, refresh token in secure storage (Keychain, Keystore) | No password handling in the app; revocable refresh |
| Partner's server | API key over HTTPS, or OAuth client credentials (or mTLS) | Machine identity, scoped and rotatable |
| Company employees | Single sign-on with OIDC or SAML through the company's identity provider, with MFA | Central accounts, instant offboarding |

Then add on top for every case: MFA or passkeys for people, rate limits on login, and authorization on every request.

### What do principal, identity, subject and credential mean, and how do they relate?
level: easy
- A **principal** is the actor making a request: a person, a service or a device.
- Its **identity** is how the system represents it: a stable id plus attributes (email, roles, tenant).
- A **credential** is what the principal presents to prove that identity: a password, API key, certificate, passkey signature or token.
- The **subject** is the identity a token or session is about; in JWT and OIDC it is the `sub` claim, a stable id from the issuer.

How they connect: the principal presents a credential, authentication verifies it and establishes the identity, and the result (a session or a token) names that identity as its subject. Authorization then works on the identity's attributes.

Practical point: key users by a stable internal id or the provider's `sub`, never by email, which can change and can be reassigned.
