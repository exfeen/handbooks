# Handbooks

A collection of in-depth, interactive handbooks, reference manuals and question banks covering aptitude, web and APIs, and modern software engineering across backend, frontend, systems, databases, and operations.

Each handbook is an independent, rich HTML guide packed with detailed diagrams, real-world patterns, deep architectural explanations, and interview-grade problem banks.

---

## 📚 Handbooks Catalog

<!-- HANDBOOKS_TABLE_START -->
| Handbook | Description | 🌐 Read Live (GitHub Pages) | 📄 Source |
| :--- | :--- | :--- | :--- |
| **DSA & Python Handbook** | Programming fundamentals side by side in C, C++, Java, JavaScript and Python (how code runs, number systems, data types, memory, operators, control flow, functions and the call stack, arrays and strings, OOP), then a beginner DSA sheet with an in-browser Python practice runner that measures the time and space complexity of your code, pattern printing, maths, arrays, hashing, sorting, binary search, strings, recursion and backtracking, bit manipulation, greedy, sliding window, stacks and queues, trees and BSTs, heaps, graphs, dynamic programming, tries, advanced string algorithms, the sieve of Eratosthenes, Python from how it runs to every basic (syntax, types, casting, strings, match, loops, collections, functions, errors, pip and virtual environments), Python in depth (OOP, files, dates, JSON, regex, type hints, concurrency, testing), CPython internals, competitive programming and company-wise practice. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/dsa-and-python.html) | [`docs/dsa-and-python.html`](docs/dsa-and-python.html) |
| **Aptitude Handbook** | Quantitative, logical and verbal aptitude for placement tests, every topic explained from the first idea, with simulations you can move to see why each rule works, practice questions that check your answer and open the solution one step at a time, and timed mock tests. Speed and distance, time and work, percentages, profit and loss, interest, ratios, averages, permutations, probability, geometry, mensuration, clocks, calendars, blood relations, coding, puzzles, seating, syllogisms, series, and grammar and vocabulary. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/aptitude.html) | [`docs/aptitude.html`](docs/aptitude.html) |
| **Web & APIs Handbook** | How the web really works, from the first idea to interview level: IP, TCP, DNS, URLs, HTTP and TLS; cookies, sessions and browser storage; web security (CORS, XSS, CSRF, injection, OWASP Top 10); REST APIs from your first request to production design (methods, status codes, pagination, versioning, idempotency, rate limiting, webhooks); and authentication from passwords and sessions to JWT, refresh tokens, OAuth, OpenID Connect, MFA and passkeys. Every idea has a simulation to play with, practice questions that check your answer, interview questions with model answers, and timed mock tests. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/web-apis.html) | [`docs/web-apis.html`](docs/web-apis.html) |
| **SQL & Systems Handbook** | 1000+ problems with solutions, 91 of them to practise in a Run SQL editor inside the page, with every term explained. Covers SELECT, Joins, Aggregation, Subqueries & CTEs, Window functions, DDL/DML, Transactions & Locking, Indexing & Query Plans, Database internals, Replication, Sharding, Caching, and Datastore tradeoffs. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/db-sql.html) | [`docs/db-sql.html`](docs/db-sql.html) |
| **System Design Handbook** | Large-scale distributed architectures, Horizontal scalability, Data partitioning & consistent hashing, High availability & failover, Caching tiers (Redis/Memcached), Message queues & streaming (Kafka/RabbitMQ), complete end-to-end system designs, and 397 HLD and LLD interview questions (easy, medium, hard) with worked answers and tested code. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/system-design.html) | [`docs/system-design.html`](docs/system-design.html) |
| **DevOps & Git** | Git object database internals, Linux systems & networking, Containers & Docker, Kubernetes orchestration, CI/CD pipelines, Infrastructure as Code, Observability, Incident response, and Production safety. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/devops-and-git.html) | [`docs/devops-and-git.html`](docs/devops-and-git.html) |
| **Go: Compile, Schedule, Serve** | Go compiler & type system, Memory layout & escape analysis, Goroutine scheduler internals (M:N), Channels & concurrency primitives, Sync package, Memory management & GC, HTTP services, Profiling (pprof), and Production patterns. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/go.html) | [`docs/go.html`](docs/go.html) |
| **JavaScript & Node.js Handbook** | ECMAScript specifications, V8 engine internals, Memory management, Prototypes & inheritance, Scope & Closures, Async/Await & Promises, Microtasks vs Macrotasks, Node.js libuv event loop, and 2000+ drill questions. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/javascript.html) | [`docs/javascript.html`](docs/javascript.html) |
| **React & Next.js** | JSX compilation, Virtual DOM & Reconciliation, Fiber architecture & work loops, Concurrent React, Hooks deep-dive, Server Components (RSC), Streaming SSR, Next.js App Router, Caching strategies, and Hydration. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/react-nextjs.html) | [`docs/react-nextjs.html`](docs/react-nextjs.html) |
| **Express & MongoDB** | Node.js runtime, Event loop, HTTP/TCP sockets, Express middleware pipeline, Routing, Authentication & JWT, Security hardening, MongoDB schema design, Aggregation pipeline, Mongoose internals, and API performance. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/express-mongo.html) | [`docs/express-mongo.html`](docs/express-mongo.html) |
| **Flutter & Dart** | Dart type system & runtime, Widget tree architecture, Element & RenderObject lifecycle, Layout constraints & hit testing, State management paradigms, Animations, Platform channels, and Performance profiling. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/flutter.html) | [`docs/flutter.html`](docs/flutter.html) |
<!-- HANDBOOKS_TABLE_END -->

---

## 🚀 How to Read & Use

The handbooks are self-contained HTML files with embedded styling, scripts, and interactive components. No build steps or package managers required.

### 1. Direct Browser Access
Simply open any handbook file in your favorite browser:
- Double-click the `.html` file in your file manager, or
- Run via terminal:
  ```bash
  # macOS
  open system-design.html

  # Linux
  xdg-open system-design.html

  # Windows
  start system-design.html
  ```

### 2. Local HTTP Server
If you prefer running a local development server for all handbooks:

```bash
# Using Python 3
python3 -m http.server 8080

# Using Node.js
npx serve .
```
Then navigate to `http://localhost:8080` in your browser.

---

## 🗂️ Repository Structure

<!-- REPO_STRUCTURE_START -->
```text
handbooks/
├── .github/
│   ├── scripts/
│   │   └── build_books.py
│   │   └── build_python_book.py
│   │   └── build_sql_sheet.mjs
│   │   └── complexity_core.py
│   │   └── interview.py
│   │   └── judge_core.py
│   │   └── make_judge_data.py
│   │   └── studybook.py
│   │   └── update_readme.py
│   └── workflows/
│       └── deploy.yml
├── docs/
│   ├── aptitude.html
│   ├── db-sql.html
│   ├── devops-and-git.html
│   ├── dsa-and-python.html
│   ├── express-mongo.html
│   ├── flutter.html
│   ├── go.html
│   ├── javascript.html
│   ├── react-nextjs.html
│   ├── system-design.html
│   ├── web-apis.html
├── styles/
│   ├── components/
│   │   ├── buttons.css
│   │   ├── cards.css
│   │   ├── footer.css
│   │   ├── header.css
│   │   ├── search.css
│   ├── global.css
│   ├── main.css
│   ├── theme.css
│   ├── tokens.css
│   ├── typography.css
├── .gitignore
├── CODE_OF_CONDUCT.md
├── LICENSE
├── README.md
└── index.html
```
<!-- REPO_STRUCTURE_END -->

---

## 🤝 Contributing

Contributions, fixes, and improvements are welcome!
- If you find a typo, outdated example, or bug, feel free to open an Issue or submit a Pull Request.
- Please make sure your contributions adhere to our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## 📜 Code of Conduct

This project is governed by the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

---

## 📄 License

This repository is licensed under the [MIT License](LICENSE).

**Author:** [exfeen](https://github.com/exfeen)
