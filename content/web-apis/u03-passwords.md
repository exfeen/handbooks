title: Passwords and the Login Flow, Done Right

Passwords are still how most people log in, and most account takeovers still start with one. Doing passwords right means sensible rules at signup, slow hashes in the database, a login that gives attackers nothing to learn, limits on guessing, and a reset flow that cannot be turned into a back door.

## Cheat sheet

| Term | What it means |
| --- | --- |
| NIST SP 800-63B | The US guidelines most password advice comes from (revision 4, 2025) |
| Length over complexity | Long passwords and passphrases; no "1 symbol, 1 capital" rules |
| Blocklist check | Refuse passwords found in breaches or on common-password lists |
| Password hash | A slow, salted, one-way function: argon2id, bcrypt, scrypt |
| Salt | Random bytes stored with each hash, so equal passwords get different hashes |
| Timing-safe comparison | Comparing secrets in a time that does not depend on where they differ |
| User enumeration | Finding out which emails have accounts, from messages or timing |
| Brute force | Many guesses against one account |
| Credential stuffing | Trying email and password pairs leaked from other sites |
| Password spraying | Trying a few common passwords against many accounts |
| Throttling | Slowing or limiting failed attempts, per account and per IP |
| Reset token | A single-use, short-lived random secret sent by email |
| Re-authentication | Asking for the password again before a sensitive change |
| Remember me | A long-lived login on one device, done with its own revocable token |

> remember Words first: a **hash** is a one-way fingerprint of some data; you can check a password against it but not turn it back. A **breach** is when a site's data is stolen; billions of leaked passwords are public. A **passphrase** is a password made of several words, like `copper lantern rainy fig`. **Throttling** means making something slower or rarer on purpose.

## Signup: rules that actually help

For years sites demanded "8 characters with an upper-case letter, a digit and a symbol, changed every 90 days". People answered with `Password1!`, then `Password2!`. NIST's guidelines (SP 800-63B) now say the opposite. The main points of revision 4 (2025):

| Do | Do not |
| --- | --- |
| Require at least **15 characters** when the password is the only factor (at least 8 if it is always used with MFA) | Require mixes of upper case, digits and symbols |
| Allow at least **64 characters**, spaces and any Unicode | Silently cut long passwords short |
| **Check new passwords against a blocklist**: breached passwords, common ones, the site's name, the user's name | Force changes on a schedule (only after a sign of compromise) |
| Allow **paste** and **password managers** | Offer password hints or security questions |
| Show the password on request (an eye icon) and a strength meter | Block paste into the password field |

Why: length gives far more strength than symbols do, rules make passwords predictable, and forced changes make them weaker. What attackers actually try first are **known** passwords, so blocking those is the single most useful check.

The **Have I Been Pwned** Pwned Passwords service lets you check a password against hundreds of millions of breached ones without ever sending it, using a trick called **k-anonymity**: you send only the first 5 characters of its SHA-1 hash and compare the returned suffixes yourself.

```js breached.js
import { createHash } from "node:crypto";

export async function timesBreached(password) {
  const sha1 = createHash("sha1").update(password).digest("hex").toUpperCase();
  const prefix = sha1.slice(0, 5), suffix = sha1.slice(5);
  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, { signal: AbortSignal.timeout(2000) });
  for (const line of (await res.text()).split("\n")) {
    const [s, count] = line.trim().split(":");
    if (s === suffix) return Number(count);              // seen in this many breaches
  }
  return 0;
}
```

> tip Say why: when you refuse a password, say "this password has appeared in data breaches; choose another", not just "too weak". People accept a rule they understand.

### Which signup policy follows current NIST guidance?
level: easy
options: At least 8 characters with a symbol, a digit and a capital letter, changed every 90 days | Exactly 12 characters, letters and digits only | Any password, as long as it is not the user name | At least 15 characters (or 8 with MFA), any characters allowed, checked against breached and common passwords, no forced changes
answer: d
1. NIST SP 800-63B drops composition rules and scheduled changes: they push people to predictable patterns like `Summer2025!`.
2. It asks for length (15 for password-only accounts, 8 when MFA is always required), allows long passwords and all characters, and requires a check against known bad passwords.
3. Fixed lengths and letter-only rules make guessing easier, and "anything goes" lets `123456` through.

### `P@ssw0rd!` passes a "capital, digit, symbol, 8+ characters" rule. Why is it still a bad password?
level: easy
options: It is one of the most common passwords in breach lists, so attackers try it in the first few guesses | It is too long | It contains a symbol | It has no spaces
answer: a
1. Attackers do not guess letter by letter; they try lists of real passwords ordered by popularity, with common substitutions like `@` for `a` and `0` for `o` built in.
2. `P@ssw0rd!` is near the top of those lists, so it falls almost at once.
3. A blocklist check would refuse it; complexity rules let it through. That is why NIST prefers the blocklist.

### When a site checks a password with the Pwned Passwords range API, what does it send over the network?
level: medium
options: The password | The full SHA-1 hash of the password | Only the first 5 characters of the password's SHA-1 hash | Nothing; it downloads all hashes every time
answer: c
1. The site hashes the password with SHA-1 locally and sends only the first 5 hex characters.
2. The service returns every breached hash suffix that starts with those 5 characters (several hundred of them).
3. The site compares the rest of its hash with that list itself. The service never learns the password, or even which of the hundreds of hashes it was.

## Storing passwords

Never store passwords as plain text, never encrypt them (whoever gets the key gets every password), and never use a fast hash like SHA-256 alone: GPUs try billions of SHA-256 guesses a second. Use a **password hash**: slow on purpose, salted, and tunable as hardware gets faster. The [cryptography chapter](#s08) explains hashing in depth; here is the practice:

| Algorithm | Settings to start from (OWASP) | Notes |
| --- | --- | --- |
| **argon2id** | 19 MiB memory, 2 iterations, 1 thread | First choice; memory-hard, so GPUs gain little |
| **bcrypt** | cost 10 or more (12 is common) | Fine and everywhere; uses only the first 72 bytes of input |
| scrypt | N=2^17, r=8, p=1 | Memory-hard, good if argon2 is unavailable |
| PBKDF2-SHA256 | 600,000 iterations | Only when FIPS compliance requires it |

```js hashing.js
import argon2 from "argon2";
const OPTS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };

export const hashPassword = (pw) => argon2.hash(pw, OPTS);   // the salt is made and stored inside the result

// $argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>   (one string holds the settings, salt and hash)
```

The stored string carries its own settings, so you can raise the cost later: when a user logs in successfully with an old hash, hash their password again with the new settings and save it (**rehash on login**).

> trap Fast hashes are not "good enough": an unsalted SHA-256 of a password can be looked up in precomputed tables, and even salted, a single GPU tests billions of guesses a second. A tuned argon2id or bcrypt hash allows a few thousand guesses a second per GPU at most. That gap is what decides whether a breach exposes most passwords or few.

### Which way of storing passwords is correct today?
level: easy
options: AES-encrypted, with the key in the app's config | SHA-256 of the password | Base64 of the password | argon2id (or bcrypt) with a unique salt per password
answer: d
1. Encryption can be undone by anyone who gets the key, which usually sits on the same server.
2. SHA-256 is built to be fast, so stolen hashes can be guessed at billions per second.
3. argon2id and bcrypt are slow on purpose and salted per password, so each guess is expensive and equal passwords do not share a hash. Base64 hides nothing.

## The login flow

A careful login handler does more than compare two strings:

```js login.js
const DUMMY = await hashPassword("dummy-password-for-timing");   // made once at start

app.post("/login", loginLimiter, async (req, res) => {
  const email = String(req.body.email ?? "").trim().toLowerCase();
  const user = await db.userByEmail(email);

  // always run one password hash, even for unknown emails, so both cases take the same time
  const ok = await argon2.verify(user?.passwordHash ?? DUMMY, String(req.body.password ?? ""));
  if (!user || !ok) {
    await recordFailure(email, req.ip);                            // for throttling and alerts
    return res.status(401).json({ error: "Wrong email or password" });
  }

  if (argon2.needsRehash(user.passwordHash, OPTS)) await db.setPasswordHash(user.id, await hashPassword(req.body.password));
  if (user.mfaEnabled) return startMfa(req, res, user);           // second factor before a full session

  req.session.regenerate(() => {                                   // a new session id after login
    req.session.userId = user.id;
    audit("login", user.id, req.ip);
    res.json({ ok: true });
  });
});
```

Each line closes a hole:

- **Normalising** the email (trim, lower-case) stops duplicates like `Asha@x.io` and `asha@x.io`.
- **One generic message** for a wrong email or a wrong password, and **the same work** either way (see the next section).
- **Recording failures** feeds throttling and alerts.
- **Regenerating the session id** after login defeats session fixation (an attacker planting a known session id before you log in; see [sessions](#u04)).
- **MFA** comes before the full session ([u11](#u11)).

## Timing-safe comparison

Comparing secrets with `===` stops at the first character that differs. A wrong guess that shares the first 10 characters takes slightly longer to reject than one that shares none, and with enough measurements an attacker can recover a secret one character at a time. For tokens, API keys and reset codes, compare in constant time:

```js
import { timingSafeEqual, createHash } from "node:crypto";
const h = (s) => createHash("sha256").update(s).digest();      // equal lengths, as timingSafeEqual needs
const sameSecret = (a, b) => timingSafeEqual(h(a), h(b));
```

Password hash libraries (`argon2.verify`, `bcrypt.compare`) already compare in constant time.

### A login handler compares a reset code with `if (code === stored)`. What is the theoretical risk?
level: medium
options: A timing attack: rejection time depends on how many leading characters match, which can leak the code bit by bit | None, === is exact | The code is stored in plain text | It cannot compare numbers
answer: a
1. String comparison returns as soon as a character differs, so a closer guess takes a tiny bit longer.
2. Measured many times, that difference can reveal the secret one character at a time. Over a network it is hard but has been shown to work.
3. Use a constant-time comparison such as `crypto.timingSafeEqual` (after hashing both to equal length), and store such codes hashed anyway.

## User enumeration: what the login form gives away

**User enumeration** is learning which emails have accounts. It sounds harmless, but it turns a list of a million emails into a list of real customers to phish or attack with leaked passwords. Forms leak it in two ways: **what they say** and **how long they take**.

Be the attacker. Switch the page, the messages and the timing, and see what the four probes reveal:

```sim u03-login
page=login
msgs=specific
timing=leaks
```

Rules that stop it:

- Login: one message for every failure: "Wrong email or password".
- Login: hash a dummy password for unknown emails, so both paths cost the same.
- Reset: always answer "If an account exists for that email, we have sent a link", and send the email in the background so the answer time does not depend on it.
- Signup: "email already registered" leaks too. Either accept the form and email the existing owner ("someone tried to sign up with your address"), or rate-limit the check hard.

> trap Generic messages alone are not enough: if unknown emails are answered in 3 ms and real ones in 250 ms (because only real ones run the password hash), the attacker simply reads the clock.

### A login form answers "Wrong email or password" for every failure. Unknown emails are answered in about 3 ms, known ones in about 240 ms. What does an attacker learn?
level: medium
options: Nothing, the message is generic | The users' passwords | The server's hash settings only | Which emails have accounts, from the response time
answer: d
sim: u03-login page=login msgs=generic timing=leaks
1. The message is the same, but the time is not: only known emails run the slow password hash.
2. Timing a few requests per email is enough to sort a list into "has an account" and "does not".
3. Fix: verify against a dummy hash when the email is unknown, so every attempt does the same work.

### Which reset-page reply avoids user enumeration?
level: easy
options: "No account found with that email" | "Reset link sent to a***@x.io" | "If an account exists for that email, we have sent a reset link", sent quickly for every email | "Please sign up first"
answer: c
sim: u03-login page=reset msgs=generic timing=same
1. Any reply that differs between known and unknown emails tells the attacker which is which, including a masked address shown only for real accounts.
2. The same words for every email, answered at the same speed (the email goes onto a queue), give nothing away.
3. The real owner still gets the link in their inbox.

## Throttling, lockout and the attacks they stop

Online guessing comes in three shapes, and each needs a different defence:

| Attack | What it looks like | Stopped by |
| --- | --- | --- |
| Brute force | Many passwords against one account | Per-account throttling |
| Credential stuffing | Leaked email and password pairs from other sites, one try each, from many IPs | Breached-password checks, MFA, bot detection, alerts on many failures overall |
| Password spraying | `Winter2025!` against every account, slowly | Blocklisting common passwords, per-IP and global failure monitoring, MFA |

Play an attacker guessing one account's password from a list ordered by popularity:

```sim u03-guess
pw=top-10k
defence=none
ips=50
```

What good throttling looks like:

- Count failures **per account** and **per IP** (and per IP range), so neither one IP hitting many accounts nor many IPs hitting one account works.
- **Slow down rather than lock out**: add a growing delay or a CAPTCHA after a few failures. A hard lockout lets anyone lock real users out on purpose, a denial of service. NIST asks to limit consecutive failures per account to at most 100.
- Reset the count after a successful login.
- **Tell the user** about new-device logins and many failures, by email.
- Return `429 Too Many Requests` with `Retry-After` from the rate limiter ([rate limiting](#a11)); bot and abuse defences are covered in [s09](#s09).

```js limits.js
import rateLimit from "express-rate-limit";
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,                                     // 20 attempts per 15 min per IP
  standardHeaders: "draft-7",
  keyGenerator: (req) => req.ip,
});
// plus a per-account counter in Redis: after 5 failures, wait 2^n seconds before the next attempt is checked
```

### An attacker spreads guesses over 1,000 IP addresses. Each IP may make 20 failed attempts an hour. The victim's password is the 10,000th most common. About how long until it is found?
level: hard
options: About 30 minutes | About 20 hours | About 42 days | Never
answer: a
check: 10000 / (20 * 1000) * 60
sim: u03-guess pw=top-10k defence=per-IP ips=1000
1. With a per-IP limit only, the attacker gets 20 guesses per IP per hour, times 1,000 IPs: 20,000 guesses an hour.
2. 10,000 guesses at 20,000 an hour takes half an hour: 30 minutes.
3. A per-account limit of, say, 10 failures an hour would make it 1,000 hours (about 42 days), however many IPs there are, and a blocklist at signup would have refused such a common password in the first place.

### After five failed logins an account is locked for 24 hours. What can an attacker do with this?
level: medium
options: Nothing harmful | Read the user's password | Skip MFA | Lock any user out of their account on purpose, by typing five wrong passwords for their email
answer: d
1. Anyone who knows a user's email can trigger the lock; they do not need the password.
2. Done to the CEO before a big meeting, or to every user on a list, it becomes a denial of service.
3. Prefer growing delays, CAPTCHAs after a few failures, and per-IP limits; keep any hard lock short, and let the real user unlock through email.

### A site sees 2 million login attempts in a day from 40,000 IPs, each trying a different email with a different password, about one attempt per account. Which defence helps most?
level: hard
options: Locking each account after 5 failures | A per-IP limit of 100 attempts an hour | Checking passwords against breach lists, requiring MFA, and bot detection, because each account sees only one attempt | Making passwords expire monthly
answer: c
1. This is credential stuffing: email and password pairs from other sites' breaches, one try each.
2. Per-account limits never trigger (one try per account), and 40,000 IPs at 50 tries each stay under a per-IP limit.
3. What works: MFA (the leaked password is not enough), refusing passwords known from breaches (at signup and at login, prompting a reset), bot detection, and alerting on the global failure rate.

## Password reset

The reset flow can reset anyone's password, so it is as sensitive as the login itself. Step through a safe one:

```sim flow
title=a safe password reset
parties=User|App|Database|Email
steps=User>App: forgot password: asha@x.io :: Rate-limited per email and per IP.|App: token = 32 random bytes :: From a secure random generator. Long enough that guessing is hopeless.|App>Database: save sha256(token), 30 min :: Only the hash is stored, with an expiry and the user id. A database leak gives no usable links.|App>Email: link with the raw token :: Built from the configured site URL, never from the request's Host header.|App>>User: same reply for every email :: "If an account exists, we have sent a link." Sent quickly, so the timing says nothing either.|User>App: opens link, new password :: The reset page loads no third-party scripts and sets Referrer-Policy: no-referrer, so the token does not leak.|App>Database: find hash, unused, not expired :: The token is checked by its hash. Wrong, used or expired: refuse.|App>Database: new hash, delete token :: Single use: the token is deleted at once. Every other reset token for this user is deleted too.|App>Database: end all sessions :: Anyone who was logged in with the old password, an attacker included, is logged out.|App>Email: your password was changed :: The owner hears about it, in case it was not them.
```

The rules in one list:

- Tokens: **random** (at least 128 bits), **hashed** in the database, **short-lived** (15 to 60 minutes), **single use**.
- The same response for every email; the email sent from a queue.
- Links built from a configured base URL. Building them from the `Host` header lets an attacker request a reset for your account with their own host, so your link points to their server and hands them your token.
- After the reset: delete all reset tokens, **end every session**, notify the user. Do not use the old password as a security question either way.
- Do not let a reset skip MFA: if the account has MFA, ask for it after the new password is set, or before.

```js reset.js
import { randomBytes, createHash } from "node:crypto";
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

app.post("/password-reset", resetLimiter, async (req, res) => {
  const user = await db.userByEmail(String(req.body.email ?? "").trim().toLowerCase());
  if (user) {
    const token = randomBytes(32).toString("base64url");
    await db.query("INSERT INTO reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval '30 minutes')", [user.id, sha256(token)]);
    await queue.send("email", { to: user.email, link: `${process.env.APP_URL}/reset?token=${token}` });
  }
  res.json({ message: "If an account exists for that email, we have sent a reset link." });
});
```

### Why should the database hold a hash of each reset token rather than the token itself?
level: medium
options: If the database leaks, stored tokens would let the attacker reset any account with a pending reset; hashes are useless to them | Hashes are shorter | Email servers need hashes | Hashing makes tokens expire
answer: a
1. A reset token is as powerful as a password for its 30 minutes: whoever has it can set a new password.
2. If the table is stolen (a backup, an SQL injection), plain tokens can be used at once.
3. With only SHA-256 hashes of long random tokens stored, the stolen table opens nothing. As with API keys, a fast hash is fine because the token is random.

### An attacker had access to Asha's account. Asha resets her password. What must the reset also do to lock the attacker out?
level: medium
options: Nothing more: the password changed | Change her email address | End every existing session and revoke refresh tokens for the account | Delete her account
answer: c
1. The attacker does not need the password any more if they are already logged in: their session or refresh token is still valid.
2. Ending every session and revoking every long-lived token on password change throws them out.
3. Notify Asha too, and review recent account changes (a new email, MFA device or API key the attacker may have added).

## Changing password or email, and "remember me"

Sensitive changes need **re-authentication**: a stolen session cookie should not be enough to take the account over for good.

- **Change password**: ask for the current password (or a fresh MFA check), then end other sessions and notify by email.
- **Change email**: confirm with the current password, send a confirmation link to the **new** address and only switch when it is clicked, and notify the **old** address with a way to undo. Otherwise an attacker with a session changes the email, then resets the password.
- **Add or remove MFA, create API keys, delete the account**: the same re-authentication.

**Remember me** keeps a user logged in on one device for weeks. Do it with a separate long-lived token, not a longer password check:

- A random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, stored **hashed** on the server with the device and an expiry (say 30 days).
- When it is used, issue a fresh one (rotation) and start a normal session.
- Let users see and revoke their remembered devices; end them all on password change.
- Still ask for the password again before the sensitive changes above.

> tip Never store the password: "remember me" must never mean saving the password in a cookie or in local storage. The browser's password manager is the right place for that, and it is why your forms should have proper `autocomplete="username"` and `autocomplete="current-password"` attributes.

### Someone with a stolen session cookie tries to change the account's email address. What stops them taking the account over for good?
level: medium
options: Asking for the current password before the change, confirming the new address, and notifying the old address | Nothing can stop them | A longer session timeout | Logging the change
answer: a
1. With only the cookie, the attacker does not know the password, so re-authentication blocks the change.
2. Confirming the new address and alerting the old one means even a successful change is noticed and can be undone.
3. Without these, the attacker changes the email, triggers a reset to it, and owns the account.

## Interview questions

### How should a web application store passwords? *
level: medium
With a **slow, salted, adaptive password hash**, never plain text, never encryption, never a fast hash alone.

- **Algorithm**: argon2id first (memory-hard; OWASP baseline 19 MiB, 2 iterations, 1 thread), or bcrypt with cost 10 to 12, or scrypt. PBKDF2 only when FIPS is required.
- **Salt**: unique and random per password, stored with the hash (the libraries do this); it stops precomputed tables and makes equal passwords hash differently.
- **Tuning**: aim for tens to a few hundred milliseconds per hash on your servers; the settings are stored in the hash string, so **rehash on login** when you raise them.
- **Pepper** (optional): a secret key kept outside the database (for example in a secrets manager or HSM), mixed in with HMAC, so a database-only leak is not enough to start guessing.
- **Details**: bcrypt uses only the first 72 bytes; verify with the library's constant-time function; rate-limit login because each hash costs CPU.

Why not fast hashes: a GPU tries billions of SHA-256 guesses a second, so most real passwords fall within hours; a tuned argon2id cuts that to thousands a second.

### Walk me through a secure login endpoint. *
level: medium
1. **Rate limits** before any work: per IP and per account, with growing delays rather than hard lockouts.
2. **Normalise** the identifier (trim, lower-case email), look up the user.
3. **Verify** the password with the hash library's verify function; if the user does not exist, verify against a **dummy hash** so timing is the same.
4. On failure: one **generic message** ("Wrong email or password"), status 401, record the failure.
5. On success: **rehash** if the settings changed; run the **second factor** if enabled; check the account is not disabled.
6. **Create a fresh session** (regenerate the id to stop session fixation) in an `HttpOnly`, `Secure`, `SameSite` cookie, or issue tokens.
7. **Audit and notify**: log the event with IP and device; email on a new device.

Also: HTTPS only, CSRF protection on the form if it uses cookies, `autocomplete` attributes so password managers work, no passwords in logs.

### What is user enumeration, and how do you prevent it?
level: medium
User enumeration is finding out which identifiers (emails, user names) have accounts. Attackers use it to aim credential stuffing, spraying and phishing at real customers, and sometimes the fact itself is sensitive (an account on a dating or medical site).

Where it leaks and the fix:

| Place | Leak | Fix |
| --- | --- | --- |
| Login | "No such user" vs "wrong password" | One message for both |
| Login | Unknown users answered faster (no hash) | Hash a dummy password for unknown users |
| Reset | "No account found" | "If an account exists, we sent a link", same speed for all |
| Signup | "Email already registered" | Accept and email the owner instead, or rate-limit strictly |
| APIs | `GET /users/{email}` returns 404 vs 403 | Same response for both, authentication required |

Trade-off to mention: perfect protection on signup costs some usability; many products accept the signup leak but rate-limit it heavily.

### What current password rules would you enforce, and why not the classic complexity rules?
level: easy
Following NIST SP 800-63B (revision 4):

- Minimum length **15** for password-only accounts (8 if MFA is always required); allow at least **64** characters, spaces and Unicode.
- **Check against a blocklist**: breached passwords (Have I Been Pwned, using the k-anonymity range API), common passwords, the product's name, the user's own name or email.
- **No composition rules** (no "one symbol, one digit"), **no periodic expiry** (only force a change on evidence of compromise), no hints, no security questions.
- **Allow paste and password managers**; offer show-password and a strength meter.

Why: composition rules produce predictable patterns (`Password1!`) that are first in attackers' lists, and forced changes produce small increments (`Password2!`). Length and blocking known passwords address what attackers actually do: try popular and leaked passwords first.

### How do you defend a login against brute force, credential stuffing and password spraying? *
level: hard
They differ in shape, so one control is not enough:

- **Brute force** (many guesses, one account): per-account throttling with growing delays, CAPTCHA after a few failures, NIST's cap of 100 consecutive failures.
- **Password spraying** (one common password, many accounts): block common passwords at signup, watch failures per IP and across the whole site, alert on spikes.
- **Credential stuffing** (leaked pairs, one try per account, huge botnets): per-account and per-IP limits barely help. Use **MFA**, check passwords at login against breach data and force a reset on a match, bot detection (device fingerprinting, behaviour, managed challenges), and alert on the global failure rate.

Across all three:

- Avoid hard lockouts (they let attackers lock out real users); prefer delays and challenges.
- Notify users of new-device logins and failure bursts.
- Offer passkeys, which cannot be guessed or stuffed at all.
- Return 429 with `Retry-After` and log every failure with the IP and identifier.

### Design a secure "forgot password" flow.
level: hard
**Request**:

1. Rate-limit per email and per IP.
2. Always answer the same ("If an account exists, we have sent a link"), quickly; send the email from a queue.
3. If the user exists: generate a token of 32 random bytes, store its **SHA-256 hash** with the user id and an expiry of 15 to 60 minutes, and email a link built from a **configured base URL** (never the request's `Host` header).

**Use**:

4. The reset page sets `Referrer-Policy: no-referrer` and loads no third-party scripts, so the token in the URL cannot leak.
5. On submit: hash the token, look it up, check it is unused and not expired, check the new password against the rules and the blocklist.
6. Save the new password hash, **delete** this and every other reset token for the user (single use), **end all sessions** and revoke refresh tokens, and email a "your password was changed" notice.
7. If the account has MFA, the reset must not bypass it: ask for the second factor too.

What to avoid: security questions, sending the password itself by email, tokens that never expire, links that log the user in permanently.

### Why compare secrets in constant time, and where does it matter?
level: medium
A normal comparison (`===`, `memcmp`) returns as soon as it finds a difference, so its running time reveals how many leading characters were right. With enough repeated measurements, an attacker can recover a secret one character at a time: a **timing attack**.

It matters wherever the client supplies a secret that the server compares directly:

- API keys and webhook signatures (HMACs),
- reset tokens, email verification codes, CSRF tokens,
- session ids if compared rather than looked up.

How: `crypto.timingSafeEqual` in Node (inputs must be the same length, so hash both first), `hmac.compare_digest` in Python. Password hash libraries already compare in constant time.

The related bigger leak is **work** that depends on the secret's validity: skipping the password hash for unknown users makes them answer far faster, which is easy to measure even over the internet. Fix it with a dummy hash.

### How would you implement "remember me" securely?
level: medium
Not by keeping the password, and not just by making every session last a month.

- On login with the box ticked, issue a separate **persistent token**: random, at least 128 bits, in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie with an expiry (for example 30 days).
- Store only its **hash** on the server, with the user, a device label and the expiry. A common pattern is selector plus validator: the selector finds the row, the validator is compared in constant time against its hash.
- When the token is presented: start a normal short session and **rotate** the token (issue a new one, invalidate the old). If an already-used token shows up again, treat it as theft and revoke all of that user's remembered devices.
- Users can see and revoke their devices; a password change or "log out everywhere" revokes all.
- Remembered sessions still need **re-authentication** for sensitive actions: changing email or password, adding MFA devices, payouts.

### Why must changing an email address or password require re-authentication?
level: easy
Because a **session is weaker proof than a password**. Sessions get stolen through XSS, malware, a shared computer left logged in, or a leaked cookie. If a session alone can change the account's email, the attacker changes it to their own, then uses "forgot password" and owns the account permanently, with the real user locked out.

So, for email change, password change, adding or removing MFA, creating API keys and deleting the account:

- Ask for the **current password** or a fresh second factor (or passkey) within the last few minutes.
- For a new email, **verify the new address** before switching, and **notify the old one** with an undo link.
- After a password change, **end other sessions**.

This is sometimes called step-up authentication: the higher the risk of the action, the fresher the proof required.
