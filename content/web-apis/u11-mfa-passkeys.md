title: MFA, One-Time Codes, Magic Links and Passkeys

A password alone falls to phishing, reuse and leaks. Adding a second factor stops most attacks, but not all second factors are equal: codes can be relayed and pushes can be spammed, while passkeys cannot be phished at all. This chapter shows how each one really works, down to the maths of a six digit code.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Factor | One kind of proof: something you **know** (password), **have** (phone, key), **are** (fingerprint) |
| MFA / 2FA | Multi-factor authentication: proofs of at least two **different** kinds |
| OTP | One-time password: a code that works once, for a short time |
| SMS code | An OTP sent by text message; weak to SIM swap and phishing |
| HOTP | An OTP from a shared secret and a **counter** (RFC 4226) |
| TOTP | An OTP from a shared secret and the **time**, a new code every 30 s (RFC 6238) |
| Window | How many steps either side of now a server still accepts, usually ±1 |
| Backup codes | One-time codes printed or saved at setup, for when the phone is lost |
| Push approval | The phone shows "Is this you?" and the user taps Approve |
| MFA fatigue | Spamming push prompts until a tired user taps Approve |
| Magic link | A one-time sign-in link sent by email |
| WebAuthn | The browser API for signing in with a key pair instead of a secret |
| Passkey | A WebAuthn credential: a private key per site, kept by the device or a password manager |
| RP ID | Relying party id: the domain a passkey belongs to, like `bank.com` |
| Phishing-resistant | The credential cannot be used on a look-alike site, even if the user is fooled |
| Step-up | Asking for a stronger or fresh proof before a risky action |

> remember Words first: a **shared secret** is a random key both the server and your phone hold, so both can make the same code. **HMAC** is a way to mix a secret key with a message into a fixed-size fingerprint that nobody can make without the key. A **key pair** is a private key that signs and a public key that only checks signatures; the public one can be shown to anyone. **Phishing** means a fake site or message tricks you into giving it your sign-in. **Relay** means the fake site passes what you type to the real site straight away, in real time.

## Factors, and why one is not enough

A **factor** is one kind of evidence that you are you:

| Kind | Examples | Stolen by |
| --- | --- | --- |
| Something you know | Password, PIN, security question | Phishing, reuse across sites, data breaches, guessing |
| Something you have | Phone with an app, security key, SIM card | Theft, SIM swap, malware on the phone |
| Something you are | Fingerprint, face | Hard to steal remotely; used to unlock a device, not sent to servers |

**Multi-factor authentication** asks for proofs of two different kinds. The point is that one attack rarely gets both: a password leaked from another site is useless without your phone.

- Two passwords are **not** MFA: both are "something you know" and fall to the same phishing page.
- A fingerprint on a phone is used to unlock a key **on the device**. The fingerprint never goes to the server.
- Microsoft has reported that accounts with MFA turned on are more than 99% less likely to be taken over. Most attacks are password reuse and password spraying, which MFA stops cold.

> trap MFA does not stop all phishing: a fake site that relays your password **and** your code to the real site in real time gets a valid session. Only phishing-resistant methods (passkeys and security keys) stop that. You will see it in the simulation below.

### A site asks for your password and then the answer to "your first pet's name". Is that MFA?
level: easy
options: Yes, two questions were asked | Yes, if the answers are long | No, both are something you know, so one phishing page or data leak gets both | Only if it is over HTTPS
answer: c
1. MFA needs two **different kinds** of factor.
2. A password and a security answer are both "something you know".
3. One phishing page can ask for both, and pet names are often on social media.
why: Count kinds of proof, not the number of questions.

## SMS and email codes

The simplest second factor: the server makes a random code, stores it, and sends it to your phone or inbox. You type it back.

```js send-code.js
import crypto from "node:crypto";
const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");   // a 6 digit code
await db.codes.insert({
  userId, hash: sha256(code), expiresAt: Date.now() + 5 * 60_000, attempts: 0,
});
await sms.send(user.phone, `Your Bank code is ${code}. Never share it.`);
```

Done well, it has: a cryptographically random code, only a hash stored, a short expiry (5 to 10 minutes), single use, a limit of about 5 wrong tries, and a rate limit on sending.

Its weaknesses:

- **SIM swap**: an attacker convinces your mobile carrier to move your number to their SIM card, and receives your codes. The Twitter account of its own CEO was taken over this way in 2019.
- **Network attacks**: the SS7 signalling network between carriers can be abused to intercept texts.
- **Phishing relay**: a fake site asks you for the code and uses it at once.
- **SMS pumping fraud**: attackers trigger thousands of texts to premium numbers they profit from, on your bill. Rate limit by IP, by phone number and by country.

NIST's digital identity guidelines (SP 800-63B) class SMS and voice codes as a **restricted** authenticator: allowed, but you must offer something better. SMS is still far better than a password alone.

### An attacker knows a user's password, and the user's account uses SMS codes. Which attack gets the attacker in without touching the user's phone?
level: medium
options: A SIM swap at the user's mobile carrier | Brute-forcing the 6 digit code with no rate limit in place | Reading the code from the server's database, where it is stored hashed | Waiting for the code to expire
answer: a
1. A SIM swap moves the user's phone number to the attacker's SIM, so the codes are sent to the attacker.
2. A proper server limits tries, so guessing a million codes is out.
3. A hashed code in the database cannot be read back, and an expired code is useless.
why: An SMS code proves you control a phone number, which is not the same as holding a particular phone.

### A sign-in allows 5 tries per SMS code and each code has 6 digits. What is the chance that an attacker who guesses randomly gets in with one code?
level: medium
options: 30 in a million | 1 in a million | 6 in a million | 5 in a million
answer: d
check: 5 / 10**6 * 10**6
1. A 6 digit code has 10^6 = 1,000,000 possible values.
2. Each guess has a 1 in a million chance; 5 different guesses cover 5 values.
3. So the chance is 5 in a million per code sent. That is why the try limit matters more than the code's length.

## TOTP: the codes in your authenticator app

An authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Authy) makes a new 6 digit code every 30 seconds **without any network**. How can the server know the code? Both sides share a secret and both know the time.

**Setup**: the server makes a random secret (at least 128 bits, 160 is common), shows it as a QR code, and you scan it. The QR code holds a URI like:

```text the QR code's contents
otpauth://totp/Bank:asha@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Bank&algorithm=SHA1&digits=6&period=30
```

The secret is in **base32** (letters A to Z and digits 2 to 7), easy to type by hand if the camera fails. The server stores it **encrypted**, because, unlike a password hash, it must be able to read it back. To finish setup, the user types one code, which proves the scan worked.

**Making a code** (RFC 6238, built on HOTP from RFC 4226):

1. `T = floor(unix_time / 30)`: the number of 30 second steps since 1970. Both sides get the same `T` if their clocks agree.
2. `h = HMAC-SHA1(secret, T as 8 bytes)`: a 20 byte fingerprint that only someone with the secret can make.
3. `offset = last 4 bits of h`: a number 0 to 15 (this is called **dynamic truncation**).
4. Take the 4 bytes of `h` starting at `offset`, drop the top bit, and get a number up to about 2.1 billion.
5. `code = that number mod 1,000,000`, padded to 6 digits.

Play with it. These are real codes for the secret above, so an authenticator app would show the same ones at that moment. Drift the phone's clock and change the window:

```sim u11-totp
at=10
drift=0
```

The whole thing in a few lines of Python, using only the standard library:

```python totp.py
import base64, hashlib, hmac, struct, time

def totp(secret_b32, at=None, step=30, digits=6):
    key = base64.b32decode(secret_b32)
    counter = int((time.time() if at is None else at) // step)
    mac = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    number = struct.unpack(">I", mac[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(number % 10**digits).zfill(digits)

def verify(secret_b32, code, last_used_step):
    now = int(time.time() // 30)
    for step in (now - 1, now, now + 1):                     # a window of ±1 step
        if step > last_used_step and hmac.compare_digest(totp(secret_b32, step * 30), code):
            return step                                      # save this as last_used_step
    return None
```

Rules for the server:

- Accept a **window** of ±1 step (so a code typed in the last seconds, or a phone a little off, still works). More slack means a stolen code lives longer.
- **Refuse a step already used**: remember the last accepted `T` per user, so the same code cannot be replayed within its life.
- **Limit tries** and lock or slow down after a few failures.
- Compare in **constant time** (`hmac.compare_digest`), so timing does not leak how many digits matched.

> tip Why SHA-1 is fine here: SHA-1 is broken for collisions, which matters for certificates and signatures. HMAC-SHA1 with a secret key is still safe, because an attacker would need the key. That is why almost every authenticator app still uses it.

### Unix time is 1,700,000,000. What is the TOTP step counter T, with 30 second steps?
level: easy
options: 566,666,666 | 56,666,666 | 1,700,000,000 | 28,333,333
answer: b
check: 1700000000 // 30
1. T is the number of whole 30 second steps since 1970: floor(1,700,000,000 / 30).
2. 1,700,000,000 / 30 = 56,666,666.67, and rounding down gives 56,666,666.
3. The code changes when T changes, every 30 seconds.

### A server accepts codes for the steps T-1, T and T+1. For how many seconds, at most, can one code be accepted?
level: medium
options: 30 | 90 | 60 | 120
answer: b
check: 3 * 30
sim: u11-totp window=±1
1. The code belongs to one 30 second step, say step 100.
2. The server accepts it while its own step is 99, 100 or 101, since step 100 is then T+1, T or T-1.
3. That is 3 steps of 30 seconds: up to 90 seconds.
why: Every step of slack you allow adds 30 seconds of life to every code, including stolen ones.

### A user's phone clock is 40 seconds behind. The server allows ±1 step. What happens?
level: hard
options: The code is always rejected | The code is always accepted | The app fixes the clock itself, so nothing happens | It depends on where in the 30 second step they are: the phone is sometimes 1 step behind (accepted) and sometimes 2 (rejected)
answer: d
sim: u11-totp drift=-40 window=±1
1. 40 seconds is between one and two steps of 30 seconds.
2. If the server is 0 to 9 seconds into a step, the phone's time falls 2 steps back; from 10 to 29 seconds in, it falls 1 step back.
3. So about two thirds of the time the code works and a third of the time it fails, which is exactly the "it works sometimes" bug users report.
why: Fix the clock (phones sync time automatically when allowed to), rather than widening the window.

### Why must a TOTP secret be stored encrypted rather than hashed, like a password?
level: medium
options: The server must use the secret itself to compute the expected codes, so it needs it back; a hash cannot be reversed | Hashing is too slow | Hashes are longer than 6 digits | Encrypted values can be shown to the user
answer: a
1. To check a password, the server hashes what the user typed and compares hashes; it never needs the original.
2. To check a TOTP code, the server must compute HMAC(secret, T) itself, which needs the actual secret.
3. So it is encrypted with a key kept outside the database (in a KMS or vault), and a database leak alone does not reveal it.

## Backup codes and lost phones

Phones get lost, wiped and upgraded. Without a plan, MFA turns into a support nightmare or a way to lock people out for ever.

- At setup, show **8 to 10 backup codes** (random, about 10 characters each), ask the user to save them, and store only their **hashes**, like passwords. Each works once.
- Let users register **more than one** second factor: an app and a security key, or two passkeys.
- Tell the user (by email and in the app) whenever a factor is added, removed or a backup code is used.

Recovery is covered properly below, because it is where most MFA is really broken.

## Push approval and MFA fatigue

With **push MFA**, after the password the server sends a notification to an app on the phone: "Sign-in request from Chrome in Berlin. Approve?" One tap and you are in. It is easy, which is also its weakness.

**MFA fatigue** (prompt bombing): an attacker with the password triggers sign-in after sign-in, so the victim's phone buzzes again and again, often late at night. Sooner or later someone taps Approve to make it stop. In the 2022 Uber breach, the attacker did this to a contractor and then messaged them on WhatsApp pretending to be Uber IT, saying they had to accept to make it stop.

Defences:

- **Number matching**: the login page shows a number like 42, and the user must type it in the app. A random prompt the user did not start has no number in front of them. Microsoft made this the default in 2023.
- **Context**: show the app, location and device in the prompt.
- **Rate limits**: a few prompts, then lock and alert.
- A **"this was not me"** button that blocks the attempt and alerts security.

> trap Number matching is not phishing-proof: against a live relay, the fake site shows you the real number from the real site, and you type it in the app because you really are signing in. Only phishing-resistant methods close this.

### A user's phone buzzes with 15 sign-in approval requests at 2 a.m. They did not try to sign in. What does it tell you, and what should the system have done?
level: medium
options: A bug in the push service; nothing to do | The phone's clock is wrong | Someone has their password and is trying MFA fatigue; the system should rate limit prompts, use number matching, and offer a "this was not me" report | The user's session expired 15 times
answer: c
1. A push is sent only after the password step succeeds, so someone has the password.
2. Repeated prompts hope for a tired tap on Approve.
3. Rate limits and number matching blunt it; a report button lets the user lock the account and force a password reset.

## Magic links

A **magic link** signs you in through your email, with no password: you type your address, the site emails a link with a one-time token, and clicking it signs you in. Slack, Notion and Medium have used them.

```js magic-link.js
// 1. the user asks for a link
const token = crypto.randomBytes(32).toString("base64url");
await db.magic.insert({ userId, hash: sha256(token), expiresAt: Date.now() + 15 * 60_000, usedAt: null });
await mail.send(user.email, `https://app.example/magic?token=${token}`);

// 2. GET /magic shows a page with a "Sign in" button that POSTs the token back
// 3. POST /magic: find by hash, check it is unused and unexpired, mark it used, start a session
```

Rules that matter:

- Store a **hash** of the token, make it **single use** and **short-lived** (10 to 15 minutes).
- Do not sign in on a plain `GET`: email security scanners (such as Microsoft Defender's Safe Links) open every link in an email to check it, which would use up the token or even sign the scanner in. Show a page with a button that sends a `POST`.
- The link may open on a different device than the one that asked (the email is read on a phone). Either allow it knowingly, or show a short code to type instead.
- A magic link is only as secure as the **email account**. It is a single factor: something you have (access to the inbox).
- Always answer "if that address has an account, we sent a link", so the form does not reveal which emails are registered.

### Users complain that magic links "already used" fail even on the first click. Many work at a big company. What is the likely cause?
level: hard
options: Their clocks are wrong | Users click twice | The tokens are too long for email | The company's email security scanner opens every link to check it, and the app signs in and burns the token on that GET
answer: d
1. Corporate mail gateways visit links in incoming emails to look for malware.
2. If `GET /magic?token=...` uses the token, the scanner uses it first, and the user's real click finds it spent.
3. Fix: GET only shows a confirmation page; the token is used only by a POST from the button, which scanners do not press.
why: A GET must be safe to repeat and must not change state.

## Passkeys and WebAuthn

Everything so far is a **shared secret** that the user types: a password or a code. Anything typed can be typed into the wrong site. **Passkeys** remove the typed secret.

A passkey is a **key pair** made for **one site**:

- At registration, the device (phone, laptop, security key, password manager) makes a new key pair for `bank.com`. The **private key** never leaves the device or the user's password manager. The site stores only the **public key**.
- At sign-in, the site sends a random **challenge**. The device asks the user to unlock it (Face ID, fingerprint or PIN, checked **locally**) and **signs** the challenge, together with the origin the browser is really on.
- The site checks the signature with the stored public key. Nothing secret is ever sent, so there is nothing to steal from the server's database or the network.

```sim flow
title=registering a passkey, then signing in with it
parties=Browser + device|bank.com server
steps=Browser + device>bank.com server: I want to add a passkey :: The user is signed in already, or is signing up.|bank.com server>>Browser + device: challenge + rp.id bank.com :: Random challenge, the site's RP ID and a user handle; stored in the session.|Browser + device: Face ID, makes a key pair :: navigator.credentials.create(). The browser checks the page really is on bank.com. A new key pair is made for bank.com only.|Browser + device>bank.com server: public key, credential id :: Plus clientDataJSON (challenge, origin) and authenticator data, signed.|bank.com server: checks, saves public key :: Challenge and origin match, so it stores the credential id and public key with the user.|Browser + device>bank.com server: (later) sign me in :: Often from autofill on the username field.|bank.com server>>Browser + device: a new challenge :: Fresh and random every time, so old answers cannot be replayed.|Browser + device: Face ID, signs challenge :: navigator.credentials.get(). Only passkeys for bank.com are offered.|Browser + device>bank.com server: signature, credential id :: With clientDataJSON naming the real origin https://bank.com.|bank.com server: verify with public key :: Signature, challenge, origin, RP ID hash, user verified flag. Then a normal session starts.
```

Why passkeys **cannot be phished**: the browser itself, not the user, decides which site is asking. On `bank-secure-login.com`, the browser will not offer the `bank.com` passkey, and the signed data always names the real origin. A relaying site has nothing to pass on. Try every method against a relaying phishing site:

```sim u11-phish
method=TOTP
site=phishing
```

Kinds of passkey:

- **Synced passkeys** live in a password manager (iCloud Keychain, Google Password Manager, 1Password, Bitwarden) and appear on all the user's devices. Losing a phone does not lose them.
- **Device-bound passkeys** live in one piece of hardware, like a **security key** (YubiKey) or a TPM. They never leave it, which some high-security workplaces require.
- **Cross-device sign-in**: on a laptop without the passkey, the browser shows a QR code; the phone scans it, checks it is physically near over Bluetooth, and signs.

The server side with the popular SimpleWebAuthn library (Node):

```js passkey-login.js
import { generateAuthenticationOptions, verifyAuthenticationResponse } from "@simplewebauthn/server";

app.post("/passkey/options", async (req, res) => {
  const options = await generateAuthenticationOptions({ rpID: "bank.com", userVerification: "preferred" });
  req.session.challenge = options.challenge;                  // used once
  res.json(options);
});

app.post("/passkey/verify", async (req, res) => {
  const cred = await db.passkeys.findById(req.body.id);       // the credential id the browser sent
  if (!cred) return res.status(401).end();
  const { verified, authenticationInfo } = await verifyAuthenticationResponse({
    response: req.body,
    expectedChallenge: req.session.challenge,
    expectedOrigin: "https://bank.com",
    expectedRPID: "bank.com",
    credential: { id: cred.id, publicKey: cred.publicKey, counter: cred.counter },
  });
  delete req.session.challenge;
  if (!verified) return res.status(401).end();
  await db.passkeys.update(cred.id, { counter: authenticationInfo.newCounter });
  await startSession(req, cred.userId);                       // regenerate the session id, set the cookie
  res.json({ ok: true });
});
```

```js in the browser
import { startAuthentication } from "@simplewebauthn/browser";
const optionsJSON = await fetch("/passkey/options", { method: "POST" }).then((r) => r.json());
const answer = await startAuthentication({ optionsJSON });     // the OS asks for Face ID, fingerprint or PIN
await fetch("/passkey/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(answer) });
```

> tip Passkey autofill: put `autocomplete="username webauthn"` on the username field and start a "conditional" WebAuthn request when the page loads. Saved passkeys then appear in the browser's autofill list, so users do not need to know what a passkey is to use one.

> trap The fingerprint does not go to the server: biometrics only unlock the private key on the device. The server receives a signature and a flag saying "the user was verified". A server never stores or sees anyone's face or fingerprint.

### A user is tricked into opening `bank-secure-login.com`, which relays everything to the real bank. They normally sign in with a passkey. What happens?
level: medium
options: The fake site gets the passkey and uses it | The browser offers no bank.com passkey on that domain, and any signature would name the wrong origin, so there is nothing useful to relay | The passkey works but asks for a second factor | The bank sends an SMS instead
answer: b
sim: u11-phish method=passkey site=phishing
1. A passkey is tied to its RP ID, `bank.com`. The browser only uses it on that site or its subdomains.
2. Even if a signature were made, the signed client data includes the origin the browser was really on, and the bank would refuse it.
3. The user has no secret to type, so the fake site gets nothing. This is what "phishing-resistant" means.

### A database of passkey public keys is stolen. What can the attacker do with it?
level: easy
options: Sign in as every user | Crack them like password hashes | Nothing useful for signing in: public keys can only check signatures, not make them | Make new passkeys for the same users
answer: c
1. The server only ever stores public keys and credential ids.
2. A public key checks signatures; making one needs the private key, which stays on the user's devices.
3. There is nothing to crack, unlike a leak of password hashes.
why: No shared secret on the server means a server breach does not leak sign-ins.

## Step-up authentication

Not every action needs the same proof. Reading your feed does not; changing your email, adding a payee or deleting the account does. **Step-up authentication** asks for a fresh or stronger proof right before the risky action, even inside a valid session.

- Store **when** and **how** the session was authenticated: `auth_time` and the methods used (`amr`: `pwd`, `otp`, `hwk`, `mfa`).
- For a sensitive action, require e.g. "MFA within the last 10 minutes". If not, send the user through a short re-check (passkey or code), then continue.
- With OpenID Connect, ask the IdP with `max_age=600` or `acr_values`, and check `auth_time` and `acr` in the new ID token (see [OpenID Connect](#u10)).

```js step-up middleware
function requireRecentMfa(maxAgeSeconds) {
  return (req, res, next) => {
    const a = req.session.auth;                            // { at: 1765979935, methods: ["pwd", "mfa"] }
    const fresh = a && a.methods.includes("mfa") && Date.now() / 1000 - a.at < maxAgeSeconds;
    if (fresh) return next();
    res.status(401).json({ error: "step_up_required", max_age: maxAgeSeconds });
  };
}
app.post("/account/email", requireRecentMfa(600), changeEmail);
```

Many sites also use **risk-based** (adaptive) MFA: ask for the second factor only when something looks unusual, such as a new device, a new country or impossible travel.

### A user signed in with MFA 3 hours ago and now tries to change the account's email address. What should a well-designed app do?
level: easy
options: Ask for a fresh proof (passkey or code) first, because changing the email controls account recovery | Allow it, the session is valid | Log the user out | Email the old address and change it at once
answer: a
1. Changing the email decides where password resets go, so it is a takeover path if a session was stolen.
2. A valid session is not enough for that; ask for recent, strong proof (step-up).
3. Also notify the old address afterwards, with a way to undo.

## Account recovery: the back door

Every strong login has a weaker way around it, called "I lost my phone". Attackers know this, so recovery is often where accounts really fall.

Real cases: in the 2023 MGM Resorts attack, attackers called the IT help desk pretending to be an employee they had looked up online, and got credentials reset. No MFA was broken; the help desk was.

A sound recovery design:

- **More than one factor registered** (two passkeys, or a passkey and an app), so losing one is routine, not an emergency.
- **Backup codes** saved at setup.
- **Email-based reset** only resets the password, not MFA, unless the account has nothing else; resetting MFA needs stronger checks.
- **A waiting period** for big changes (for example 24 to 72 hours before a new MFA device takes over), with notifications to every known channel, so the real owner can stop it.
- **Help desk scripts** that never reset MFA on a phone call alone: verify through a manager, a video call with ID, or an in-person check.
- **Log and alert** every recovery event.

### Which recovery design is the most dangerous?
level: medium
options: Two registered passkeys | A support agent who removes MFA after the caller answers questions found on social media | Saved backup codes | A 48 hour wait with notifications before a new MFA device takes over
answer: b
1. Questions whose answers are public are not proof of anything.
2. A help desk that removes MFA on that basis lets an attacker skip every strong factor.
3. The other options keep the bar high: spare factors, one-time codes, and a delay that gives the real owner time to react.
why: Your login is only as strong as its weakest recovery path.

## Interview questions

### What is MFA, and which second factors would you recommend, in order? *
level: easy
**Multi-factor authentication** requires proofs of at least two different kinds: something you know (password), have (phone, security key) or are (biometric, used to unlock a device). Its point is that one attack, like a password leak, is not enough.

From strongest to weakest:

| Method | Phishing-resistant | Notes |
| --- | --- | --- |
| Passkeys and security keys (WebAuthn) | Yes | Origin-bound key pairs; nothing to type or relay |
| Authenticator app (TOTP) | No | Works offline; can be relayed in real time |
| Push with number matching | No | Easy; resists random prompt spam |
| Plain push | No | MFA fatigue risk |
| SMS or email codes | No | SIM swap, interception; still far better than nothing |

Recommendation: offer passkeys first, TOTP as an alternative, SMS only as a fallback; always provide backup codes; require phishing-resistant MFA for admins and staff. Mention recovery, because it is where MFA is usually bypassed.

### How does TOTP work? *
level: medium
TOTP (RFC 6238) makes a code from a **shared secret** and the **time**.

1. At setup, the server creates a random secret (160 bits is common), shows it as an `otpauth://` QR code, and stores it **encrypted** (it must be readable, so not hashed). The user confirms by typing one code.
2. Both sides compute `T = floor(unix_time / 30)`.
3. `h = HMAC-SHA1(secret, T)` as an 8 byte big-endian counter.
4. **Dynamic truncation**: the low 4 bits of the last byte give an offset; take 4 bytes from there, clear the top bit.
5. `code = value mod 10^6`, padded to 6 digits.

Server-side details that show experience:

- Accept a window of **±1 step** for clock drift and typing time; no more.
- Store the **last used step** per user and refuse reuse (replay).
- **Rate limit** attempts and compare in constant time.
- HMAC-SHA1 is fine despite SHA-1's collision problems, because security rests on the secret key.

It works offline because both sides already have everything they need. Its weakness is that the code can be phished and relayed within its lifetime.

### What are passkeys, and why are they phishing-resistant? *
level: medium
A **passkey** is a WebAuthn credential: a **public/private key pair made for one site** (its RP ID, like `bank.com`). The private key stays in the device's secure hardware or the user's password manager; the server stores only the public key.

Sign-in:

1. The server sends a random **challenge**.
2. The browser calls `navigator.credentials.get()`. It only offers passkeys whose RP ID matches the site it is actually on.
3. The user unlocks the key locally (biometric or PIN). The authenticator signs the challenge plus **client data that includes the real origin** and an RP ID hash.
4. The server verifies the signature with the stored public key, and checks challenge, origin, RP ID and the user-verified flag.

Phishing resistance comes from the **browser** binding the credential to the origin. A look-alike domain cannot get a signature for `bank.com`, and even a relayed challenge would be signed with the wrong origin. The user does not need to spot the fake; there is simply nothing to type.

Other benefits: no shared secret on the server, so breaches leak nothing usable; no reuse across sites; faster sign-in. Trade-offs: account recovery when all devices are lost, synced passkeys depend on the security of the platform account (Apple, Google, a password manager), and older devices may need a fallback.

### Why is SMS considered a weak second factor? Should you still offer it?
level: medium
Weaknesses:

- **SIM swap**: social engineering a carrier into moving the number to the attacker's SIM.
- **Interception**: SS7 network weaknesses, malware on the phone, or messages shown on the lock screen.
- **Phishing relay**: the user types the code into a fake site, which uses it at once.
- **Cost and abuse**: SMS pumping fraud runs up your bill.
- It proves control of a **phone number**, which can be recycled to a new owner.

NIST SP 800-63B classes SMS as a **restricted** authenticator.

Should you offer it? Often yes, as a **fallback**: it still stops credential stuffing and password reuse, which are most attacks, and everyone has a phone number. But offer passkeys or TOTP first, never make SMS the only recovery path for high-value accounts, and do not allow SMS for admin accounts.

### What is MFA fatigue, and how do you defend against it?
level: medium
**MFA fatigue** (push bombing) is when an attacker who already has the password triggers many push approval requests, hoping the user taps Approve out of confusion or annoyance. It is often combined with a message or call pretending to be IT support ("accept the prompt so we can fix your account"). The 2022 Uber breach used exactly this.

Defences:

- **Number matching**: the user must type the number shown on the sign-in screen into the app; unexpected prompts cannot be answered by reflex.
- **Rich context** in the prompt: app, location, device.
- **Rate limiting**: a few prompts, then block and alert.
- **"Report this"** in the prompt, which blocks the attempt and triggers a password reset.
- **Phishing-resistant MFA** for staff and admins (passkeys, security keys), which removes push altogether.
- Training: IT will never ask you to approve a prompt.

Note that number matching does not stop a real-time phishing relay, where the user really is signing in through the fake site.

### How would you design magic link sign-in securely?
level: medium
1. **Request**: the user enters an email. Always reply "if an account exists, we sent a link" (no account enumeration), and rate limit by email and IP.
2. **Token**: 32 random bytes from a secure generator, base64url in the link; store only its **SHA-256 hash**, the user id, an expiry of 10 to 15 minutes, and a used flag.
3. **Email**: an HTTPS link to your own domain; no other personal data in the URL.
4. **Click**: `GET` shows a confirmation page only; the button **POSTs** the token. This survives email link scanners that pre-open links.
5. **Verify**: find by hash, check unexpired and unused, mark used in the same transaction, then start a session with a fresh session id.
6. **Device**: optionally bind to the browser that asked (a cookie set at request time), and if the link is opened elsewhere, ask for confirmation or show a code to type on the first device.

Trade-off to state: a magic link is a single factor whose security equals the email account's. For sensitive apps, combine it with a passkey or TOTP, or use it for sign-up and recovery only.

### How should account recovery work for an app with MFA?
level: hard
Recovery is the bypass attackers look for first, so design it as carefully as the login:

- **Prevent the need**: encourage two factors (two passkeys, or a passkey plus TOTP), and give **backup codes** at setup (hashed, one-time).
- **Tiered recovery**: a password reset by email does not remove MFA. Removing or replacing MFA needs more: a backup code, a second registered factor, or an identity check.
- **Delay and notify**: when MFA is replaced through recovery, wait (24 to 72 hours) and notify all known channels with a "this was not me" link that cancels it. Sign out all sessions afterwards.
- **Help desk**: no MFA resets on a phone call alone. Use verification through a manager or a video call with ID, and log every manual reset. The 2023 MGM breach went through the help desk.
- **Enterprise**: let the company's IdP and its admins handle recovery for SSO users.
- **Audit and alert**: every recovery event is logged and, for staff, sent to security.

The trade-off is support cost and user friction against account takeover risk; consumer apps lean on synced passkeys and backup codes, high-value accounts accept delays.

### Explain step-up authentication and how you would implement it with an identity provider.
level: hard
**Step-up authentication** asks for a stronger or more recent proof of identity just before a sensitive action (changing email or password, adding a payee, exporting data, admin actions), even though the user has a valid session.

Implementation:

- Record **how and when** the user authenticated in the session: `auth_time` and the methods (`amr`, such as `pwd`, `otp`, `hwk`) or an assurance level (`acr`).
- Protect sensitive routes with a policy: for example, "MFA within the last 10 minutes".
- If the policy fails, the API returns `401` with an error like `step_up_required` (OAuth defines `insufficient_user_authentication` for this in RFC 9470). The front end sends the user to re-authenticate.
- With OIDC, redirect to the IdP with `max_age=600` (force re-authentication if older) and/or `acr_values` asking for MFA, then check `auth_time` and `acr` in the returned ID token, and update the session.
- Access tokens for APIs can carry `acr` and `auth_time` claims so APIs can enforce it too.

Trade-off: too many prompts annoy users, so combine it with **risk signals** (new device, unusual location) and keep the freshness window sensible.
