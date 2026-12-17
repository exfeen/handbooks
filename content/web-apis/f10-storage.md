title: Browser Storage: Where a Web App Keeps Its Data

A web app can keep data in the browser in half a dozen places, from a variable that is gone on reload to a database that holds gigabytes for offline use. They differ in how long the data lives, who can see it, how much fits, and whether it travels to the server, and choosing wrong costs you speed or security.

## Cheat sheet

| Store | Lives until | Scope | Size | API | Sent to server | Readable by JS |
| --- | --- | --- | --- | --- | --- | --- |
| JS variable (memory) | reload or close | one page | RAM | sync | no | yes |
| `sessionStorage` | the tab closes | one origin, one tab | about 5 MB | sync, strings | no | yes |
| `localStorage` | deleted | one origin, all tabs | about 5 MB | sync, strings | no | yes |
| IndexedDB | deleted or evicted | one origin | a share of the disk, often GBs | async, objects | no | yes |
| Cache Storage | deleted or evicted | one origin | shares the IndexedDB quota | async, responses | no | yes |
| Cookie | its expiry | domain and path | about 4 KB each | `document.cookie` | **yes, every request** | yes, unless `HttpOnly` |

> remember Words first: an **origin** is scheme plus host plus port, so `https://app.shop.com` and `https://www.shop.com` are different origins. **Synchronous** (sync) means the code waits until the work is done, freezing the page meanwhile; **asynchronous** (async) means it carries on and gets the result later. A **quota** is how much an origin may store. **Eviction** is the browser deleting stored data to free disk space. A **service worker** is a script the browser runs in the background for a site, able to answer the site's requests itself. **XSS** is an attacker's script running inside your page (see [XSS](#s03)).

## Why keep data in the browser

Data kept in the browser is **fast** (no round trip), **works offline**, and **saves the server work**. Typical uses: a dark mode setting, a half-written form, a shopping cart before sign-in, cached API results, a whole offline copy of an app.

One rule governs everything in this chapter:

> trap The browser is not a safe: everything stored in the browser belongs to the user, who can read and change it in developer tools, and to **any script running on your page**, including one injected through an XSS hole. Never trust what comes back from it, and never put a secret in it.

## The origin decides who sees what

Every store except cookies is locked to one **origin**. A page on `https://app.shop.com` gets its own `localStorage`, IndexedDB and Cache Storage, and no other origin can read them: not `https://www.shop.com`, not `http://app.shop.com` (a different scheme), not `https://app.shop.com:8443` (a different port). This is the browser's **same-origin policy** applied to storage.

Cookies follow older, looser rules: they are scoped by **domain and path** (see [Cookies](#f08)), so a cookie with `Domain=shop.com` is shared across subdomains and schemes unless `Secure` says otherwise.

Browsers now go one step further with **storage partitioning**: an iframe from `widget.com` embedded on `news.com` gets a separate storage from the same iframe embedded on `shop.com`, so embedded third parties cannot use storage to track people across sites.

### `https://app.shop.com` saves `localStorage.setItem("cart", "3 items")`. Can a script on `https://www.shop.com` read it?
level: easy
options: Yes, they are the same site | Only if the user allows it | No, they are different origins, and localStorage belongs to one origin | Yes, if both use HTTPS
answer: c
sim: f10-scope then=subdomain
1. localStorage is scoped to the origin: scheme, host and port together.
2. `app.shop.com` and `www.shop.com` have different hosts, so they are different origins, even though they are the same site.
3. To share between them, use a cookie with `Domain=shop.com`, or send the data through the server, or use `postMessage` between windows.

## localStorage and sessionStorage

The two **Web Storage** stores share one simple API: keys and values, both strings.

```js the Web Storage API
localStorage.setItem("theme", "dark");
localStorage.getItem("theme");                 // "dark"
localStorage.getItem("missing");               // null
localStorage.removeItem("theme");

// only strings: turn objects into JSON and back
localStorage.setItem("prefs", JSON.stringify({ lang: "en", size: 16 }));
const prefs = JSON.parse(localStorage.getItem("prefs") ?? "{}");

// another tab of the same origin changed something
window.addEventListener("storage", (e) => console.log(e.key, e.oldValue, e.newValue));
```

| | `localStorage` | `sessionStorage` |
| --- | --- | --- |
| Lives | until deleted, across restarts | until the tab is closed; survives reloads |
| Shared between tabs | yes, every tab of the origin | no, each tab has its own |
| Size | about 5 MB per origin | about 5 MB per origin |

Things that trip people up:

- **Everything is a string.** `setItem("n", 5)` stores `"5"`, and storing an object without `JSON.stringify` saves the useless text `"[object Object]"`.
- **It is synchronous.** Every read and write waits for the disk on the page's main thread. Small values are fine; large or frequent ones make the page stutter.
- **It can fail.** When full, `setItem` throws a `QuotaExceededError`; wrap writes in `try`.
- The `storage` event fires in **other** tabs of the same origin, not in the tab that made the change. It is an easy way to sync tabs (logging out everywhere at once, for example); `BroadcastChannel` is the more general tool.
- `sessionStorage` belongs to the tab: open the site in a new tab and it starts empty. Only "Duplicate tab" copies it.

### What does this print? `localStorage.setItem("count", 5); console.log(typeof localStorage.getItem("count"));`
level: easy
options: `"string"` | `"number"` | `"object"` | `"undefined"`
answer: a
1. Web Storage keeps keys and values as strings only.
2. `setItem("count", 5)` turns the number into the string `"5"`.
3. So `getItem` returns `"5"`, and `typeof` gives `"string"`. Use `Number(...)` or `JSON.parse(...)` when reading.

### A form saves its draft in `sessionStorage`. The user opens the same form in a second tab. What does the second tab see?
level: easy
options: The same draft | The draft, but read-only | An error | An empty form: each tab has its own sessionStorage
answer: d
sim: f10-scope then=new-tab
1. `sessionStorage` is scoped to the origin and to one tab.
2. A new tab starts with its own, empty `sessionStorage`.
3. That is a feature here: two tabs can hold two different drafts without overwriting each other. With `localStorage` they would share one.

### A developer saves `localStorage.setItem("user", { name: "Asha" })` and later reads it back. What do they get?
level: medium
options: `{ name: "Asha" }` | `"Asha"` | `"[object Object]"` | `null`
answer: c
1. `setItem` turns its value into a string.
2. An object turned into a string with no `JSON.stringify` becomes `"[object Object]"`.
3. The name is lost. Save with `JSON.stringify(user)` and read with `JSON.parse(...)`.

### A page writes a large JSON blob to `localStorage` every time the user types a letter, and typing feels laggy. Why?
level: medium
options: localStorage is synchronous, so each write blocks the main thread | localStorage sends each write to the server | localStorage is limited to one write per second | The browser encrypts every write
answer: a
1. Every `setItem` waits for the value to be written before the next line runs.
2. That happens on the main thread, which also handles typing and drawing, so a big write on every key press freezes the page each time.
3. Fixes: write less often (debounce), store less, or move to IndexedDB, which is asynchronous.

## IndexedDB: a real database in the browser

**IndexedDB** is a transactional database of **objects**, built into every browser:

- stores objects, arrays, dates, `Blob`s and files (not just strings);
- holds far more than Web Storage: a share of the free disk, commonly gigabytes;
- **asynchronous**, so it never freezes the page;
- has **indexes** to look things up by other fields, and **transactions** so a group of writes all happen or none do;
- works in **web workers** and service workers, where `localStorage` is not available.

```js saving and reading with IndexedDB
const open = indexedDB.open("shop", 1);           // database name, version

open.onupgradeneeded = () => {                    // first run, or a new version: create the structure
  const db = open.result;
  const products = db.createObjectStore("products", { keyPath: "id" });
  products.createIndex("byCategory", "category");
};

open.onsuccess = () => {
  const db = open.result;
  const tx = db.transaction("products", "readwrite");
  tx.objectStore("products").put({ id: 7, name: "Kettle", category: "kitchen", price: 1499 });
  tx.oncomplete = () => {
    const get = db.transaction("products").objectStore("products").get(7);
    get.onsuccess = () => console.log(get.result.name);   // "Kettle"
  };
};
```

The raw API is event-based and wordy, so most apps use a small wrapper such as `idb` (promises) or Dexie. For storing files, there is also the **Origin Private File System** (`navigator.storage.getDirectory()`), a fast private file system per origin.

### An offline field app must keep 80 MB of customer records on the device and search them by city. Which store fits?
level: easy
options: localStorage | sessionStorage | Cookies | IndexedDB
answer: d
sim: f10-pick job=offline
1. Cookies hold about 4 KB, and Web Storage about 5 MB of strings, so 80 MB does not fit.
2. IndexedDB holds a large share of the disk, stores objects directly, and an index on `city` makes the search fast.
3. Being asynchronous, it does not freeze the app while reading many records.

## Cache Storage and service workers

**Cache Storage** (`caches`) stores whole HTTP **request and response pairs**. On its own it is just a store; together with a **service worker**, which can intercept every request the page makes, it lets an app load with no network at all. This is how **Progressive Web Apps** work offline.

```js sw.js a service worker that caches the app shell
const CACHE = "app-v3";
const SHELL = ["/", "/app.css", "/app.js", "/offline.html"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener("fetch", (event) => {
  // cache first, then the network
  event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request)));
});
```

```js app.js
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
```

> tip Two caches, two jobs: the browser's **HTTP cache** follows `Cache-Control` headers by itself, and you do not control it from code (see [Caching](#f11)). **Cache Storage** is yours: nothing goes in or comes out unless your code says so, and nothing expires on its own. Name caches by version (`app-v3`) and delete old ones in the service worker's `activate` event.

### You want your app's HTML, CSS and JavaScript to load with no network connection. What do you use?
level: easy
options: localStorage holding the files as strings | A service worker serving them from Cache Storage | A cookie for each file | sessionStorage
answer: b
sim: f10-pick job=files
1. Something must answer the page's requests when the network is gone: that is a service worker's `fetch` handler.
2. It answers with responses saved in Cache Storage, which stores real HTTP responses with their headers.
3. Strings in localStorage cannot be served as files, and cookies are far too small.

## Cookies and memory as storage

**Cookies** can store data too, but they are a poor general store: about 4 KB each, and every matching cookie rides along on **every request** to the server, images included. Use them for what needs to reach the server, like a session ID, and nothing else. Their unique strength is `HttpOnly`: the one place a script on the page cannot read.

**Memory** (variables, a state library like Redux or Zustand, a framework's store) is the fastest place of all and disappears on reload. It is the right home for state you can rebuild, and a reasonable place for a short-lived access token, which then never sits where a later script could find it on disk.

Move between the situations and see which stores still hold the value:

```sim f10-scope
then=reload
```

### A value saved in each store by `https://app.shop.com`. The user quits the browser (no tab restore) and opens the site again. Which still has it?
level: medium
options: sessionStorage and a session cookie | A JS variable | localStorage, IndexedDB and a cookie with Max-Age | Nothing, browsers clear storage on quit
answer: c
sim: f10-scope then=restart
1. Memory is gone with the process, and sessionStorage and session cookies end with the browser session.
2. localStorage, IndexedDB, Cache Storage and persistent cookies are written to disk and survive.
3. With tab restore switched on, browsers bring back sessionStorage and session cookies too, so do not count on them ending.

## How much fits, and when the browser deletes it

Each origin gets a **quota**. `localStorage` and `sessionStorage` have a fixed limit of about 5 MB. IndexedDB, Cache Storage and the Origin Private File System share a much larger one, a portion of the free disk: Chrome lets an origin use up to about 60% of the disk, Firefox up to about 10 GB by default, and Safari a similar large share.

```js asking how much you use and have
const { usage, quota } = await navigator.storage.estimate();
console.log(`${(usage / 1e6).toFixed(1)} MB used of ${(quota / 1e6).toFixed(0)} MB`);

const kept = await navigator.storage.persist();   // ask not to be evicted
```

By default storage is **best-effort**: when the disk runs low, the browser **evicts** whole origins, least recently used first, without asking. Calling `navigator.storage.persist()` asks for **persistent** storage, which only the user can clear; browsers grant it based on how much the user engages with the site (or by asking, in Firefox).

Two more ways data disappears:

- **Safari** deletes all storage that scripts can write (localStorage, IndexedDB, Cache Storage, service workers) for a site the user has not interacted with in **7 days** of browser use. Web apps added to the home screen are exempt.
- **Private windows** give each site working storage, but wipe all of it when the private session ends.

> trap Storage is a cache, not a backup: any of it can vanish (eviction, Safari's 7-day rule, a private window, "clear site data"). Keep the true copy of anything important on the server and treat the browser's copy as something you can rebuild.

### Users of your offline notes app in Safari say their unsynced notes vanished after a two-week holiday. What happened?
level: hard
options: Safari deletes script-writable storage for sites not used in 7 days of browsing | IndexedDB has a two-week limit everywhere | The service worker expired | The notes were in sessionStorage
answer: a
1. Safari's tracking prevention removes localStorage, IndexedDB, Cache Storage and service workers for a site after 7 days of browser use without the user interacting with it.
2. The app's data was only in IndexedDB, so it was deleted.
3. Fixes: sync to the server whenever online, ask users to add the app to the home screen (which is exempt), and call `navigator.storage.persist()`.

## What never to store where

| Never store | Where | Why |
| --- | --- | --- |
| Passwords | anywhere in the browser | the browser's password manager does this safely; your code should not |
| API secret keys | anywhere in the browser, including the JS bundle | every user can read them; keep them on the server |
| Long-lived auth tokens | localStorage, sessionStorage, IndexedDB | one XSS bug and a script sends them to an attacker |
| Session IDs | anything a script can read | use an `HttpOnly`, `Secure`, `SameSite` cookie |
| Personal or sensitive data | any store on a shared device | it stays on disk after the user leaves; clear it on logout |
| Anything the server must trust | any store | the user can change it; check it on the server |

On logout, clear what you stored: remove the keys, delete IndexedDB databases and caches, or send `Clear-Site-Data: "cache", "cookies", "storage"` from the server.

### An app keeps its 30-day refresh token in `localStorage`. An attacker finds an XSS hole on one page. What can they do?
level: medium
options: Nothing, localStorage is encrypted | Read the token and use it from their own machine for up to 30 days | Only read the token while the user is on that page, never use it | Delete the token, but not read it
answer: b
sim: f10-pick job=login
1. Any script on the origin can call `localStorage.getItem`, including the attacker's.
2. They send the token to their own server and use it to get new access tokens.
3. It keeps working until it expires or is revoked, long after the user closes the page.
why: Keep long-lived tokens in an `HttpOnly` cookie, where scripts cannot read them, and keep access tokens short-lived.

## Choosing a store

Pick a job and see which store fits it, and why the others fit less well:

```sim f10-pick
job=theme
```

| You need to keep | Use |
| --- | --- |
| A small setting that should last (theme, language) | `localStorage` |
| Something for this tab only (a form draft, a wizard step) | `sessionStorage` |
| Lots of structured data, or files, for offline use | IndexedDB |
| The app's own files, so it opens offline | Cache Storage with a service worker |
| Who is logged in | an `HttpOnly`, `Secure`, `SameSite` cookie |
| Something the server needs on every request | a small cookie |
| State you can rebuild, a short-lived access token | memory |
| A secret | the server, never the browser |

### A dashboard caches API results so a reload shows them instantly. The data is a few hundred KB of JSON per user and changes every minute. Which is the most sensible store?
level: hard
options: A cookie, so the server sees it | localStorage, written on every change | IndexedDB (or Cache Storage for the raw responses), written asynchronously | sessionStorage, so it is cleared on logout
answer: c
1. A few hundred KB rewritten every minute is too much for cookies (4 KB, sent on every request).
2. localStorage could hold it, but each write blocks the main thread, and it is shared and strings only.
3. IndexedDB stores the objects asynchronously, and Cache Storage can keep the raw API responses; either keeps the page smooth.
4. sessionStorage would not survive opening the dashboard in a new tab.

## Interview questions

### Compare localStorage, sessionStorage and cookies. *
level: easy
| | localStorage | sessionStorage | Cookies |
| --- | --- | --- | --- |
| Lifetime | until deleted | until the tab closes | session, or until `Expires`/`Max-Age` |
| Scope | origin, all tabs | origin and one tab | domain and path, all tabs |
| Size | about 5 MB | about 5 MB | about 4 KB each |
| Sent to the server | no | no | **yes, with every matching request** |
| Readable by JS | yes | yes | yes, unless `HttpOnly` |
| API | sync, strings | sync, strings | the `Cookie` header, `document.cookie`, `cookieStore` |

When to use each: `localStorage` for small lasting client-side settings; `sessionStorage` for per-tab state such as a form draft; cookies for what the server needs to see, above all the session ID, where `HttpOnly`, `Secure` and `SameSite` make them the safest place for credentials. Points to add: none of them is a secure vault against XSS except an `HttpOnly` cookie; Web Storage blocks the main thread; and cookies cost bandwidth on every request.

### Where should a web app store an authentication token? *
level: medium
It depends which attack you would rather defend against:

- **`localStorage` / `sessionStorage`**: any script on the page can read it, so a single **XSS** bug lets an attacker steal the token and use it from anywhere until it expires. Not sent automatically, so no CSRF.
- **`HttpOnly` cookie**: scripts cannot read it, so XSS cannot steal it (though it can still make requests while the page is open). Sent automatically, so you must handle **CSRF** with `SameSite=Lax` or `Strict` plus CSRF tokens, which are reliable, well-understood defences.
- **Memory**: not readable from disk and gone on reload, so it pairs with a way to get a new one silently.

A strong common design: a short-lived access token (5 to 15 minutes) held **in memory**, and a long-lived refresh token in an **`HttpOnly`, `Secure`, `SameSite=Strict` cookie** scoped to the refresh endpoint. Or avoid tokens in the browser entirely with server-side sessions or a **backend-for-frontend** that keeps tokens on the server and gives the browser only a session cookie. Whatever you pick, a strict Content Security Policy and output escaping are what actually stop XSS. See [Session authentication](#u04) and [Tokens](#u05).

### What is IndexedDB, and when would you use it instead of localStorage? *
level: medium
**IndexedDB** is a transactional, asynchronous key-value database built into the browser, scoped to the origin.

| | localStorage | IndexedDB |
| --- | --- | --- |
| Values | strings | objects, arrays, dates, Blobs, files |
| Size | about 5 MB | a share of the disk, often gigabytes |
| API | synchronous, blocks the page | asynchronous (events, or promises with a wrapper) |
| Queries | by key only | by key, plus indexes and ranges |
| Transactions | no | yes |
| In workers | no | yes |

Use IndexedDB for: offline-first apps, large or structured data (messages, records, drafts with images), caching API data, anything written often, and data that service workers or web workers need. Keep `localStorage` for a handful of small settings. Mention that the raw API is verbose, so libraries such as `idb` or Dexie are common, and that schema changes are handled by bumping the version and migrating in `onupgradeneeded`.

### How do service workers and Cache Storage make a web app work offline?
level: medium
A **service worker** is a script the browser runs separately from the page, registered with `navigator.serviceWorker.register("/sw.js")`. Once installed, it sits between the page and the network: every request from the page fires a `fetch` event it can answer itself.

**Cache Storage** (`caches`) stores request and response pairs that the service worker controls.

1. **Install**: the worker caches the app shell (HTML, CSS, JS, icons).
2. **Activate**: it deletes caches from older versions.
3. **Fetch**: it answers requests with a strategy: **cache first** for versioned static files, **network first** for fresh data with the cache as a fallback, or **stale-while-revalidate** to answer from cache and update in the background.

Data itself goes into IndexedDB, and changes made offline can be queued and sent later (Background Sync where supported, otherwise on the next load). Caveats: service workers need HTTPS, an update only takes effect once old tabs close (unless you call `skipWaiting`), and a buggy worker can serve a broken old app, so version your caches and test updates.

### How much can a site store, and what happens when the disk fills up?
level: medium
- **Web Storage**: about 5 MB per origin for `localStorage`, the same for `sessionStorage`. Past it, `setItem` throws `QuotaExceededError`.
- **IndexedDB, Cache Storage and the Origin Private File System** share one larger quota per origin, a proportion of the disk: up to about 60% in Chrome, up to about 10 GB by default in Firefox, similarly large in Safari. Check with `navigator.storage.estimate()`.
- **Cookies**: about 4 KB each and a limited number per domain.

By default storage is **best-effort**: under disk pressure the browser evicts whole origins, least recently used first. `navigator.storage.persist()` requests **persistent** storage, which only the user can clear. Safari also deletes script-writable storage for sites unused for 7 days of browsing (home-screen apps excepted), and private windows wipe everything when closed.

So: handle quota errors, keep the source of truth on the server, and design client storage as a cache you can rebuild.

### How do you keep state in sync across several tabs of the same app?
level: medium
Shared stores plus a way to be told about changes:

- **`storage` event**: when one tab changes `localStorage`, every **other** tab of the origin gets a `storage` event with the key, old and new value. Classic use: when one tab logs out, it removes a key and the others notice and log out too.
- **`BroadcastChannel`**: send any message to all tabs of the origin.

```js
const channel = new BroadcastChannel("auth");
channel.postMessage({ type: "logout" });
channel.onmessage = (e) => { if (e.data.type === "logout") location.assign("/login"); };
```

- **IndexedDB** is shared too, but has no change event, so combine it with `BroadcastChannel`.
- A **SharedWorker** or the **service worker** can act as one coordinator for all tabs.
- **Web Locks** (`navigator.locks.request`) stop two tabs doing the same job at once, such as syncing.

`sessionStorage` is the exception: it is per tab, so it is the place for state that should **not** be shared.

### What should never be stored in the browser?
level: easy
- **Secrets**: API keys for paid services, database credentials, signing keys. Anything in the browser, including inside the JavaScript bundle, can be read by every user.
- **Passwords**: leave them to the browser's password manager.
- **Long-lived tokens in script-readable storage** (`localStorage`, `sessionStorage`, IndexedDB): one XSS bug leaks them. Use `HttpOnly` cookies or memory.
- **Session IDs anywhere a script can read**.
- **Sensitive personal data** without need, especially on shared devices; clear it on logout (`Clear-Site-Data`).
- **Anything the server trusts without checking**: prices, roles, "isAdmin" flags. The user can edit storage in developer tools, so the server must decide.

The principle: the browser belongs to the user and to every script on your page. Store only what is safe for both to see and change.

### Why is it a problem that localStorage is synchronous?
level: medium
Every `localStorage.getItem` and `setItem` runs on the **main thread** and waits until the value is read from or written to disk. The main thread is also where the page handles clicks and typing, runs your JavaScript and draws frames.

- Small, rare reads and writes take microseconds and do not matter.
- Large values (hundreds of KB of JSON) or writes on every key press can take milliseconds each, causing **jank**: dropped frames and laggy input, which also hurts INP.
- The first access may have to load the whole origin's storage from disk before returning.
- It is not available in web workers or service workers, so heavy work cannot be moved off the main thread with it.

Alternatives: IndexedDB (asynchronous, works in workers), debouncing writes, keeping working state in memory and saving it occasionally, or the Origin Private File System for large files.
