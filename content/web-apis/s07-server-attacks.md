title: SSRF, Path Traversal, File Uploads and Open Redirects

Some attacks do not target the browser at all. They trick your server into fetching a URL, reading a file or storing a file it should not, using the server's own access against it. This chapter covers the main ones and the fixes that actually hold.

## Cheat sheet

| Term | What it means |
| --- | --- |
| SSRF | Server-side request forgery: the attacker makes your server send a request to a place of their choosing |
| Metadata service | A URL inside a cloud machine, `169.254.169.254`, that hands out the machine's details and cloud keys |
| IMDSv2 | AWS's newer metadata service: needs a token from a `PUT` request first, which blocks most SSRF |
| Allow list | A list of what is permitted; everything else is refused. Safer than a block list |
| DNS rebinding | A name that resolves to a safe address when checked and an internal one when used |
| Path traversal | Using `../` in a file name to climb out of the folder the server meant to serve |
| Canonical path | The one full, absolute path a file name really points to, after `..`, `.` and decoding |
| Magic bytes | The first bytes of a file that say what it really is (`%PDF`, `\x89PNG`) |
| Web root | The folder a web server serves files from directly |
| Open redirect | A URL on your site that sends the user to any address given in a parameter |
| XXE | XML external entities: an XML file that makes the parser read a local file or a URL |
| Insecure deserialisation | Turning untrusted bytes back into objects in a format that can run code |

> remember Words first: **server-side** means the code runs on your machine, not in the user's browser. A **parameter** is a value in the URL or body, like `?url=` or `?name=`. To **resolve** a name or a path is to work out what it finally points to. **Internal** services are the ones only reachable from inside your own network, such as a database, a cache like Redis, or an admin page.

## SSRF: making your server fetch for the attacker

Plenty of features fetch a URL the user gives: "import a profile picture from a link", "preview this webpage", "send a webhook to this address", "convert this page to PDF". The server makes the request, from inside your network, with your network's access.

**Server-side request forgery** (SSRF) is when the attacker gives a URL that points somewhere only your server can reach:

- `http://169.254.169.254/latest/meta-data/`: the **cloud metadata service**. On AWS, GCP and Azure every machine can ask this address for its own details, and on AWS the older version hands out the **temporary cloud keys** of the machine's role.
- `http://localhost:6379/` or `http://10.0.0.5/admin`: internal services that trust anything on the inside and often have no password.
- `file:///etc/passwd`: if the fetching library supports other schemes, a local file.

The attacker never touches these addresses. Your server does, and sends the answer back to them (or the attacker learns things from timing and errors even when the answer is not shown, which is called **blind SSRF**).

> trap The firewall does not help: SSRF works because the request comes from **inside** the firewall. A firewall that keeps the internet away from your database does nothing when your own web server is the one asking.

The best-known case: in 2019 an attacker used SSRF through a misconfigured web application firewall at Capital One to read the metadata service, took the role's cloud keys and downloaded data on over 100 million people from storage buckets.

### A "preview this link" feature fetches `http://169.254.169.254/latest/meta-data/iam/security-credentials/` for a user. Why is that dangerous?
level: easy
options: It slows the preview down | It leaks the user's IP address | It is not dangerous, since 169.254.169.254 is not on the internet | The server fetches the cloud's metadata service, which can return the machine's cloud keys to the attacker
answer: d
1. `169.254.169.254` is the metadata service, reachable from inside every cloud machine but not from the internet.
2. The preview feature makes the request from the server, so it can reach it, and shows the reply to the user.
3. On AWS with the old metadata service, that path returns temporary access keys for the machine's role: the attacker can now call the cloud's API as your server.
trap: "Not on the internet" is exactly the point: the attacker cannot reach it, but your server can.

## Defending against SSRF

Play with the checker below. Each URL tries a different trick; each defence catches some of them:

```sim s07-ssrf
url=metadata
defence=none
```

What the attempts teach:

- A **block list** of bad names (`localhost`, `169.254.169.254`) fails, because the same address has many spellings: `2852039166`, `0xA9FEA9FE`, `[::ffff:a9fe:a9fe]`, or an attacker's own domain whose DNS points at it.
- So **check the IP address**, not the name: resolve the name, then refuse private, loopback and link-local ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `169.254.0.0/16`, and their IPv6 versions).
- **DNS rebinding** beats a check that resolves the name and then lets the HTTP library resolve it again: the attacker's DNS server answers with a public address the first time and `169.254.169.254` the second, using a TTL of zero. Fix it by connecting to the **exact IP you checked**.
- Redirects are a second chance for the attacker: a public URL can answer `302` to an internal one. Turn off automatic redirects, or check every hop.

The strongest defences, in order:

1. **An allow list** when you can: only fetch from the hosts the feature needs (your CDN, a partner's API).
2. **Network rules**: run the fetcher in its own subnet or service whose outbound traffic cannot reach internal ranges at all.
3. **IMDSv2** on AWS (and the matching settings elsewhere): the metadata service then needs a token from a `PUT` request with a special header first, which a typical SSRF (a plain `GET` whose headers the attacker cannot set) cannot do. Set its hop limit to 1 so containers cannot reach it either, unless they need it.
4. Allow only `http` and `https`, and give the request a short timeout and a size limit.

```js fetch-safely.js
import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED = new net.BlockList();
for (const [range, bits] of [["10.0.0.0", 8], ["172.16.0.0", 12], ["192.168.0.0", 16], ["127.0.0.0", 8], ["169.254.0.0", 16], ["0.0.0.0", 8]]) {
  BLOCKED.addSubnet(range, bits, "ipv4");
}

export async function checkUrl(raw) {
  const url = new URL(raw);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("only http and https");
  const { address, family } = await dns.lookup(url.hostname);       // resolve once
  if (family !== 4 || BLOCKED.check(address, "ipv4")) throw new Error("internal address");
  return { url, address };   // connect to this address (and send Host: url.hostname), with redirects off
}
```

```bash turning on IMDSv2 for an EC2 machine
aws ec2 modify-instance-metadata-options --instance-id i-0abc123 \
  --http-tokens required --http-put-response-hop-limit 1
```

### Your SSRF check refuses the hostnames `localhost` and `169.254.169.254`. An attacker sends `http://2852039166/`. What happens?
level: medium
options: It is refused, because it is not a valid URL | The check passes, and the request goes to 169.254.169.254, because 2852039166 is the same address written as one number | The check passes, but the request fails because the number is too big | It is refused by the cloud provider
answer: b
sim: s07-ssrf url=decimal defence=block-list
1. An IPv4 address is just a 32-bit number. `169.254.169.254` written as one decimal number is 169 × 2^24 + 254 × 2^16 + 169 × 2^8 + 254 = 2852039166.
2. Browsers and HTTP libraries accept that form, so it reaches the metadata service.
3. A list of names cannot hold every spelling of an address. Resolve first and check the resulting IP against the blocked ranges.

### Your fetcher resolves the hostname, checks the IP is public, then calls `fetch(url)`. How can an attacker still reach the metadata service?
level: hard
options: By using HTTPS instead of HTTP | By sending a very long URL | With DNS rebinding: the name resolves to a public IP for the check and to 169.254.169.254 when `fetch` looks it up again | By adding a port number
answer: c
sim: s07-ssrf url=rebind defence=check-IP
1. The check and the request each do their own DNS lookup.
2. The attacker runs the DNS server for their domain, with a TTL of 0 so nothing is cached, and gives a different answer each time.
3. The check sees a harmless public address; `fetch` then gets `169.254.169.254`.
4. The fix is to resolve once and connect to that exact IP (or put the fetcher on a network that cannot reach internal ranges at all).
why: A check and a use that look the same thing up separately leave a gap between them. The general name is time of check to time of use.

### Which change stops most SSRF attacks against the AWS metadata service, even if your code has an SSRF bug?
level: medium
options: Requiring IMDSv2 tokens, which need a PUT request with a special header first | Moving the server to a private subnet | Turning on HTTPS for the website | Adding a CAPTCHA to the form
answer: a
1. With IMDSv2, a caller must first send `PUT /latest/api/token` with a TTL header, then send the token in a header on every read.
2. A typical SSRF lets the attacker choose the URL of a `GET`, not its method or headers, so it cannot get a token.
3. A private subnet does not help: the server itself can still reach `169.254.169.254`. HTTPS and CAPTCHAs have nothing to do with it.

## Path traversal: climbing out of the folder

A download route often looks like this:

```js server.js, unsafe
app.get("/files", (req, res) => {
  res.sendFile(path.join(__dirname, "uploads", req.query.name));   // name comes from the user
});
```

The idea is to serve files from `uploads`. But `..` in a path means "the folder above", so `?name=../../../etc/passwd` walks up out of `uploads` and into the rest of the disk. That is **path traversal** (also called directory traversal). The usual targets: `/etc/passwd` to prove it works, then the app's `.env` file, source code, SSH keys or cloud credentials.

Pick a file name and a server, and watch where each one lands:

```sim s07-path
name=../x3
fix=no-check
```

The lessons from the simulation:

- **Do not filter the input.** Removing `../` once is undone by `....//`, which becomes `../` after the removal. Filtering before decoding is undone by `..%2f`. There are also `..\` on Windows, double encoding (`%252e`), and absolute paths.
- **An absolute name throws the folder away**: `path.resolve("/srv/uploads", "/etc/passwd")` and Python's `os.path.join("/srv/uploads", "/etc/passwd")` both give `/etc/passwd`.
- **The fix that holds**: decode, resolve to one canonical absolute path, then check that it is still inside the folder.

```js server.js, safe
const ROOT = path.resolve(__dirname, "uploads");

app.get("/files", async (req, res) => {
  const target = path.resolve(ROOT, String(req.query.name));      // the canonical path
  if (!target.startsWith(ROOT + path.sep)) return res.status(403).end();
  const real = await fs.promises.realpath(target).catch(() => null); // follow symlinks too
  if (!real || !real.startsWith(ROOT + path.sep)) return res.status(404).end();
  res.sendFile(real);
});
```

Even better is not to use the user's text as a path at all: store uploads under random ids (`/files/7f3a9c`) and look the real path up in your database. Express's own `res.sendFile(name, { root: ROOT })` also refuses names that climb out of `root`.

> trap Check the folder with its separator: `target.startsWith("/srv/uploads")` also accepts `/srv/uploads-old/secret.txt`. Compare against `ROOT + path.sep`.

> tip Defence in depth: run the app as a user that cannot read `/etc/shadow`, SSH keys or other apps' folders, or in a container that only holds what it needs. The OS then refuses what your code forgot to. Older systems used a `chroot` "jail" for the same reason.

### A server removes every `../` from the name once, then opens the file. Which name still reaches `/etc/passwd` from `/srv/app/uploads`?
level: medium
options: `../../../etc/passwd` | `etc/passwd` | `....//....//....//etc/passwd` | `uploads/etc/passwd`
answer: c
sim: s07-path name=....// fix=strip-../
1. Removing `../` from `../../../etc/passwd` leaves `etc/passwd`, which stays inside the folder.
2. In `....//`, the middle three characters are `../`. Removing them joins the `..` before and the `/` after into a new `../`.
3. So `....//....//....//etc/passwd` becomes `../../../etc/passwd` after the filter, and climbs out.
why: Never fix bad input by editing it. Resolve the path, then accept or refuse it.

### Which check is correct for keeping a file inside `ROOT`?
level: medium
options: Refuse names that contain `..` | Resolve the full path, then check it starts with `ROOT` plus a separator | Check that the name ends in an allowed extension | URL-encode the name before use
answer: b
1. Refusing `..` misses absolute paths, encoded forms and symlinks, and refuses honest names like `report..v2.pdf`.
2. An extension check says nothing about which folder the file is in: `../../secret.pdf` ends in `.pdf`.
3. Resolving to the canonical path and checking it is inside `ROOT + separator` judges where the file really is, whatever spelling got it there.

## Unsafe file uploads

Letting users upload files invites a different set of tricks:

| Attack | How it works |
| --- | --- |
| Upload a script | `shell.php` is saved in a folder the web server runs scripts from; the attacker then visits it and runs commands |
| Lie about the type | The browser sends `Content-Type: image/png` because the attacker says so; the file is really HTML or a script |
| Double extensions | `photo.php.jpg` or `photo.jpg.php` fools checks that only look at part of the name |
| HTML or SVG with script | Served from your domain, it runs JavaScript as your site: stored XSS |
| Path in the name | A file named `../../app/config.js` overwrites your own code |
| Huge or many files | Fills the disk or memory; a "zip bomb" is a tiny archive that unpacks to gigabytes |
| Malware | Other users download it from your trusted site |

The defences, layer by layer:

1. **Limit the size** before reading the whole body (`multer`'s `limits.fileSize`, nginx's `client_max_body_size`).
2. **Allow list the types** you need (say JPEG, PNG and PDF) and check the **magic bytes** of the content, not the name or the `Content-Type` header the client sent. For images, re-encoding them with an image library is stronger still: it also strips hidden data and metadata.
3. **Rename** every file to a random id that you choose, and keep the original name only as data in your database.
4. **Store outside the web root**, ideally in object storage like S3, so nothing uploaded can ever be run as code.
5. **Serve from a separate domain** (like `usercontent.example.net`), with `Content-Disposition: attachment` for anything that is not an image and `X-Content-Type-Options: nosniff`, so even a malicious HTML file cannot run as your site.
6. **Scan** for malware if other users will download the files.

| Format | Starts with (hex) | As text |
| --- | --- | --- |
| PNG | `89 50 4E 47 0D 0A 1A 0A` | `.PNG....` |
| JPEG | `FF D8 FF` | |
| PDF | `25 50 44 46 2D` | `%PDF-` |
| GIF | `47 49 46 38` | `GIF8` |
| ZIP (and DOCX, XLSX) | `50 4B 03 04` | `PK..` |

```js upload.js
import multer from "multer";
import crypto from "node:crypto";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const MAGIC = { png: [0x89, 0x50, 0x4e, 0x47], jpg: [0xff, 0xd8, 0xff], pdf: [0x25, 0x50, 0x44, 0x46] };

app.post("/avatar", upload.single("file"), async (req, res) => {
  const buf = req.file?.buffer;
  const type = buf && Object.keys(MAGIC).find((t) => MAGIC[t].every((b, i) => buf[i] === b));
  if (!type) return res.status(415).json({ error: "PNG, JPEG or PDF only" });
  const key = `${crypto.randomUUID()}.${type}`;       // our name, never theirs
  await bucket.put(key, buf);                         // object storage, not the web root
  res.status(201).json({ url: `https://usercontent.example.net/${key}` });
});
```

> trap The type is only a claim: the `Content-Type` of an uploaded file is just text the client chose. So is the file name. Neither tells you anything about what the bytes are.

### A site checks uploads by `Content-Type: image/jpeg` and saves them into `/var/www/html/uploads/` under the user's file name. What is the worst outcome?
level: medium
options: An attacker uploads `shell.php` with a faked `image/jpeg` type, then visits it and runs code on the server | The images are stored too large | Users see the wrong picture | Nothing, the type check stops it
answer: a
1. The `Content-Type` comes from the client, so the attacker sets it to `image/jpeg` for any file.
2. The file keeps its name, `shell.php`, and lands in a folder the web server serves, and if PHP is enabled there, runs.
3. Visiting `/uploads/shell.php` runs the attacker's code with the web server's rights: a full takeover.
4. Fixes: check magic bytes, rename to a random id, and store outside the web root.

### Why serve user uploads from a separate domain such as `usercontent.example.net`?
level: hard
options: It is faster because of caching | Search engines prefer it | An HTML or SVG file with a script then runs on a different origin, so it cannot read your site's cookies or call your API as the user | It stops files from being too large
answer: c
1. A browser gives a page the rights of the origin it was served from.
2. If an uploaded HTML or SVG file is served from `example.com`, its script runs as `example.com`: that is stored XSS.
3. From a separate registrable domain it is a different origin and a different site, so it cannot read your cookies or your pages.
why: This is why big sites use domains like googleusercontent.com for user files.

## Open redirects

Many sites send you back where you came from after logging in: `/login?next=/orders`. If `next` can be any URL, then `https://bank.example/login?next=https://evil.example` is a link that **starts on the real bank** and ends on the attacker's site. That is an **open redirect**.

On its own it leaks no data, but it makes phishing far more convincing, because the link the victim checks is genuine:

```sim flow
title=an open redirect used for phishing
parties=Attacker|Victim|Bank|Evil site
steps=Attacker>Victim: email with a bank.example link :: The link really starts with https://bank.example/login, so it passes the victim's check and many spam filters.|Victim>Bank: GET /login?next=evil.example :: The victim lands on the real bank's login page.|Victim>Bank: POST /login (real password) :: The real login works.|Bank>>Victim: 302 Location: evil.example :: The bank sends the victim wherever next said, without checking.|Victim>Evil site: GET /session-expired :: The victim is now on the attacker's copy of the bank.|Evil site>>Victim: "please log in again" :: Fresh from a real login, the victim types the password again, into the attacker's form.
```

It gets worse with **OAuth**: if a site's allowed `redirect_uri` contains an open redirect, an authorization code or token sent to that URL can bounce on to the attacker. That is one reason OAuth providers now require an **exact match** of the registered redirect URI, and why the implicit flow (tokens in the URL) is deprecated in favour of the authorization code flow with PKCE (see [OAuth 2.0](#u09)).

The fix: only redirect to **relative paths** on your own site, or to an allow list of full URLs.

```js safe redirect
function safeNext(next) {
  // a single leading slash, not "//" (which means another host) and not "/\"
  return typeof next === "string" && /^\/(?![\/\\])/.test(next) ? next : "/";
}
res.redirect(safeNext(req.query.next));
```

> trap `next.startsWith("/")` is not enough: `//evil.example` starts with a slash, and browsers read it as "same scheme, host evil.example". `/\evil.example` works in some browsers too.

### Which `next` value should a safe redirect check accept?
level: easy
options: `https://evil.example` | `//evil.example/login` | `/account/orders` | `/\evil.example`
answer: c
1. A full URL to another host is exactly what an open redirect sends people to.
2. `//evil.example` is a protocol-relative URL: the browser goes to evil.example.
3. `/\evil.example` is treated like `//` by some browsers.
4. `/account/orders` is a path on your own site, which is what `next` is for.

## XXE and insecure deserialisation, in brief

Two older attacks still turn up in interviews:

**XXE (XML external entities).** XML can declare "entities", named pieces of text, and an entity can be loaded from a file or a URL. If your server parses XML from users with these turned on, this request reads a local file:

```http
POST /api/import HTTP/1.1
Content-Type: application/xml

<?xml version="1.0"?>
<!DOCTYPE order [ <!ENTITY x SYSTEM "file:///etc/passwd"> ]>
<order><note>&x;</note></order>
```

The parser replaces `&x;` with the file's contents, and the reply may echo it back. An entity pointing at `http://169.254.169.254/` turns XXE into SSRF, and entities that expand into entities ("billion laughs") exhaust memory. The fix is to **turn off DTDs and external entities** in the parser (most modern parsers do by default) or to use JSON. SVG, DOCX and XLSX files are XML inside, so uploads count too.

**Insecure deserialisation.** Some formats store whole objects, including which class to create: Java's `ObjectInputStream`, Python's `pickle`, PHP's `unserialize`, YAML with tags. Loading attacker-controlled bytes in these formats can create objects whose setup code runs commands. The fix: never deserialise untrusted data in a format that can name classes. Use JSON, check it against a schema, and sign anything you hand to the client and expect back (see [HMAC](#s08)).

```python
import pickle, json
pickle.loads(request.body)        # never: a crafted pickle runs any code it likes
data = json.loads(request.body)   # data only: dicts, lists, strings, numbers
```

### An endpoint accepts SVG avatars and parses them with an XML library that has external entities on. What can an attacker do?
level: hard
options: Nothing, SVG is an image | Only make the image look wrong | Only make the file bigger | Upload an SVG whose entity reads a local file or fetches an internal URL during parsing
answer: d
1. SVG is XML, so the server's XML parser reads its DOCTYPE and entities.
2. An entity like `<!ENTITY x SYSTEM "file:///etc/passwd">` makes the parser read that file; one with an `http://` URL makes the server fetch it (SSRF).
3. The fix: turn off DTD and external entity processing, or convert uploads with a library that does not process them.

## Interview questions

### What is SSRF, and how do you prevent it? *
level: medium
**SSRF** (server-side request forgery) happens when a feature fetches a URL that the user controls (link previews, webhooks, "import from URL", PDF renderers) and the attacker points it at something only the server can reach: the cloud **metadata service** at `169.254.169.254`, `localhost` services, or internal admin pages. The server's network position is the weapon; firewalls do not help because the request comes from inside.

Prevention, strongest first:

1. **Allow list** the hosts the feature needs, if the feature allows it.
2. Otherwise **resolve the name and check the IP**, refusing private, loopback, link-local and other internal ranges (IPv4 and IPv6), and **connect to that same IP** so DNS rebinding cannot swap it.
3. **Turn off redirects** or re-check every hop; allow only `http`/`https`.
4. **Network isolation**: run the fetcher where it has no route to internal ranges.
5. **IMDSv2** (token required, hop limit 1) so even a successful SSRF cannot read cloud keys.
6. Timeouts and response size limits, and do not echo raw responses or detailed errors back.

Follow-ups: why block lists fail (decimal, hex and IPv6 spellings of an address, attacker-owned DNS names), and blind SSRF (no response shown, but timing and errors still leak).

### Explain path traversal and the right way to fix it. *
level: easy
**Path traversal** is when user input becomes part of a file path and `../` sequences (or an absolute path) move it outside the intended folder, so `?file=../../.env` reads secrets or source code.

The fix that holds:

```js
const target = path.resolve(ROOT, name);                       // canonical absolute path
if (!target.startsWith(ROOT + path.sep)) throw forbidden();      // still inside?
```

- Resolve **after** decoding, and check the result, not the input.
- Use `realpath` if symlinks could point outside.
- Better still, never use user text as a path: map an id to a stored path in a database.
- Run the process with least privilege so the OS refuses what the code misses.

Filters that strip `../` fail (`....//`, `..%2f`, `..\`, double encoding), and `startsWith(ROOT)` without the separator accepts sibling folders like `uploads-old`.

### How would you design a secure file upload feature?
level: medium
Treat the name, the type and the content as hostile:

| Layer | What to do |
| --- | --- |
| Size | Limit the body size and the number of files before reading everything |
| Type | Allow list the types you need; check magic bytes; re-encode images |
| Name | Generate a random id; never use the user's name or path |
| Storage | Object storage or a folder outside the web root, with no script execution |
| Serving | A separate domain, `Content-Disposition: attachment` for non-images, `X-Content-Type-Options: nosniff`, a correct `Content-Type` |
| Content | Malware scanning if others download it; strip image metadata (it can hold GPS location) |
| Access | Signed, expiring URLs if files are private; check ownership on download |

Upload straight from the browser to storage with a **pre-signed URL** to keep large files off your servers, and process them (scan, re-encode) in a background job before marking them available.

### What is an open redirect, and why does it matter if it does not leak data?
level: medium
An **open redirect** is an endpoint that redirects to any URL given in a parameter, like `/login?next=https://evil.example`.

It matters because of **trust**:

- **Phishing**: the link really starts with your domain, so users and filters trust it, and they land on the attacker's page straight after a real login.
- **OAuth token theft**: if a whitelisted `redirect_uri` on the client can redirect onwards, codes or tokens can be carried to the attacker. Exact redirect URI matching and the code flow with PKCE limit this.
- It can turn other bugs into worse ones, for example getting past an SSRF allow list that trusts your domain.

Fix: only accept relative paths that start with one `/` (not `//` or `/\`), or an allow list of full URLs, and fall back to `/` otherwise.

### How does the cloud metadata service make SSRF so dangerous, and what changed with IMDSv2?
level: hard
Every cloud machine can call a link-local address (`169.254.169.254`) to learn about itself. On AWS, the path `/latest/meta-data/iam/security-credentials/<role>` returns **temporary access keys** for the machine's IAM role. With SSRF an attacker reads them and then calls the cloud API from anywhere as your server, often reaching storage buckets and databases. This is how the 2019 Capital One breach worked.

**IMDSv2** makes the service session-based:

```bash
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 300")
curl -s -H "X-aws-ec2-metadata-token: $TOKEN" http://169.254.169.254/latest/meta-data/
```

- A typical SSRF controls only the URL of a `GET`, so it cannot send the `PUT` or the headers.
- The token response has an IP **hop limit** (1 by default) so it cannot travel through extra network hops, such as from a container through the host.
- Requests carrying `X-Forwarded-For` are refused, which stops many open proxies.

Also: give each role the least permissions it needs, so stolen keys are worth less.

### What is DNS rebinding, and where does it bite?
level: hard
**DNS rebinding** uses a domain the attacker controls, with a very short TTL, whose DNS answer changes between two lookups: first a harmless public IP, then an internal one like `127.0.0.1` or `169.254.169.254`.

Two places it bites:

- **SSRF checks**: code that resolves a name to check it, and then lets the HTTP client resolve it again, checks one address and connects to another. Fix: resolve once and connect to the checked IP; or block internal ranges at the network level.
- **Services on localhost or a home network** (dev servers, routers, IoT devices): a page on the attacker's site rebinds its own name to `127.0.0.1`, and since the browser thinks it is still the same origin, the page can read the local service. Fix: such services must check the `Host` header against expected names and require authentication even on localhost. Browsers are also adding Private Network Access rules that make public pages ask before reaching private addresses.

### What is XXE, and how do you prevent it?
level: medium
**XXE** (XML external entity injection) abuses an XML feature: a document's DOCTYPE can declare entities whose value is loaded from a file or URL. If the parser processes them:

- `SYSTEM "file:///etc/passwd"` reads local files into the parsed result;
- `SYSTEM "http://169.254.169.254/..."` makes the server send requests (SSRF);
- nested entities ("billion laughs") expand to gigabytes and crash it.

It hides in more places than XML APIs: SOAP, SAML, SVG images, and Office files (DOCX, XLSX are zipped XML).

Prevention: disable DTDs and external entity resolution in the parser (in Java, set `disallow-doctype-decl`; in Python use `defusedxml`; most modern libraries are safe by default), prefer JSON, and keep XML libraries up to date.

### Why is deserialising untrusted data dangerous, and what should you use instead?
level: hard
Native object serialisation formats (Java serialisation, Python `pickle`, PHP `unserialize`, .NET `BinaryFormatter`, YAML with object tags) record **which classes to create**, and creating an object can run code: constructors, setters, "magic" methods like `__reduce__` or `readObject`. An attacker who controls the bytes chains together classes already on your classpath ("gadget chains") into running commands. Tools like ysoserial build these for Java.

What to do:

- **Never** deserialise untrusted input in those formats. Use **JSON** (or Protocol Buffers), which carries only data, and validate it against a schema.
- If state must round-trip through the client (cookies, hidden fields), **sign it with an HMAC** or use a signed token, and verify before parsing.
- If a legacy format cannot be removed, restrict the classes allowed (Java's `ObjectInputFilter`), and keep libraries patched.

Interviewers like the link to the OWASP list: it lives under "Software and Data Integrity Failures".
