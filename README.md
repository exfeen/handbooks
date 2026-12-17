# Engineering Handbooks

A comprehensive collection of in-depth, interactive engineering handbooks, reference manuals, and question banks covering modern software engineering across backend, frontend, systems, databases, and operations.

Each handbook is an independent, rich HTML guide packed with detailed diagrams, real-world patterns, deep architectural explanations, and interview-grade problem banks.

---

## 📚 Handbooks Catalog

<!-- HANDBOOKS_TABLE_START -->
| Handbook | Title & Description | 🌐 Read Live (GitHub Pages) | 📄 Source |
| :--- | :--- | :--- | :--- |
| **Python** | **DSA & Python Handbook**<br>_fundamentals, DSA practice, interviews_<br>Beginner DSA sheet with an in-browser Python practice runner that measures the time and space complexity of your code, pattern printing, maths, arrays, hashing, sorting, binary search, strings, recursion and backtracking, bit manipulation, greedy, sliding window, stacks and queues, trees and BSTs, heaps, graphs, dynamic programming, tries, advanced string algorithms, the sieve of Eratosthenes, Python 3 data structures & algorithms, CPython internals, Bytecode execution, Memory & GIL, Generators & Iterators, Decorators, Concurrency (asyncio, threading, multiprocessing), and Contest-level drills. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/dsa-and-python.html) | [`docs/dsa-and-python.html`](docs/dsa-and-python.html) |
| **SQL & Systems** | **The SQL & Systems Question Book**<br>_1000+ problems with solutions_<br>1000+ problems with solutions, 91 of them to practise in a Run SQL editor inside the page, with every term explained. Covers SELECT, Joins, Aggregation, Subqueries & CTEs, Window functions, DDL/DML, Transactions & Locking, Indexing & Query Plans, Database internals, Replication, Sharding, Caching, and Datastore tradeoffs. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/db-sql.html) | [`docs/db-sql.html`](docs/db-sql.html) |
| **System Design** | **System Design Handbook**<br>_System design, from whiteboard to production_<br>Large-scale distributed architectures, Horizontal scalability, Data partitioning & consistent hashing, High availability & failover, Caching tiers (Redis/Memcached), Message queues & streaming (Kafka/RabbitMQ), complete end-to-end system designs, and 397 HLD and LLD interview questions (easy, medium, hard) with worked answers and tested code. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/system-design.html) | [`docs/system-design.html`](docs/system-design.html) |
| **DevOps & Git** | **Commit to Deploy**<br>_Everything between a commit and a running system_<br>Git object database internals, Linux systems & networking, Containers & Docker, Kubernetes orchestration, CI/CD pipelines, Infrastructure as Code, Observability, Incident response, and Production safety. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/devops-and-git.html) | [`docs/devops-and-git.html`](docs/devops-and-git.html) |
| **Go** | **Compile, Schedule, Serve**<br>_Go, from the syntax to the scheduler to production_<br>Go compiler & type system, Memory layout & escape analysis, Goroutine scheduler internals (M:N), Channels & concurrency primitives, Sync package, Memory management & GC, HTTP services, Profiling (pprof), and Production patterns. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/go.html) | [`docs/go.html`](docs/go.html) |
| **JavaScript & Node.js** | **The JavaScript & Node.js Handbook**<br>_2000+ problems with solutions_<br>ECMAScript specifications, V8 engine internals, Memory management, Prototypes & inheritance, Scope & Closures, Async/Await & Promises, Microtasks vs Macrotasks, Node.js libuv event loop, and 2000+ drill questions. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/javascript.html) | [`docs/javascript.html`](docs/javascript.html) |
| **React & Next.js** | **Render and Commit**<br>_React, from the JavaScript up_<br>JSX compilation, Virtual DOM & Reconciliation, Fiber architecture & work loops, Concurrent React, Hooks deep-dive, Server Components (RSC), Streaming SSR, Next.js App Router, Caching strategies, and Hydration. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/react-nextjs.html) | [`docs/react-nextjs.html`](docs/react-nextjs.html) |
| **Express & MongoDB** | **Request Pipeline Handbook**<br>_Everything between the socket and the document_<br>Node.js runtime, Event loop, HTTP/TCP sockets, Express middleware pipeline, Routing, Authentication & JWT, Security hardening, MongoDB schema design, Aggregation pipeline, Mongoose internals, and API performance. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/express-mongo.html) | [`docs/express-mongo.html`](docs/express-mongo.html) |
| **Flutter & Dart** | **Widget Tree Handbook**<br>_Dart & Flutter, from the render tree up_<br>Dart type system & runtime, Widget tree architecture, Element & RenderObject lifecycle, Layout constraints & hit testing, State management paradigms, Animations, Platform channels, and Performance profiling. | [**Open Handbook ↗**](https://exfeen.github.io/handbooks/docs/flutter.html) | [`docs/flutter.html`](docs/flutter.html) |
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
│   │   └── build_python_sheet.py
│   │   └── build_sql_sheet.mjs
│   │   └── complexity_core.py
│   │   └── interview.py
│   │   └── judge_core.py
│   │   └── make_judge_data.py
│   │   └── update_readme.py
│   └── workflows/
│       └── deploy.yml
├── docs/
│   ├── db-sql.html
│   ├── devops-and-git.html
│   ├── dsa-and-python.html
│   ├── express-mongo.html
│   ├── flutter.html
│   ├── go.html
│   ├── javascript.html
│   ├── react-nextjs.html
│   ├── system-design.html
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
