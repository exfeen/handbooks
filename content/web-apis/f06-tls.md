title: TLS and HTTPS

HTTPS is HTTP sent inside TLS, a protocol that encrypts the connection, detects tampering, and proves you are talking to the real server. This chapter explains the keys, the certificates and the handshake that make the padlock mean something, and the errors you see when one of them is wrong.

## Cheat sheet

| Term | What it means |
| --- | --- |
| TLS | Transport Layer Security: encryption, integrity and server identity for a connection (SSL is its old, broken name) |
| HTTPS | HTTP over TLS, port 443 |
| Symmetric key | One shared secret key that both locks and unlocks; fast; used for the data (AES-GCM, ChaCha20) |
| Asymmetric keys | A key pair: a public key anyone may have, and a private key only the owner has; slow; used to agree on keys and to sign |
| Key exchange | How two sides agree on a shared secret over an open network (ECDHE) |
| Signature | Proof made with a private key that anyone can check with the public key |
| Certificate | A signed document: "this public key belongs to example.com", valid between two dates |
| CA | Certificate authority: an organisation browsers trust to check who owns a domain and sign certificates |
| Chain of trust | Leaf certificate, signed by an intermediate, signed by a root in the browser's trust store |
| SAN | Subject alternative names: the host names a certificate covers, like `example.com, *.example.com` |
| TLS 1.3 handshake | 1 round trip to set up (0 on a return visit with 0-RTT) |
| Forward secrecy | Stealing the server's key later cannot unlock traffic recorded earlier |
| ACME | The protocol Let's Encrypt and others use to issue certificates automatically |
| HSTS | A header telling the browser: only ever use HTTPS for this site |
| mTLS | Mutual TLS: the client also shows a certificate |

> remember Words first: **encryption** turns readable data into gibberish that only someone with the right key can turn back. A **key** is a long secret number. A **hash** is a short fingerprint of data: change one bit of the data and the fingerprint changes completely. An **attacker on the path** (also called a man in the middle) is anyone who can see or change your packets: the café Wi-Fi, a hacked router, your ISP.

## Why encrypt the web

Without TLS, every packet crosses many networks as readable text: your café's Wi-Fi, its ISP, several backbone networks, the hosting company. Anyone along that path can:

- **read** it: passwords, cookies, messages, card numbers;
- **change** it: inject ads or malware into a page, change an account number in a form;
- **pretend to be the site**: answer your requests themselves.

TLS gives every connection three guarantees, one against each:

| Guarantee | Stops | Done with |
| --- | --- | --- |
| **Confidentiality** | Reading | Symmetric encryption of all data |
| **Integrity** | Changing | Every record carries an authentication tag; any change is detected |
| **Authentication** | Pretending | A certificate the server proves it owns |

What TLS does **not** hide: the server's IP address, roughly how much data flows and when, and usually the host name, which is sent in the clear at the start of the handshake (the **SNI** field) so the server knows which certificate to show. Encrypted Client Hello (ECH) is starting to hide that too.

And what TLS does **not** prove: that a site is honest. A phishing site at `paypa1-login.com` can have a perfectly valid certificate for its own name. The padlock means "you are privately connected to the owner of this name", nothing more.

### You log in to `https://bank.example/account/settings` on a café's Wi-Fi. What can someone on that Wi-Fi still see?
level: medium
options: Your password | The path `/account/settings` | Your session cookie | That you connected to `bank.example`, and roughly how much data went each way
answer: d
1. Everything inside the HTTP messages travels encrypted: the path, headers (cookies included) and bodies.
2. The IP address must stay visible for routing, and the host name usually goes in the clear as SNI (and in the DNS lookup, unless that is encrypted too).
3. The sizes and timing of packets are visible as well, though not their contents.
trap: HTTPS does encrypt the path and query. People often think only the body is hidden.

## Two kinds of keys

TLS uses two kinds of cryptography, each for what it is good at.

**Symmetric** encryption uses **one** key to lock and unlock. AES and ChaCha20 are very fast (gigabytes per second, often with help from the CPU), so all the actual data is encrypted this way. Its problem: both sides need the same key, and you cannot just send the key over a network someone is watching.

**Asymmetric** cryptography uses a **key pair**. The **public key** can be given to everyone; the **private key** never leaves its owner. It is about a thousand times slower, so it is used only for two small jobs:

- **Key exchange:** two sides each make a key pair, swap public keys, and each combines its own private key with the other's public key. Both arrive at the **same shared secret**, yet someone who saw both public keys cannot work it out. This is **Diffie-Hellman**; the form used today is **ECDHE** (elliptic curve, ephemeral: a fresh key pair per connection).
- **Signatures:** the owner of a private key can sign data, and anyone can check the signature with the public key. This proves who sent it, and that it was not changed.

So a TLS connection is **hybrid**: asymmetric cryptography agrees on a key and proves identity during the handshake, then fast symmetric encryption carries all the data.

| | Symmetric | Asymmetric |
| --- | --- | --- |
| Keys | One shared secret | A public and private pair |
| Speed | Very fast | Slow |
| Used in TLS for | Encrypting every byte of data | Agreeing on that key (ECDHE) and signing (certificates) |
| Examples | AES-128-GCM, AES-256-GCM, ChaCha20-Poly1305 | X25519, ECDSA, RSA |

### Why doesn't TLS simply encrypt all the data with the server's public key?
level: easy
options: Public keys are secret | Browsers do not support asymmetric keys | Public keys cannot encrypt anything | Asymmetric encryption is far too slow for bulk data, so it is only used to agree on a fast symmetric key
answer: d
1. Asymmetric operations are around a thousand times slower than symmetric ones.
2. Encrypting a whole video or page that way would waste huge amounts of CPU on both ends.
3. So the handshake uses asymmetric cryptography once, to agree on a shared symmetric key, and AES or ChaCha20 encrypts the data.

## Certificates and the chain of trust

Key exchange gives you a secret shared with **someone**. But who? An attacker in the middle could do a key exchange with you while pretending to be the bank. The server must prove it is really `bank.example`. That is the **certificate**'s job.

A certificate is a small signed document. Its important fields:

| Field | Example |
| --- | --- |
| Subject alternative names (SAN) | `example.com`, `*.example.com` |
| Public key | The server's public key (the private key stays on the server) |
| Issuer | `R11` (a Let's Encrypt intermediate) |
| Valid from, valid to | `2026-10-01` to `2026-12-30` |
| Signature | The issuer's signature over all of the above |

Who signs it? A **certificate authority** (CA). Before signing, the CA checks that whoever asks really controls the domain. Browsers and operating systems ship with a **trust store**: a list of about 150 **root** CAs they trust.

Roots are too precious to use every day, so their private keys are kept offline. A root signs a few **intermediate** certificates, and intermediates sign websites' **leaf** certificates. The server sends its leaf and the intermediate; the browser already has the root.

```text
ISRG Root X1        root: in the browser's trust store, signs only intermediates
  └── R11           intermediate: sent by the server along with the leaf
        └── example.com, *.example.com     leaf: the site's own certificate
```

Look at any site's chain yourself:

```bash reading a certificate
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null
# and just the important fields of the leaf:
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
```

Every certificate a public CA issues is also written to public **Certificate Transparency** logs, so domain owners can spot certificates issued for their names by mistake or by an attacker.

## How the browser checks a certificate

When the certificate arrives in the handshake, the browser checks four things. Any one failing stops the connection with a full-page warning:

1. **Chain:** each certificate's signature is valid, made by the next one up, ending at a **root in the trust store**.
2. **Name:** the host in the address bar is in the certificate's **SAN** list. A wildcard `*.example.com` matches exactly one label: `www.example.com` yes, `example.com` no, `a.b.example.com` no.
3. **Dates:** now is between "valid from" and "valid to".
4. **Revocation:** the CA has not revoked it (for example after its private key leaked). Browsers mostly use revocation lists pushed to them in updates, since live checks with the CA (OCSP) were slow and leaked which sites you visit.

Then, in the handshake, the server must **sign** the handshake with the certificate's private key, which proves it actually holds the key and did not just copy a public certificate.

Break one link at a time, and try visiting different host names:

```sim f06-chain
visit=www.example.com
break=nothing
```

| Browser error (Chrome) | Means | Usual cause |
| --- | --- | --- |
| `NET::ERR_CERT_DATE_INVALID` | Outside the validity dates | Renewal failed; or the user's clock is wrong |
| `NET::ERR_CERT_COMMON_NAME_INVALID` | Host not in the SAN list | Missing `www` or a subdomain; wildcard one level too deep |
| `NET::ERR_CERT_AUTHORITY_INVALID` | Chain does not reach a trusted root | Self-signed or company-internal CA; missing intermediate |
| `NET::ERR_CERT_REVOKED` | The CA revoked it | Key leaked, or mis-issued |
| `ERR_SSL_VERSION_OR_CIPHER_MISMATCH` | No common TLS version or cipher | Very old server or client |

> trap A missing intermediate is a sneaky bug: Chrome and Safari may quietly fetch the missing intermediate themselves, so the site looks fine in your browser, while curl, Node, Java and mobile apps fail with "unable to get local issuer certificate". Always install the **full chain** (often a file called `fullchain.pem`).

### A certificate covers `example.com` and `*.example.com`. Which address gets a name error?
level: medium
options: `https://example.com` | `https://www.example.com` | `https://api.example.com` | `https://v2.api.example.com`
answer: d
sim: f06-chain visit=a.b.example.com break=nothing
1. `example.com` is listed by itself, so it matches.
2. `*.example.com` matches any **one** label in place of the `*`: `www.example.com` and `api.example.com` both match.
3. `v2.api.example.com` has two labels before `example.com`, so the wildcard does not cover it. It needs its own name or `*.api.example.com`.

### Your site works in Chrome, but `curl` and your Node backend fail with "unable to get local issuer certificate". What is most likely wrong?
level: hard
options: The server sends only its leaf certificate and not the intermediate | The certificate has expired | Node does not support TLS 1.3 | The site needs HSTS
answer: a
sim: f06-chain break=no-intermediate
1. That message means the client could not build a chain from the leaf to a root it trusts.
2. Chrome can fetch a missing intermediate on its own, using a link inside the leaf, so it hides the problem. curl and Node do not.
3. The fix is on the server: configure the full chain (leaf followed by the intermediate) instead of the leaf alone.
why: Check with `openssl s_client -showcerts`: a correct server sends two certificates, not one.

### At midnight, every user starts seeing `NET::ERR_CERT_DATE_INVALID` on your site. What happened?
level: easy
options: The certificate expired, so automatic renewal must have failed | A user's clock is wrong | The DNS records changed | The certificate's name does not match
answer: a
sim: f06-chain break=expired
1. A date error for every user at once points at the certificate itself, not at any one user.
2. It reached its "valid to" date, so the renewal job (certbot, the load balancer's or CDN's automation) failed or was never set up.
3. Renew it and reload the server, then add monitoring that alerts weeks before expiry.

### Only one user sees `NET::ERR_CERT_DATE_INVALID` on your site; everyone else is fine. What is the most likely cause?
level: medium
options: Your certificate expired | The certificate was revoked | The user's computer clock is set to the wrong date | The user's browser does not support TLS
answer: c
1. If the certificate itself had expired or been revoked, everyone would see an error.
2. The browser compares the certificate's dates with the computer's own clock.
3. A clock set years wrong (a dead battery, a manual change) makes a valid certificate look expired or not yet valid. Fixing the clock fixes it.

## The TLS 1.3 handshake

The handshake has to agree on a key, prove the server's identity and confirm nothing was tampered with, before any HTTP is sent. TLS 1.3 (2018) does it in **one round trip**, because the browser guesses the key exchange method and sends its key share in its very first message:

```sim flow
title=a TLS 1.3 handshake, then the first request
parties=Browser|Server
steps=Browser>Server: ClientHello + key share :: The TLS versions and cipher suites it supports, a random number, the host name it wants (SNI), and its public ECDHE key share for this connection.|Server>>Browser: ServerHello + key share :: The server picks a cipher suite and sends its own ECDHE key share. Both sides can now compute the same secret, so everything from here on is encrypted.|Server>>Browser: Certificate :: The certificate chain for the requested host name, already encrypted.|Server>>Browser: CertificateVerify :: A signature over the whole handshake so far, made with the certificate's private key. It proves the server holds that key.|Server>>Browser: Finished :: A check value over the handshake: if anyone changed any message, it will not match.|Browser: checks the certificate :: Chain to a trusted root, name, dates and revocation. Then it checks the signature in CertificateVerify.|Browser>Server: Finished + GET / :: The browser's own Finished, and right behind it the first HTTP request. One round trip in total.|Server>>Browser: 200 OK, encrypted :: Application data, encrypted with keys derived from the shared secret.
```

Compare **TLS 1.2**, which needed **two** round trips: the client only learned which key exchange the server wanted after the first one.

```sim flow
title=a TLS 1.2 handshake (ECDHE): two round trips
parties=Browser|Server
steps=Browser>Server: ClientHello :: Versions, cipher suites and a random number. No key share yet: it does not know what the server will pick.|Server>>Browser: ServerHello, Certificate :: The chosen cipher suite and the certificate chain, in the clear.|Server>>Browser: ServerKeyExchange, Done :: The server's ECDHE public key, signed with the certificate's private key.|Browser>Server: ClientKeyExchange :: The browser's ECDHE public key. Now both can compute the shared secret.|Browser>Server: ChangeCipherSpec, Finished :: From now on the browser encrypts.|Server>>Browser: ChangeCipherSpec, Finished :: The server too. Two full round trips have passed.|Browser>Server: GET /, encrypted :: Only now can the first request go.
```

| | TLS 1.2 | TLS 1.3 |
| --- | --- | --- |
| Round trips to set up | 2 | 1 (0 with 0-RTT resumption) |
| Key exchange | RSA or (EC)DHE | (EC)DHE only, so always forward secret |
| Certificate sent | In the clear | Encrypted |
| Cipher suites | Dozens, many weak (CBC, RC4, SHA-1) | Five, all strong (AES-GCM, ChaCha20-Poly1305) |
| Status | Still allowed, being phased out | The default today |

TLS 1.0 and 1.1 are deprecated and refused by browsers.

**0-RTT resumption.** After a first visit, the server gives the browser a ticket for a pre-shared key. Next time, the browser can send its request **with** its first handshake message, encrypted with that key: zero round trips before the request. The catch is **replay**: an attacker who copies that first flight can send it again, and the server might run the request twice. So servers accept only safe, repeatable requests as early data, such as a GET for a page, never a payment.

### With TLS 1.3 and TCP, how many round trips pass before the browser can send its first HTTP request on a new connection?
level: easy
options: 1 | 2 | 3 | 4
answer: b
check: 1 + 1
1. The TCP handshake takes 1 round trip.
2. The TLS 1.3 handshake takes 1 more: the browser sends its key share first, and has everything it needs once the server's reply arrives.
3. The request goes out with the browser's Finished message, after 2 round trips. With TLS 1.2 it would be 3; with QUIC, which merges the transport and TLS handshakes, 1.

### A server enables TLS 1.3 0-RTT. Which request is it safe to accept as early data?
level: medium
options: `POST /payments` | `GET /products?page=2` | `DELETE /account` | `POST /login`
answer: b
1. 0-RTT data can be **replayed**: an attacker who records it can send the same bytes again, and the server cannot tell the copy apart.
2. A GET that only reads a page gives the same result if repeated, so a replay does no harm.
3. A payment, a delete or a login has effects (or rate limits and lockouts) that must not happen twice, so they must wait for the full handshake.

## Key exchange and forward secrecy

In old TLS (up to 1.2), a connection could use **RSA key exchange**: the browser picked the session key itself and sent it encrypted with the server's long-term public key. That works, but it has a terrible failure mode. An attacker who **records** encrypted traffic today, and **steals** the server's private key years later (a breach, a court order, a careless backup), can unwrap every recorded session key and read everything.

**ECDHE** prevents this. Each connection makes **fresh, throwaway** key pairs on both sides and derives the session key from them; the throwaway private keys are deleted when the connection ends. The server's long-term key is only used to **sign** the exchange, proving who it is. Stealing it later unlocks nothing that was recorded. This property is **forward secrecy**.

Record some sessions, then let the key leak, with each method:

```sim f06-secrecy
kx=RSA
sessions=5
leak=yes
```

TLS 1.3 removed RSA key exchange altogether, so every TLS 1.3 connection is forward secret. Browsers have also started adding a **post-quantum** part to the key exchange (X25519 combined with ML-KEM), so that traffic recorded today stays safe even if large quantum computers appear later.

### An attacker recorded encrypted traffic to a site in 2024. In 2026 they steal the server's private key. The site used TLS 1.3. What can they decrypt?
level: medium
options: Everything recorded in 2024 | Only the login requests | Nothing they recorded: each session's key came from throwaway ECDHE keys that no longer exist | Only sessions that used 0-RTT
answer: c
sim: f06-secrecy kx=ECDHE leak=yes
1. TLS 1.3 always uses ephemeral (EC)DHE, so each session key was derived from fresh key pairs deleted after the connection.
2. The server's private key only signed those handshakes; it never encrypted a session key.
3. So the stolen key cannot recover any recorded session. It could let the attacker impersonate the server in future, which is why the certificate must be revoked and replaced at once.

## Let's Encrypt and ACME

Certificates used to cost money and take days of emails. **Let's Encrypt**, a free CA, changed that in 2015 by automating everything with a protocol called **ACME**. Today most certificates on the web are issued automatically and renewed without anyone touching them.

To get a certificate, an ACME client (certbot, Caddy, Traefik, cert-manager, your cloud's load balancer) must prove it controls the domain by answering a **challenge**:

| Challenge | How you prove control | Notes |
| --- | --- | --- |
| HTTP-01 | Serve a given token at `http://example.com/.well-known/acme-challenge/<token>` | Simple; needs port 80 reachable; no wildcards |
| DNS-01 | Publish a given value in a `TXT` record at `_acme-challenge.example.com` | Works for wildcards and servers not on the internet; needs DNS API access |
| TLS-ALPN-01 | Answer a special TLS handshake on port 443 | Used by some proxies |

```bash certbot
sudo certbot --nginx -d example.com -d www.example.com        # get a certificate and configure nginx
sudo certbot certonly --manual --preferred-challenges dns -d "*.example.com"   # a wildcard needs DNS-01
sudo certbot renew --dry-run                                  # test that automatic renewal works
```

Certificates are short-lived on purpose: Let's Encrypt's last 90 days, and the industry has agreed to cut the maximum lifetime step by step to 47 days by 2029. Short lives limit the damage of a leaked key and force automation, because nobody renews by hand every month.

> tip Monitor expiry anyway: renewal jobs fail silently (a changed firewall blocks port 80, a DNS API token expires). Alert when any certificate has fewer than 2 to 3 weeks left.

### You need one certificate for `*.example.com` from Let's Encrypt. Which challenge must you use?
level: medium
options: HTTP-01 | TLS-ALPN-01 | DNS-01 | None: wildcards are issued without a challenge
answer: c
1. A wildcard covers names that may not exist as servers yet, so serving a file on one server proves too little.
2. Let's Encrypt therefore requires DNS-01 for wildcards: you put a value in a `TXT` record at `_acme-challenge.example.com`, which proves you control the whole zone.
3. Automating it needs an API token for your DNS provider, which the ACME client uses at every renewal.

## HSTS: HTTPS only, always

Even a site that redirects `http` to `https` has a weak moment: the very first request. When a user types `bank.example`, the browser tries `http://bank.example` first. An attacker on the café Wi-Fi can answer that plain request themselves and keep the user on an HTTP copy of the site, passing traffic to the real HTTPS site behind the scenes. This is **SSL stripping**.

**HSTS** (HTTP Strict Transport Security) closes the gap. The site sends a header over HTTPS:

```http the HSTS header
HTTP/1.1 200 OK
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
```

| Part | Means |
| --- | --- |
| `max-age=31536000` | For one year, the browser rewrites every `http://` request to this host into `https://` itself, before sending anything |
| `includeSubDomains` | The same for every subdomain |
| `preload` | Asks to be put on the list built into browsers, so even the **first** visit is HTTPS only |

HSTS also removes the "proceed anyway" button on certificate errors for that site, so users cannot click through an attack. Start with a short `max-age` and raise it once every subdomain works on HTTPS, because a preloaded mistake takes months to undo.

> trap A redirect alone is not enough: `301` from `http` to `https` still sends the first request in the clear, where it can be intercepted. HSTS, and the preload list for first visits, stop the browser from ever making that request.

### A user visited your site last week. It sends `Strict-Transport-Security: max-age=31536000`. Today, on hotel Wi-Fi, they type `yoursite.com` without `https`. What happens?
level: hard
options: The browser sends a plain HTTP request and follows the site's redirect | The browser asks the user which to use | The browser itself changes it to `https://yoursite.com` before sending anything, so no plain request is ever made | The connection fails because HTTP is blocked
answer: c
1. Last week's visit stored the HSTS rule for a year.
2. Before sending, the browser sees the host is on its HSTS list and upgrades the URL to `https` internally (DevTools shows a `307 Internal Redirect`).
3. No plain HTTP request leaves the device, so an attacker on the hotel network has nothing to strip. A brand new visitor is only protected this way if the site is on the preload list.

## mTLS: the client shows a certificate too

In normal TLS only the **server** proves who it is; the client stays anonymous at the TLS level and logs in later with a password or token. In **mutual TLS** (mTLS), the server also asks the **client** for a certificate, and the client proves it holds the matching private key.

```sim flow
title=mutual TLS between two services
parties=Orders|Payments
steps=Orders>Payments: ClientHello + key share :: As in normal TLS 1.3.|Payments>>Orders: ServerHello, Certificate :: The server proves who it is, as usual.|Payments>>Orders: CertificateRequest :: The extra step: show me your certificate too, signed by our internal CA.|Orders>Payments: Certificate, Verify :: The client sends its certificate (orders.internal) and a signature proving it holds the key.|Payments: checks the client :: Is it signed by the internal CA, in date, and is orders.internal allowed to call payments?|Orders>Payments: POST /charges :: Both sides now know exactly who the other is.
```

Where it is used:

- **Service to service** inside a company: a service mesh (Istio, Linkerd) gives every service a certificate and encrypts and authenticates every call automatically, a key part of "zero trust" networks.
- **Partner and banking APIs**, and devices (IoT), where each client is issued its own certificate.
- **Not** for ordinary website users: managing certificates on people's own browsers is too painful.

The hard part is not the protocol but running a private CA: issuing, rotating and revoking many short-lived certificates.

### What is different about mutual TLS compared with normal HTTPS?
level: easy
options: It encrypts the data twice | The client also presents a certificate and proves it holds the private key, so the server knows which client it is | It skips the certificate check to save time | It uses UDP instead of TCP
answer: b
1. In normal HTTPS only the server has a certificate; the server cannot tell clients apart at the TLS level.
2. In mTLS the server sends a CertificateRequest, and the client answers with its own certificate and a signature.
3. The server checks that certificate against a CA it trusts, so only known clients (for example, other internal services) can connect at all.

## Common errors and debugging

```bash debugging TLS
curl -v https://example.com/                      # shows the TLS version, cipher and certificate checks
openssl s_client -connect example.com:443 -servername example.com </dev/null   # the raw handshake and chain
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -dates                    # when does it expire?
```

| You see | Look at |
| --- | --- |
| "certificate has expired" | Renewal; the server may still serve the old file until it is reloaded |
| "Hostname/IP does not match certificate's altnames" | The SAN list; the name you connect with (an IP address or internal name the certificate does not list) |
| "unable to get local issuer certificate" | Missing intermediate on the server, or a client without the right CA |
| "self signed certificate" | A development certificate; use a real one, or trust your own CA properly |
| `ERR_SSL_PROTOCOL_ERROR` | Plain HTTP on port 443, or TLS on a port that speaks HTTP |
| Mixed content warnings | An HTTPS page loading scripts or images over `http://`; load them over HTTPS |

For local development, do not fight browser warnings: **mkcert** creates a local CA, adds it to your own machine's trust store, and issues `localhost` certificates that browsers accept.

> trap Never switch off certificate checks to make an error go away: `NODE_TLS_REJECT_UNAUTHORIZED=0`, `rejectUnauthorized: false`, `curl -k` or `verify=False` turn TLS back into plain encryption with nobody verified, so any attacker on the path can sit in the middle. These settings have a way of reaching production.

### A developer gets a "self signed certificate" error calling an internal API from Node, and "fixes" it with `NODE_TLS_REJECT_UNAUTHORIZED=0`. What is the real problem with that fix?
level: medium
options: It makes the connection slower | It turns off encryption completely | Node no longer checks any certificate for any connection in that process, so anyone on the path can pose as any server | It only works on Windows
answer: c
1. The connection is still encrypted, but Node now accepts any certificate from anyone.
2. An attacker in the middle can present their own certificate, and Node will happily send secrets to them.
3. It applies to every HTTPS call in the process, not just the internal one. The right fix is to give Node the internal CA (`NODE_EXTRA_CA_CERTS=/path/ca.pem`) or to use a properly issued certificate.

## Interview questions

### How does HTTPS work? Walk through the TLS 1.3 handshake. *
level: medium
HTTPS is HTTP inside a TLS connection. After the TCP handshake:

1. **ClientHello:** the client sends supported versions and cipher suites, a random value, the host name (SNI) and an **ECDHE key share**, guessing the group the server will choose (usually X25519).
2. **ServerHello:** the server picks the cipher suite and sends its own key share. Both sides now compute the same shared secret and derive encryption keys; everything after this is encrypted.
3. **Certificate** and **CertificateVerify:** the server sends its certificate chain and a signature over the handshake transcript with the certificate's private key, proving it holds that key.
4. **Finished:** a MAC over the whole transcript, so any tampering with earlier messages is detected.
5. The client **verifies** the certificate (chain to a trusted root, host name in the SAN list, dates, revocation) and the signature, sends its own Finished, and immediately sends the HTTP request.

That is **one round trip**. With a resumption ticket, **0-RTT** lets the client send the request in its first flight, at the risk of replay, so only idempotent requests should be accepted.

From then on, data is encrypted and authenticated with a symmetric AEAD cipher (AES-GCM or ChaCha20-Poly1305). Mention what you get (confidentiality, integrity, server authentication) and what you do not (hiding the IP, usually the host name, and traffic sizes).

### What is the difference between symmetric and asymmetric encryption, and why does TLS use both? *
level: easy
| | Symmetric | Asymmetric |
| --- | --- | --- |
| Keys | One shared secret | A public and private key pair |
| Speed | Very fast, hardware accelerated | Around a thousand times slower |
| Problem | How do both sides get the key safely? | Too slow for bulk data |
| Examples | AES-GCM, ChaCha20-Poly1305 | ECDHE (X25519), ECDSA, RSA |

TLS uses each for what it is good at:

- **Asymmetric** during the handshake: **ECDHE** lets both sides agree on a shared secret over an open network, and a **signature** with the certificate's private key proves the server's identity.
- **Symmetric** for everything after: keys derived from that shared secret encrypt and authenticate every byte.

This "hybrid" design gets the safe key agreement of asymmetric cryptography and the speed of symmetric encryption.

### What is a certificate authority, and how does a browser decide to trust a certificate? *
level: medium
A **certificate** binds a public key to names (the SAN list), for a period of time, signed by an **issuer**. A **certificate authority** is an organisation that checks domain control (via ACME challenges, for example) and signs certificates. Browsers and operating systems ship a **trust store** of root CAs that meet strict audited rules.

Roots sign **intermediates** (root keys stay offline), and intermediates sign leaf certificates. The server sends the leaf and the intermediates.

The browser checks:

1. **Chain:** each signature verifies with the next certificate's public key, up to a root in its trust store. Intermediates must be allowed to issue (basic constraints).
2. **Name:** the host is in the SAN list (wildcards match one label; the old Common Name field is ignored).
3. **Validity dates** against the local clock.
4. **Revocation**, usually through lists the browser vendor pushes (CRLSets, CRLite) rather than live OCSP lookups.
5. **Certificate Transparency:** the certificate must have proofs that it was logged publicly.

Then the server must prove it owns the key by signing the handshake. If a CA misbehaves, browsers remove it from their trust stores, which has happened several times.

### What is forward secrecy, and how does TLS achieve it?
level: medium
**Forward secrecy** means that if a server's long-term private key is stolen later, previously recorded traffic still cannot be decrypted.

Without it (TLS 1.2 with **RSA key exchange**), the client encrypts the session secret with the server's public RSA key. Anyone who records traffic and later obtains the private key can decrypt every past session: "record now, decrypt later".

With **ephemeral Diffie-Hellman** (ECDHE), each connection generates fresh key pairs on both sides, derives the session key from them, and discards them afterwards. The long-term key only **signs** the exchange for authentication. A stolen long-term key reveals nothing about past session keys.

TLS 1.3 removed RSA key exchange entirely, so forward secrecy is guaranteed. Caveats worth mentioning: session ticket keys must be rotated often, or they weaken it for resumed sessions; and against future quantum computers, browsers now add a post-quantum key exchange (ML-KEM) alongside X25519.

### What changed between TLS 1.2 and TLS 1.3?
level: hard
| | TLS 1.2 (2008) | TLS 1.3 (2018) |
| --- | --- | --- |
| Handshake | 2 round trips | 1 round trip; 0-RTT resumption |
| Key exchange | RSA, DHE, ECDHE | Only ephemeral (EC)DHE: always forward secret |
| Ciphers | Many, including weak CBC modes, RC4, 3DES, SHA-1 | Five AEAD suites: AES-GCM, ChaCha20-Poly1305 |
| Certificate | Sent unencrypted | Encrypted after the ServerHello |
| Renegotiation, compression | Supported (and attacked) | Removed |
| Downgrade protection | Weak | Built in |

Why it matters: faster connections (one round trip less for every new connection), a much smaller attack surface (most historic TLS attacks targeted features 1.3 removed), and better privacy. TLS 1.2 is still widely allowed for older clients, configured with ECDHE and AEAD ciphers only; TLS 1.0 and 1.1 are deprecated.

### What is HSTS, and what attack does it stop? *
level: medium
**HSTS** (HTTP Strict Transport Security) is a response header, `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`, sent over HTTPS. It tells the browser: for `max-age` seconds, only ever connect to this host (and its subdomains) over HTTPS.

It stops **SSL stripping**: when a user types a bare domain or follows an `http://` link, the browser's first request is plain HTTP. An attacker on the network can intercept that request, keep the victim on HTTP, and proxy to the real HTTPS site, reading everything. An `http` to `https` redirect does not help, because the attacker answers before the redirect happens.

With HSTS the browser upgrades to HTTPS internally, so no plain request is sent. It also forbids clicking through certificate warnings for that site.

Limitation: the first ever visit is unprotected (trust on first use), which the **preload list** built into browsers fixes. Cautions: roll out with a small `max-age` first, make sure every subdomain supports HTTPS before `includeSubDomains`, and know that leaving the preload list takes months.

### What is mutual TLS, and when would you use it?
level: medium
In **mutual TLS** both sides authenticate with certificates. During the handshake the server sends a **CertificateRequest**; the client replies with its certificate and a signature proving it holds the private key. The server verifies it against a CA it trusts, often a private internal CA.

Use it when:

- **services talk to services**: in a service mesh (Istio, Linkerd) or zero-trust network, every workload gets a short-lived certificate, so every call is encrypted and the callee knows exactly which service called;
- **business partners or devices** call an API: banks, payment networks and IoT fleets give each client its own certificate;
- you want authentication at the connection level, before any HTTP is parsed.

Trade-offs:

- you must run a **private CA** and automate issuing, rotating and revoking certificates (SPIFFE and cert-manager help);
- TLS-terminating proxies must either pass the client certificate on (usually as a header, which the app must only trust from the proxy) or do the check themselves;
- it is impractical for ordinary end users' browsers, where passwords, passkeys and tokens are used instead.

### A user reports a certificate warning on your site. How do you debug it?
level: medium
1. **Get the exact error**, ideally a screenshot: date, name, authority or revoked. One user or everyone? One network or all?
2. **Look from outside:** `openssl s_client -connect host:443 -servername host -showcerts` shows the chain the server actually sends and the dates; `curl -v` shows the verification result. An online SSL checker gives a full report.
3. **Match the error to the cause:**

| Error | Everyone sees it | Only some users see it |
| --- | --- | --- |
| Date | The certificate expired: renewal failed, or the server was not reloaded | Their computer clock is wrong |
| Name | The host is not in the SAN list: missing `www`, a new subdomain, a wildcard one level too deep | A load balancer serving its default certificate because SNI did not match |
| Authority | A self-signed or internal CA | A missing intermediate (works in Chrome, fails in apps and curl), or a company proxy or antivirus intercepting TLS with its own root |

Then:

- **Check every server:** behind a load balancer or CDN, one node or region may still serve an old certificate.
- **Fix and prevent:** install the full chain, automate renewal, monitor expiry from outside, and never "fix" it by turning off verification in clients.

### What does TLS not protect you from?
level: hard
TLS protects data **in transit** between two endpoints. It does not protect:

- **The endpoints themselves:** malware on the user's device, a hacked server, or a database leak sees plaintext.
- **Metadata:** IP addresses, timing and sizes of traffic, and usually the host name (SNI, unless Encrypted Client Hello is used, and DNS, unless it is encrypted).
- **Honest-looking bad sites:** a phishing site gets a valid certificate for its own look-alike name. The padlock proves the name, not the intentions.
- **Application bugs:** XSS, SQL injection, broken access control and CSRF all happen inside a perfectly encrypted connection.
- **Traffic after TLS terminates:** if the load balancer decrypts and forwards plain HTTP inside the data centre, that hop is unprotected unless you re-encrypt or use mTLS.
- **Misconfigured clients:** code with certificate verification switched off accepts any attacker's certificate.
- **Interception the user has agreed to:** company proxies and some antivirus tools install their own root CA and decrypt everything.

A good answer ends with defence in depth: TLS everywhere (including internal hops), HSTS, secure application code, and protecting the keys and endpoints.
