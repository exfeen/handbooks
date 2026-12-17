title: Security Basics and the Same-Origin Policy

Before any particular attack, you need the way of thinking: what you are protecting, from whom, and where trust ends. Then the one rule the whole browser security model is built on: the same-origin policy, which decides what a page from one site may do with another.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Confidentiality | Only the right people can read the data |
| Integrity | Data and actions cannot be changed by the wrong people, or the change is detected |
| Availability | The system works when its users need it |
| Threat model | A written answer to: what are we protecting, from whom, how could they get in, what do we do about it |
| Attack surface | Every place an attacker can send input: URLs, forms, headers, files, APIs, dependencies |
| Trust boundary | A line where data passes from something you do not control to something you do |
| Never trust the client | Anything from the browser or app can be changed by the user; check it all on the server |
| Defence in depth | Several independent layers, so one failure is not a breach |
| Least privilege | Every user, service and key gets only the access it needs, and no more |
| Fail closed | When a check breaks, deny, do not allow |
| Origin | Scheme + host + port: `https://shop.example.com:443` |
| Site | Scheme + registrable domain: `https://example.com` covers `shop.example.com` and `api.example.com` |
| Registrable domain | One label plus a public suffix: `example.com`, `example.co.uk`, `alice.github.io` |
| Public suffix list | The list of endings under which anyone can register a name: `com`, `co.uk`, `github.io` |
| Same-origin policy | A page may send requests to and embed other origins, but may not read their responses, DOM or storage |
| CORS | The way a server lets other origins read its responses ([next chapter](#s02)) |
| `postMessage` | The safe way for windows and frames from different origins to talk |

> remember Words first: an **attacker** is anyone trying to make the system do what its owner did not intend. A **vulnerability** is a weakness they can use; an **exploit** is the way they use it. The **client** is the code running on the user's side (a browser page, a mobile app), which the user fully controls. A **scheme** is the part before `://` (`https`), a **host** is the name (`shop.example.com`), and a **port** is the number after it (443 by default for https, 80 for http).

## What security means

Security is not "no bugs" or "has a login". It is keeping three promises about your system and its data, usually called the **CIA triad**:

| Promise | Broken when | Web example |
| --- | --- | --- |
| **Confidentiality** | Someone reads what they should not | Another user's orders leak through an API that forgets to check ownership |
| **Integrity** | Someone changes what they should not | A user edits the price in a request and pays 1 cent |
| **Availability** | The system stops working for its users | A flood of requests, or one slow query an attacker can trigger, takes the site down |

Two more promises sit on top. **Authenticity**: you know who you are dealing with (logins, signatures). **Accountability**: you can tell afterwards who did what (audit logs).

> tip Name the broken promise: when you describe any security bug, say which of these it breaks and for whom. "An attacker can read any user's invoices" (confidentiality, all users) is clearer, and more convincing to fix, than "the API has an issue".

### An attacker finds they can change the `amount` field in a transfer request after the bank's page approved it, and the server accepts it. Which promise is broken?
level: easy
options: Integrity | Confidentiality | Availability | None: the user approved a transfer
answer: a
1. Nobody read anything they should not have, so it is not confidentiality.
2. The site kept working, so it is not availability.
3. The data, the transfer amount, was changed by someone who should not control it after approval. That is integrity.

## Threat models and attackers

A **threat model** is a short, honest answer to four questions, asked for a whole system or one new feature:

1. **What are we building, and what is valuable in it?** User data, money, accounts, the service itself.
2. **What can go wrong?** Who might attack, and through which entry points.
3. **What are we going to do about it?** A control for each serious threat, or a decision to accept it.
4. **Did we do a good job?** Review, test, and revisit when the system changes.

You cannot defend against everyone equally, so you think about **who** realistically attacks:

| Attacker | What they can do | Typical goal |
| --- | --- | --- |
| Automated bots and scanners | Try known bugs, leaked passwords and default settings on every site, all day | Any easy way in |
| A curious or malicious user | Use your app normally, then edit requests, IDs and hidden fields | Other users' data, free things |
| A malicious website | Get your user to visit a page that runs its own script in their browser | Act as the user on your site, read their data |
| A network attacker | Sit on the same Wi-Fi or router and see or change unencrypted traffic | Steal sessions and passwords |
| An insider | Already has some access: staff, a contractor, a leaked key | Data theft, fraud |
| A supply chain attacker | Poison a library, build tool or service you depend on | Run their code inside your system |
| An organised group | Time, money and patience to chain several small bugs | Large data theft, ransom |

A simple checklist for finding threats is **STRIDE**: Spoofing (pretending to be someone), Tampering (changing data), Repudiation (denying an action with no logs to prove it), Information disclosure (leaks), Denial of service (making it unavailable), Elevation of privilege (gaining more rights).

### A team says "our internal admin panel is only reachable on the office network, so it does not need logins." Which attacker in the table defeats that assumption most directly?
level: medium
options: Automated scanners on the internet | A network attacker on public Wi-Fi | An insider, or anyone who gets a foothold on one office machine | A malicious website the admin never visits
answer: c
1. The panel is not on the internet, so scanners and public Wi-Fi attackers cannot reach it directly.
2. But everyone on the office network can, including staff who should not have admin rights, and any attacker who has taken over one office laptop through phishing or malware.
3. Network location is not identity. Admin tools need real authentication and per-user permissions, wherever they live.
why: "Inside the network" is a weak trust boundary; modern practice (often called zero trust) checks every request.

## Principles that apply everywhere

**Never trust the client.** Everything that comes from the browser can be changed: form fields, hidden inputs, prices, user IDs, cookies, headers, the JavaScript itself. Users can edit requests in the developer tools or skip your page entirely and use `curl`. Checks in the browser are for convenience; checks on the server are for security.

```bash anyone can send any request; your page is optional
curl https://shop.example.com/api/orders \
  -H "Cookie: session=7f2c..." -H "Content-Type: application/json" \
  -d '{"itemId": 7, "price": 0.01}'
```

```js server.js: decide on the server what the client cannot be trusted with
// wrong: the price comes from the request
// await db.orders.insert({ itemId: req.body.itemId, price: req.body.price, userId: req.user.id });

app.post("/api/orders", requireLogin, async (req, res) => {
  const item = await db.items.findById(req.body.itemId);
  if (!item || !item.onSale) return res.status(404).json({ error: "no such item" });
  const order = await db.orders.insert({ itemId: item.id, price: item.price, userId: req.user.id });
  res.status(201).json(order);
});
```

**Know your trust boundaries.** A trust boundary is where data crosses from something you do not control into something you do: the internet into your API, a user's upload into your file storage, a partner's webhook into your queue, a library into your build. Validate, authenticate and authorise at every boundary, not only the outer one.

**Defence in depth.** Assume each control will fail one day and put another behind it. A login form might have: rate limiting, breached-password checks, strong password hashing, multi-factor authentication, alerts on unusual logins, and short sessions. Any one can fail without the account being taken.

**Least privilege.** Give every user, service, API key and database account only the rights it needs. The reporting service gets a read-only database user; a deploy key can push to one repository; staff see only the customers they support. When something is compromised, the damage stops at what it was allowed to do.

**Fail closed and default deny.** If the permission check throws, the answer is "no". New endpoints start private and are opened on purpose.

**Keep the attack surface small.** Every endpoint, port, dependency and debug page is something to defend. Remove what you do not use.

### A shop's checkout page disables the "Buy" button until the quantity is between 1 and 10. A user buys 5,000 units, more than the stock. What went wrong?
level: easy
options: The browser has a bug | The user found an exploit in JavaScript itself | The database was full | The check only existed in the browser; the server accepted whatever quantity it was sent
answer: d
1. A disabled button only affects people using the page as designed. Anyone can send the request with `curl` or edit it in developer tools.
2. The server is the only place a check is guaranteed to run, and here it did not check the quantity or the stock.
3. Keep the browser check for a friendly experience, and repeat every rule on the server.
trap: Client-side validation is a convenience, never a security control.

### Your reporting job only reads from the database, but it uses the same database account as the main app, which can drop tables. An attacker gets into the reporting job. Which principle would have limited the damage?
level: easy
options: Defence in depth | Fail closed | Least privilege | Never trust the client
answer: c
1. The job needed only read access, but it was given full rights.
2. With its own read-only account, a compromise could leak data at worst, not delete or change it.
3. That is least privilege: each component gets the smallest set of rights that lets it work.

### Which is the best example of defence in depth for stopping account takeover?
level: medium
options: Rate limiting logins, checking passwords against known breaches, offering MFA, and alerting on logins from new devices | One very strong password rule | Hiding the login page at a secret URL | Encrypting the password field in JavaScript before sending it
answer: a
1. Defence in depth means several independent layers, each able to stop the attack when another fails.
2. Rate limits stop guessing, breach checks stop reused passwords, MFA stops a stolen password from being enough, and alerts catch what gets through.
3. A secret URL is obscurity, not a layer, and encrypting in JavaScript adds nothing over HTTPS, since whatever is sent becomes the thing to steal.

## Origins

Browsers isolate content by **origin**. An origin is three things taken together from a URL:

```text
https://shop.example.com:443/cart?id=7#top
\___/   \______________/ \_/
scheme        host       port      (the path, query and fragment are not part of it)
```

Two URLs have the **same origin** only if all three match exactly. When the port is left out, the default is used: 443 for `https`, 80 for `http`.

| Compared with `https://shop.example.com/cart` | Same origin? | Why |
| --- | --- | --- |
| `https://shop.example.com/orders?page=2` | Yes | Only the path and query differ |
| `https://shop.example.com:443/` | Yes | 443 is the default port for https |
| `http://shop.example.com/cart` | No | Different scheme |
| `https://shop.example.com:8443/cart` | No | Different port |
| `https://api.example.com/cart` | No | Different host, even though it is a subdomain of the same domain |
| `https://example.com/cart` | No | Different host |

Compare two URLs part by part:

```sim s01-origin
ha=app.example.com
hb=api.example.com
```

### Which of these is the same origin as `https://app.example.com`?
level: easy
options: `http://app.example.com` | `https://app.example.com:8080` | `https://www.app.example.com` | `https://app.example.com:443/settings?tab=2`
answer: d
sim: s01-origin hb=app.example.com
1. Origins compare scheme, host and port, and nothing else.
2. `http` changes the scheme, `:8080` changes the port, and `www.app.example.com` is a different host.
3. `:443` is just the default https port written out, and the path and query are not part of the origin, so the last one matches.

## Sites, and why they are not origins

A **site** is wider than an origin. It is the scheme plus the **registrable domain**: the public suffix (the part anyone can register under) plus one more label.

- `shop.example.com` and `api.example.com` are different origins but the **same site**: both are `https://example.com`.
- The suffix comes from the **public suffix list**, which includes not only `com` and `co.uk` but also hosting domains like `github.io` and `vercel.app`. So `alice.github.io` and `bob.github.io` are **different sites**: otherwise any GitHub user could set cookies for every other.
- Browsers now also compare the scheme: `http://example.com` and `https://example.com` are different sites (**schemeful same-site**).

Why both ideas exist: origins guard **scripts and data** (what JavaScript may read), while sites guard **cookies**. The `SameSite` cookie attribute is about sites: a request from `shop.example.com` to `api.example.com` is **same-site**, so `SameSite=Lax` and `Strict` cookies go with it, even though it is **cross-origin** for the same-origin policy. See [cookies](#f08) for the attribute itself.

> trap Same site is not same origin: subdomains of one domain are the same site, so they share `SameSite` cookies, and a cookie set with `Domain=example.com` reaches all of them. A weak or hijacked subdomain (an old marketing page, a forgotten DNS record pointing at a deleted cloud bucket) is therefore a danger to the main app.

### Is a request from `https://alice.github.io` to `https://bob.github.io` same-site?
level: medium
options: Yes: both end in github.io | No: github.io is a public suffix, so each user's subdomain is its own site | Yes, but only for GET requests | It depends on the port
answer: b
sim: s01-origin ha=alice.github.io hb=bob.github.io
1. A site is the scheme plus the registrable domain: the public suffix plus one label.
2. `github.io` is on the public suffix list, because anyone can get a name under it. So the registrable domains are `alice.github.io` and `bob.github.io`.
3. They differ, so the request is cross-site, and the two users cannot share or set each other's cookies.

### A request goes from `https://app.example.com` to `https://api.example.com`. Which is true?
level: medium
options: Same origin and same site | Cross-origin and cross-site | Same origin but cross-site | Cross-origin but same-site
answer: d
sim: s01-origin hb=api.example.com
1. The hosts differ (`app` and `api`), so they are different origins: the same-origin policy applies, and the API needs CORS for the page to read responses.
2. Both have the registrable domain `example.com` and the same scheme, so they are the same site: `SameSite=Lax` cookies for the API go with the request.
3. This combination is very common: a front end and an API on sibling subdomains.

## The same-origin policy

The **same-origin policy** (SOP) is the browser's oldest and most important security rule. Your browser holds secrets for many sites at once: cookies for your bank, your email and your work tools. Any page you open runs someone else's JavaScript. Without SOP, a script on a page you happened to visit could fetch your inbox and send it home.

The rule, in one line: **a page may send requests to other origins and embed their content, but may not read what comes back.**

| Allowed across origins | Blocked across origins |
| --- | --- |
| Links and navigation to any URL | Reading a `fetch` or XHR response (unless CORS allows it) |
| Submitting a `<form>` to any URL | Reading another origin's DOM inside an `<iframe>` or window |
| Embedding `<img>`, `<script>`, `<link rel=stylesheet>`, `<video>`, `<iframe>` | Reading pixels of a cross-origin image from a `<canvas>` |
| Sending simple `fetch` requests (the response is hidden) | Reading another origin's `localStorage`, IndexedDB or cookies via `document.cookie` |

Tap through what a page on origin A may do with origin B, and change what B is:

```sim s01-reach
rel=cross-origin
```

The most surprising part is that the **request still goes out**. Here is what happens when a script on an attacker's page tries to read your bank balance:

```sim flow
title=a script on evil.example tries to read bank.example
parties=Evil page|Browser|Bank
steps=Evil page>Browser: fetch bank.example/balance :: A script on the attacker's page asks the browser to fetch the user's balance.|Browser>Bank: GET /balance :: The browser sends it. Whether the bank cookies go too depends on SameSite: the default, Lax, keeps them back on cross-site fetches.|Bank>>Browser: 200 + balance JSON :: The bank answers. The data has reached the user's own machine.|Browser: no CORS permission :: The response has no Access-Control-Allow-Origin naming evil.example.|Browser>>Evil page: TypeError, no data :: The script gets an error. The bank's answer never reaches the attacker's code.
```

So the same-origin policy protects **confidentiality of responses**. It does not stop requests from being sent, which is exactly why some attacks still work across sites, and why servers need their own defences.

### A script on `https://evil.example` calls `fetch("https://bank.example/api/balance")` with no CORS configured at the bank. What happens?
level: medium
options: The browser refuses to send the request | The request is sent and answered, but the browser does not let the script read the response | The bank's server blocks it because of the same-origin policy | The script reads the balance
answer: b
sim: s01-reach rel=cross-origin
1. The same-origin policy is enforced by the **browser**, not by the server, and it does not stop a simple GET from being sent.
2. The bank receives the request and answers; it has no idea the policy exists.
3. The browser then sees no `Access-Control-Allow-Origin` header allowing `evil.example`, so it gives the script an error instead of the body.
trap: "SOP blocks cross-origin requests" is wrong. It blocks cross-origin reads. Sending is allowed, which is why servers must still defend against forged requests.

### Page A embeds page B (another origin) in an iframe. B's server adds `Access-Control-Allow-Origin` for A. Can A's script now read B's DOM?
level: hard
options: Yes, CORS opens the DOM too | Only if A also sets `crossorigin` on the iframe | No: CORS only governs fetch and XHR responses; frames talk with postMessage | Only for GET requests
answer: c
sim: s01-reach rel=cross-origin+CORS
1. CORS headers tell the browser that a script may read a **response** it fetched.
2. A frame's live document is a different thing: access to it follows the same-origin policy, with no header that relaxes it.
3. The two pages can still cooperate by sending messages with `postMessage`, each checking who the other is.

## Talking across origins safely

When two origins really must work together, there are approved ways through the wall:

- **CORS**: the server tells the browser which other origins may read its responses. It is the standard way for a front end to call an API on another origin. See [CORS](#s02).
- **`postMessage`**: windows and frames from different origins send each other messages. The sender names the origin it expects, and the receiver must check where a message came from:

```js parent page on https://app.example.com
const frame = document.querySelector("#payments");
frame.contentWindow.postMessage({ type: "theme", value: "dark" }, "https://pay.example.net");   // only that origin may receive it
```

```js inside the frame, on https://pay.example.net
window.addEventListener("message", (event) => {
  if (event.origin !== "https://app.example.com") return;   // ignore every other sender
  if (event.data?.type === "theme") setTheme(event.data.value);
});
```

- **A reverse proxy**: serve the API under the same origin (`app.example.com/api`), so there is nothing to relax at all.

Older tricks you will still hear about, and should not use: **JSONP** loaded data as a `<script>`, which runs whatever the other server sends with your page's full power; setting **`document.domain`** to join subdomains is deprecated and ignored by default in current Chrome.

> trap Always check event.origin: a `message` handler without an origin check accepts messages from any window that can get a reference to yours, including a page that opened yours in a popup. And sending with target `"*"` lets whatever page is now in the frame read the message.

### A payment iframe listens for `message` events and, when it receives `{type: "pay", amount}`, charges the card. It does not check `event.origin`. What is the risk?
level: medium
options: None: postMessage only works between same-origin pages | The browser will block the message | Any page that frames or opens the payment page can send it a "pay" message | The payment provider cannot receive messages
answer: c
1. `postMessage` exists precisely to cross origins, so messages can come from any page holding a reference to the window.
2. An attacker's page can embed or open the payment page and send `{type: "pay", amount: 500}`.
3. The handler must accept messages only when `event.origin` is the expected parent's origin, and should treat the data as untrusted input anyway.

## What the same-origin policy does not stop

The policy is essential but narrow. Knowing its gaps explains most of the rest of web security:

- **Forged requests ([CSRF](#s04))**: sending is allowed, so a malicious page can make the user's browser submit a form to your site. Whether the user's cookies go along is decided by their `SameSite` attribute, not by SOP.
- **Injected scripts ([XSS](#s03))**: if an attacker gets their script to run **on your origin**, SOP no longer separates them from your data. It sees what your own code sees.
- **Clickjacking**: embedding is allowed, so an attacker can frame your page invisibly and trick the user into clicking. Pages forbid being framed with `Content-Security-Policy: frame-ancestors` or `X-Frame-Options`.
- **Side channels**: attacks like Spectre read memory in the same process, so sensitive sites can ask for stronger isolation with `Cross-Origin-Opener-Policy`, `Cross-Origin-Embedder-Policy` and `Cross-Origin-Resource-Policy`.
- **Anything outside a browser**: `curl`, scripts and mobile apps do not implement SOP at all. It protects users' browsers, not your server.

### Your API trusts every request that carries the user's session cookie, because "the same-origin policy stops other sites from calling it". Why is that reasoning wrong?
level: hard
options: The same-origin policy only applies to images | The policy only works over HTTP, not HTTPS | It is right: other sites cannot call your API | The policy stops other sites from reading responses, not from sending requests; a form on another site can still make the browser send a request to your API
answer: d
1. A page on another site can submit a form or send a simple `fetch` to your API; the same-origin policy only hides the reply.
2. If the session cookie goes with that request (it may, depending on `SameSite`), your server sees a valid, logged-in request and acts on it.
3. State-changing endpoints need their own defence: `SameSite` cookies, CSRF tokens, checking `Origin`, or requiring a header or content type that only your own pages send.

## Interview questions

### What is the same-origin policy, and why does it exist? *
level: easy
The **same-origin policy** is a browser rule: a script running on one origin (scheme, host and port) may not read data belonging to another origin.

Why: the browser holds many sites' credentials at once (cookies, sessions), and every page runs someone's JavaScript. Without SOP, any page you visit could fetch your email or bank data with your cookies and read the answer.

What it blocks and what it allows:

- **Blocks reads**: the body of cross-origin `fetch`/XHR responses, the DOM of cross-origin frames and windows, cross-origin `localStorage` and IndexedDB, pixels of cross-origin images on a canvas.
- **Allows writes and embeds**: links, navigation, form submissions, simple requests, and embedding images, scripts, stylesheets, media and frames.

How to relax it safely: **CORS** for HTTP responses, **`postMessage`** for frames and windows. And its limits: it does not stop requests from being sent (CSRF), does nothing once an attacker's script runs on your origin (XSS), and is not enforced at all outside browsers.

### What is the difference between same-origin and same-site? *
level: medium
- **Origin** = scheme + host + port. `https://app.example.com` and `https://api.example.com` are **different origins**.
- **Site** = scheme + registrable domain (one label plus a public suffix). Both of those are the **same site**, `https://example.com`.

| From `https://app.example.com` to | Same origin | Same site |
| --- | --- | --- |
| `https://app.example.com/x` | Yes | Yes |
| `https://api.example.com` | No | Yes |
| `http://app.example.com` | No | No (schemes differ) |
| `https://example.org` | No | No |
| `https://alice.github.io` to `https://bob.github.io` | No | No (`github.io` is a public suffix) |

Where each matters:

- The **same-origin policy** and **CORS** use origins: what scripts may read.
- **SameSite cookies** use sites: whether cookies go with a request. So a call from your front end to your API on a sibling subdomain needs CORS, but `SameSite=Lax` cookies still go along.

A good follow-up point: because subdomains are same-site, a compromised subdomain can be used against the main app, so keep forgotten subdomains and dangling DNS records cleaned up.

### What does "never trust the client" mean in practice? *
level: easy
Everything the server receives from a browser or app is controlled by the user, and so possibly by an attacker. They can edit any field in developer tools, replay requests with `curl`, or write their own client. In practice:

- **Validate all input on the server**: types, lengths, ranges, formats. Browser validation is for user experience only.
- **Derive values on the server** instead of accepting them: prices, totals, discounts, the user's id (from the session, never from the body), their role.
- **Authorise every request**: check that this user may do this action on this object (`order.userId === req.user.id`), even if the UI never shows the button.
- **Treat hidden fields, cookies and headers as input**: they are as editable as text boxes. Anything you must trust from the client (like a session) must be signed or looked up on the server.
- **Keep secrets off the client**: API keys, business rules that must not be bypassed, and other users' data do not belong in front-end code.

Example: a checkout that sends `price` in the request lets anyone pay 1 cent; the server should look up the price by item id.

### Explain defence in depth with a concrete example. *
level: medium
**Defence in depth** means layering independent controls so that when one fails (and one eventually will), another still stops or limits the attack.

Example: protecting customer data in a web app.

1. **Edge**: a WAF and rate limits block scanners and floods.
2. **Transport**: HTTPS everywhere with HSTS, so traffic cannot be read or changed.
3. **Authentication**: strong password hashing, MFA, short sessions with `HttpOnly`, `Secure`, `SameSite` cookies.
4. **Authorisation**: every query is scoped to the user, checked on the server.
5. **Input and output**: parameterised SQL, output encoding, and a Content Security Policy, so one missed escape is not a full XSS.
6. **Data**: least-privilege database accounts, encryption at rest, secrets in a vault.
7. **Detection and recovery**: audit logs, alerts on unusual access, tested backups.

The point is independence: an XSS bug is contained by CSP; a stolen password is stopped by MFA; a SQL injection in the reporting service can only read, because its account is read-only. The trade-off is cost and complexity, so you put the most layers in front of what is most valuable.

### What is least privilege, and how do you apply it in a web system?
level: easy
**Least privilege**: every person, service and credential gets only the access it needs for its job, for only as long as it needs it.

Applied:

- **Database accounts** per service: the reporting job is read-only; the app cannot drop tables; migrations use a separate account.
- **Cloud roles** scoped to specific resources and actions, not `*`.
- **API keys and tokens** with narrow scopes (`orders:read`) and short lifetimes.
- **Users and staff** get roles; admin rights are separate, need MFA, and are logged.
- **Processes**: containers run as non-root, with read-only file systems where possible.
- **Time**: grant elevated access just in time and remove it automatically.

Why it matters: it does not prevent the first breach, it limits the **blast radius**. A stolen read-only key cannot delete anything.

### How would you threat model a new feature?
level: medium
Use the four questions, kept short and practical:

1. **What are we building?** Draw the data flow: users, browser, API, services, databases, third parties. Mark the **trust boundaries** where data enters from something you do not control.
2. **What can go wrong?** At each boundary, walk through **STRIDE**: spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege. Consider realistic attackers: bots, a curious user editing requests, a malicious site, an insider.
3. **What will we do about it?** For each serious threat, pick a control (authentication, an ownership check, rate limiting, input validation, encryption, logging), or record a decision to accept it, with a reason.
4. **Did we do a good job?** Turn threats into tests and review items; revisit when the design changes.

Example, "users can share a document by link": threats include guessable links (use long random ids), links that never expire (add expiry and revocation), enumeration (rate limit, no sequential ids), and leaking through `Referer` headers (set a `Referrer-Policy`).

### Does the same-origin policy protect against CSRF and XSS?
level: medium
No to both, which is why they are separate topics.

- **CSRF** (cross-site request forgery): SOP blocks **reading** responses, not **sending** requests. A page on another site can submit a form to your app, and the browser may attach the user's cookies. The attacker never sees the reply, but the action (a transfer, a password change) already happened. Defences: `SameSite` cookies, CSRF tokens, checking the `Origin` header, and not changing state on GET.
- **XSS** (cross-site scripting): the attacker's script runs **on your origin**, so SOP considers it your own code. It can read the page, call your API with the user's cookies, and send data away. Defences: output encoding, safe templating, sanitising HTML, and a Content Security Policy.

What SOP does stop: another site's script from **reading** your users' data through their browser. That is a lot, but it is one promise (confidentiality of responses), not all of web security.

### Name the three parts of the CIA triad and give a web example of each being broken.
level: easy
- **Confidentiality**: only authorised people can read data. Broken by an API that returns any invoice by id without checking ownership (an IDOR), or by logging passwords in plain text.
- **Integrity**: data and actions cannot be changed by the wrong people. Broken when a user changes the price or another user's id in a request and the server accepts it, or when traffic over plain HTTP is altered on public Wi-Fi.
- **Availability**: the service works when needed. Broken by a flood of requests, an expensive search an attacker can trigger repeatedly, or ransomware encrypting the database.

A strong answer adds that controls map to them: encryption and access checks for confidentiality; signatures, validation and server-side authority for integrity; rate limits, redundancy and backups for availability. And that real systems trade them off: locking accounts after failed logins protects confidentiality but lets an attacker lock out real users (availability).
