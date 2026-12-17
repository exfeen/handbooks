title: OpenID Connect, SSO and SAML

OAuth tells an app what it may access; OpenID Connect adds who the user is, with a signed ID token. With that one idea you can build "Sign in with Google", single sign-on across many apps, and the enterprise logins that SAML still runs.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Authentication | Proving **who** someone is (sign in) |
| Authorization | Deciding what they **may do** |
| OpenID Connect (OIDC) | An identity layer on OAuth 2.0: the app gets an **ID token** saying who signed in |
| ID token | A signed JWT for the **app**, with `iss`, `sub`, `aud`, `exp`, `iat`, `nonce` |
| `openid` scope | The scope that turns an OAuth request into an OIDC one |
| `sub` | The user's stable, unique id at that issuer; the pair (`iss`, `sub`) identifies a user |
| `nonce` | A random value the app sends and finds again in the ID token, against replay |
| UserInfo | An endpoint that returns profile claims for an access token |
| Discovery | `/.well-known/openid-configuration`: one JSON listing the provider's endpoints |
| JWKS | The provider's public signing keys, picked by `kid` |
| Identity provider (IdP) | The service that signs users in: Google, Okta, Microsoft Entra ID, Keycloak |
| Relying party (RP) / service provider (SP) | An app that trusts the IdP's answer (RP in OIDC, SP in SAML) |
| SSO | Single sign-on: sign in once at the IdP, get into many apps |
| SAML 2.0 | An older XML standard for SSO: the IdP sends a signed **assertion** to the SP |
| Federation | Trusting identities issued by another organisation's IdP |
| Single logout | Ending the IdP session and every app session that came from it |

> remember Words first: a **claim** is one fact about the user inside a token, like `"email": "asha@example.com"`. A **JWT** is a signed token in three base64url parts, header, payload and signature (see [JWT](#u06)). **Issuer** means who made and signed the token. **Audience** means who the token is meant for. An **assertion** is SAML's word for a signed statement about a user. **Provisioning** means creating the user's account in an app.

## Authentication is not authorization

Two different questions:

- **Authentication**: who are you? Answered by a password, a passkey, a code, or an IdP vouching for you.
- **Authorization**: what may you do? Answered by roles, permissions and scopes (see [Authorization](#u12)).

OAuth 2.0 only does the second. Its access token says "the holder may call this API", and it is meant for the API, not for the app. Teams that used OAuth to log people in ("if I can call `/me` with this token, the user must be whoever `/me` says") built a real hole:

1. Your mobile app sends an access token from the provider to your backend, which calls `/me` and logs in whoever comes back.
2. An attacker makes a harmless quiz app that also uses "Log in with the same provider", and collects its users' access tokens.
3. The attacker sends those tokens to your backend. `/me` works, because the tokens are valid, so your backend logs the attacker in as each of those users.

The token was never meant for your app, but nothing in it said so. **OpenID Connect** fixes this with an **ID token** whose `aud` (audience) claim names the one app it was issued to, signed by the provider so nobody can change it.

### A backend logs users in by taking an access token from its mobile app and calling the provider's /userinfo. What is the risk?
level: hard
options: None, the provider checked the password | The /userinfo call is too slow | An access token issued to any other app for the same provider will also work, so a malicious app can replay its users' tokens and log in as them | Access tokens cannot be sent over HTTPS
answer: c
1. An access token says "the holder may call this API". It does not say which app it was issued to in a way your backend checks.
2. A malicious app that uses the same provider gets valid tokens for its own users and sends them to your backend.
3. `/userinfo` answers happily, and your backend creates a session for that user.
4. The fix is OIDC: accept an ID token and check its signature, `iss`, and that `aud` is your own client_id.
why: This "token substitution" mistake caused real account takeovers in apps that used OAuth for login.

### Which question does OpenID Connect add an answer to?
level: easy
options: Who is the user who just signed in? | Which scopes may this app use? | How long should a session last? | Which roles does the user have in my app?
answer: a
1. Scopes and access are OAuth's part.
2. OIDC adds authentication: an ID token saying which user signed in, when, at which issuer, and for which app.
3. Session lengths and in-app roles are your app's own decisions.

## OpenID Connect in one flow

OIDC is the authorization code flow from [OAuth](#u09) with three changes:

- the `scope` includes `openid` (often with `email` and `profile`);
- the app sends a random `nonce` too;
- the token response holds an `id_token` next to the access token.

```sim flow
title=Sign in with Google, using OIDC
parties=Browser|Your app|Google
steps=Browser>Your app: clicks Sign in with Google :: The user is on your login page.|Your app: makes state, nonce, verifier :: Three random values, stored in the pre-login session: state against CSRF, nonce against replay, code_verifier for PKCE.|Your app>>Browser: 302 to Google /authorize :: response_type=code, client_id, redirect_uri, scope=openid email profile, state, nonce, code_challenge, code_challenge_method=S256.|Browser>Google: GET /o/oauth2/v2/auth?... :: Google shows its own sign-in page; your app never sees the password.|Google>>Browser: account picker, consent :: If the user is already signed in to Google, this is one click.|Google>>Browser: 302 callback?code&state :: Back to your registered redirect URI.|Browser>Your app: GET /callback?code&state :: Your app checks state first.|Your app>Google: POST /token code + verifier :: Back channel, with your client secret.|Google>>Your app: id_token + access_token :: The id_token is a signed JWT about the user.|Your app: verify the ID token :: Signature (JWKS, kid), iss, aud = my client_id, exp, nonce.|Your app: find user by (iss, sub) :: Create the account the first time, or link it.|Your app>>Browser: Set-Cookie: session :: From here on it is your own ordinary session.
```

Notice the last step. The ID token proves the login once. After that, your app runs its **own** session, with an `HttpOnly` cookie, exactly as in [Sessions](#u04). You do not send the ID token with every request.

The first redirect, for real:

```http the authorization request to Google (line breaks added)
GET /o/oauth2/v2/auth?response_type=code
    &client_id=123456-abc.apps.googleusercontent.com
    &redirect_uri=https%3A%2F%2Fprintme.example%2Fauth%2Fgoogle%2Fcallback
    &scope=openid%20email%20profile
    &state=Wq8b3c
    &nonce=n-0S6_WzA2Mj
    &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
    &code_challenge_method=S256 HTTP/1.1
Host: accounts.google.com
```

### Which one change turns an OAuth authorization request into an OpenID Connect one?
level: easy
options: Sending the user's email in the URL | Using `response_type=token` | Removing `state` | Adding `openid` to the scope
answer: d
1. The `openid` scope is what tells the provider "this is an OIDC request: give me an ID token".
2. `response_type=token` is the deprecated implicit flow, and `state` is still needed.
3. Personal data such as an email never goes in a URL.

## The ID token

An ID token is a JWT. Decoded, its payload looks like this:

```json an ID token's payload
{
  "iss": "https://accounts.google.com",
  "sub": "110169484474386276334",
  "aud": "123456-abc.apps.googleusercontent.com",
  "iat": 1765979940,
  "exp": 1765983540,
  "nonce": "n-0S6_WzA2Mj",
  "auth_time": 1765979935,
  "amr": ["pwd", "mfa"],
  "email": "asha@example.com",
  "email_verified": true,
  "name": "Asha Rao"
}
```

| Claim | Meaning | Why you care |
| --- | --- | --- |
| `iss` | Issuer: who made it | Must be the provider you expect |
| `sub` | Subject: the user's id at this issuer | Your key for the user, with `iss`. Never changes |
| `aud` | Audience: the client_id it was made for | Must be **your** client_id |
| `exp`, `iat` | Expiry and issue time (seconds since 1970) | Reject expired tokens |
| `nonce` | The value your app sent | Must match the one in this browser's session |
| `auth_time`, `amr`, `acr` | When and how the user signed in | For step-up: "was MFA used in the last 10 minutes?" |
| `email`, `email_verified` | The email and whether the provider checked it | Only trust email if verified, and still do not key accounts on it |
| `azp` | Authorized party | Must be your client_id if `aud` holds several values |

> trap Do not use email as the user's id: people change their email, some providers let users set an unverified one, and the same address can belong to different people over time. Store and look up users by (`iss`, `sub`). Email is a contact detail.

### Two users of your app sign in with Google. Which value should be the key you store to recognise each one next time?
level: easy
options: `email` | (`iss`, `sub`) | `name` | The `nonce`
answer: b
1. `sub` is unique and stable for a user at one issuer, and `iss` says which issuer, so the pair is unique across all providers.
2. Emails and names can change, and an email can be reassigned.
3. The nonce is a one-time value for a single login.

## Checking an ID token

An app must check every ID token before believing it. The order from the OIDC specification:

1. **Signature**: read the `kid` in the header, find that public key in the provider's JWKS, and check the signature with the expected algorithm (for example `RS256`). Refuse `alg: none` and any algorithm you did not expect.
2. **`iss`** equals the expected issuer exactly.
3. **`aud`** contains your client_id (and `azp` is yours if there are several audiences).
4. **`exp`** is in the future (allow a minute of clock skew), and `iat` is not absurd.
5. **`nonce`** equals the nonce stored in this browser's session, which you then delete.

Change each claim and watch which check catches it:

```sim u10-idtoken
aud=other
```

In Node, the `jose` library does steps 1 to 4 in one call, and you add the nonce:

```js verify-id-token.js
import { createRemoteJWKSet, jwtVerify } from "jose";

const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));   // cached, refreshed on unknown kid

export async function verifyIdToken(idToken, expectedNonce) {
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],   // Google uses both forms
    audience: process.env.GOOGLE_CLIENT_ID,
    algorithms: ["RS256"],
    clockTolerance: 60,
  });
  if (payload.nonce !== expectedNonce) throw new Error("nonce mismatch");
  return { iss: payload.iss, sub: payload.sub, email: payload.email_verified ? payload.email : null };
}
```

> tip Check the signature anyway: when you get the ID token straight from the token endpoint over TLS (the code flow), the channel already proves it came from the provider, so some libraries skip the signature there. Checking it anyway costs almost nothing, and is required when the token arrives any other way, such as from a mobile app or a Google sign-in button.

### Your app accepts an ID token whose signature and issuer are fine, but `aud` is another company's client_id. Should you sign the user in?
level: medium
options: Yes, Google signed it, so the user is real | No: the token was issued to another app, which may be replaying it to you | Yes, if the email is verified | Only if the token is less than an hour old
answer: b
sim: u10-idtoken aud=other
1. The signature only proves Google made the token, not that it was made for you.
2. Any app can obtain ID tokens for its own users. If you accept tokens meant for others, that app can sign in to yours as any of its users.
3. So `aud` must contain your own client_id; otherwise refuse, whatever else is true.

### A login fails with "nonce mismatch". The user says they pressed Back and signed in again in a second tab. What happened?
level: medium
options: Google's keys rotated | The client secret expired | The user's clock is wrong | The callback carried an ID token from a different login than the one this session's stored nonce belongs to, so the app refused it
answer: d
sim: u10-idtoken nonce=different
1. Each login attempt stores its own nonce in the session; starting a second one replaces it.
2. The ID token from the first attempt carries the old nonce, which no longer matches.
3. Refusing is right: the app cannot tell this from a replayed or injected token. Restart the login cleanly.
why: nonce binds the ID token to the one login request this browser made.

## Discovery, JWKS and UserInfo

Every OIDC provider publishes one JSON document that lists everything an app needs. You give a library the issuer URL, and it finds the rest:

```bash discovery
curl -s https://accounts.google.com/.well-known/openid-configuration
```

```json the important parts of the answer
{
  "issuer": "https://accounts.google.com",
  "authorization_endpoint": "https://accounts.google.com/o/oauth2/v2/auth",
  "token_endpoint": "https://oauth2.googleapis.com/token",
  "userinfo_endpoint": "https://openidconnect.googleapis.com/v1/userinfo",
  "jwks_uri": "https://www.googleapis.com/oauth2/v3/certs",
  "response_types_supported": ["code", "id_token", "code id_token"],
  "id_token_signing_alg_values_supported": ["RS256"],
  "scopes_supported": ["openid", "email", "profile"],
  "code_challenge_methods_supported": ["plain", "S256"]
}
```

Providers that support logout add an `end_session_endpoint` here too (Okta, Entra ID and Keycloak do; Google does not).

- **JWKS** (JSON Web Key Set) at `jwks_uri` holds the provider's **public** keys, each with a `kid`. The provider **rotates** keys: it publishes the new key before signing with it, and keeps the old one listed until tokens signed with it have expired. Your app caches the JWKS and fetches it again when it sees a `kid` it does not know. The same pattern runs inside your own systems: see [Designing auth for production](#u13).
- **UserInfo** returns profile claims for an access token: `GET /userinfo` with `Authorization: Bearer ...`. Use it for extra details; use the ID token for the login itself.
- **Standard scopes** ask for groups of claims: `profile` (name, picture, locale), `email`, `address`, `phone`, and `offline_access` for a refresh token.

### Your login suddenly fails with "no key found for kid abc123" right after the provider rotated keys. What is the right fix?
level: medium
options: When a token's kid is not in the cached JWKS, fetch the JWKS again (rate-limited) and retry | Hard-code the new public key | Turn off signature checking for a day | Ask users to sign in again later
answer: a
1. Providers rotate keys and publish the new one in the JWKS; hard-coding a key breaks at every rotation.
2. A cache that never refreshes will not know the new `kid`.
3. The standard pattern is: cache the JWKS, and on an unknown `kid` refetch it once (with a limit, so attackers cannot make you fetch on every request).
why: kid lets the verifier pick the right key while old and new keys overlap.

## Sign in with Google, end to end

Here is the whole job for "Sign in with Google" on a server-rendered app:

1. **Register** the app in the Google Cloud console: an OAuth client of type "Web application", with the exact redirect URI `https://printme.example/auth/google/callback`. You get a client_id and a client secret.
2. **Start**: on click, make `state`, `nonce` and a PKCE verifier, store them in the pre-login session, and redirect to the authorization endpoint with `scope=openid email profile`.
3. **Callback**: check `state`, swap the code at the token endpoint (with the verifier and secret), and **verify the ID token** as above.
4. **Find or create** the user by (`iss`, `sub`). On first sign-in, create the account; if an account with the same email exists, follow the linking rules below instead of merging blindly.
5. **Start your own session**: regenerate the session id (against session fixation), set an `HttpOnly; Secure; SameSite=Lax` cookie, and redirect to where the user was going.
6. **Keep tokens only if you need them**: if you only wanted the login, throw the access token away. If you need Google APIs later, store the refresh token encrypted on the server.

```js routes/google-login.js, the callback
app.get("/auth/google/callback", async (req, res) => {
  const pre = req.session.login;                       // { state, nonce, verifier }
  delete req.session.login;
  if (!pre || req.query.state !== pre.state) return res.status(400).send("bad state");
  const tokens = await exchangeCode(req.query.code, pre.verifier);    // POST to the token endpoint
  const who = await verifyIdToken(tokens.id_token, pre.nonce);
  const user = await users.findOrCreateByIdentity("google", who.sub, { email: who.email });
  req.session.regenerate(() => {                        // new session id after login
    req.session.userId = user.id;
    res.redirect("/");
  });
});
```

> tip Do not write this by hand in production: use a certified OpenID Connect library (`openid-client` in Node, Authlib in Python, Spring Security) or your identity platform's SDK. The libraries handle discovery, JWKS caching, PKCE and every check above. Knowing the steps lets you configure them properly and pass the interview.

### After a successful Google sign-in, how should your app keep the user signed in on later requests?
level: medium
options: Send the ID token on every request and verify it each time | Keep the Google access token in localStorage | Start its own session (a new session id in an HttpOnly cookie) and stop using the ID token | Redirect to Google on every page
answer: c
1. The ID token proves one login to your app, once. It is not designed as a session token for every request, and it is short-lived.
2. Your app then runs a normal session, with a fresh session id to block session fixation.
3. Keep provider tokens only if you call provider APIs, and then on the server.

## Single sign-on

**Single sign-on** (SSO) means a user signs in once and gets into many apps. It works because of one extra session: the **IdP's own session**.

- Each app (the **relying party** or **service provider**) has its own session cookie, for its own domain.
- The **IdP** (say `login.company.com`) has its session cookie too.
- When an app has no session, it sends the browser to the IdP. If the IdP's cookie is there, the IdP does not ask for a password: it sends the browser straight back with a fresh code or assertion.

Open Mail, then Docs, and count the passwords. Then try the two kinds of logout:

```sim u10-sso
```

Why companies want SSO:

- **One strong login**: MFA and passkeys are set up once, at the IdP, for every app.
- **One switch to turn off**: when someone leaves, disabling them at the IdP locks every app (at least for new sign-ins).
- **Fewer passwords** to reuse, phish and reset.
- Central **audit**: one place records every sign-in.

> trap SSO is not one shared session: each app still has its own session, and logging out of one app does not log you out of the IdP. Disabling a user at the IdP stops new sign-ins, but sessions already running in apps live on until they expire, unless the apps are told (single logout) or keep their sessions short.

### A user signed in to the IdP an hour ago, then opens a new internal app for the first time. Why are they not asked for a password?
level: easy
options: The new app read the other apps' cookies | The IdP shared the password with the app | Browsers remember passwords for all apps | The new app sent them to the IdP, which still had its own session cookie and sent them straight back with a fresh login result
answer: d
sim: u10-sso start=signed-in
1. The new app has no session, so it redirects the browser to the IdP.
2. The browser sends the IdP its own cookie; the IdP sees a live session and needs no password.
3. It redirects back at once with a code (OIDC) or an assertion (SAML), and the app makes its own session.
why: Cookies are per domain. The app never sees another app's cookies; SSO works through the IdP's cookie.

## SAML in plain words

**SAML 2.0** (Security Assertion Markup Language, 2005) is the older SSO standard, and it still runs most enterprise logins. Same idea as OIDC, different wrapping:

- The app is the **service provider (SP)**, the login service is the **identity provider (IdP)**.
- Instead of a JWT, the IdP sends an **assertion**: an XML document saying "this is asha@corp.com, signed in at 09:14, with these attributes", signed with an **XML signature**.
- Instead of a back-channel token request, the signed response usually travels **through the browser** as an auto-submitted HTML form: the **HTTP-POST binding**, posted to the SP's **ACS URL** (Assertion Consumer Service).
- The two sides are set up by swapping **metadata** XML files: entity ids, URLs and signing certificates.

```sim flow
title=SAML login started at the app (SP-initiated)
parties=Browser|App (SP)|IdP
steps=Browser>App (SP): GET /dashboard :: The user has no session at the app.|App (SP)>>Browser: redirect + AuthnRequest :: The SP sends the browser to the IdP with a SAML AuthnRequest (deflated and base64 encoded in the URL).|Browser>IdP: AuthnRequest :: The IdP reads which SP is asking.|IdP>>Browser: sign in, or reuse session :: Password, MFA, or nothing if the IdP session is alive.|IdP>>Browser: HTML form with SAMLResponse :: A page with a hidden field holding the signed XML, and a script that submits it.|Browser>App (SP): POST /saml/acs :: The browser posts the response to the ACS URL.|App (SP): checks signature, audience :: Signature with the IdP's certificate, Audience = my entity id, NotOnOrAfter, InResponseTo, assertion id not seen before.|App (SP)>>Browser: Set-Cookie: session :: The SP makes its own session.
```

A trimmed assertion:

```text a SAML assertion, trimmed
<saml:Assertion ID="_d71a3a8e" IssueInstant="2026-12-17T09:14:02Z">
  <saml:Issuer>https://idp.corp.com</saml:Issuer>
  <ds:Signature>... signs the element with ID _d71a3a8e ...</ds:Signature>
  <saml:Subject>
    <saml:NameID Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress">asha@corp.com</saml:NameID>
    <saml:SubjectConfirmation Method="urn:oasis:names:tc:SAML:2.0:cm:bearer">
      <saml:SubjectConfirmationData InResponseTo="_req42" NotOnOrAfter="2026-12-17T09:19:02Z"
        Recipient="https://app.example/saml/acs"/>
    </saml:SubjectConfirmation>
  </saml:Subject>
  <saml:Conditions NotBefore="2026-12-17T09:13:02Z" NotOnOrAfter="2026-12-17T09:19:02Z">
    <saml:AudienceRestriction><saml:Audience>https://app.example</saml:Audience></saml:AudienceRestriction>
  </saml:Conditions>
  <saml:AttributeStatement>
    <saml:Attribute Name="groups"><saml:AttributeValue>finance</saml:AttributeValue></saml:Attribute>
  </saml:AttributeStatement>
</saml:Assertion>
```

| | SAML 2.0 | OpenID Connect |
| --- | --- | --- |
| Format | XML assertion, XML signature | JSON, signed JWT |
| Delivery | Through the browser (HTTP-POST form) | Code through the browser, tokens on the back channel |
| Fits | Browser web apps | Web, mobile, SPAs, APIs |
| Setup | Metadata files, certificates | Discovery URL, client_id |
| Where you meet it | Enterprises, Microsoft Entra ID, Okta, ADFS, universities | Consumer logins, modern enterprise apps |

When do you need SAML? When you sell to businesses whose IdP or IT policy requires it ("we only do SAML SSO"), or connect to older enterprise software. New in-house systems usually choose OIDC, and identity platforms let you support both.

> trap XML signatures are easy to check wrongly: **XML signature wrapping** attacks move the signed assertion aside and insert a forged one that the app reads instead. Real breaches came from apps that checked "a signature is valid somewhere in the document" rather than "the exact element I am reading is signed". Never write a SAML parser yourself: use a maintained library, keep it updated, turn off XML external entities, and check Audience, Recipient, the time window, `InResponseTo`, and that each assertion id is used only once.

### A SAML SP checks the signature but not the Audience. What can go wrong?
level: hard
options: Nothing, the signature proves everything | An assertion the IdP issued for a different SP (any app the attacker can sign in to) can be replayed to this SP to sign in there | The SP will reject every login | The assertion's XML becomes invalid
answer: b
1. The IdP signs assertions for every SP it serves, with the same key.
2. The Audience says which SP an assertion is for. Without that check, an assertion meant for another, perhaps less trusted, app is accepted here.
3. It is the SAML twin of OIDC's `aud` check.
why: A valid signature says who made it, not who it is for.

## Federation and linking accounts

**Federation** means your app trusts identities from IdPs that other organisations run. Two common shapes:

- **Social login**: "Sign in with Google, Apple, GitHub or Microsoft" for consumers.
- **Enterprise federation** in B2B SaaS: each customer company connects its own IdP (Okta, Entra ID, Google Workspace) over OIDC or SAML. The login page asks for the email first, sees `@acme.com`, and sends the user to Acme's IdP. That is called **home realm discovery**. Accounts are often created on first sign-in (**just-in-time provisioning**) or pushed from the IdP ahead of time with **SCIM**, which also removes users when they leave.

The hard part is **account linking**: a user who signed up with email and password later clicks "Sign in with Google". Is that the same person?

- **Safe**: the user is already signed in and clicks "connect Google" in settings, or the provider says `email_verified: true` **and** you trust it to own that email domain (Google for `@gmail.com`), and you ask the user to confirm with their existing password or an emailed link.
- **Dangerous**: merging any login whose email matches. Some providers let users set an email they do not control. An attacker signs up there with the victim's address and is merged into the victim's account.
- **Pre-hijacking**: the attacker registers with the victim's email and a password **before** the victim does. The victim later signs in with Google, the app merges, and the attacker's password still works. Fix: do not let unverified email-password accounts be merged; verify email at sign-up.

Store identities in their own table, so one user can have many:

```sql identities table
CREATE TABLE identities (
  user_id    bigint NOT NULL REFERENCES users(id),
  issuer     text   NOT NULL,           -- https://accounts.google.com
  subject    text   NOT NULL,           -- the sub claim
  email      text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (issuer, subject)
);
```

### A user signs in with a new social provider whose email claim matches an existing account, but the provider does not say the email is verified. What should the app do?
level: medium
options: Merge the accounts, the emails match | Delete the existing account | Create a separate account or ask the user to prove they own the existing account before linking | Use the newer login's password
answer: c
1. An unverified email from a provider may have been typed by anyone, including an attacker who wants your victim's account.
2. Merging on that email hands the attacker the victim's account.
3. Link only when the user proves control of the existing account (sign in to it, or click a link sent to that address), or when a trusted provider verified the email.

## Logging out everywhere

Logout is the weakest part of SSO, because there are several sessions to end:

| Kind | What happens | Catch |
| --- | --- | --- |
| Local logout | The app deletes its own session | The IdP session lives, so the next visit signs in silently |
| RP-initiated logout | The app also redirects to the IdP's `end_session_endpoint` with `id_token_hint` and `post_logout_redirect_uri` | Other apps keep their sessions |
| Front-channel logout | The IdP's logout page loads each app's logout URL in hidden iframes | Browsers blocking third-party cookies break it |
| Back-channel logout | The IdP POSTs a signed **logout token** (a JWT with `sid` or `sub`) to each app's logout endpoint, server to server | Each app must find and kill sessions by `sid` |
| SAML single logout (SLO) | LogoutRequest messages passed between IdP and SPs | Fragile; one broken SP stops the chain |

In practice teams combine RP-initiated logout, back-channel logout where supported, and **short app sessions** that re-check with the IdP (a silent redirect) every so often, so a disabled user is cut off within minutes.

### A company disables a fired employee at the IdP at 10:00. At 10:30 the employee still uses an internal app they had open. Why?
level: medium
options: The app has its own session, made before 10:00, and nothing told it to end; it only learns at the next IdP round trip | The IdP failed to disable them | SSO lets users keep access for a day by design | The employee's browser cached the password
answer: a
sim: u10-sso
1. Disabling at the IdP stops **new** sign-ins.
2. The app's own session cookie is still valid, so the app never needs to ask the IdP.
3. Fixes: back-channel logout (the IdP tells the app), SCIM deprovisioning, and short app sessions that re-check with the IdP.
why: SSO centralises login, not every running session.

## Interview questions

### What is the difference between OAuth 2.0 and OpenID Connect? *
level: easy
- **OAuth 2.0** is for **authorization**: an app gets an **access token** to call an API on a user's behalf, limited by scopes. The token is for the API; the app is not meant to read identity from it.
- **OpenID Connect** is a layer on top for **authentication**: with the `openid` scope, the app also gets an **ID token**, a signed JWT for the app itself, saying who the user is (`sub`), who vouches (`iss`), for which app (`aud`), when (`iat`, `auth_time`) and how (`amr`, `acr`).

OIDC also standardises what OAuth left open: the `nonce`, the UserInfo endpoint, standard claims and scopes (`profile`, `email`), discovery (`/.well-known/openid-configuration`), JWKS for keys, and logout.

So: "Sign in with Google" is OIDC. "Let this app read my Google Calendar" is OAuth. Often one flow does both: the app gets an ID token for login and an access token for the API.

### What is in an ID token, and how do you validate it? *
level: medium
An ID token is a signed JWT. Key claims: `iss` (issuer), `sub` (stable user id), `aud` (the client_id it is for), `exp` and `iat`, `nonce`, plus optional `auth_time`, `amr`, `acr`, `email`, `email_verified`, `name`.

Validation, in order:

1. Parse the header; pick the key from the issuer's **JWKS** by `kid`; check the signature with an **allow-listed algorithm** (never `none`, never an HMAC algorithm with the public key as the secret).
2. `iss` equals the expected issuer exactly.
3. `aud` contains my client_id; if several audiences, `azp` is me.
4. `exp` in the future, with a small clock skew allowance; `iat` reasonable.
5. `nonce` equals the value saved in this browser's session for this login, then delete it.
6. If the app needs it: `auth_time` recent enough, `acr`/`amr` show MFA.

Then identify the user by (`iss`, `sub`), never by email alone, and start the app's own session. Follow-up: JWKS caching and refetch on unknown `kid` for key rotation.

### How does single sign-on work? *
level: medium
SSO rests on a central **identity provider** with its own session, and apps that trust it.

1. The user opens App A. It has no session, so it redirects the browser to the IdP (an OIDC `/authorize` or a SAML AuthnRequest).
2. The IdP signs the user in (password, MFA, passkey) and sets **its own session cookie** on its own domain.
3. It sends the browser back to App A with a code (OIDC) or a signed assertion (SAML). App A checks it and creates its own session.
4. Later the user opens App B. It redirects to the IdP; the browser sends the IdP's cookie; the IdP sees a live session and redirects back **without asking for a password**.

```sim u10-sso
```

Points to add:

- Each app has its own session; the IdP session is what is shared. Cookies never cross domains.
- Benefits: one place for MFA and policy, one switch for offboarding, fewer passwords, central audit.
- Weak spot: logout. Ending the IdP session does not end app sessions unless you use back-channel logout, SLO, or short app sessions.

### What is SAML and when would you use it instead of OIDC?
level: medium
**SAML 2.0** is an XML-based SSO standard. The **IdP** sends the **SP** (your app) a signed XML **assertion** about the user, usually through the browser as an auto-posted form to the SP's **ACS URL**. Trust is set up by exchanging **metadata** (entity ids, endpoints, certificates).

Use SAML when:

- your B2B customers' IT departments require it (very common with Okta, Entra ID, ADFS, Ping);
- you integrate with older enterprise or university systems.

Prefer **OIDC** for new systems: JSON and JWT are simpler, it works for mobile apps and SPAs, and it comes with discovery and key rotation built in.

Security points that show depth:

- Validate the signature on the exact element you read (XML signature wrapping attacks).
- Check Audience, Recipient, NotBefore/NotOnOrAfter, `InResponseTo`, and keep a cache of assertion ids to block replay.
- Disable external entities in the XML parser (XXE).
- Be careful with IdP-initiated login: no `InResponseTo` to tie it to a request, so it is easier to replay or inject.

Most teams use an identity platform or a library that supports both protocols, rather than parsing SAML themselves.

### Why must the app check the `aud` and `nonce` claims of an ID token?
level: medium
- **`aud`** says which app the token was issued to. Without the check, any app that uses the same provider can take an ID token it received for its own users and present it to your app, signing in as those users. The provider's signature is valid either way; only `aud` says it is not for you.
- **`nonce`** ties the token to one specific login request from this browser. The app generates it, stores it in the session, sends it in the authorization request, and the provider copies it into the ID token. Without it, an attacker who obtained an old or someone else's ID token could inject it into a login (replay or token injection).

Both checks are required by the OIDC specification, along with the signature, `iss` and `exp`. They are the JWT version of the same principle as SAML's Audience and `InResponseTo`.

### How would you add "Sign in with Google" to an existing app that has email and password accounts?
level: medium
1. Register an OAuth client of type web application in Google Cloud, with exact redirect URIs per environment.
2. Use a certified OIDC library: discovery from `https://accounts.google.com`, authorization code flow with PKCE, `scope=openid email profile`, `state` and `nonce`.
3. On callback: check state, exchange the code, validate the ID token (signature, `iss`, `aud`, `exp`, `nonce`).
4. Add an `identities` table keyed by (`issuer`, `subject`), linked to `users`, so one user can have password, Google and later other logins.
5. **Linking rules**: if (`iss`, `sub`) is known, sign in. If not, and an existing account has the same email, do not merge blindly: merge only if Google marks the email verified and the existing account's email was verified too, or ask the user to sign in with their password to confirm linking. Otherwise create a new account.
6. Regenerate the session id and set your normal session cookie.
7. Add "connect / disconnect Google" in settings, and make sure a user cannot remove their last way to sign in.

Edge cases interviewers like: a user whose Google email changes (you keyed on `sub`, so nothing breaks), pre-hijacking (verify emails at sign-up), and Google Workspace domains (check the `hd` claim if only company accounts may sign in).

### What is federation, and how would you support enterprise SSO for many customer companies in a B2B SaaS?
level: hard
**Federation** means trusting identities issued by an IdP another organisation runs. In B2B SaaS each customer brings its own IdP.

Design:

- **Per-tenant connections**: each customer tenant has an SSO connection (OIDC or SAML) with its own issuer, client or entity id, certificates and allowed email domains. Admins set it up in a self-service settings page by uploading metadata or entering a discovery URL.
- **Home realm discovery**: the login page asks for the email first; `@acme.com` maps to Acme's connection, so the user is sent to Acme's IdP. Verify domain ownership (a DNS TXT record) before a tenant can claim a domain.
- **Identity mapping**: key users on (connection, subject), map IdP groups to your roles, and create users just-in-time or by **SCIM** provisioning, which also deprovisions leavers.
- **Policy**: tenants can enforce "SSO only" (no passwords), session length and MFA at their IdP.
- **Isolation**: an assertion from Acme's IdP can only sign in users of Acme's tenant; check this on every login, or one tenant's IdP could mint logins for another's users.
- **Build vs buy**: most teams use WorkOS, Auth0, Okta Customer Identity, Keycloak or Cognito for the protocol work.

Follow-ups: what happens when a customer rotates their SAML certificate (support two certificates during the change), and how to give their support staff break-glass access without SSO.

### Explain the different logout mechanisms in SSO and their trade-offs.
level: hard
There are at least two layers of session: the IdP's and each app's. Options:

| Mechanism | How | Trade-off |
| --- | --- | --- |
| Local logout | App deletes its session | Simple; IdP session survives, so the next visit signs in silently |
| RP-initiated logout | App redirects to IdP `end_session_endpoint` with `id_token_hint` | Ends IdP session; other apps unaffected |
| Front-channel logout | IdP renders hidden iframes to each app's logout URL | Breaks when third-party cookies are blocked, which is now normal |
| Back-channel logout | IdP POSTs a signed logout token (`iss`, `aud`, `sid` or `sub`, `events`) to each app | Reliable server to server; apps must index sessions by `sid` |
| SAML SLO | Chained LogoutRequest/Response | Fragile across many SPs |

A sound production design:

- Local logout plus RP-initiated logout from every app's logout button.
- Back-channel logout for apps that support it.
- Short app sessions (say 8 to 12 hours, or minutes of idle time for sensitive apps) with silent re-checks at the IdP, so a disabled user is cut off soon even if a logout message is lost.
- On a shared computer, explain clearly what "log out" covers.
