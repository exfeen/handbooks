title: Hashing, Encryption, Encoding and Signing

Four tools that look alike and do completely different jobs. Encoding changes how data is written, hashing makes a fingerprint, encryption hides data from anyone without the key, and signing proves who made it. Mixing them up is behind many real breaches.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Encoding | Rewriting data in another alphabet (base64, URL encoding). Anyone can undo it; no key |
| Hash | A fixed-size fingerprint of any data (SHA-256 gives 32 bytes). One way: cannot be undone |
| Collision | Two different inputs with the same hash. Must be practically impossible to find |
| Preimage | An input that gives a chosen hash. Must be practically impossible to find |
| Salt | Random bytes stored with each password hash so equal passwords get different hashes |
| Pepper | A secret added to every password hash, kept outside the database |
| Password hash | A deliberately slow hash: bcrypt, scrypt, argon2id |
| Cost factor | How slow a password hash is; bcrypt's cost 12 is twice the work of 11 |
| Symmetric encryption | One shared key locks and unlocks (AES-256-GCM) |
| Asymmetric encryption | A key pair: the public key locks or verifies, the private key unlocks or signs (RSA, elliptic curves) |
| IV or nonce | A value that must never repeat with the same key, so the same message encrypts differently each time |
| HMAC | A hash mixed with a secret key: proves the data came from a key holder, unchanged |
| Digital signature | Made with a private key, checked by anyone with the public key (Ed25519, ECDSA, RSA-PSS) |
| CSPRNG | A random number generator safe for secrets: `crypto.randomBytes`, not `Math.random` |

> remember Words first: a **key** is a secret string of random bytes that the maths uses. **Plaintext** is the readable data, and **ciphertext** the scrambled result of encrypting it. A **byte** is 8 bits, and **hex** writes each byte as two characters from `0-9a-f`, so 32 bytes are 64 hex characters. To **brute force** is to try every possible input until one fits.

## Four tools, four jobs

| Tool | Question it answers | Needs a key? | Reversible? | Example |
| --- | --- | --- | --- | --- |
| Encoding | How do I send these bytes through a channel that only takes text? | No | Yes, by anyone | base64, URL encoding |
| Hashing | Is this the same data as before? | No | No | SHA-256, and bcrypt for passwords |
| Encryption | How do I keep this secret? | Yes | Yes, with the key | AES-GCM, RSA-OAEP |
| Signing or MAC | Who made this, and was it changed? | Yes | Not the point: the data stays readable | HMAC-SHA256, Ed25519 |

Most mistakes come from using one where another was needed: "encrypting" with base64, hashing passwords with a fast hash, encrypting passwords at all, or trusting a plain hash to prove who made something.

## Encoding is not security

**Encoding** only changes the alphabet. Binary data cannot go everywhere text can (an HTTP header, a URL, JSON), so we write it with safe characters:

- **base64** uses `A-Z a-z 0-9 + /` and `=` for padding. Every 3 bytes become 4 characters, so it is a third bigger.
- **base64url** swaps `+` for `-` and `/` for `_` and usually drops the `=`, so it is safe in URLs. JWTs use it.
- **URL encoding** (percent encoding) writes unsafe characters as `%` and two hex digits: a space is `%20`, `/` is `%2F`.

```bash anyone can undo it
echo -n 'ana:secret' | base64          # YW5hOnNlY3JldA==
echo 'YW5hOnNlY3JldA==' | base64 -d    # ana:secret
```

That first line is exactly what HTTP Basic authentication sends: `Authorization: Basic YW5hOnNlY3JldA==`. The password is readable by anyone who sees the header, which is why Basic auth is only acceptable over HTTPS.

> trap A JWT is not encrypted: it looks scrambled, but its header and payload are just base64url. Anyone holding the token can read every claim in it. The signature stops changes; it does not hide anything. Never put secrets in a JWT payload.

### An app puts `?user=dXNlcjQy` in its URLs and says the user id is "encrypted". What is it really?
level: easy
options: base64 of `user42`: anyone can decode it, change it and encode it again | AES encrypted, safe | A hash that cannot be undone | A signature
answer: a
1. The string uses only base64 characters and decodes to `user42`.
2. Encoding needs no key, so an attacker decodes it, changes it to `user43`, encodes it and sends it.
3. If the server trusts the value, that is an IDOR waiting to happen (see [the OWASP chapter](#s10)). The fix is a real ownership check on the server, not a different way of writing the id.

## Hashing: a fingerprint of any data

A **hash function** turns any input, of any size, into a short fixed-size output. **SHA-256** always gives 256 bits (32 bytes, 64 hex characters), whether you hash one word or a whole film.

A cryptographic hash promises:

- **Deterministic**: the same input always gives the same hash.
- **One way** (preimage resistant): from a hash you cannot work out an input, except by guessing inputs and hashing them.
- **Collision resistant**: you cannot find two different inputs with the same hash.
- **Avalanche**: change one bit of input and about half the output bits flip, so similar inputs give unrelated hashes.

Try the avalanche yourself. This is real SHA-256, worked out in your browser:

```sim s08-hash
text=hellp
```

```bash
echo -n hello | openssl dgst -sha256    # 2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
echo -n hello | sha256sum               # the same
```

Where hashes are used: checking a download was not corrupted, git naming every commit by its hash, finding duplicate files, cache keys, and as a building block for HMACs, signatures and password hashing.

| Hash | Output | Status |
| --- | --- | --- |
| MD5 | 128 bits | Broken: collisions take seconds. Fine only for non-security checksums |
| SHA-1 | 160 bits | Broken: a real collision was published in 2017 (SHAttered). Do not use for signatures |
| SHA-256, SHA-512 (SHA-2) | 256, 512 bits | The safe default |
| SHA-3, BLAKE2, BLAKE3 | various | Also safe; BLAKE3 is very fast |

> trap Hashed is not safe by itself: a hash of a guessable input is guessable: hash every likely input and compare. That is the whole problem with passwords, next.

### A file is 1 GB. How many hex characters long is its SHA-256 hash?
level: easy
options: 32 | 64 | 128 | It depends on the file size
answer: b
check: 256 // 4
1. SHA-256 always outputs 256 bits, whatever the input size.
2. One hex character holds 4 bits, so 256 bits are 256 / 4 = 64 hex characters.

### Which property of a hash stops someone from finding a password just by looking at its hash?
level: medium
options: Collision resistance | Determinism | Preimage resistance | The fixed output length
answer: c
1. Preimage resistance means that, given a hash, you cannot work out an input that produces it.
2. Collision resistance is about finding any two inputs with equal hashes, a different problem (it matters for signatures and certificates).
3. Determinism is what lets a server check a password at all, and it is also what lets attackers guess: they hash guesses and compare.

### Why should a new system not sign documents with SHA-1?
level: medium
options: SHA-1 is too slow | SHA-1 output is too long | SHA-1 needs a key | Practical collisions exist, so an attacker can make two documents with the same hash and get the harmless one signed
answer: d
1. A signature is made over the hash of a document, not the document itself.
2. With collisions, an attacker prepares a harmless document and a harmful one with the same SHA-1 hash.
3. The victim signs the harmless one; the signature is equally valid for the harmful one. Use SHA-256 or better.

## Storing passwords: salt, then slow

A server must check a password without keeping it. The idea is simple: store `hash(password)`, and at login compare `hash(typed)` with it. But attackers who steal the database have two big shortcuts.

**Shortcut 1: the same password gives the same hash.** Everyone who chose `123456` has the identical hash, and huge precomputed tables (and **rainbow tables**, a compressed form of them) map the hashes of common passwords straight back. The fix is a **salt**: random bytes, different for every user, stored next to the hash and mixed in with the password.

```sim s08-salt
salt=hash-only
```

A salt is **not secret**. It only means work cannot be reused: every guess must be hashed again for every user.

**Shortcut 2: fast hashes are fast to guess.** SHA-256 is designed to be fast. One modern GPU computes over ten billion SHA-256 hashes a second, so every 8 letter lowercase password falls in seconds, salt or not. Passwords need a hash that is **slow on purpose** and can be made slower as hardware improves.

Move the bcrypt cost, and compare it with a fast hash. The password types are: 6 digits, 8 random lowercase letters, 10 random letters and digits, and 4 random words from a 7,776 word list:

```sim s08-cost
hash=bcrypt
cost=12
pw=8-lower
```

| Algorithm | Notes | Good settings (2025) |
| --- | --- | --- |
| **argon2id** | Winner of the Password Hashing Competition. Memory-hard, so GPUs gain little | 19 MiB memory, 2 passes, 1 lane (OWASP minimum); more if you can afford it |
| **scrypt** | Also memory-hard | N = 2^17, r = 8, p = 1 |
| **bcrypt** | Old, still fine. Only the first 72 bytes of a password count | cost 10 or more; 12 is common |
| PBKDF2-HMAC-SHA256 | Only when FIPS rules require it; not memory-hard | 600,000 iterations |

Pick the cost so one hash takes about 100 to 300 ms on your server, and raise it every few years. Each password hash stores its own settings and salt, so old hashes keep working, and you can re-hash with the new cost when the user next logs in.

```js passwords.js
import argon2 from "argon2";
import bcrypt from "bcrypt";

// argon2id (preferred): the salt and settings are stored inside the result
const stored = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
// "$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>"
const ok = await argon2.verify(stored, typedPassword);

// bcrypt: "$2b$12$" + 22 characters of salt + 31 of hash
const stored2 = await bcrypt.hash(password, 12);
const ok2 = await bcrypt.compare(typedPassword, stored2);
```

A **pepper** is one more layer: a secret key, the same for all users, kept **outside** the database (in a secret manager or an HSM). You HMAC the password with it before hashing, or encrypt the stored hashes with it. A thief who gets only the database dump then cannot test a single guess. It is optional; salt and a slow hash are not.

> trap Never encrypt passwords: storing them so you can "get them back" is the mistake. If the key leaks with the database (it usually lives on the same servers), every password leaks at once. Nobody, including you, needs to know a user's password. See [Passwords](#u03) for the full login design.

### Ana and Chen both use the password `123456`. With a salt, how do their stored hashes compare?
level: easy
options: They differ, because each has its own random salt mixed in | They are identical | They differ only in the last character | Only one of them can be stored
answer: a
sim: s08-salt salt=salt+hash
1. Each user gets a fresh random salt when the password is set.
2. The stored hash is hash(salt + password), and the two salts differ, so the hashes are unrelated.
3. An attacker can no longer see that they share a password, and cannot use one precomputed table for everyone.

### You raise bcrypt's cost from 10 to 13. How many times longer does each hash take?
level: easy
options: 3 | 8 | 13 | 30
answer: b
check: 2 ** (13 - 10)
sim: s08-cost hash=bcrypt cost=13 pw=8-lower
1. bcrypt does 2^cost rounds of its expensive setup, so each +1 doubles the work.
2. From 10 to 13 is 3 steps: 2 × 2 × 2 = 8 times longer, for the attacker and for your login.

### A breach leaks unsalted SHA-256 hashes. An attacker with one high-end GPU tries every password of 8 random lowercase letters. Roughly how long does that take?
level: medium
options: About 10 seconds | About a day | About a year | Longer than a lifetime
answer: a
sim: s08-cost hash=SHA-256 pw=8-lower
1. There are 26^8, about 2.1 × 10^11, such passwords.
2. One GPU computes roughly 2 × 10^10 SHA-256 hashes a second.
3. 2.1 × 10^11 / 2 × 10^10 is about 10 seconds for all of them, and half that on average. "SHA-256 cannot be reversed" does not help when guessing is this cheap.
4. With bcrypt at cost 12 the same search takes years: the fix is the server's slow hash, not the user's password alone.

### Where should a pepper be kept?
level: medium
options: In a secret manager or HSM, away from the database | In the same table as the hashes | In the user's cookie | In the source code on GitHub
answer: a
1. A pepper only helps if an attacker who steals the database does not also get it.
2. Storing it with the hashes, in a cookie or in public code gives it away.
3. A secret manager or a hardware security module keeps it on a different system, with separate access.

## Symmetric encryption: one shared key

**Encryption** hides data so that only someone with the **key** can read it. In **symmetric** encryption the same key locks and unlocks. The standard is **AES** (the Advanced Encryption Standard) with a 256-bit key, used in **GCM** mode: `AES-256-GCM`.

Three things go in, and three things must be kept:

- the **key**: 32 random bytes, secret, stored in a secret manager or a key management service (KMS), never in code;
- a **nonce** (also called an IV): 12 random bytes, new for **every** message, not secret, sent with the ciphertext;
- the **auth tag**: 16 bytes that GCM adds. On decryption, if one bit of the ciphertext was changed, the tag does not match and decryption fails.

That last point is why GCM is **authenticated encryption**: it gives secrecy and tamper detection together. Older modes such as CBC give only secrecy, so a changed ciphertext decrypts to changed plaintext with no error, which has led to real attacks.

```js aes-gcm.js
import crypto from "node:crypto";
const key = crypto.randomBytes(32);   // in real life: load it from your KMS or secret manager

export function encrypt(text) {
  const iv = crypto.randomBytes(12);  // a fresh nonce for every message
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64url");
}

export function decrypt(token) {
  const buf = Buffer.from(token, "base64url");
  const d = crypto.createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8"); // throws if changed
}
```

> trap Never reuse a nonce: with the same key in GCM, two messages under the same key and nonce leak the XOR of their plaintexts and let an attacker forge tags. Random 12 byte nonces are safe for a few billion messages per key; rotate keys before that.

Symmetric encryption is fast (modern CPUs have AES instructions), so it is what actually encrypts your data: HTTPS traffic, disk encryption, database fields. Its one problem is **how two sides get the same key** without anyone else seeing it. That is what asymmetric crypto solves.

### Why is AES-GCM preferred over AES-CBC for new code?
level: medium
options: GCM uses a shorter key | CBC cannot encrypt text | GCM is authenticated: it detects any change to the ciphertext, while CBC alone does not | GCM needs no nonce
answer: c
1. CBC only hides data. If an attacker flips bits in the ciphertext, decryption still succeeds and gives changed plaintext, and error differences have enabled padding oracle attacks.
2. GCM adds an authentication tag; any change makes decryption fail.
3. Both use the same AES keys, and GCM needs a nonce that must never repeat.

## Asymmetric crypto: a key pair

**Asymmetric** (public key) crypto uses two keys made together:

- the **public key** can be given to anyone;
- the **private key** never leaves its owner.

They work in two directions:

| Job | Who uses which key | Example |
| --- | --- | --- |
| Send a secret to Bob | Anyone **encrypts** with Bob's **public** key; only Bob's **private** key decrypts | RSA-OAEP, or a key exchange |
| Prove Bob wrote it | Bob **signs** with his **private** key; anyone **verifies** with his **public** key | Ed25519, ECDSA, RSA-PSS |
| Agree on a shared key | Both sides combine their own private key with the other's public key and get the same secret | ECDH (X25519) in TLS |

Two families are used:

- **RSA**, based on factoring large numbers: keys of 2048 bits at least, 3072 for long-term use.
- **Elliptic curves**: much smaller keys for the same strength (a 256-bit curve key is about as strong as 3072-bit RSA), and faster. **Ed25519** for signatures and **X25519** for key exchange are the modern defaults; P-256 is common where standards require it.

Asymmetric operations are slow, so real systems are **hybrid**: they use public keys to agree on or protect a random symmetric key, then AES (or ChaCha20) encrypts the actual data. TLS 1.3 does exactly this: an ECDHE key exchange gives both sides a fresh shared key, the server's certificate signature proves who it is, and AES-GCM or ChaCha20-Poly1305 encrypts the traffic.

> remember Quantum computers: a large enough one would break RSA and elliptic curves (not AES-256 or SHA-256). Browsers and servers already mix in a post-quantum key exchange (ML-KEM, also called Kyber) for TLS, so traffic recorded today cannot be decrypted later.

### Bob wants anyone to be able to send him a secret that only he can read. Which key do senders use?
level: easy
options: Bob's private key | Their own private key | Bob's public key | A key Bob emails them in plain text
answer: c
1. Bob's public key is meant to be shared, so anyone can use it to encrypt.
2. Only Bob's private key can decrypt what his public key encrypted.
3. Signing is the other direction: Bob's private key makes a signature, and the public key checks it.

## HMAC and digital signatures: proving who made it

Sometimes the data can be readable, but you must know it was not changed and who made it: a session cookie, a webhook, a download link that expires, a JWT.

A plain hash does not do this. Anyone can compute SHA-256, so an attacker who edits the data simply hashes it again. An **HMAC** (hash-based message authentication code) mixes a **secret key** into the hash, so only someone with the key can make a valid tag. Edit a message below, and see which check catches it:

```sim s08-hmac
tamper=role
tag=plain-hash
```

```js hmac.js
import crypto from "node:crypto";
const sign = (msg) => crypto.createHmac("sha256", process.env.SIGNING_KEY).update(msg).digest();

const tag = sign(body);                                   // send body + tag
const ok = crypto.timingSafeEqual(sign(body), received);  // both are 32-byte Buffers
```

A **digital signature** does the same job with a key pair: the signer uses a **private** key, and anyone with the **public** key can check, without being able to sign.

```js signature.js
const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const sig = crypto.sign(null, Buffer.from(msg), privateKey);
crypto.verify(null, Buffer.from(msg), publicKey, sig);   // true; false if msg or sig changed
```

| | HMAC | Digital signature |
| --- | --- | --- |
| Keys | One shared secret | Private key signs, public key verifies |
| Who can verify | Only key holders, who could also forge | Anyone with the public key, who cannot forge |
| Speed and size | Very fast, 32 bytes | Slower, 64 bytes (Ed25519) or more |
| Proves to a third party? | No: both sides hold the key | Yes: only the private key holder could sign |
| Typical use | Session cookies, webhooks (Stripe, GitHub), JWT HS256 | TLS certificates, JWT RS256 or ES256, code signing, passkeys |

> trap Constant time: compare tags with a constant-time function (`crypto.timingSafeEqual`, Python's `hmac.compare_digest`), not `===`. A normal compare stops at the first wrong byte, and by timing many tries an attacker can find a valid tag one byte at a time.

### A server stores `{"role":"user"}` in a cookie with a SHA-256 hash of it to "stop tampering". What can an attacker do?
level: medium
options: Nothing: SHA-256 cannot be reversed | Change it to `{"role":"admin"}`, compute SHA-256 of the new value, and send both | Only read the cookie | Only delete the cookie
answer: b
sim: s08-hmac tamper=role tag=plain-hash
1. SHA-256 has no key: anyone can compute it for any input.
2. The attacker changes the role, hashes the new value and sends the matching pair; the server's check passes.
3. An HMAC with a server-side key fixes it: the attacker cannot compute a valid tag without the key.

### Why does code compare HMAC tags with `crypto.timingSafeEqual` instead of `===`?
level: hard
options: `===` cannot compare Buffers or strings | It is faster | It accepts tags of any length | `===` stops at the first different byte, so response times leak how many leading bytes of a guessed tag were right
answer: d
1. A normal comparison returns as soon as it finds a difference.
2. An attacker sends many guesses and measures response times: a guess with the right first byte takes slightly longer.
3. Repeating this byte by byte can find a valid tag far faster than guessing the whole thing. A constant-time compare always takes the same time.

## Random numbers for secrets

Session ids, password reset tokens, API keys, salts, nonces and keys must be **unpredictable**. `Math.random()` (and Python's `random`) are built for games and simulations: fast, but their output can be predicted from earlier outputs. Use a **cryptographically secure** random number generator (CSPRNG), which draws from the operating system:

```js
crypto.randomBytes(32).toString("base64url");   // a 256-bit token for a reset link or API key
crypto.randomUUID();                            // a random v4 UUID (122 random bits)
```

```python
import secrets
secrets.token_urlsafe(32)
```

```bash
openssl rand -hex 32
```

128 bits of randomness is enough for any token; 256 bits leaves room to spare.

### How should a password reset token be generated?
level: easy
options: `Date.now().toString(36)` | `Math.random().toString(36).slice(2)` | The user's id followed by an MD5 of their email | `crypto.randomBytes(32).toString("base64url")`
answer: d
1. A timestamp is guessable to within a few milliseconds.
2. `Math.random` is not cryptographically secure: its future output can be predicted from past output.
3. An id and a hash of the email are both known or guessable, so anyone can compute the token.
4. 32 bytes from the OS's secure generator give 256 unguessable bits.

## What to use when

| You need to | Use | Not |
| --- | --- | --- |
| Put bytes in a URL, header or JSON | base64url, base64 | (it is not security) |
| Check a file was not corrupted | SHA-256 | MD5 if anyone could tamper |
| Store passwords | argon2id, or bcrypt (cost 12+) or scrypt, with the built-in salt | SHA-256, MD5, encryption |
| Encrypt data at rest or a field | AES-256-GCM (or ChaCha20-Poly1305), key in a KMS | ECB or CBC without a MAC, home-made schemes |
| Send data so only the owner can read | Their public key (in practice, TLS or a library like libsodium's sealed boxes) | Your own RSA code |
| Prove a cookie or webhook was not changed | HMAC-SHA256 with a server secret | A plain hash |
| Let others verify without a shared secret | Ed25519 or ECDSA signatures | HMAC |
| Make tokens, salts, keys | `crypto.randomBytes`, `secrets` | `Math.random`, time |

> tip Do not build your own: use well-reviewed libraries (Node's `crypto`, libsodium, Web Crypto, your language's argon2 package) and their defaults. Nearly every crypto failure in practice is a misuse of good primitives, not a broken algorithm.

## Interview questions

### What is the difference between encoding, encryption and hashing? *
level: easy
| | Encoding | Encryption | Hashing |
| --- | --- | --- | --- |
| Purpose | Represent data safely in another format | Keep data secret | Fingerprint data; check it matches |
| Key | None | Yes | None (an HMAC adds one) |
| Reversible | Yes, by anyone | Yes, only with the key | No |
| Output size | Grows with input | Grows with input | Fixed (32 bytes for SHA-256) |
| Examples | base64, URL encoding, UTF-8 | AES-GCM, RSA-OAEP | SHA-256, and bcrypt or argon2id for passwords |

Then give the traps: base64 is not protection (Basic auth headers and JWT payloads are readable by anyone), passwords are hashed with a slow salted hash and never encrypted, and a plain hash does not prove who made data: that needs an HMAC or a signature.

### How should a system store user passwords? *
level: medium
1. **Never store the password** or anything reversible: no plaintext, no encryption.
2. Use a **slow, salted password hash**: argon2id first choice; bcrypt (cost 12 or more, mind its 72 byte limit) or scrypt are fine; PBKDF2 with 600,000 iterations only when FIPS is required.
3. A **unique random salt** per password (the libraries do this) so identical passwords look different and precomputed tables are useless.
4. **Tune the cost** to about 100 to 300 ms per hash on your hardware; store the settings with the hash and re-hash on login when you raise them.
5. Optionally a **pepper** kept in a secret manager or HSM.
6. Around it: rate limit logins, check new passwords against breached password lists, allow long passwords and passphrases, and support MFA.

Why slow: a GPU tries over 10^10 SHA-256 hashes a second but only thousands of bcrypt hashes at cost 12, which turns an offline crack from seconds into years for decent passwords.

### What are a salt and a pepper, and how do they differ?
level: medium
- A **salt** is random data, unique per password, stored **in the clear** next to the hash and mixed into it. It defeats precomputed and rainbow tables, hides which users share a password, and forces an attacker to crack each hash separately. It does not make one guess slower.
- A **pepper** is a **secret**, usually the same for all users, kept **outside** the database (secret manager, HSM). It is applied with an HMAC before hashing, or used to encrypt the stored hashes. If only the database leaks, the attacker cannot test guesses at all.

Trade-offs of a pepper: rotating it is awkward (you cannot re-hash without the passwords, so you keep old peppers or wrap hashes in encryption you can re-encrypt), and losing it locks everyone out. Salts are mandatory; peppers are an extra layer.

### Explain symmetric and asymmetric encryption, and how HTTPS uses both. *
level: medium
- **Symmetric** (AES-GCM, ChaCha20-Poly1305): one shared key encrypts and decrypts. Very fast; the problem is sharing the key safely.
- **Asymmetric** (RSA, elliptic curves): a public key and a private key. What the public key encrypts only the private key decrypts, and what the private key signs the public key verifies. Slow, but solves key distribution and identity.

HTTPS (TLS 1.3) is hybrid:

1. Client and server do an **ECDHE** key exchange (X25519, now often combined with post-quantum ML-KEM): each sends a temporary public key, and both compute the same shared secret that nobody watching can compute.
2. The server proves its identity by **signing** the handshake with the private key matching its **certificate**, which a certificate authority has signed.
3. Both derive **symmetric keys** from the shared secret, and all application data is encrypted with **AES-GCM** or ChaCha20-Poly1305.

Because the key exchange keys are temporary, stealing the server's private key later does not decrypt recorded traffic: that is **forward secrecy**.

### What is an HMAC, and when would you use it instead of a digital signature?
level: medium
An **HMAC** is `HMAC(key, message)`: a hash construction with a secret key mixed in twice, which produces a tag only key holders can make. It proves **integrity** (not changed) and **authenticity** (made by a key holder).

Use an HMAC when the same party (or a few trusted parties) both creates and checks the data:

- signed session cookies and CSRF tokens;
- webhook signatures (the sender and receiver share a secret, as Stripe and GitHub do);
- JWTs with HS256 issued and checked by the same service;
- expiring signed URLs.

Use a **signature** when verifiers should not be able to create: many services verify tokens from one identity provider (RS256 or ES256 JWTs with a JWKS of public keys), software updates, certificates, passkeys. Signatures also give **non-repudiation**: only the private key holder could have signed.

Points to mention: never use `hash(key + message)` (SHA-256 allows length extension attacks; HMAC's construction avoids it), and compare tags in constant time.

### What is authenticated encryption, and what goes wrong if a nonce is reused in AES-GCM?
level: hard
**Authenticated encryption** (AEAD) gives confidentiality and integrity in one step: AES-GCM and ChaCha20-Poly1305 produce a ciphertext plus a **tag**, and decryption fails if anything was changed. It can also authenticate extra unencrypted data (a header, a record id) so ciphertexts cannot be swapped between records.

GCM is a counter mode: it XORs the plaintext with a keystream made from the key and the **nonce**. If a nonce repeats under the same key:

- both messages used the **same keystream**, so XORing the two ciphertexts gives the XOR of the two plaintexts, and known or guessable parts reveal the rest;
- worse, the attacker can recover the internal authentication key and **forge** valid tags for any message.

Defences: a random 96-bit nonce per message with a limited number of messages per key (rotate keys well before 2^32 messages), or a counter that can never repeat, or a misuse-resistant mode such as AES-GCM-SIV. Use a KMS with envelope encryption so each record or file gets its own data key.

### A JWT library offers HS256 and RS256. Which would you choose?
level: hard
- **HS256** is an HMAC with one shared secret. Every service that verifies tokens can also **create** them, so the secret must be shared with all of them, and a leak anywhere lets an attacker mint tokens.
- **RS256** (or **ES256**, **EdDSA**) signs with a private key held only by the issuer; everyone else verifies with the public key, often fetched from a JWKS endpoint. Verifiers cannot mint tokens, and keys can be rotated using a `kid` header.

Choose HS256 only when one service both issues and verifies. With many services, or third parties, use asymmetric signatures; ES256 or EdDSA give smaller, faster signatures than RSA.

Whichever you choose, **fix the expected algorithm in the verifier**: never accept `alg: none`, and never let a token switch an RS256 verifier into HS256 mode, where the attacker would sign with the public key as the HMAC secret.

### Why is `Math.random()` wrong for tokens, and what should you use?
level: easy
`Math.random()` uses a fast pseudo-random generator (xorshift128+ in V8) designed for speed and even spread, not secrecy. Its internal state can be recovered from a handful of outputs, after which every past and future value is known. A reset token, session id or API key made from it can be predicted.

Use a **CSPRNG**, which is seeded from the operating system's entropy and designed so outputs reveal nothing about others:

- Node: `crypto.randomBytes(32)`, `crypto.randomUUID()`, `crypto.randomInt()`;
- browsers: `crypto.getRandomValues()`;
- Python: the `secrets` module; Go: `crypto/rand`.

Size: at least 128 bits of randomness for anything an attacker might guess, and store reset tokens hashed (SHA-256 is fine here, because the token is random and long) with a short expiry and single use.

### What is a hash collision, and why do MD5 and SHA-1 being broken matter?
level: medium
A **collision** is two different inputs with the same hash. Every hash has them in theory (infinite inputs, finite outputs); a secure hash makes finding one infeasible (about 2^128 work for SHA-256).

For MD5 collisions take seconds, and for SHA-1 a real one was published in 2017. This matters wherever a hash stands in for the data:

- **signatures and certificates**: sign the hash of a harmless document and the signature also fits a colliding harmful one (a forged CA certificate was made this way with MD5 in 2008);
- **integrity checks and deduplication**: two different files would look the same;
- **git** used SHA-1 and added collision detection, with SHA-256 repositories now supported.

Collisions do **not** directly help reverse a password hash (that is preimage resistance), but MD5 and SHA-1 are also far too fast for passwords anyway. Use SHA-256 or better for integrity, and argon2id or bcrypt for passwords.
