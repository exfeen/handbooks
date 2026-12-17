title: HTTP Requests and Responses

Every page, image and API call on the web is an HTTP request and an HTTP response: short, readable messages sent over a connection. This chapter takes a URL apart piece by piece, then reads the request it turns into and the response that comes back, down to the raw text.

## Cheat sheet

| Term | What it means |
| --- | --- |
| URL | The full address of a resource: `https://www.example.com:443/products?id=7#reviews` |
| Scheme | The protocol: `https`, `http`, `wss`, `mailto`, `file` |
| Host | The server's name (`www.example.com`) or address (`127.0.0.1`); made of subdomain, domain and top-level domain |
| Port | Which port on the host; 443 for https and 80 for http when left out |
| Origin | Scheme + host + port: `https://www.example.com:443` |
| Path | Which resource on that server: `/products/shoes`; split into segments by `/` |
| Query string | `?` then `key=value` pairs joined by `&`; sent to the server |
| Fragment | `#` and a name; never sent to the server, used by the browser |
| Percent-encoding | Writing a byte as `%` and two hex digits: a space is `%20`, `&` is `%26` |
| Request line | `GET /products?id=7 HTTP/1.1`: method, target, version |
| Method | What to do: `GET` read, `POST` create or act, `PUT` replace, `PATCH` change part, `DELETE` remove |
| Header | One `Name: value` line of extra information: `Host`, `Content-Type`, `Accept`, `Authorization` |
| Body | The data after the headers and a blank line: JSON, HTML, a form, a file |
| Status code | Three digits saying how it went: 2xx worked, 3xx go elsewhere, 4xx your fault, 5xx the server's fault |
| Stateless | Each request stands alone; the server remembers nothing between them unless you send it again |

> remember Words first: a **resource** is anything a URL can name: a page, an image, a user record, a list of orders. A **client** is the program that asks (a browser, curl, your mobile app); a **server** is the program that answers. **Parsing** means reading text and splitting it into its meaningful parts, as the browser does with every URL.

## What HTTP is

HTTP (HyperText Transfer Protocol) is the language browsers and servers speak. It is built on one simple pattern: the **client** sends a **request**, the **server** sends back one **response**. Nothing happens unless the client asks.

Before the request can go anywhere, a few other things happen first, all covered in their own chapters:

```sim flow
title=what one HTTPS request really involves
parties=Browser|DNS resolver|Server
steps=Browser: parses the URL :: It splits https://www.example.com/products?id=7 into scheme, host, path and query.|Browser>DNS resolver: www.example.com? :: The host name must become an IP address first (see the DNS chapter).|DNS resolver>>Browser: 93.184.215.14 :: Now the browser knows where to connect.|Browser>Server: TCP handshake, port 443 :: https means port 443. One round trip to open the connection.|Browser>Server: TLS handshake :: Agree on keys and check the certificate, so everything after this is encrypted.|Browser>Server: GET /products?id=7 :: The HTTP request: method, path and query, then headers like Host and Accept.|Server: finds the handler :: The server's router matches the path, runs the code and builds the answer.|Server>>Browser: 200 OK + HTML :: The response: a status, headers, a blank line, and the body.|Browser: renders the page :: Each image, script and stylesheet the page needs is another request, usually on the same connection.
```

Three properties shape everything else about HTTP:

- **Text you can read** (in HTTP/1.1): the messages are plain lines of text. HTTP/2 and HTTP/3 send the same information in a compact binary form (see [HTTP versions](#f05)), but the meaning is identical.
- **Stateless:** every request is complete on its own. The server does not remember your last request. Anything it needs to know, like who you are, must come with each request, usually as a cookie or an `Authorization` header.
- **Over a connection:** HTTP/1.1 and HTTP/2 ride on [TCP](#f02), HTTP/3 on QUIC, and with `https` all of it is wrapped in [TLS](#f06).

## The parts of a URL

A **URL** (Uniform Resource Locator) is the full address of one resource. Here is one with every part present:

```text
https://alice:secret@www.example.com:8443/products/shoes?color=red&size=42#reviews
\___/   \__________/ \_____________/ \__/\_____________/\________________/\______/
scheme                    host                path                       fragment
         userinfo                   port                      query
```

| Part | In the example | Who reads it | Sent to the server? |
| --- | --- | --- | --- |
| Scheme | `https` | The browser: which protocol, and whether to encrypt | No (it decides how to connect) |
| `://` | `://` | The browser: "a server name comes next" | No |
| Userinfo | `alice:secret@` | Nobody, today: browsers strip or refuse it | No |
| Host | `www.example.com` | The browser, then [DNS](#f03) to find the address | Yes, in the `Host` header |
| Port | `8443` | The browser, to open the connection | Yes, in `Host` when it is not the default |
| Path | `/products/shoes` | The server, to find the resource | Yes, in the request line |
| Query | `?color=red&size=42` | The server, as parameters | Yes, in the request line |
| Fragment | `#reviews` | Only the browser and the page's JavaScript | **Never** |

The part between `://` and the path (`alice:secret@www.example.com:8443`) is called the **authority**: who to ask. Everything from the path onwards says what to ask for.

Pick a URL and tap each part. Watch what actually goes over the wire, and what does not:

```sim f04-url
url=shop
```

> remember URL, URI, URN: a **URI** is any identifier for a resource; a **URL** is a URI that also says where to find it (`https://...`); a **URN** only names something without a location (`urn:isbn:9780131103627`). Every URL is a URI. In everyday web work the words URL and URI are used almost interchangeably.

### Which part of `https://shop.example.com:8443/cart?item=5#summary` is never sent to the server?
level: easy
options: `8443` | `/cart` | `?item=5` | `#summary`
answer: d
sim: f04-url url=spa
1. The browser connects to `shop.example.com` on port 8443, so the port is used to connect and appears in the `Host` header.
2. The path and the query go in the request line: `GET /cart?item=5 HTTP/1.1`.
3. The fragment, `#summary`, stays in the browser. It is used to scroll to the element with `id="summary"`, or by the page's JavaScript.
why: A server can never see the fragment, so it must not decide anything there, and a single-page app that routes on `#/page` always gets the same request from the server's point of view.

## The scheme

The **scheme** comes first and ends with a colon. It says which protocol to use, and so which default port and whether to encrypt:

| Scheme | Meaning | Default port |
| --- | --- | --- |
| `http` | Plain HTTP, readable by anyone on the path | 80 |
| `https` | HTTP inside TLS: encrypted and checked | 443 |
| `ws`, `wss` | WebSocket, plain and encrypted (a long-lived two-way connection that starts as HTTP) | 80, 443 |
| `mailto` | Opens an email: `mailto:help@example.com?subject=Hi` | none |
| `file` | A file on this computer: `file:///home/asha/notes.txt` | none |
| `data` | The content itself, inline: `data:text/plain,hello` | none |

Schemes are not case sensitive, but are written in lower case. Schemes that talk to a server write `://` after the name: the two slashes say an authority (a server) comes next. `mailto:` and `data:` have no server, so they have only the colon.

**Userinfo, and why it is gone.** Before the host, a URL may hold `user:password@`. It was meant for logging in to FTP and simple HTTP servers. It is now **deprecated**:

- the password sits in plain text in history, logs, bookmarks and over people's shoulders;
- it is used to trick people: `https://www.paypal.com@evil.example/login` goes to **evil.example**, because everything before the `@` is just a user name.

Browsers strip it, warn about it, or refuse it (`fetch()` throws on a URL with credentials). Send credentials in an `Authorization` header instead.

### What does `https://www.paypal.com@evil.example/login` open?
level: medium
options: www.paypal.com, logging in as evil.example | paypal.com, because browsers read the first host | Nothing: two hosts are not allowed | evil.example, with "www.paypal.com" as an ignored user name
answer: d
sim: f04-url url=login
1. Everything between `://` and an `@` is **userinfo**: a user name and maybe a password.
2. So `www.paypal.com` is only a user name, and the real host comes after the `@`: `evil.example`.
3. This old trick makes a phishing link look like a trusted site. It is one reason browsers now strip or warn about userinfo.

## The host: subdomain, domain and TLD

The **host** names the server. For a name like `www.shop.example.co.uk`, read it **from the right**:

| Piece | Example | Who controls it |
| --- | --- | --- |
| Top-level domain (TLD) | `.uk`, `.com`, `.dev`, `.in` | A registry, under ICANN |
| Second-level part | `.co.uk` works like an ending in the UK | The registry |
| Registered domain | `example.co.uk`, `example.com` | You, rented from a registrar each year |
| Subdomains | `shop.`, `www.`, `api.` | You: any names you add, each can point to a different server |

The browser turns the host into an IP address with [DNS](#f03), unless the host already is one:

- an IPv4 address: `http://192.168.1.20:8080/`
- an IPv6 address, in square brackets so its colons are not read as a port: `http://[2001:db8::1]:8080/`
- `localhost`, which always means this same machine (`127.0.0.1` or `::1`)

Host names are **not case sensitive**: `WWW.Example.COM` is the same host. Names in other scripts work too: `münchen.de` is sent to DNS as `xn--mnchen-3ya.de`, a form called **punycode**, since DNS itself only carries plain letters, digits and hyphens.

> trap `www` is not special: it is just a subdomain like any other. `example.com` and `www.example.com` are two different hosts, can point to different servers, and are two different origins. Sites usually redirect one to the other.

### In `https://api.shop.example.co.uk/v2`, which part is the registered domain, the one its owner rents from a registrar?
level: medium
options: `example.co.uk` | `co.uk` | `shop.example.co.uk` | `api.shop.example.co.uk`
answer: a
1. Read the host from the right: `uk` is the top-level domain, and `co.uk` works as the ending for UK companies.
2. The name rented under that ending is `example.co.uk`: that is the registered domain.
3. `shop.` and `api.` are subdomains its owner added, and can point to any server they like, without asking anyone.

## The port and the origin

The **port** (after a colon) picks which program on the server to connect to. If it is left out, the scheme decides: **443** for `https`, **80** for `http`. Browsers hide the port when it is the default, so `https://example.com:443/` is shown and sent as `https://example.com/`.

You mostly see ports in development (`http://localhost:3000`, `:5173`, `:8080`) or for services on unusual ports. When a port is not the default, it is part of the `Host` header: `Host: localhost:3000`.

**The origin.** **Scheme + host + port** together make the **origin**. Browsers use the origin as the security boundary: a page may freely read data from its own origin, but not from another (see [the same-origin policy](#s01)). Cookies, `localStorage` and permissions like the camera are kept per origin, too.

| Compared with `https://example.com/a` | Same origin? | Why |
| --- | --- | --- |
| `https://example.com/b/c?x=1` | Yes | Only the path and query differ |
| `https://example.com:443/a` | Yes | 443 is the default port for https |
| `http://example.com/a` | No | Different scheme (and port 80) |
| `https://www.example.com/a` | No | Different host |
| `https://example.com:8443/a` | No | Different port |

### Which of these has the same origin as `https://example.com/app`?
level: medium
options: `http://example.com/app` | `https://www.example.com/app` | `https://example.com:443/login?next=/app` | `https://example.com:8443/app`
answer: c
1. An origin is the scheme, host and port. The path and query do not count.
2. `https://example.com:443/...` has scheme https, host example.com and port 443, which is exactly the default port of the original.
3. The others change the scheme (`http`), the host (`www.example.com` is a different host) or the port (8443).

### Which port does the browser connect to for `https://api.example.com/v1/users`?
level: easy
options: 80 | 443 | 8080 | 3000
answer: b
check: 443
1. The URL has no port, so the default for its scheme is used.
2. The scheme is `https`, whose default port is 443. For `http` it would be 80.

## The path

The **path** says which resource you want on that server. It always starts with `/`, and is split by `/` into **segments**: `/products/shoes/42` has the segments `products`, `shoes` and `42`. A URL with no path, `https://example.com`, asks for the root path `/`.

What the server does with the path is entirely up to the server:

- A **static file server** maps it onto folders: with a root of `/var/www`, the path `/img/logo.png` is the file `/var/www/img/logo.png`.
- An **application** matches it against **routes**. In Express, the route `/users/:id` matches `/users/42` and hands you `req.params.id === "42"`.

```js server.js
const express = require("express");
const app = express();

// GET /users/42?fields=name  →  params { id: "42" }, query { fields: "name" }
app.get("/users/:id", (req, res) => {
  res.json({ path: req.path, params: req.params, query: req.query });
});

app.listen(3000);
```

A few rules that cause real bugs:

- Paths **are case sensitive** on most servers: `/Users/7` and `/users/7` can be different, unlike the host.
- A **trailing slash** makes a different path: `/docs` and `/docs/` are two URLs. Many servers redirect one to the other, and it changes how relative links resolve (see below).
- A path can carry no secrets safely: like the query, it is written to server logs.

## Relative and absolute URLs

Inside a page, links can leave parts out. The browser fills in the missing parts from the page's own URL, called the **base**:

| On the page `https://example.com/docs/guide/intro.html`, the link | Becomes |
| --- | --- |
| `https://other.com/x` (absolute) | `https://other.com/x` |
| `//cdn.example.com/app.js` (scheme-relative) | `https://cdn.example.com/app.js` |
| `/login` (root-relative) | `https://example.com/login` |
| `setup.html` (relative) | `https://example.com/docs/guide/setup.html` |
| `../api/list.html` | `https://example.com/docs/api/list.html` |
| `?page=2` | `https://example.com/docs/guide/intro.html?page=2` |
| `#install` | `https://example.com/docs/guide/intro.html#install` |

The rule for relative paths: drop everything after the **last** `/` of the base, then add the link. Each `../` goes up one folder, and `./` means "this folder". JavaScript does the same thing with `new URL(link, base)`:

```js resolving links
new URL("../api/list.html", "https://example.com/docs/guide/intro.html").href
// "https://example.com/docs/api/list.html"
new URL("images/a.png", "https://example.com/blog/posts").href   // "https://example.com/blog/images/a.png"
new URL("images/a.png", "https://example.com/blog/posts/").href  // "https://example.com/blog/posts/images/a.png"
```

### The page `https://example.com/docs/guide/intro.html` links to `../api/list.html`. Where does it go?
level: medium
options: `https://example.com/api/list.html` | `https://example.com/docs/guide/api/list.html` | `https://example.com/docs/api/list.html` | `https://example.com/../api/list.html`
answer: c
1. Drop everything after the last `/` of the page's URL: `https://example.com/docs/guide/`.
2. `../` goes up one folder: `https://example.com/docs/`.
3. Add the rest of the link: `https://example.com/docs/api/list.html`.

### A blog post page has an image tag `<img src="images/cover.png">`. It loads at `/blog/hello/` but breaks at `/blog/hello` (no trailing slash). Why?
level: hard
options: The server refuses paths without a slash | Relative paths resolve from the last `/`, so without it the image is looked for at `/blog/images/cover.png` | Images need absolute URLs | The browser caches the two pages differently
answer: b
1. Relative links resolve against everything up to the last `/` of the page's URL.
2. At `/blog/hello/` that is `/blog/hello/`, so the image is `/blog/hello/images/cover.png`, which exists.
3. At `/blog/hello` it is `/blog/`, so the browser asks for `/blog/images/cover.png`, which does not.
4. Fix it with a root-relative link (`/blog/hello/images/cover.png`), or by redirecting one form of the URL to the other.

## The query string

The **query string** starts at the first `?` and runs to the `#` or the end. It holds **parameters**, as `key=value` pairs joined by `&`:

```text
/search?q=shoes&size=42&sort=price&page=2
```

There is no strict standard for what goes inside, but the conventions are widely shared:

| Written as | Usually read as |
| --- | --- |
| `?q=shoes` | `q` is `"shoes"` |
| `?tag=red&tag=blue` | `tag` is a list: `["red", "blue"]` |
| `?ids[]=1&ids[]=2` | Also a list (PHP and the `qs` library's style) |
| `?filter[color]=red` | A nested object `{ filter: { color: "red" } }` with the `qs` library |
| `?q=` | `q` is the empty string |
| `?debug` | `debug` is present with an empty value |
| `?q=rock+roll` | `q` is `"rock roll"`: in a query string, `+` means a space |

Every value arrives as **text**: `?page=2` gives the string `"2"`, so convert and check it yourself.

```js reading the query in the browser and in Express
const url = new URL("https://example.com/search?q=rock+roll&tag=red&tag=blue");
url.searchParams.get("q");        // "rock roll"
url.searchParams.getAll("tag");   // ["red", "blue"]
url.searchParams.set("page", "2");
url.toString();                   // "https://example.com/search?q=rock+roll&tag=red&tag=blue&page=2"

// Express, for GET /search?q=rock+roll&tag=red&tag=blue
app.get("/search", (req, res) => {
  req.query.q;     // "rock roll"
  req.query.tag;   // ["red", "blue"]: a string for one value, an array for several
});
```

The query **is sent to the server** in the request line, so it ends up in server and proxy logs, browser history, bookmarks, analytics and, for links to other sites, the `Referer` header. **Never put passwords, tokens or personal data in it.**

> tip Query or path? Use the path for **which** resource (`/users/42`), and the query for **how** you want it: filtering, sorting, searching and paging (`/users?role=admin&sort=name&page=2`).

### A user searches for `rock & roll`. The code builds the URL as `"/search?q=" + text`. What does the server see?
level: medium
options: `q` is `"rock & roll"` | The request fails with a 400 | `q` is `"rock "`, and there is another key `" roll"` with an empty value | `q` is `"rock%20&%20roll"`
answer: c
sim: f04-url url=search
1. The URL becomes `/search?q=rock & roll`. The browser encodes the spaces, but `&` is left as it is.
2. `&` separates parameters, so the server reads `q` as `"rock "` and then a second key `" roll"` with no value.
3. The fix is to encode the value: `"/search?q=" + encodeURIComponent(text)` gives `q=rock%20%26%20roll`, or use `URLSearchParams`, which encodes for you.

### An API wants its key in the URL: `GET /v1/data?api_key=sk_live_...`. What is the main risk?
level: medium
options: Query strings are limited to 100 characters | The server cannot read query strings on GET requests | Keys in a query string are not encrypted by HTTPS | The key ends up in server and proxy logs, browser history and analytics, where many people can read it
answer: d
1. Over HTTPS the whole URL, query included, is encrypted on the wire, so the problem is not someone on the network.
2. The problem is where URLs are **stored**: access logs on every server and proxy, browser history, monitoring and analytics tools, and shared links.
3. Secrets belong in a header, such as `Authorization: Bearer ...`, which is not logged by default.

### Express receives `GET /items?tag=red&tag=blue`. What is `req.query.tag`?
level: medium
options: `"red"` | `"blue"` | `["red", "blue"]` | `"red,blue"`
answer: c
1. The key `tag` appears twice, so Express's query parser collects both values.
2. Several values for one key become an array: `["red", "blue"]`.
3. With only `?tag=red` it would be the string `"red"`, so code must handle both shapes, or always normalise to an array.
trap: Code that does `req.query.tag.toLowerCase()` crashes when someone sends the key twice: always check the type.

## The fragment

The **fragment** starts at `#` and runs to the end. It is **never sent to the server**: the browser cuts it off before making the request. It is for the page itself:

- **Scrolling:** `#reviews` scrolls to the element with `id="reviews"`. This book's links, like [DNS](#f03), work that way.
- **Single-page app routing:** older apps put their route in it, `https://app.example.com/#/settings/profile`. The server always just serves `/`, and JavaScript reads the route. Most apps now use real paths with the History API instead.
- **Client-only data:** because it is never sent, some apps pass things in it that the server must not see, such as the key in an end-to-end encrypted share link.

```js the fragment in JavaScript
location.hash;                                  // "#/settings/profile"
addEventListener("hashchange", () => render(location.hash.slice(1)));
```

Changing only the fragment does not reload the page or send a request.

### A single-page app's address is `https://app.example.com/#/orders/42`. The user presses refresh. What request does the server get?
level: medium
options: `GET /#/orders/42` | `GET /orders/42` | `GET /` | No request, because the fragment changed
answer: c
sim: f04-url url=spa
1. The browser cuts off the fragment, `#/orders/42`, before sending anything.
2. The path is `/`, so a refresh sends `GET /` and the server returns the app's page.
3. The app's JavaScript then reads `location.hash` and shows order 42. This is why hash routing needs no server setup, while routing on real paths (`/orders/42`) needs the server to answer every such path with the app.

## Percent-encoding

A URL may only contain a small set of characters, and some of them have jobs (`/` splits the path, `?` starts the query, `&` splits pairs, `#` starts the fragment). Anything else, or any of those used as plain data, must be **percent-encoded**: written as `%` and two hex digits for each byte.

| Kind | Characters | Rule |
| --- | --- | --- |
| Unreserved | `A` to `Z`, `a` to `z`, `0` to `9`, `-` `.` `_` `~` | Never need encoding |
| Reserved | `:` `/` `?` `#` `[` `]` `@` `!` `$` `&` `'` `(` `)` `*` `+` `,` `;` `=` | Have jobs; encode them when they are data |
| Everything else | Space, `"`, `<`, `>`, `%` itself, non-English letters | Always encode |

Examples:

| Text | Encoded |
| --- | --- |
| a space | `%20` (or `+`, only inside a query string) |
| `&` | `%26` |
| `/` | `%2F` |
| `é` | `%C3%A9`: its two UTF-8 bytes, each encoded |
| `%` | `%25` |

JavaScript gives you two functions, and picking the wrong one is a classic bug:

| | `encodeURIComponent` | `encodeURI` |
| --- | --- | --- |
| Use it for | One **piece**: a query value, a path segment | A **whole URL** you already built |
| Encodes `/ ? & = # :` | Yes | No, they are kept as structure |
| `"a/b?c=d"` becomes | `a%2Fb%3Fc%3Dd` | `a/b?c=d` |

```js encoding pieces
const q = "rock & roll / jazz";
"/search?q=" + encodeURIComponent(q);    // "/search?q=rock%20%26%20roll%20%2F%20jazz"
new URLSearchParams({ q }).toString();   // "q=rock+%26+roll+%2F+jazz" (uses + for spaces)
decodeURIComponent("caf%C3%A9");         // "café"
```

> trap Double encoding: encoding a value that is already encoded turns `%20` into `%2520` (the `%` itself became `%25`). Encode exactly once, at the moment you put a value into the URL, and let the server's framework decode it exactly once.

> trap A plus is a space only in the query: in a path, `+` is a literal plus. A file `my report.pdf` lives at `/files/my%20report.pdf`; `/files/my+report.pdf` asks for a file called `my+report.pdf`.

### You need a link to a file called `my report.pdf`. Which path is right?
level: easy
options: `/files/my report.pdf` | `/files/my%20report.pdf` | `/files/my+report.pdf` | `/files/my_report.pdf`
answer: b
1. A space is not allowed in a URL, so it must be encoded as `%20`.
2. `+` means a space only in a query string; in the path it is a literal plus sign, which names a different file.
3. Changing the name to `my_report.pdf` asks for a file that does not exist.

### You want to put a user's text, which may contain `/`, `?` and `&`, into a query value. Which function do you use?
level: easy
options: `encodeURI` | `escape` | `encodeURIComponent` | None: browsers handle it
answer: c
1. The value is one piece of the URL, and its `/`, `?` and `&` are data, not structure, so they must be encoded.
2. `encodeURIComponent` encodes them; `encodeURI` deliberately leaves them alone because it expects a whole URL.
3. `escape` is an old function that gets non-English text wrong, and browsers never encode `&` for you.

## The request

When you click a link to `https://www.example.com/products?id=7`, the browser connects to the host and sends a request like this (HTTP/1.1 written out; HTTP/2 and HTTP/3 carry the same fields in binary):

```http a request
GET /products?id=7 HTTP/1.1
Host: www.example.com
User-Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0
Accept: text/html,application/json;q=0.9,*/*;q=0.8
Accept-Language: en-IN,en;q=0.9
Accept-Encoding: gzip, br
Cookie: session=4f9a1c

```

It has up to three parts:

1. The **request line**: the **method**, the **target** (path and query, never the fragment) and the **version**.
2. **Headers**: one `Name: value` per line. Names are not case sensitive. A **blank line** ends them.
3. An optional **body**, after the blank line.

A request that sends data has a body, and headers that describe it:

```http a request with a JSON body
POST /api/orders HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiJ9.c2lnbmF0dXJl
Content-Type: application/json
Content-Length: 34
Accept: application/json

{"productId": 7, "quantity": 2}
```

## Methods and headers

| Method | Means | Has a body? | Safe (changes nothing) | Idempotent (repeat = same result) |
| --- | --- | --- | --- | --- |
| `GET` | Read a resource | No | Yes | Yes |
| `HEAD` | Like GET, headers only | No | Yes | Yes |
| `POST` | Create something, or run an action | Yes | No | No |
| `PUT` | Replace a resource with this one | Yes | No | Yes |
| `PATCH` | Change part of a resource | Yes | No | Not necessarily |
| `DELETE` | Remove a resource | Usually no | No | Yes |
| `OPTIONS` | Ask what is allowed (CORS preflight uses it) | No | Yes | Yes |

The APIs part of this book goes deeper into using methods well. For now: GET must never change anything, because browsers, crawlers and caches send GETs freely.

**Headers you will meet in every request:**

| Header | Says | Example |
| --- | --- | --- |
| `Host` | Which site on this server; required in HTTP/1.1 | `Host: api.example.com` |
| `Content-Type` | The format of the **body I am sending** | `Content-Type: application/json` |
| `Content-Length` | The body's size in bytes | `Content-Length: 34` |
| `Accept` | The formats I **want back**, in order of preference | `Accept: application/json` |
| `Authorization` | Who I am: a token or credentials | `Authorization: Bearer eyJ...` |
| `User-Agent` | Which program is asking | `User-Agent: curl/8.7.1` |
| `Cookie` | Cookies the browser stored for this site | `Cookie: session=4f9a1c` |

`Host` is why one server, on one IP address, can serve hundreds of sites: it reads `Host` to decide which one you meant. This is called **virtual hosting**.

> trap Content-Type versus Accept: `Content-Type` describes the body **in this message**; `Accept` asks for a format **in the answer**. A client posting JSON and wanting JSON back sends both. Forgetting `Content-Type: application/json` is the classic reason Express's `req.body` comes out empty.

### A client posts JSON to an Express API, but `req.body` is an empty object. The body is valid JSON. What is the most likely cause?
level: medium
options: The request has no `Accept` header | The `Host` header is wrong | GET requests cannot have bodies | The request has no `Content-Type: application/json` header, so the JSON parser skips the body
answer: d
1. `express.json()` only parses a body whose `Content-Type` says it is JSON.
2. Without that header (for example `fetch` with a string body defaults to `text/plain`), the parser leaves it alone and `req.body` stays `{}`.
3. `Accept` is about the response, and the request is a POST, so the other options do not apply.

### One server with one IP address hosts `shop.example.com` and `blog.example.com`. How does it know which site a request is for?
level: easy
options: From the port number | From the path | From the `Host` header | From the `User-Agent` header
answer: c
1. Both names point to the same IP address and port, so the connection alone cannot tell them apart.
2. Every HTTP/1.1 request carries `Host: shop.example.com` or `Host: blog.example.com`, and the server (nginx, for example) picks the site by it.
3. With HTTPS, the name is also sent earlier, in the TLS handshake (SNI), so the server can show the right certificate.

## The response and status codes

The server answers with the same shape: a **status line**, headers, a blank line, and a body.

```http a response
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 48
Cache-Control: no-store
Date: Thu, 17 Dec 2026 10:00:00 GMT

{"id": 7, "name": "Running shoes", "price": 3499}
```

The status line holds the version, a three-digit **status code** and a short **reason phrase** (only for humans; HTTP/2 drops it). The first digit is the **class**, and it tells you most of what you need:

| Class | Means | Common codes |
| --- | --- | --- |
| 1xx | Informational: wait, more is coming | `101 Switching Protocols` (to a WebSocket) |
| 2xx | It worked | `200 OK`, `201 Created`, `204 No Content` |
| 3xx | Go somewhere else, or use your copy | `301` and `308` moved for good, `302` and `307` moved for now, `304 Not Modified` |
| 4xx | **The client's** mistake: fix the request | `400` bad request, `401` not logged in, `403` not allowed, `404` not found, `409` conflict, `422` invalid data, `429` too many requests |
| 5xx | **The server's** failure: the request may be fine | `500` server error, `502` bad gateway, `503` unavailable, `504` gateway timeout |

Build requests to a small users API and read each raw response:

```sim f04-request
method=GET
path=/users/7
token=none
```

The pair that interviews love is **401 versus 403**:

- **401 Unauthorized** really means **unauthenticated**: "I do not know who you are." Log in, or send a valid token, and try again.
- **403 Forbidden** means "I know who you are, and you may not do this." Logging in again will not help.

Now pick the code for each situation:

```sim f04-status
case=created
```

> tip Send the right class: monitoring, retries and clients all lean on it. A 500 for bad input makes your error rate look like an outage and makes clients retry a request that will never work; a 200 with `{"error": ...}` in the body hides failures from every tool.

### A logged-in user with a valid token asks for `/admin` and is not an admin. Which status should the API return?
level: easy
options: 400 Bad Request | 401 Unauthorized | 403 Forbidden | 404 Not Found
answer: c
sim: f04-request method=GET path=/admin token=user
1. The token is valid, so the server knows who the user is: this is not 401, which means "not authenticated".
2. The user simply lacks permission, so the answer is 403 Forbidden.
3. Some APIs send 404 instead, to hide that the resource exists at all, but 403 is the standard answer.

### Your API returns 500 whenever a client sends a body with a missing required field. Why is that wrong, and what should it send?
level: medium
options: It is fine: any error is a 500 | It should send 200 with an error message | It should send 503, because the server cannot handle it | It blames the server for the client's mistake; send 400 (or 422) with a message naming the field
answer: d
sim: f04-status case=bad-json
1. A missing field is the client's mistake, so it belongs in the 4xx class.
2. 500 tells clients and monitoring that the server is broken: alerts fire and clients may retry a request that can never succeed.
3. Return 400, or 422 if you separate "unreadable" from "readable but invalid", with a body that says which field is wrong.

### A client sends `DELETE /users/7` with no token. What should it get back?
level: medium
options: 204 No Content | 401 Unauthorized | 403 Forbidden | 405 Method Not Allowed
answer: b
sim: f04-request method=DELETE path=/users/7 token=none
1. Deleting a user needs to know who is asking, and the request carries no credentials at all.
2. So the server cannot even begin to check permissions: that is 401, with a `WWW-Authenticate` header saying how to log in.
3. 403 would be for a known user who may not delete this account, and 405 for a path that does not allow DELETE at all.

## Seeing HTTP for yourself

You do not have to guess what was sent. Two tools show you the raw exchange.

**curl** with `-v` (verbose) prints the connection steps (`*`), the request (`>`) and the response headers (`<`):

```text curl -v https://example.com/
*   Trying 93.184.215.14:443...
* Connected to example.com (93.184.215.14) port 443
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
* using HTTP/2
> GET / HTTP/2
> Host: example.com
> User-Agent: curl/8.7.1
> Accept: */*
>
< HTTP/2 200
< content-type: text/html; charset=UTF-8
< content-length: 1256
< cache-control: max-age=3600
<
<!doctype html>
...
```

```bash curl for API work
curl -i https://api.example.com/users/7                       # response headers and body
curl -I https://example.com/                                   # HEAD: headers only
curl -X POST https://api.example.com/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"productId": 7, "quantity": 2}'                         # a POST with a JSON body
curl -G https://example.com/search --data-urlencode "q=rock & roll"   # curl encodes the query for you
```

The **browser's DevTools** (Network tab) list every request a page makes, with its headers, body, status and timing. "Copy as cURL" turns any request into a curl command you can replay and change.

And from code, `fetch` builds the same message:

```js fetch
const res = await fetch("https://api.example.com/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({ productId: 7, quantity: 2 }),
});
if (!res.ok) throw new Error(`HTTP ${res.status}`);   // fetch does not throw on 4xx or 5xx
const order = await res.json();
```

> trap fetch only rejects on network failures: a 404 or 500 is still a "successful" fetch. Always check `res.ok` or `res.status`.

## Interview questions

### What happens when you type a URL into the browser and press Enter? *
level: medium
Walk through it in order, and say which layer each step belongs to:

1. **Parse the URL:** the browser splits it into scheme, host, port, path, query and fragment. If the text is not a URL, it becomes a search. With HSTS, `http` may be upgraded to `https` before anything is sent.
2. **Check caches:** a fresh copy in the HTTP cache (or a service worker) may answer without any network at all.
3. **DNS:** turn the host into an IP address: browser cache, OS cache, then the recursive resolver, which may walk root, TLD and authoritative servers.
4. **TCP handshake** to the address on port 443 (one round trip), or a QUIC handshake for HTTP/3.
5. **TLS handshake:** agree on keys, check the server's certificate for that host name; one round trip with TLS 1.3.
6. **Send the HTTP request:** `GET /path?query`, with `Host`, `Accept`, `Cookie` and other headers. The fragment is not sent.
7. **The server** (often through a CDN, load balancer and reverse proxy) routes the path to a handler, which may call databases and other services, and returns a status, headers and a body.
8. **Handle the response:** follow a redirect (3xx), store it in the cache per `Cache-Control`, store cookies from `Set-Cookie`.
9. **Render:** parse HTML into the DOM, fetch CSS, scripts and images (more requests, usually reusing the connection), build the layout and paint. Finally scroll to the fragment's element, if any.

Interviewers often stop you at one step and dig in: be ready to go deeper on DNS caching, the TLS handshake, or keep-alive and HTTP/2.

### Explain every part of a URL. Which parts reach the server? *
level: easy
Take `https://user:pass@www.example.com:8443/products/shoes?color=red&size=42#reviews`:

| Part | Value | What it does | Reaches the server? |
| --- | --- | --- | --- |
| Scheme | `https` | Protocol, encryption and default port | No, it decides how to connect |
| Userinfo | `user:pass@` | Credentials; deprecated and stripped by browsers | No |
| Host | `www.example.com` | Subdomain `www`, domain `example`, TLD `com`; resolved by DNS | Yes, in `Host` |
| Port | `8443` | Which port; default 443 for https, 80 for http | Yes, in `Host` if not default |
| Path | `/products/shoes` | Which resource; the server's router maps it | Yes |
| Query | `?color=red&size=42` | Parameters as key=value pairs joined by `&` | Yes |
| Fragment | `#reviews` | A place within the page, or client-side state | **No, never** |

Points to add: scheme + host + port is the **origin**, the browser's security boundary; the authority is everything between `://` and the path; anything outside the allowed characters, or a reserved character used as data, is **percent-encoded**; the path is case sensitive but the host is not; and path and query end up in logs, so they must not carry secrets.

### What is the structure of an HTTP request and response? *
level: easy
Both have the same three parts: a first line, headers, and an optional body, with a **blank line** between headers and body.

```http request
POST /api/orders HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 31

{"productId": 7, "quantity": 2}
```

```http response
HTTP/1.1 201 Created
Location: /api/orders/981
Content-Type: application/json

{"id": 981, "status": "placed"}
```

- The **request line** is method, target (path and query) and version. The **status line** is version, status code and reason.
- **Headers** are `Name: value` lines that describe the message (`Content-Type`, `Content-Length`), the client (`User-Agent`, `Accept`, `Authorization`, `Cookie`) or the response (`Cache-Control`, `Set-Cookie`, `Location`).
- The **body** is any bytes; `Content-Type` says how to read them and `Content-Length` (or chunked encoding) says where they end.

In HTTP/2 and HTTP/3 the same fields travel in binary frames, the request line becomes pseudo-headers like `:method` and `:path`, and `Host` becomes `:authority`, but the meaning does not change.

### What do the status code classes mean? What is the difference between 401 and 403? *
level: easy
| Class | Meaning | Examples |
| --- | --- | --- |
| 1xx | Informational | 101 switching to WebSocket |
| 2xx | Success | 200 OK, 201 Created (with `Location`), 204 No Content |
| 3xx | Redirect or use cache | 301/308 permanent, 302/307 temporary, 304 Not Modified |
| 4xx | Client error: the request must change | 400, 401, 403, 404, 405, 409, 422, 429 |
| 5xx | Server error: the request may be fine | 500, 502, 503, 504 |

**401 Unauthorized** means the client is **not authenticated**: no credentials, or bad or expired ones. It should include `WWW-Authenticate`. Fix: log in and retry.

**403 Forbidden** means the client **is** authenticated (or it does not matter), but is **not allowed**. Logging in again will not help.

Good follow-ups: 404 is sometimes returned instead of 403 to avoid revealing that a resource exists; 301 and 302 may change a POST into a GET, while 308 and 307 keep the method; 502 means a proxy got a bad answer from the app behind it, 504 means it got none in time.

### What is the difference between GET and POST?
level: easy
| | GET | POST |
| --- | --- | --- |
| Purpose | Read | Create something or perform an action |
| Data goes in | The URL (path and query) | The body |
| Safe (no side effects) | Should be | No |
| Idempotent | Yes | No: repeating may create two orders |
| Cached by browsers and CDNs | Yes, by default | Not normally |
| Bookmarkable, shareable | Yes | No |
| Browser back or refresh | Repeated silently | Browser asks before resending |

Common misconceptions to correct: POST is **not** more secure than GET. Over HTTPS both are encrypted on the wire; the difference is that GET's data lands in URLs, which are logged and stored in history, so sensitive data should go in a body or header. And GET has no fixed size limit, but servers and proxies limit URLs (often around 8 KB), so big data needs a body.

### When should data go in the path, the query string, the body or a header?
level: medium
- **Path**: what identifies the resource. `/users/42/orders/981`.
- **Query string**: options about how to return it. Filtering, sorting, searching, paging: `/orders?status=paid&sort=-date&page=2`. Fine for GET, cacheable, shareable.
- **Body**: the data being created or changed with POST, PUT or PATCH, in the format its `Content-Type` names. Large or structured data, and anything sensitive like a password.
- **Headers**: data about the request rather than the resource: credentials (`Authorization`), content negotiation (`Accept`, `Accept-Language`), caching (`If-None-Match`), tracing (`X-Request-Id`).

Rules of thumb: never put secrets in the path or query, because URLs are logged everywhere; never change state on a GET; and a resource should have one canonical URL, with the query only changing its view.

### What is percent-encoding? When do you use `encodeURIComponent` rather than `encodeURI`?
level: medium
URLs may only contain a limited set of characters, and some characters have jobs: `/` separates path segments, `?` starts the query, `&` and `=` separate pairs, `#` starts the fragment. To use any other character, or a reserved one as plain data, you **percent-encode** it: each UTF-8 byte becomes `%` and two hex digits. A space is `%20`, `&` is `%26`, `é` is `%C3%A9`.

- **Unreserved** characters never need it: letters, digits, `-`, `.`, `_`, `~`.
- **Reserved** ones (`: / ? # [ ] @ ! $ & ' ( ) * + , ; =`) must be encoded when they are data.

In JavaScript:

- `encodeURIComponent(value)` encodes everything except unreserved characters (and `! ' ( ) *`). Use it for **one piece**: a query value or a path segment, so a `/` or `&` inside the value cannot change the URL's structure.
- `encodeURI(url)` keeps the structure characters and only encodes things like spaces. Use it on a **whole URL**, rarely.
- Better still, use `URL` and `URLSearchParams`, which encode correctly for you.

Pitfalls: in a query string `+` means a space (form encoding), but in a path it is a literal plus; and encoding twice turns `%20` into `%2520`.

### What does "HTTP is stateless" mean, and how do web apps keep a user logged in?
level: medium
**Stateless** means each request is complete on its own: the server does not keep any memory of previous requests from this client between them. Two requests from the same browser could even be answered by different servers.

That is a strength: any server can handle any request, which makes scaling and recovering from crashes easy.

To have state anyway, the client **sends it again with every request**:

- **Cookies:** after login, the server sends `Set-Cookie: session=abc`, and the browser attaches `Cookie: session=abc` to every later request. The server looks the session up in a store (memory, Redis, a database).
- **Tokens:** the client stores a token (for example a JWT) and sends `Authorization: Bearer ...`. A signed token can carry the user's identity itself, so the server may not need to look anything up.
- Less commonly, state in the URL (a cart ID in the query) or in hidden form fields.

The protocol stays stateless; the application builds sessions on top of it.

### A call from your frontend to your API fails. How do you find out why?
level: medium
Start from what was actually sent and received, not from the code:

1. **DevTools, Network tab:** find the request. Did it go out at all? To which URL, with which method? Look at its status, request headers (`Content-Type`, `Authorization`), the request body, and the response body, which often names the error.
2. **Read the status class:** no status and a CORS message in the console means the browser blocked reading the response; 4xx means the request is wrong (check the URL, auth and body); 5xx means look at the server logs.
3. **Replay it outside the browser:** "Copy as cURL", then run it with `-v`. If curl works and the browser does not, suspect CORS, cookies or mixed content; if both fail, it is the server or the request.
4. **Check the server side:** its logs for that request (a request ID helps), whether the request reached the app at all or stopped at a proxy (502 and 504 point there).
5. **Check the URL itself:** encoding of the query, a trailing slash, `http` versus `https`, a wrong port or host between environments.

Mention that `fetch` does not throw on 4xx and 5xx, a common reason errors are silently missed.
