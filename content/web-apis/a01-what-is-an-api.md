title: What an API Is

An API is an agreed way for one program to ask another program for data or to do something. On the web it is a set of URLs that take a request and send back a response, almost always as JSON.

## Cheat sheet

| Term | What it means |
| --- | --- |
| API | Application Programming Interface: the agreed requests a program accepts and the responses it gives back |
| Client | The program that asks: a browser, a mobile app, a script, another server |
| Server | The program that answers: it owns the data and the rules |
| Contract | What the API promises: URLs, methods, inputs, outputs, errors. Clients rely on it, so it must not break |
| Library API | Functions you call inside your own program, like `Math.max()` or `fs.readFile()` |
| Web API | Functions you call over the network with HTTP, like `GET https://api.github.com/users/octocat` |
| Endpoint | One URL plus method that does one job, like `GET /v1/weather` |
| Request | Method, URL, headers and an optional body, sent by the client |
| Response | Status code, headers and an optional body, sent back by the server |
| JSON | JavaScript Object Notation: the text format almost every web API uses for data |
| JSON types | string, number, boolean, null, array, object. No dates, no comments, no trailing commas |
| curl | A command-line tool for sending HTTP requests: `curl -i URL` |
| `fetch` | The browser's (and Node's) built-in function for sending HTTP requests from JavaScript |
| Public / private / partner | Open to anyone with a key / only your own apps / chosen companies under a contract |
| Styles | REST (resources and HTTP), GraphQL (one query endpoint), gRPC (binary, fast, typed), SOAP (XML envelopes), webhooks (the server calls you) |

> remember Words first: a **program** is any running code: an app on your phone, a website's code in your browser, or code on a computer in a data centre. A **network** is how computers send each other bytes. **HTTP** is the language those bytes are written in on the web (see [HTTP](#f04)). A **header** is one `Name: value` line of extra information sent with a request or response. A **body** is the main content after the headers, such as a JSON document. **Parse** means read text and turn it into data a program can use.

## What an API is

Think of a restaurant. You do not walk into the kitchen and cook. You read the **menu**, tell the waiter what you want in the way the menu allows, and get a dish back. You never learn the recipe or see the fridge.

An **API** is the menu and the waiter for a program:

- The **client** is the program that wants something (the diner).
- The **server** is the program that has the data and does the work (the kitchen).
- The **API** is the list of things the client may ask for, exactly how to ask, and what will come back.

So when a weather app on your phone shows "Oslo, 4°C", the app did not measure anything. It sent a request to a weather company's API, and the API sent back the numbers.

Why build software this way?

- **Separation:** the app team and the server team can work apart. The app only needs to know the API, not the database or the code behind it.
- **Many clients, one server:** the website, the iPhone app, the Android app and partner companies all use the same API.
- **Safety:** clients can only do what the API allows. They never touch the database directly, so the server can check every request.
- **Change behind the wall:** the server can switch databases or rewrite its code, and no client notices, as long as the API stays the same.

That last point is why an API is called a **contract**. It is a promise: "send me this, and I will send you that". Clients are built on that promise. If the server renames a field from `temp` to `temperature`, every app reading `temp` breaks at once, even though the server "only renamed a field". Changing an API safely is a whole topic of its own ([versioning](#a08), later in this part).

> tip Say it in one sentence: an API is a contract that lets one program use another program's data or features without knowing how it works inside.

### A weather app shows today's temperature in Pune. Where does the number most likely come from?
level: easy
options: The phone measures it with a sensor | The app sends a request to a weather service's API and shows the number in the response | The app downloads the weather service's whole database | The phone's operating system knows the weather
answer: b
1. Phones have no thermometer for outdoor weather, and no app downloads a whole database to show one number.
2. The app (the client) sends a request like `GET /v1/weather?city=Pune` to the weather company's server.
3. The server looks the number up and sends it back, usually as JSON. The app only shows it.

### A team renames the JSON field `temp` to `temperature` in their API response. Nothing else changes. What happens?
level: medium
options: Nothing, because the value is the same | Only new apps are affected | Every client that reads `temp` breaks, because the contract changed | The server rejects old requests
answer: c
1. Clients were written against the contract, and the contract said the field is called `temp`.
2. After the rename, `response.temp` is missing, so old apps show nothing or crash.
3. The requests are still accepted, so the failure is silent on the server side, which makes it worse.
why: Renaming or removing a field is a breaking change. Adding a new field is usually safe.

## Library APIs and web APIs

The word API is older than the web. Any set of functions one piece of code offers to another is an API.

| | Library API | Web API |
| --- | --- | --- |
| Where the code runs | Inside your own program | On another computer, over the network |
| How you call it | A function call: `Math.max(3, 7)` | An HTTP request: `GET /v1/weather?city=Oslo` |
| How fast | Nanoseconds | Milliseconds to seconds |
| Can it fail on its own? | Rarely | Often: the network drops, the server is down or slow |
| Data in and out | Values in memory | Text over the wire, usually JSON |
| Examples | The browser's `localStorage`, Node's `fs`, a charting library | GitHub API, Stripe, Google Maps, your own backend |

This book is about **web APIs**. When people say "the API" in a backend interview, they almost always mean a web API: a server that answers HTTP requests.

> trap Not the same thing: the browser's built-in features (`fetch`, `localStorage`, the DOM) are also called "Web APIs" in documentation. Those are library APIs that live in the browser. A web API in the sense of this book lives on a server.

### Which of these is a call to a web API, not a library API?
level: easy
options: `JSON.parse(text)` | `fs.readFileSync("a.txt")` | `fetch("https://api.github.com/users/octocat")` | `Math.round(4.6)`
answer: c
1. `JSON.parse`, `fs.readFileSync` and `Math.round` all run inside your own program. They are library functions.
2. `fetch` with that URL sends an HTTP request across the network to GitHub's servers, and GitHub's code answers it.
3. So only the `fetch` call uses a web API (`fetch` itself is a library function that sends the request).

## A request and a response

Every web API call is one **request** from the client and one **response** from the server, both written in HTTP. A request has four parts:

| Part | What it says | Example |
| --- | --- | --- |
| Method | What you want to do | `GET` (read), `POST` (create), `PUT`, `PATCH`, `DELETE` |
| URL | Which thing you mean | `https://api.weather.example/v1/weather?city=Oslo` |
| Headers | Extra facts about the request | `Accept: application/json`, `Authorization: Bearer ...` |
| Body | Data you send (optional) | `{"city": "Oslo"}` on a `POST` |

A response has three:

| Part | What it says | Example |
| --- | --- | --- |
| Status code | Did it work, and if not, why | `200 OK`, `201 Created`, `404 Not Found`, `500 Internal Server Error` |
| Headers | Extra facts about the response | `Content-Type: application/json`, `Cache-Control: max-age=60` |
| Body | The data | `{"city": "Oslo", "temp": 4}` |

Here is a real exchange, exactly as it travels:

```http request
GET /v1/weather?city=Oslo&units=metric HTTP/1.1
Host: api.weather.example
Accept: application/json
X-Api-Key: k_demo_7f3a
```

```http response
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: max-age=600

{"city": "Oslo", "temp": 4, "unit": "C", "sky": "cloudy"}
```

The URL itself has parts worth naming, because API docs use these words:

- `https://` is the **scheme** (always HTTPS for a real API).
- `api.weather.example` is the **host**.
- `/v1/weather` is the **path**: which endpoint.
- `?city=Oslo&units=metric` is the **query string**: named options, split by `&`.

Step through what happens between pressing a button and seeing the number:

```sim flow
title=one API call, from tap to screen
parties=App|API server|Database
steps=App: user taps Oslo :: The app builds a request from what the user chose.|App>API server: GET /v1/weather?city=Oslo :: The request goes over HTTPS. DNS, TCP and TLS happen first (see the fundamentals chapters).|API server: checks the API key :: Who is asking? Are they allowed? Over their limit? Bad requests stop here with a 4xx status.|API server>Database: weather for Oslo? :: The server uses its own storage. The client never sees this step or knows what database it is.|Database>>API server: 4, cloudy, 5.2 :: Raw data, in the database's own shape.|API server: builds JSON :: The server turns its data into the shape the contract promises.|API server>>App: 200 OK + JSON :: Status, headers and body come back together.|App: parses and shows 4°C :: The app reads the JSON and draws the screen.
```

### A response comes back as `HTTP/1.1 404 Not Found` with a JSON body. Which part tells the client the call failed?
level: easy
options: The `Content-Type` header | The status code 404 | The JSON body | The HTTP version
answer: b
1. The **status code** is the server's one-number summary of what happened. Codes from 400 up mean it failed.
2. The body may explain the error, but its shape differs between APIs, so code should check the status first.
3. `Content-Type` only says the body is JSON, and the version says which HTTP is spoken.

### In `https://api.shop.example/v2/products?category=shoes&sort=price`, what is `/v2/products`?
level: easy
options: The host | The query string | The scheme | The path
answer: d
1. `https` is the scheme and `api.shop.example` is the host: which server.
2. `/v2/products` is the path: which endpoint on that server.
3. `?category=shoes&sort=price` is the query string: options for that endpoint.

## JSON: the shape of the data

Requests and responses are text. To send a list of users as text, both sides must agree on a format. Today that is almost always **JSON** (JavaScript Object Notation). It looks like JavaScript, but it is a separate, stricter format that every language can read and write.

```json a user, as an API might send it
{
  "id": 42,
  "name": "Asha Rao",
  "email": "asha@example.com",
  "active": true,
  "balance": 1250.5,
  "manager": null,
  "tags": ["admin", "beta"],
  "address": {
    "city": "Pune",
    "pin": "411001"
  }
}
```

JSON has exactly six kinds of value:

| Type | Written as | Example |
| --- | --- | --- |
| string | text in **double** quotes | `"Asha"` |
| number | digits, optional `.` and `e` | `42`, `1250.5`, `-3`, `1e6` |
| boolean | `true` or `false` | `true` |
| null | `null`: "no value" | `null` |
| array | an ordered list in `[ ]` | `["admin", "beta"]` |
| object | `"key": value` pairs in `{ }` | `{"city": "Pune"}` |

Arrays and objects can hold each other to any depth. That is **nesting**: the user above holds an `address` object, and a list of orders could hold items, each with a product object.

The strict rules that trip people up:

- Keys must be strings in **double quotes**: `{"id": 1}`, never `{id: 1}` or `{'id': 1}`.
- No comma after the last item.
- No comments.
- No dates, no `undefined`, no functions. Dates travel as strings, by convention in ISO 8601: `"2026-03-01T09:30:00Z"`.
- Numbers have no quotes. `"42"` is a string, `42` is a number, and they are different to a strict client.

Break this JSON in the ways people really do, and see what a parser makes of it:

```sim a01-json
mistake=none
```

In JavaScript, two functions turn JSON text into data and back:

```js json.js
const text = '{"id": 42, "tags": ["admin"]}';
const user = JSON.parse(text);          // text -> object; throws SyntaxError if the text is not valid JSON
console.log(user.tags[0]);              // "admin"
const back = JSON.stringify(user);      // object -> text: '{"id":42,"tags":["admin"]}'
```

> trap Large numbers: JSON numbers have no size limit, but JavaScript stores them as 64-bit floats, so an ID like `9007199254740993` silently becomes `9007199254740992`. That is why APIs such as Twitter's and Discord's send big IDs as strings (`"id_str"`).

### Which of these is valid JSON?
level: easy
options: `{name: "Asha"}` | `{"name": 'Asha'}` | `{"tags": ["a", "b"],}` | `{"name": "Asha", "age": null}`
answer: d
sim: a01-json mistake=key
1. `{name: "Asha"}` has a bare key; JSON keys must be strings in double quotes.
2. `'Asha'` uses single quotes; JSON strings need double quotes.
3. `["a", "b"],}` has a comma after the last item, which JSON forbids.
4. `{"name": "Asha", "age": null}` follows every rule. `null` is one of JSON's six types.

### An API returns `{"count": "12"}`. Your code does `data.count + 1` and shows `121`. What went wrong?
level: medium
options: The server sent the number as a string, so `+` joined text instead of adding | `JSON.parse` cannot read numbers | The response was not JSON | JavaScript cannot add to object fields
answer: a
1. `"12"` in quotes is a JSON string, not a number.
2. In JavaScript, `"12" + 1` joins the text and gives `"121"`.
3. The fix belongs on the server (send `12`), or the client converts it: `Number(data.count) + 1`.
why: Types are part of the contract. A number in quotes is a string.

### How should an API send the moment an order was placed?
level: medium
options: As a JSON date type | As a number of days since 1900 | As a string in ISO 8601 format, like `"2026-03-01T09:30:00Z"` | As a JavaScript `Date` object
answer: c
1. JSON has no date type, and a `Date` object is JavaScript-only, so neither can be sent.
2. Days since 1900 is a spreadsheet habit that no client would expect.
3. The common convention is an ISO 8601 string with a time zone (`Z` means UTC). Every language can parse it and it sorts correctly as text.

## Your first request: curl, fetch and Postman

You do not need an app to call an API. Three tools cover almost everything.

**curl** sends a request from the terminal and prints the response. It is on every Mac, Linux machine and modern Windows:

```bash calling real public APIs with curl
curl https://api.github.com/users/octocat                 # GET, print the body
curl -i https://api.github.com/users/octocat              # -i: show the status line and headers too
curl -s https://jsonplaceholder.typicode.com/todos/1      # -s: silent, no progress bar
curl -X POST https://jsonplaceholder.typicode.com/posts \
  -H "Content-Type: application/json" \
  -d '{"title": "hello", "userId": 1}'                    # a POST with a JSON body
curl --json '{"title": "hello"}' https://jsonplaceholder.typicode.com/posts   # curl 7.82+: same, shorter
```

**fetch** does the same from JavaScript, in the browser or in Node 18 and later:

```js first-call.js
const res = await fetch("https://api.github.com/users/octocat", {
  headers: { Accept: "application/json" },
});
if (!res.ok) throw new Error(`API said ${res.status}`);   // fetch does NOT throw on 404 or 500
const user = await res.json();                             // parse the JSON body
console.log(user.login, user.public_repos);
```

```js create.js
const res = await fetch("https://jsonplaceholder.typicode.com/posts", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ title: "hello", userId: 1 }),
});
console.log(res.status);          // 201
console.log(await res.json());    // { title: "hello", userId: 1, id: 101 }
```

**Postman** (or Insomnia, Bruno, or the REST client in your editor) is a desktop app for the same job with buttons: pick a method, type a URL, add headers and a body, press Send, and read the response in a panel. It also saves requests in collections and keeps variables like `{{baseUrl}}` and `{{token}}`, which makes it the usual way teams share and try out an API.

> trap fetch and errors: `fetch` only rejects when the request could not be sent at all (no network, DNS failure, CORS block). A `404` or `500` still **resolves** with `res.ok === false`. Forgetting to check `res.ok` is one of the most common bugs in front-end code.

Now play with a pretend weather API. Change the city, the units and the key, and watch what the server sends back:

```sim a01-weather
city=Oslo
```

### `curl https://api.example.com/users/7` prints only `{"id":7}`. How do you also see the status code and headers?
level: easy
options: `curl -s` | `curl -i` | `curl -X GET` | `curl -d`
answer: b
1. `-i` (include) prints the status line and response headers before the body.
2. `-s` only hides the progress bar, `-X GET` sets the method (already the default), and `-d` sends a body.
why: Use `-v` (verbose) to see the request headers too, and the TLS handshake.

### This code shows "Loaded!" even when the API returns 500. Why? `const r = await fetch(url); const d = await r.json(); show("Loaded!")`
level: medium
options: `fetch` turns every 500 into a 200 | `r.json()` always succeeds | The server is lying about the status | `fetch` only fails on network errors; a 500 still resolves, so the code must check `r.ok` or `r.status`
answer: d
sim: a01-weather city=Atlantis
1. `fetch` resolves as soon as any HTTP response arrives, whatever its status.
2. If the 500 response has a JSON error body, `r.json()` parses it happily too.
3. So nothing throws and "Loaded!" shows. Add `if (!r.ok) throw new Error(r.status)` before using the data.

## Reading a response

When a call does not do what you expect, read the response in this order:

1. **Status code first.** `2xx` worked, `4xx` means your request is wrong (bad input, no key, not allowed, not found), `5xx` means the server failed. See [status codes](#a04).
2. **`Content-Type` next.** Is the body really `application/json`? An HTML page with a 200 status often means you hit a login page or the wrong URL.
3. **Then the body.** On success, find the fields you need. On failure, a good API explains what went wrong and how to fix it.
4. **Then other headers** that matter for the next call: `Location` (where a new thing was created), `Retry-After` (how long to wait), `RateLimit-Remaining`, `ETag` (for caching).

```http a failed call, worth reading carefully
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.shop.example/errors/validation",
  "title": "Your request has invalid fields",
  "status": 422,
  "errors": [{ "field": "email", "message": "must be a valid email address" }]
}
```

That response tells you everything: the request was understood (not a `400`), one field is wrong, which one and why.

### You call an API with fetch and `res.json()` throws "Unexpected token '<'". What is the most likely cause?
level: medium
options: The response body is HTML, not JSON, for example an error page or a login page | The JSON has a trailing comma | The server is down | The status code is 200
answer: a
1. `<` is the first character of `<!doctype html>` or `<html>`, so the body is HTML.
2. That happens when the URL is wrong, a proxy or gateway returns its own error page, or you were redirected to a login page.
3. Check the status code and the `Content-Type` header before parsing. A trailing comma gives a different error.

## Public, private and partner APIs

Who is allowed to call an API decides how it is built:

| Kind | Who calls it | Examples | What it needs |
| --- | --- | --- | --- |
| Public (open) | Any developer who signs up | GitHub, Stripe, OpenWeather, Google Maps | Great docs, API keys, rate limits, careful versioning, billing |
| Private (internal) | Only your own apps and services | Your app's backend, one microservice calling another | Speed of change; still needs auth, since the network is not a wall |
| Partner | Chosen companies under a contract | A bank's API for a payment app, an airline's API for travel sites | Contracts, stronger auth (often mutual TLS), audit logs |

> trap Private is not secret: a "private" API used by your mobile app is visible to anyone who watches the app's traffic. Never trust that only your app will call it. Check auth and input on every endpoint as if it were public.

### Your mobile app talks to your own backend, and only your app is supposed to use it. Which is true?
level: hard
options: Anyone can see the endpoints by watching the app's traffic, so every endpoint still needs auth and input checks | It is private, so it does not need authentication | Hiding the URLs in the app's code keeps it safe | Only partner APIs need rate limits
answer: a
1. A mobile app runs on the user's phone, so its requests can be read with a proxy tool in minutes.
2. Anything the app can call, an attacker can call with curl, with any input they like.
3. So "private" means "not documented for outsiders", not "unreachable". Authentication, authorisation, validation and rate limits are still required.

## API styles in one line each

Not every web API looks the same. These are the styles you will hear about, covered in [REST](#a02) and [Beyond REST](#a15) later in this part:

| Style | In one line | Looks like |
| --- | --- | --- |
| REST | Resources at URLs, acted on with HTTP methods, usually JSON | `GET /users/42`, `DELETE /orders/7` |
| GraphQL | One endpoint; the client sends a query naming exactly the fields it wants | `POST /graphql` with `{ user(id: 42) { name } }` |
| gRPC | Calls typed functions on a server with compact binary messages over HTTP/2 | `UserService.GetUser({id: 42})`, defined in a `.proto` file |
| SOAP | An older XML-based protocol with strict envelopes and a WSDL contract | `POST` an XML `<soap:Envelope>` |
| Webhooks | Reversed: the server calls **your** URL when something happens | Stripe sends `POST /hooks/stripe` "payment succeeded" |

Rough guide to when each fits: REST for most public and web APIs, GraphQL when many different screens need different slices of related data, gRPC for fast service-to-service calls inside a company, SOAP when an older bank or government system requires it, and webhooks whenever you would otherwise poll ("is it done yet?") over and over.

### You want to know the moment a customer's payment succeeds at a payment provider, without asking every few seconds. What do you use?
level: medium
options: GraphQL | gRPC | A webhook | SOAP
answer: c
1. Asking again and again (polling) wastes requests and still notices late.
2. A webhook reverses the direction: you give the provider a URL, and it sends a `POST` to it when the payment succeeds.
3. GraphQL, gRPC and SOAP are all styles where the client asks, so they would still need polling for this.

### Two internal services exchange millions of small messages a minute and both teams use the same schema file. Which style fits best?
level: hard
options: SOAP, because it has a strict contract | gRPC, because it sends compact typed binary messages over HTTP/2 | Webhooks, because they push data | GraphQL, because the client picks fields
answer: b
1. Inside a company, speed and a shared typed contract matter more than browser-friendliness.
2. gRPC defines services in `.proto` files, generates client and server code, and sends small binary messages over long-lived HTTP/2 connections.
3. SOAP has a contract but its XML is large and slow; GraphQL and webhooks solve different problems.

## Interview questions

### What is an API? Explain it to someone non-technical, then technically. *
level: easy
**Simply:** an API is a menu and a waiter for a program. It lists what you can ask for and how to ask, and brings back the result, without letting you into the kitchen.

**Technically:** an API (Application Programming Interface) is a defined contract through which one piece of software uses another's data or functions without knowing its internals. It specifies:

- the operations offered (for a web API: URLs and HTTP methods),
- the inputs each takes (path, query, headers, body) and their types,
- the outputs (status codes, response bodies) and the errors.

Then the part interviewers like: **why** it matters. An API separates the client from the implementation, so the server can change its database or code freely, many clients (web, iOS, Android, partners) share one backend, and every access goes through one place where it can be checked, logged and rate limited. The cost is that the contract must stay stable: breaking it breaks every client at once.

### What happens when a client calls a REST API, from start to finish? *
level: medium
Walk through it in order:

1. The client builds a request: method (`GET`), URL (`https://api.example.com/v1/users/42`), headers (`Accept: application/json`, `Authorization: Bearer ...`), and a body if needed.
2. **DNS** turns `api.example.com` into an IP address; a **TCP** connection (or QUIC for HTTP/3) is opened; **TLS** encrypts it.
3. The request usually passes a **load balancer** or **API gateway**, which may handle TLS, rate limits and routing.
4. The application server **authenticates** the caller (who are you), **authorises** the action (may you do this), and **validates** the input.
5. It runs the business logic, reading or writing the **database**, maybe calling other services or a cache.
6. It serialises the result to **JSON** and sends a response: status code (`200`), headers (`Content-Type`, `Cache-Control`), body.
7. The client checks the status, parses the JSON and uses the data. The connection is kept open for the next request.

Good follow-ups to mention: where caching can short-circuit this (browser, CDN, server cache), and which step returns which error (`401` at auth, `403` at authorisation, `422` at validation, `500` or `503` when the server or database fails).

### What is the difference between a library API and a web API?
level: easy
Both are contracts for using someone else's code. The difference is **where that code runs**.

| | Library API | Web API |
| --- | --- | --- |
| Runs | In your process | On another machine |
| Called with | A function call | An HTTP request over the network |
| Speed | Nanoseconds | Milliseconds or more |
| Failure | Exceptions from bad input | Plus timeouts, dropped connections, outages, rate limits |
| Data | In-memory values | Serialised text, usually JSON |
| Upgrades | You choose when to update the library | The provider changes it under you; you rely on versioning |

The practical consequences of a web API: always set timeouts, retry carefully (only what is safe to repeat, see [idempotency](#a03)), handle every status code, and never assume the call succeeded.

### What is JSON, and what are its data types and limits?
level: easy
JSON (JavaScript Object Notation) is a text format for structured data, defined in RFC 8259. It is language-independent, human-readable and the default body format of web APIs.

Six value types: **string** (double quotes), **number**, **boolean**, **null**, **array** (`[ ]`), **object** (`{ }` with string keys). Arrays and objects nest to any depth.

Limits worth naming:

- No date type: send ISO 8601 strings (`"2026-03-01T09:30:00Z"`).
- No comments, no trailing commas, no single quotes, no `undefined`, no `NaN` or `Infinity`.
- No binary data: send it base64-encoded, or better, as a separate file upload or URL.
- Numbers above 2^53 lose precision in JavaScript, so large IDs go as strings.
- Duplicate keys are allowed by the grammar but handled differently by parsers; avoid them.

Alternatives exist for other needs: XML (older, SOAP), Protocol Buffers (binary, gRPC), MessagePack and CBOR (binary JSON-like).

### How would you test an API endpoint by hand?
level: easy
I would start with **curl**, because it shows the raw truth with no client code in the way:

```bash
curl -i https://api.example.com/v1/users/42 -H "Authorization: Bearer $TOKEN"
curl -i -X POST https://api.example.com/v1/users \
  -H "Authorization: Bearer $TOKEN" --json '{"name": "Asha", "email": "asha@example.com"}'
curl -v https://api.example.com/v1/health      # request headers and TLS details too
```

Then **Postman** or Insomnia for anything repeated: saved requests in a collection, environment variables for the base URL and token, and tests on the response (status is 201, body has an `id`).

What I check on each call: the status code is the right one, the `Content-Type`, the body shape against the docs, the error cases (missing auth gives `401`, bad input gives `400` or `422`, unknown ID gives `404`), and headers like `Location` and `Cache-Control`. For automated tests I would use the same requests in code, for example with `supertest` in Node.

### What are the main API styles, and when would you pick each? *
level: medium
| Style | How it works | Pick it when |
| --- | --- | --- |
| **REST** | Resources at URLs, standard HTTP methods and status codes, usually JSON | Most public and web APIs: simple, cacheable, every tool understands it |
| **GraphQL** | One endpoint, a typed schema, the client asks for exactly the fields it needs | Many client screens need different slices of related data; avoiding over-fetching and many round trips on mobile |
| **gRPC** | Typed services in `.proto` files, binary Protocol Buffers over HTTP/2, streaming | Fast internal service-to-service calls; polyglot microservices with generated clients |
| **SOAP** | XML envelopes, a WSDL contract, WS-* standards | Integrating with older enterprise, bank or government systems that require it |
| **Webhooks** | The provider sends an HTTP `POST` to your URL when an event happens | Reacting to events (payment done, push to a repo) without polling |

Trade-offs an interviewer will push on: REST is easy to cache over HTTP but can need several calls per screen; GraphQL fixes that but makes caching, rate limiting and query cost harder; gRPC is fast but not directly callable from a browser without a proxy (gRPC-Web); webhooks need signature checks, retries and idempotent handlers because they can arrive twice or out of order.

### What is the difference between public, private and partner APIs?
level: medium
- **Public** APIs are open to any developer who signs up (Stripe, GitHub). They need the best docs, API keys or OAuth, rate limits and quotas, and very careful versioning, because you cannot ask thousands of unknown clients to upgrade.
- **Private** (internal) APIs are used only by your own front ends and services. You can change them faster because you control every client, but they still need authentication and validation: a mobile app's API is visible to anyone who inspects its traffic.
- **Partner** APIs are offered to chosen companies under a contract (a bank's payment API for a fintech app). They usually add stronger auth such as mutual TLS or signed requests, allow-listed IPs, SLAs and audit logs.

The key point: the label is about who is **meant** to call it, not about who **can**. Security must never depend on an API being unknown.

### Why must an API contract stay stable, and what counts as a breaking change?
level: hard
Clients are compiled, shipped and installed against the contract. A mobile app version may live on phones for years, and partners deploy on their own schedule. If the contract changes under them, they break in production, and you cannot fix their code.

**Breaking** (needs a new version or a long migration):

- removing or renaming a field, endpoint or query parameter;
- changing a field's type (`"12"` to `12`) or meaning (cents to rupees);
- making an optional input required, or adding a new required one;
- changing status codes or the error format clients rely on;
- tightening validation so requests that used to work now fail.

**Usually safe** (additive):

- adding a new endpoint, an optional parameter, or a new field in a response (clients must ignore unknown fields);
- adding a new value to an enum is risky: safe only if clients were told to expect unknown values.

How teams manage it: version the API (`/v1/`, or a header), announce deprecations with the `Deprecation` and `Sunset` headers, run old and new side by side, watch which clients still call the old version, and use contract tests or an OpenAPI diff in CI to catch accidental breaks.
