title: Rate Limiting, Brute Force, Bots and Denial of Service

Not every attack needs a bug. Some just use a normal feature far too often: guessing passwords at the login form, trying leaked passwords on thousands of accounts, or sending so many requests that real users cannot get in. The defences are about limits, costs and layers.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Brute force | Trying many passwords against one account |
| Credential stuffing | Trying email and password pairs leaked from another site, betting on password reuse |
| Password spraying | Trying one or two very common passwords against many accounts, staying under per-account limits |
| Account lockout | Blocking an account after N failed logins |
| Throttling | Slowing or limiting attempts (by account, IP or device) instead of blocking outright |
| Rate limit | A cap like "100 requests a minute per key"; above it the server answers `429 Too Many Requests` |
| CAPTCHA | A challenge meant to be easy for people and hard for bots |
| DoS | Denial of service: making a service unusable for real users |
| DDoS | Distributed DoS: the flood comes from thousands of machines at once, often a botnet |
| Layer 7 attack | A flood of real-looking HTTP requests, aimed at the application |
| Slowloris | Holding many connections open by sending a request very slowly |
| ReDoS | Regular expression DoS: an input that makes a regex take exponential time |
| WAF | Web application firewall: filters HTTP requests by rules and reputation |

> remember Words first: a **bot** is a program pretending to be a user. A **botnet** is thousands of hacked computers, routers and cameras controlled by one attacker. A **proxy** passes your traffic on from another IP address, so many proxies let one attacker look like many people. **Capacity** is how many requests a server can handle each second before it slows down or fails.

## Attacks on the login form

A login form answers one question, "is this the right password?", as often as it is asked. Attackers ask it in different ways:

| Attack | Shape | What gives it away |
| --- | --- | --- |
| **Brute force** | One account, many passwords (usually a list of common ones, a "dictionary attack") | Many failures on one account |
| **Credential stuffing** | Many accounts, each tried once with its own leaked password | Many accounts, one try each, a high share of unknown emails, a burst of successes |
| **Password spraying** | Many accounts, the same few passwords (`Summer2025!`, `123456`) | One failure per account, spread out slowly over many IPs |

Credential stuffing works because people reuse passwords: billions of leaked email and password pairs are traded, and even a 1% reuse rate is thousands of accounts. It is the most common attack on logins today, and it is quiet, because every try uses a different account and often a different IP.

Try each attack against each defence:

```sim s09-brute
attack=one-user
defence=none
limit=10
ips=1
```

What the simulation shows:

- A **per-account** limit stops brute force on one account, but does nothing against spraying and stuffing, where each account sees only one try.
- A **per-IP** limit stops one machine, but is divided away by a botnet or rented residential proxies with thousands of IPs.
- So real defences combine signals: limits per account **and** per IP **and** per device, plus checks across all accounts (a sudden rise in failures site-wide, many unknown usernames, logins from new countries).

The defences that work best against stuffing and spraying are not limits at all:

- **MFA** or **passkeys**: a correct password alone is no longer enough (see the Authentication part).
- **Breached-password checks** at sign-up and login (Have I Been Pwned's k-anonymity API) so leaked passwords cannot be used.
- **Bot detection** and step-up challenges when a login looks risky.
- Same response for "no such user" and "wrong password", so attackers cannot list valid emails (this is called **user enumeration**).

### Your logs show one failed login on each of 20,000 different accounts in a day, all with the password `Winter2025!`, from 800 IP addresses. What is this?
level: easy
options: Brute force on one account | Credential stuffing | Password spraying | A slowloris attack
answer: c
1. Brute force would show many passwords against one account.
2. Credential stuffing tries each account with its own leaked password, so the passwords would differ.
3. One common password against many accounts, spread across many IPs to stay under limits, is password spraying.

### An attacker uses 1,000 IP addresses. Your login allows 10 tries per IP per 15 minutes. How many tries an hour can the attacker make?
level: medium
options: 10 | 40 | 10,000 | 40,000
answer: d
check: 1000 * 10 * 4
sim: s09-brute attack=one-user defence=per-IP limit=10 ips=1000
1. An hour has 4 windows of 15 minutes, so each IP gets 10 × 4 = 40 tries an hour.
2. With 1,000 IPs that is 40 × 1,000 = 40,000 tries an hour.
3. A per-IP limit alone is weak against botnets and proxy networks; add per-account limits and site-wide signals.

### Why does a per-account limit of 5 tries do nothing against credential stuffing?
level: medium
options: Each account is tried only once, with the pair leaked for it, so no account reaches 5 failures | Stuffing uses a different protocol | The limit resets too often | Stuffing only targets admins
answer: a
sim: s09-brute attack=stuffing defence=per-account limit=5 ips=200
1. Stuffing tries each leaked email with the one password that leaked with it.
2. Either it works first time or the attacker moves on: one try per account.
3. A per-account counter never gets past 1, so the limit never fires. Detect it across accounts, block breached passwords, and require MFA.

## Lockout or throttling?

The obvious defence, "lock the account after 5 wrong passwords", has a nasty side effect: **anyone can lock anyone out**. An attacker who knows your users' emails can lock all of them, on purpose, every 30 minutes. That is a denial of service against your users, and the helpdesk.

| | Account lockout | Throttling (growing delays or limits) |
| --- | --- | --- |
| Stops brute force on one account | Yes | Yes |
| Attacker can lock out real users | Yes | Much less: the real user just waits a little, or passes a challenge |
| Helps against spraying and stuffing | No | Only with per-IP, device and site-wide limits |
| Good for | High-security internal systems with a helpdesk to unlock | Public consumer logins |

What most large sites do: **throttle** per account and per IP with increasing delays, show a **challenge** (CAPTCHA, email link) after a few failures instead of a hard lock, alert the user about suspicious attempts, and lock only temporarily. NIST's guidance (SP 800-63B) is to allow no more than 100 consecutive failures on one account, and to prefer methods like challenges and growing wait times over permanent lockout.

```js login-throttle.js
// counters in Redis, per account and per IP, each for a 15 minute window
const WINDOW = 15 * 60;

export async function allowed(email, ip) {
  const [acct, addr] = await redis.mget(`fail:acct:${email}`, `fail:ip:${ip}`);
  return Number(acct ?? 0) < 10 && Number(addr ?? 0) < 100;
}

export async function failed(email, ip) {
  for (const key of [`fail:acct:${email}`, `fail:ip:${ip}`]) {
    const n = await redis.incr(key);
    if (n === 1) await redis.expire(key, WINDOW);   // the window starts at the first failure
  }
}
```

### A bank locks an account for 24 hours after 3 wrong passwords. What new problem does that create?
level: medium
options: Passwords must be longer | Attackers can deliberately lock real customers out by typing wrong passwords for their accounts | Logins become slower | The bank must store passwords in plain text
answer: b
sim: s09-brute attack=one-user defence=lockout limit=3 ips=1
1. Lockout is triggered by failures, and anyone can cause failures for any username.
2. An attacker with a list of customer emails can lock all of them out, every day: a denial of service against your customers.
3. Throttling with growing delays, challenges and alerts stops guessing without handing attackers that power.

## Bots and CAPTCHAs

A **CAPTCHA** ("Completely Automated Public Turing test to tell Computers and Humans Apart") asks for something people find easy and programs find hard: blurry text, picking traffic lights. They have problems:

- Image and text puzzles are now solved well by machine learning, and **CAPTCHA farms** pay people to solve them for well under a cent each.
- They annoy real users and can be hard or impossible for people with disabilities.

Modern versions mostly run invisibly: **reCAPTCHA v3**, **hCaptcha** and **Cloudflare Turnstile** score the browser's behaviour and environment and only show a challenge when the score is suspicious. Other bot signals: request rates, headers that do not match the claimed browser, TLS fingerprints, IP reputation (data-centre IPs, known proxies), and impossible travel.

> tip Use a challenge as a **step**, not a wall: show it only after failed logins, on sign-up, or when the risk score is high. Treat it as a cost for attackers, never as proof that a request is safe.

### Why are CAPTCHAs alone not enough to stop credential stuffing?
level: easy
options: CAPTCHAs only work on mobile | CAPTCHAs make passwords weaker | Attackers solve them cheaply with machine learning or paid solving services, and the leaked password is still correct | CAPTCHAs cannot be shown on login pages
answer: c
1. A CAPTCHA adds a small cost per try, and solving services make it a small cost indeed.
2. In stuffing, each try uses a real password that the user really reused, so once the CAPTCHA is passed, the login succeeds.
3. MFA and breached-password checks attack the root problem: a known password should not be enough.

## Rate limits: by IP, by user, by key

A **rate limit** caps how many requests one "someone" may make in a time window. The hard part is choosing what "someone" means:

| Key | Good for | Weakness |
| --- | --- | --- |
| IP address | Anonymous endpoints: login, sign-up, search | Many real users share one IP (offices, schools, mobile networks behind NAT); attackers rotate IPs; with IPv6, limit by the /64 block, not the single address |
| User or account | Logged-in actions; per-account login attempts | Does not stop attacks spread across accounts |
| API key or client | Public APIs, paid tiers | A leaked key is used by someone else |
| Device or session | Fine-grained abuse | Easy to reset by clearing cookies |

Most systems layer them: a generous per-IP limit at the edge (CDN, WAF or nginx), tighter per-user and per-key limits in the app, and very tight limits on sensitive actions (login, password reset, sending SMS codes, which also cost you money).

Over the limit, answer `429 Too Many Requests` with a `Retry-After` header:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 30
Content-Type: application/json

{"error": "too many login attempts, try again in 30 seconds"}
```

```nginx nginx.conf
limit_req_zone $binary_remote_addr zone=login:10m rate=10r/m;   # 10 a minute per IP

server {
  location = /api/login {
    limit_req zone=login burst=5 nodelay;
    limit_req_status 429;
    proxy_pass http://app;
  }
}
```

How the counting itself works (fixed window, sliding window, token bucket, leaky bucket) is in [Rate limiting](#a11).

> trap The real client IP: behind a load balancer or CDN, every request appears to come from the proxy's IP. Read the client's IP from `X-Forwarded-For`, but only the entry your own proxy added; the leftmost value is whatever the client wrote and can be faked to dodge per-IP limits.

### A school of 2,000 students shares one public IP address, and your strict per-IP login limit keeps blocking them. What is the best change?
level: medium
options: Remove all login limits | Block the school's IP | Ask the students to use a VPN | Keep a generous per-IP limit, and add per-account limits and a challenge after a few failures
answer: d
1. NAT puts many real users behind one IP, so a tight per-IP limit punishes them all for one person's mistakes.
2. Removing limits invites brute force; blocking the school makes it worse; VPNs are not your users' job.
3. A loose per-IP cap still stops a single machine flooding, while per-account limits and challenges target the actual guessing.

## Denial of service

A **denial of service** (DoS) attack makes a service unusable. A **distributed** one (DDoS) does it from thousands of machines, so blocking one IP does nothing. Attacks hit different layers:

| Layer | Attack | Example |
| --- | --- | --- |
| Network (3 and 4) | Fill the pipe or the connection tables | UDP floods; SYN floods (half-open TCP connections); **amplification**, where small spoofed requests to DNS, NTP or memcached servers make them send huge replies to the victim |
| Application (7) | Real-looking HTTP requests that cost the server work | Floods of search or login requests; HTTP/2 "Rapid Reset" (2023), which opens and cancels streams very fast |
| Resources | Use up something other than bandwidth | Slowloris holding connections, huge request bodies, expensive regexes or queries |

Network floods are measured in terabits per second and can only be absorbed by networks bigger than the attack: cloud and CDN providers (Cloudflare, AWS Shield, Akamai) with capacity spread across hundreds of cities. Layer 7 floods are smaller but harder to tell from real traffic, because each request is valid.

Watch a flood hit a server that can handle 2,000 requests a second, with 500 a second from real users:

```sim s09-flood
attack=8000
guard=none
```

The protection layers, from the outside in:

1. **CDN or DDoS protection** in front: absorbs network floods, caches what it can, and filters bots at the edge.
2. **WAF rules and rate limits** per IP, per path, per country if needed; challenges for suspicious clients.
3. **Your load balancer and web server**: connection limits, timeouts, body size limits.
4. **The app**: per-user limits, caching, cheap paths for common requests, queues for heavy work.
5. **Autoscaling**: more servers as load grows, but it lags, has a ceiling, and you pay for every request, so attackers can turn it into a bill.
6. **A plan**: who to call, how to switch on stricter modes, which features to switch off first.

### Why is autoscaling alone a poor defence against a layer 7 flood?
level: medium
options: Autoscaling only works for databases | It reacts after a delay, has a maximum, and you pay for every server the attacker makes you start, without filtering a single bad request | It makes the attack faster | It needs a CAPTCHA
answer: b
sim: s09-flood attack=20000 guard=autoscale
1. New servers take time to start, so real users suffer in the meantime.
2. There is always a maximum, and a big enough flood passes it.
3. Every request is served, including the attacker's, so the attacker effectively spends your money. Filtering at the edge stops the requests instead.

### In a DNS amplification attack, why does the victim receive so much more traffic than the attacker sends?
level: medium
options: The attacker sends small queries with the victim's IP as the source, and open DNS servers send large replies to the victim | DNS servers are hacked | The victim's DNS cache is poisoned | DNS uses TCP, which is slower
answer: a
1. UDP has no handshake, so the source address of a packet can be forged.
2. The attacker sends small queries (about 60 bytes) with the victim's address as the source, asking for big answers (thousands of bytes).
3. The DNS servers reply to the victim, multiplying the attacker's bandwidth by 50 or more, from many innocent servers at once.

## Slowloris: running out of connections

Not every attack needs lots of traffic. **Slowloris** opens a connection, sends part of a request's headers, then sends one more header line every few seconds, never finishing. A server that gives each connection its own worker (a thread or process, like classic Apache) runs out of workers, and real users cannot connect, while the attacker uses almost no bandwidth.

```sim s09-loris
rate=2
timeout=none
proxy=thread-per-conn
```

The fixes:

- **Timeouts** for receiving headers and body, and for idle keep-alive connections.
- An **event-driven server or proxy** in front (nginx, HAProxy, a cloud load balancer), which holds thousands of idle connections cheaply and only passes complete requests on.
- **Limits** on connections per IP.

```nginx nginx.conf
client_header_timeout 10s;   # whole header must arrive in 10 s
client_body_timeout   10s;   # gap between two reads of the body
keepalive_timeout     15s;
client_max_body_size  1m;    # refuse bigger bodies with 413
limit_conn_zone $binary_remote_addr zone=perip:10m;
limit_conn perip 20;
```

```js server.js
app.use(express.json({ limit: "100kb" }));   // the default, said out loud
const server = app.listen(3000);
server.headersTimeout = 10_000;              // ms to receive the full headers
server.requestTimeout = 30_000;              // ms to receive the whole request
```

### Your server has 48 workers and no header timeout. An attacker opens 2 slow connections a second. What happens?
level: medium
options: Nothing, 2 connections a second is tiny | The server crashes from too much bandwidth | Within about 24 seconds every worker is held by a connection that never finishes, and real users cannot connect | Only the attacker's requests fail
answer: c
check: 48 / 2
sim: s09-loris rate=2 timeout=none proxy=thread-per-conn
1. Without a timeout, a slow connection holds its worker for ever.
2. At 2 new connections a second, 48 workers are all taken after 48 / 2 = 24 seconds.
3. The attacker sends only a few bytes every few seconds, so bandwidth never looks unusual. Timeouts or an event-driven proxy fix it.

## Regex DoS and expensive endpoints

Some requests cost far more than others, and attackers look for them.

**ReDoS.** Most regex engines (JavaScript's, Python's, Java's) use **backtracking**: when a match fails, they go back and try other ways of splitting the input. Patterns with nested repeats, like `(a+)+` or `(\w+\s?)*`, can have an exponential number of ways to try on an input that almost matches:

```js
/^(a+)+$/.test("a".repeat(30) + "!");   // 30 a's and a "!" can take seconds; each extra "a" doubles it
```

Node runs your JavaScript on one thread, so one such request freezes the server for everyone. Real outages have come from this: a regex in a WAF rule took down Cloudflare's network worldwide in July 2019. Fixes: avoid nested quantifiers, limit input length before matching, use a linear-time engine (Google's RE2, available as a library) for patterns that touch user input, and lint for unsafe patterns.

**Expensive endpoints.** Search with wildcards, report exports, image resizing, "download all", GraphQL queries nested ten levels deep, and login itself (a password hash is slow on purpose). Defences:

- Paginate everything with a maximum page size; never return unbounded lists.
- Limit query depth and complexity (GraphQL), and set database statement timeouts.
- Move heavy work to a **queue** with its own workers, and return `202 Accepted` with a job id.
- Cache results; give each expensive route its own, tighter rate limit.

### Each login runs bcrypt at a cost that takes 250 ms of CPU, and your server has 4 cores. About how many login attempts a second can it handle before it is overloaded?
level: hard
options: 4 | 16 | 250 | 1,000
answer: b
check: 4 / 0.25
1. One core can do 1 / 0.25 = 4 hashes a second.
2. Four cores can do 4 × 4 = 16 a second.
3. An attacker who sends 100 wrong logins a second overloads the server even if every attempt fails, so login needs rate limits in front of the hash, not after it.
why: A slow hash is a defence against offline cracking and, at the same time, an expensive endpoint to protect.

### Which regex is most likely to cause ReDoS on a long input that almost matches?
level: hard
options: `^[a-z0-9]+$` | `^\d{3}-\d{4}$` | `^(\w+\s?)*$` | `^https://`
answer: c
1. ReDoS needs a repeat inside a repeat whose parts can match the same characters in many ways.
2. In `(\w+\s?)*`, a run of word characters can be split between the inner `\w+` and repeats of the group in exponentially many ways, since `\s?` may match nothing.
3. On an input like many letters followed by `!`, the engine tries every split before failing. The other patterns have a single way to match each character.

## Interview questions

### How would you protect a login endpoint from brute force and credential stuffing? *
level: medium
Layer the defences, because no single one stops every attack:

1. **Rate limit** per account and per IP (and per device), with growing delays; answer `429` with `Retry-After`.
2. **Throttle, do not hard-lock**: after a few failures show a challenge or require an email link, lock only temporarily, and alert the user.
3. **Detect across accounts**: site-wide failure rates, many unknown usernames, many accounts from one IP or ASN, logins from new countries or impossible travel.
4. **Kill password reuse**: reject breached passwords at sign-up and login (HIBP k-anonymity), and offer or require **MFA or passkeys**.
5. **Bot defences**: invisible challenges (Turnstile, reCAPTCHA v3), IP reputation, TLS and header fingerprints.
6. **No enumeration**: the same message and similar timing for "no such user" and "wrong password".
7. Store passwords with a slow hash, and put limits **in front of** the hash so login cannot be used to burn CPU.

### Account lockout or throttling: which would you use, and why? *
level: medium
| | Lockout | Throttling |
| --- | --- | --- |
| How | Block the account after N failures | Delay or limit attempts, growing with failures |
| Stops guessing one account | Yes | Yes |
| Can attackers lock out real users | Yes, at will | Mostly no |
| Helpdesk load | High | Low |

For public sites, throttling plus challenges is usually better: guessing becomes too slow to succeed, but a real user can still get in. Lockout fits internal or high-value systems where a helpdesk can verify identity and unlock, and even then a time-limited lock is better than a permanent one.

Neither stops **spraying** or **stuffing**, which spread attempts across accounts, so mention per-IP and site-wide detection, breached-password checks and MFA as the follow-up.

### What is the difference between credential stuffing and password spraying, and how do you detect each?
level: medium
- **Credential stuffing**: leaked email and password pairs from other breaches, each tried once on your site. It relies on password reuse. Signs: a burst of logins across many accounts, a high share of emails that do not exist on your site, unusual user agents or data-centre IPs, and a success rate of around 0.1 to 2%.
- **Password spraying**: a few very common passwords (`Password1`, `Spring2025!`) tried against many accounts, slowly, to stay below per-account limits. Signs: the same password failing on many accounts, one failure per account, often against corporate logins (VPN, email, SSO).

Detection is about **counting across accounts**, not within one: failures per IP, per subnet, per ASN, per password hash, site-wide failure ratios. Prevention: breached-password screening, banning common passwords, MFA, and bot detection.

### What is a DDoS attack, and how do you protect a web application against one? *
level: medium
A **DoS** makes a service unavailable; a **DDoS** does it from many sources (botnets, hijacked IoT devices, reflectors), so blocking single IPs does not work.

Kinds:

- **Volumetric** (layer 3 and 4): UDP floods, SYN floods, amplification through DNS, NTP or memcached. Measured in bits or packets a second.
- **Application** (layer 7): valid-looking HTTP requests, often to expensive endpoints, or protocol abuse such as HTTP/2 Rapid Reset. Measured in requests a second.
- **Resource exhaustion**: slowloris, huge bodies, ReDoS.

Protection in layers:

1. A **DDoS protection or CDN provider** with more capacity than any attacker (Cloudflare, AWS Shield, Akamai), anycast spreading the load, and caching.
2. A **WAF** with rate limits, bot management and the ability to challenge or block by pattern, country or reputation during an attack.
3. **Hardening** at the server: timeouts, body and header size limits, connection limits, keep origin IPs private so attackers cannot go around the CDN.
4. **Application** limits per user and key, caching, queues for heavy work, graceful degradation (switch off search before checkout fails).
5. **Autoscaling** for headroom, with cost alerts.
6. A **runbook**: monitoring that spots it, and people who know what to switch on.

### What is slowloris, and why are some servers immune?
level: medium
**Slowloris** opens many connections and keeps each alive by sending a partial request very slowly (one header line every few seconds), never completing it. A server that dedicates a thread or process to each connection (classic Apache with the prefork or worker model) runs out of them, and real users are refused, all for very little attacker bandwidth.

Servers built on an **event loop** (nginx, HAProxy, Node, cloud load balancers) handle each idle connection with a few kilobytes of memory instead of a thread, so they can hold tens of thousands. Putting one in front as a reverse proxy, which buffers the whole request before passing it on, protects the app servers behind it.

Defences in any case: header and body **timeouts** (`client_header_timeout`, Node's `headersTimeout` and `requestTimeout`), a minimum data rate, a cap on connections per IP, and short keep-alive timeouts. Variants like R.U.D.Y. send the **body** slowly instead, so body timeouts matter too.

### What is ReDoS, and how do you prevent it?
level: hard
**Regular expression denial of service**: backtracking regex engines (JavaScript, Python, Java, .NET, PCRE) can take exponential time on some patterns when the input almost matches. Classic shapes are nested quantifiers and overlapping alternatives: `(a+)+`, `(\w+\s?)*`, `(a|aa)*`, `(.*,)*`. An attacker sends an input of a few kilobytes and one CPU core is busy for minutes; in Node, whose JavaScript runs on one thread, the whole process stops answering.

Prevention:

- **Limit input length** before running any regex on user data.
- **Rewrite** patterns so each character can match in only one way; avoid nesting quantifiers.
- Use a **linear-time engine** such as RE2 (bindings exist for Node, Python and others) for user-supplied input or user-supplied patterns.
- Run **linters** that flag unsafe patterns (eslint-plugin-regexp, safe-regex), and fuzz validators.
- Keep **timeouts** where the platform supports them (.NET's `Regex` timeout) and, for heavy work, run it off the main thread.

Real cases: Stack Overflow's outage in 2016 (a whitespace-trimming regex) and Cloudflare's global outage in July 2019 (a WAF rule).

### How do you choose what to rate limit by: IP, user or API key?
level: medium
It depends on who the caller is and what you are protecting:

- **Anonymous endpoints** (login, sign-up, password reset, search): by **IP**, generously, since offices, schools and mobile networks put many users behind one address; for IPv6 by /64 prefix. Add per-target limits too: per **account** for login, per **phone number** for SMS codes, per **email** for resets.
- **Authenticated calls**: by **user** or **session**, so one heavy user cannot hurt others.
- **Public APIs**: by **API key**, matching the customer's plan, and return headers like `RateLimit-Remaining` so clients can slow down.
- **Expensive routes** get their own tighter limits.

Implementation notes: keep counters in a shared store (Redis) so all servers agree; behind a proxy, take the IP from the `X-Forwarded-For` entry your own proxy added; return `429` with `Retry-After`; and put the cheapest, broadest limits at the edge (CDN or nginx) so floods never reach the app. The algorithms (fixed and sliding windows, token bucket) are a separate question, covered in [Rate limiting](#a11).

### Do CAPTCHAs stop bots? What would you use instead or as well?
level: medium
Partly. A CAPTCHA raises the cost of each automated attempt, but:

- machine learning solves most image and text puzzles;
- CAPTCHA-solving services use real people and charge very little per solve;
- they hurt real users' conversion and accessibility.

So use them as a **step-up**, not a gate: only when risk is high (failed logins, new device, suspicious network), preferably invisible ones (Cloudflare Turnstile, reCAPTCHA v3, hCaptcha) that score behaviour and the browser environment.

Alongside: rate limits, IP and ASN reputation, device and TLS fingerprinting, checking that headers match the claimed browser, **proof of work** for anonymous endpoints, and the controls that make bots pointless: MFA, breached-password checks, and limits on what one account can do (sending messages, creating listings). Commercial bot management products combine all of these.
