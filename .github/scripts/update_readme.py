#!/usr/bin/env python3
"""
update_readme.py
Scans the docs/ directory, extracts metadata from each handbook HTML file,
and dynamically updates the README.md table and repository structure tree.
Also generates a production-quality, accessible index.html portal consuming
the centralized CSS design system in styles/.
"""

import os
import re
import html
import glob
import hashlib

REPO_OWNER = "exfeen"
REPO_NAME = "handbooks"
PAGES_BASE_URL = f"https://{REPO_OWNER}.github.io/{REPO_NAME}"
HANDBOOKS_DIR = "docs"
README_FILE = "README.md"
INDEX_FILE = "index.html"

# Order of the books on the landing page and in the README. Books not listed come last, by file name.
BOOK_ORDER = [
    "dsa-and-python.html",
    "aptitude.html",
    "web-apis.html",
    "db-sql.html",
    "system-design.html",
    "devops-and-git.html",
    "go.html",
    "javascript.html",
    "react-nextjs.html",
    "express-mongo.html",
    "flutter.html",
]

# Each book belongs to exactly one category. Its name is the filter's label and the label on the book's card.
CATEGORIES = {
    "systems": "System Design & DevOps",
    "backend": "Backend & Databases",
    "frontend": "Frontend & Mobile",
    "languages": "Languages & DSA",
    "aptitude": "Aptitude & Reasoning",
    "web": "Web, APIs & Security",
}

# Curated metadata highlights and categories
CURATED_METADATA = {
    "web-apis.html": {
        "name": "Web & APIs Handbook",
        "category": "web",
        "short": "How the web works from the wire to the login: HTTP, security, REST APIs and authentication, with simulations you can play.",
        "description": "How the web really works, from the first idea to interview level: IP, TCP, DNS, URLs, HTTP and TLS; cookies, sessions and browser storage; web security (CORS, XSS, CSRF, injection, OWASP Top 10); REST APIs from your first request to production design (methods, status codes, pagination, versioning, idempotency, rate limiting, webhooks); and authentication from passwords and sessions to JWT, refresh tokens, OAuth, OpenID Connect, MFA and passkeys. Every idea has a simulation to play with, practice questions that check your answer, interview questions with model answers, and timed mock tests."
    },
    "aptitude.html": {
        "name": "Aptitude Handbook",
        "category": "aptitude",
        "short": "Quantitative, logical and verbal aptitude, every rule shown with a drawing you can move and every question solved step by step.",
        "description": "Quantitative, logical and verbal aptitude for placement tests, every topic explained from the first idea, with simulations you can move to see why each rule works, practice questions that check your answer and open the solution one step at a time, and timed mock tests. Speed and distance, time and work, percentages, profit and loss, interest, ratios, averages, permutations, probability, geometry, mensuration, clocks, calendars, blood relations, coding, puzzles, seating, syllogisms, series, and grammar and vocabulary."
    },
    "db-sql.html": {
        "name": "SQL & Systems Handbook",
        "category": "backend",
        "short": "SQL from your first query to how the database runs it, then data systems design, with every query runnable right here.",
        "description": "1000+ problems with solutions, 91 of them to practise in a Run SQL editor inside the page, with every term explained. Covers SELECT, Joins, Aggregation, Subqueries & CTEs, Window functions, DDL/DML, Transactions & Locking, Indexing & Query Plans, Database internals, Replication, Sharding, Caching, and Datastore tradeoffs."
    },
    "devops-and-git.html": {
        "name": "DevOps & Git",
        "category": "systems",
        "short": "Git, GitHub and the tools a change passes through on its way from a commit to production.",
        "description": "Git object database internals, Linux systems & networking, Containers & Docker, Kubernetes orchestration, CI/CD pipelines, Infrastructure as Code, Observability, Incident response, and Production safety."
    },
    "express-mongo.html": {
        "name": "Express & MongoDB",
        "category": "backend",
        "short": "Node, Express and MongoDB from the event loop to a sharded cluster.",
        "description": "Node.js runtime, Event loop, HTTP/TCP sockets, Express middleware pipeline, Routing, Authentication & JWT, Security hardening, MongoDB schema design, Aggregation pipeline, Mongoose internals, and API performance."
    },
    "flutter.html": {
        "name": "Flutter & Dart",
        "category": "frontend",
        "short": "Dart and Flutter from the language to the render tree, the frame pipeline and release, with an interview question bank.",
        "description": "Dart type system & runtime, Widget tree architecture, Element & RenderObject lifecycle, Layout constraints & hit testing, State management paradigms, Animations, Platform channels, and Performance profiling."
    },
    "go.html": {
        "name": "Go: Compile, Schedule, Serve",
        "category": "languages",
        "short": "Go from the syntax to the scheduler to production, then a complete system built from nothing.",
        "description": "Go compiler & type system, Memory layout & escape analysis, Goroutine scheduler internals (M:N), Channels & concurrency primitives, Sync package, Memory management & GC, HTTP services, Profiling (pprof), and Production patterns."
    },
    "javascript.html": {
        "name": "JavaScript & Node.js Handbook",
        "category": "languages",
        "short": "JavaScript and Node.js from how the engine runs your code to the event loop, streams and system design, one problem at a time.",
        "description": "ECMAScript specifications, V8 engine internals, Memory management, Prototypes & inheritance, Scope & Closures, Async/Await & Promises, Microtasks vs Macrotasks, Node.js libuv event loop, and 2000+ drill questions."
    },
    "dsa-and-python.html": {
        "name": "DSA & Python Handbook",
        "category": "languages",
        "short": "Programming fundamentals in five languages, a step-by-step DSA sheet, then Python from how it runs to competitive programming and practice problems.",
        "description": "Programming fundamentals side by side in C, C++, Java, JavaScript and Python (how code runs, number systems, data types, memory, operators, control flow, functions and the call stack, arrays and strings, OOP), then a beginner DSA sheet with an in-browser Python practice runner that measures the time and space complexity of your code, pattern printing, maths, arrays, hashing, sorting, binary search, strings, recursion and backtracking, bit manipulation, greedy, sliding window, stacks and queues, trees and BSTs, heaps, graphs, dynamic programming, tries, advanced string algorithms, the sieve of Eratosthenes, Python from how it runs to every basic (syntax, types, casting, strings, match, loops, collections, functions, errors, pip and virtual environments), Python in depth (OOP, files, dates, JSON, regex, type hints, concurrency, testing), CPython internals, competitive programming and company-wise practice."
    },
    "react-nextjs.html": {
        "name": "React & Next.js",
        "category": "frontend",
        "short": "React from the JavaScript up, through the runtime, to Next.js in production.",
        "description": "JSX compilation, Virtual DOM & Reconciliation, Fiber architecture & work loops, Concurrent React, Hooks deep-dive, Server Components (RSC), Streaming SSR, Next.js App Router, Caching strategies, and Hydration."
    },
    "system-design.html": {
        "name": "System Design Handbook",
        "category": "systems",
        "short": "The method and the building blocks, then large systems designed end to end, with HLD and LLD interview questions.",
        "description": "Large-scale distributed architectures, Horizontal scalability, Data partitioning & consistent hashing, High availability & failover, Caching tiers (Redis/Memcached), Message queues & streaming (Kafka/RabbitMQ), complete end-to-end system designs, and 397 HLD and LLD interview questions (easy, medium, hard) with worked answers and tested code."
    }
}

def extract_metadata(file_path):
    basename = os.path.basename(file_path)
    curated = CURATED_METADATA.get(basename, {})
    
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        content = f.read(120000)

    # 1. Title
    title_match = re.search(r"<title>(.*?)</title>", content, re.IGNORECASE | re.DOTALL)
    raw_title = html.unescape(title_match.group(1)).strip() if title_match else ""
    raw_title = re.sub(r"\s+", " ", raw_title)

    # 2. H1
    h1_match = re.search(r"<h1[^>]*>(.*?)</h1>", content, re.IGNORECASE | re.DOTALL)
    h1 = html.unescape(re.sub(r"<[^>]+>", "", h1_match.group(1))).strip() if h1_match else ""
    h1 = re.sub(r"\s+", " ", h1)

    # 3. Standfirst / Lead paragraph
    stand_match = re.search(r"<p[^>]*class=[\"'][^\"']*standfirst[^\"']*[\"'][^>]*>(.*?)</p>", content, re.IGNORECASE | re.DOTALL)
    stand = html.unescape(re.sub(r"<[^>]+>", "", stand_match.group(1))).strip() if stand_match else ""
    stand = re.sub(r"\s+", " ", stand)

    # Determine Display Name & Badge
    slug = os.path.splitext(basename)[0]
    default_name = " ".join(word.capitalize() for word in re.split(r"[-_]", slug))
    name = curated.get("name", default_name)
    category = curated["category"]
    assert category in CATEGORIES, f"{basename}: unknown category {category!r}"

    # Determine Title & Subtitle (Avoid em dashes in UI copy)
    if raw_title:
        clean_title = raw_title.replace("—", ":").replace("–", ":")
        if ":" in clean_title:
            parts = clean_title.split(":", 1)
            display_title = parts[0].strip()
            display_subtitle = parts[1].strip()
        else:
            display_title = clean_title
            display_subtitle = h1
    else:
        display_title = name
        display_subtitle = h1

    # Determine Description
    if curated.get("description"):
        description = curated["description"]
    elif stand:
        description = stand
    elif display_subtitle:
        description = display_subtitle
    else:
        description = "Interactive engineering handbook and reference guide."

    pages_url = f"{PAGES_BASE_URL}/{HANDBOOKS_DIR}/{basename}"
    source_url = f"{HANDBOOKS_DIR}/{basename}"

    return {
        "filename": basename,
        "name": name,
        "category": category,
        "title": display_title,
        "subtitle": display_subtitle,
        "description": description,
        "short": curated["short"],
        "pages_url": pages_url,
        "source_url": source_url,
    }


def generate_table(handbooks):
    lines = [
        "| Handbook | Description | 🌐 Read Live (GitHub Pages) | 📄 Source |",
        "| :--- | :--- | :--- | :--- |",
    ]
    for h in handbooks:
        live_link = f"[**Open Handbook ↗**]({h['pages_url']})"
        source_link = f"[`{h['source_url']}`]({h['source_url']})"
        lines.append(f"| **{h['name']}** | {h['description']} | {live_link} | {source_link} |")
    return "\n".join(lines)


def generate_tree():
    """Generates an ASCII directory tree of the repository."""
    tree_lines = ["handbooks/"]
    
    # 1. .github directory
    tree_lines.append("├── .github/")
    tree_lines.append("│   ├── scripts/")
    script_files = sorted(os.listdir(".github/scripts")) if os.path.exists(".github/scripts") else []
    for sf in script_files:
        tree_lines.append(f"│   │   └── {sf}")
    tree_lines.append("│   └── workflows/")
    wf_files = sorted(os.listdir(".github/workflows")) if os.path.exists(".github/workflows") else []
    for wf in wf_files:
        tree_lines.append(f"│       └── {wf}")

    # 2. docs directory
    tree_lines.append("├── docs/")
    doc_files = sorted(os.listdir(HANDBOOKS_DIR)) if os.path.exists(HANDBOOKS_DIR) else []
    doc_htmls = [f for f in doc_files if f.endswith(".html")]
    for dh in doc_htmls:
        tree_lines.append(f"│   ├── {dh}")

    # 3. styles directory
    tree_lines.append("├── styles/")
    tree_lines.append("│   ├── components/")
    if os.path.exists("styles/components"):
        for cf in sorted(os.listdir("styles/components")):
            tree_lines.append(f"│   │   ├── {cf}")
    style_root = ["global.css", "main.css", "theme.css", "tokens.css", "typography.css"]
    for sf in style_root:
        if os.path.exists(f"styles/{sf}"):
            tree_lines.append(f"│   ├── {sf}")

    # 4. Top-level files
    top_level_files = [
        ".gitignore",
        "CODE_OF_CONDUCT.md",
        "LICENSE",
        "README.md",
        "index.html",
    ]
    existing_top = [f for f in top_level_files if os.path.exists(f)]
    for i, f in enumerate(existing_top):
        prefix = "└── " if i == len(existing_top) - 1 else "├── "
        tree_lines.append(f"{prefix}{f}")

    return "```text\n" + "\n".join(tree_lines) + "\n```"


def update_readme(handbooks):
    if not os.path.exists(README_FILE):
        return

    with open(README_FILE, "r", encoding="utf-8") as f:
        content = f.read()

    table_content = generate_table(handbooks)
    tree_content = generate_tree()

    # Markers for Table
    table_start_marker = "<!-- HANDBOOKS_TABLE_START -->"
    table_end_marker = "<!-- HANDBOOKS_TABLE_END -->"

    if table_start_marker in content and table_end_marker in content:
        pattern = re.compile(
            rf"{re.escape(table_start_marker)}.*?{re.escape(table_end_marker)}",
            re.DOTALL
        )
        content = pattern.sub(f"{table_start_marker}\n{table_content}\n{table_end_marker}", content)
    else:
        catalog_header = "## 📚 Handbooks Catalog"
        if catalog_header in content:
            parts = content.split(catalog_header, 1)
            next_section = re.search(r"\n---\n|\n## ", parts[1])
            if next_section:
                rest = parts[1][next_section.start():]
                content = f"{parts[0]}{catalog_header}\n\n{table_start_marker}\n{table_content}\n{table_end_marker}\n{rest}"

    # Markers for Structure Tree
    tree_start_marker = "<!-- REPO_STRUCTURE_START -->"
    tree_end_marker = "<!-- REPO_STRUCTURE_END -->"

    if tree_start_marker in content and tree_end_marker in content:
        pattern = re.compile(
            rf"{re.escape(tree_start_marker)}.*?{re.escape(tree_end_marker)}",
            re.DOTALL
        )
        content = pattern.sub(f"{tree_start_marker}\n{tree_content}\n{tree_end_marker}", content)
    else:
        struct_header = "## 🗂️ Repository Structure"
        if struct_header in content:
            parts = content.split(struct_header, 1)
            next_section = re.search(r"\n---\n|\n## ", parts[1])
            if next_section:
                rest = parts[1][next_section.start():]
                content = f"{parts[0]}{struct_header}\n\n{tree_start_marker}\n{tree_content}\n{tree_end_marker}\n{rest}"

    with open(README_FILE, "w", encoding="utf-8") as f:
        f.write(content)
    print("✓ Updated README.md successfully.")


def generate_index_html(handbooks):
    """Generates a production-quality, accessible landing page consuming styles/main.css."""
    total_count = len(handbooks)
    cards_html = []

    def category_count(name):
        return sum(1 for h in handbooks if h["category"] == name)
    
    for h in handbooks:
        search_data = f"{h['name']} {CATEGORIES[h['category']]} {h['title']} {h['subtitle']} {h['description']} {h['filename']}".lower()
        
        cards_html.append(f"""        <article class="handbook-card" data-category="{html.escape(h['category'])}" data-search="{html.escape(search_data)}">
          <div class="card-top">
            <a class="card-badge" href="#{h['category']}" data-filter="{h['category']}">{html.escape(CATEGORIES[h['category']])}</a>
          </div>
          <h2 class="card-title"><a href="{html.escape(h['pages_url'])}">{html.escape(h['name'])}</a></h2>
          <p class="card-description">{html.escape(h['short'])}</p>
          <div class="card-footer">
            <a href="{html.escape(h['pages_url'])}" class="card-read-link">Read handbook &rarr;</a>
            <a href="https://github.com/{REPO_OWNER}/{REPO_NAME}/blob/main/{HANDBOOKS_DIR}/{html.escape(h['filename'])}" class="card-source-link" target="_blank" rel="noopener">Source</a>
          </div>
        </article>""")

    cards_joined = "\n".join(cards_html)
    filter_buttons = "\n".join(
        f'        <button class="filter-btn" data-filter="{key}">{html.escape(label)} <span class="filter-count">{category_count(key)}</span></button>'
        for key, label in CATEGORIES.items())

    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Handbooks</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%23F7F2E5'/%3E%3Cg transform='translate(3 3) scale(.75)' fill='none' stroke='%232B2A27' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 19.5A2.5 2.5 0 0 1 6.5 17H20'/%3E%3Cpath d='M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'/%3E%3C/g%3E%3C/svg%3E" />
  <meta name="description" content="In-depth, interactive handbooks covering DSA and Python, aptitude, web and APIs, SQL, system design, DevOps, Go, JavaScript, React/Next.js, Express/MongoDB and Flutter." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Architects+Daughter&display=swap" />
  <link rel="stylesheet" href="styles/main.css?v={css_version()}" />
</head>
<body>
  <!-- Header: title in the top margin of the page -->
  <header class="site-header">
    <div class="site-header-inner">
      <h1 class="brand">
        <a href="{PAGES_BASE_URL}/" class="brand-link">
          <svg class="brand-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>Handbooks
        </a>
      </h1>
      <a href="https://github.com/{REPO_OWNER}/{REPO_NAME}" class="header-link" target="_blank" rel="noopener" aria-label="GitHub repository">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"></path></svg>
        <span class="header-link-label">GitHub</span>
      </a>
    </div>
  </header>

  <!-- Hero Section -->
  <section class="hero-section">
    <div class="container">
      <p class="hero-meta"><span class="meta-count">{total_count} volumes</span> <span class="meta-dot">&middot;</span> <span class="meta-license">MIT licensed</span></p>
    </div>
  </section>

  <!-- Toolbar & Filters -->
  <section class="toolbar-section">
    <div class="container search-container">
      <div class="search-input-wrapper">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" id="searchInput" class="search-input" placeholder="Search by topic or keyword" aria-label="Search handbooks" autocomplete="off" spellcheck="false" />
      </div>

      <div class="filter-box">
      <nav class="category-filters" aria-label="Filter handbooks by category">
        <button class="filter-btn active" data-filter="all">All <span class="filter-count">{total_count}</span></button>
{filter_buttons}
      </nav>
      <button class="filter-more filter-more-left" type="button" tabindex="-1" aria-label="Scroll the categories back"></button>
      <button class="filter-more filter-more-right" type="button" tabindex="-1" aria-label="Scroll to more categories"></button>
      </div>

      <div class="toolbar-status">
        <span id="statusCounter" class="status-counter">Showing {total_count} of {total_count} handbooks</span>
        <button id="clearSearchBtn" class="clear-search-btn hidden">Clear search</button>
      </div>
    </div>
  </section>

  <!-- Handbook entries -->
  <main class="container">
    <section class="handbooks-grid" id="handbooksGrid" aria-label="Handbooks catalog">
{cards_joined}

      <div id="emptyState" class="empty-state hidden">
        <p class="empty-state-desc">No handbooks match your filter. Try a different keyword.</p>
        <button id="resetFiltersBtn" class="reset-btn">Reset all filters &rarr;</button>
      </div>
    </section>
  </main>

  <!-- Footer -->
  <footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-credits">
        Curated by <a href="https://github.com/{REPO_OWNER}" target="_blank" rel="noopener">{REPO_OWNER}</a>
      </div>
      <ul class="footer-links">
        <li><a href="https://github.com/{REPO_OWNER}/{REPO_NAME}/blob/main/LICENSE">License (MIT)</a></li>
        <li><a href="https://github.com/{REPO_OWNER}/{REPO_NAME}/blob/main/CODE_OF_CONDUCT.md">Code of Conduct</a></li>
        <li><a href="https://github.com/{REPO_OWNER}/{REPO_NAME}">GitHub repository</a></li>
      </ul>
    </div>
  </footer>

  <!-- Application Logic -->
  <script>
    (function() {{
      const searchInput = document.getElementById('searchInput');
      const clearSearchBtn = document.getElementById('clearSearchBtn');
      const resetFiltersBtn = document.getElementById('resetFiltersBtn');
      const statusCounter = document.getElementById('statusCounter');
      const emptyState = document.getElementById('emptyState');
      const filterButtons = document.querySelectorAll('.filter-btn');
      const cards = Array.from(document.querySelectorAll('.handbook-card'));
      const totalCount = cards.length;

      let currentCategory = 'all';
      let currentQuery = '';

      function filterCards() {{
        let visibleCount = 0;

        cards.forEach(card => {{
          const cardCategories = (card.getAttribute('data-category') || '').split(' ');
          const cardSearchText = card.getAttribute('data-search') || '';

          const matchesCategory = (currentCategory === 'all') || cardCategories.includes(currentCategory);
          const matchesQuery = !currentQuery || cardSearchText.includes(currentQuery);
          const isVisible = matchesCategory && matchesQuery;

          card.classList.toggle('hidden', !isVisible);
          if (isVisible) visibleCount++;
        }});

        // Status update
        statusCounter.textContent = `Showing ${{visibleCount}} of ${{totalCount}} handbooks`;
        emptyState.classList.toggle('hidden', visibleCount > 0);
        clearSearchBtn.classList.toggle('hidden', !currentQuery);
      }}

      // Search input handler
      searchInput.addEventListener('input', (e) => {{
        currentQuery = e.target.value.toLowerCase().trim();
        filterCards();
      }});

      clearSearchBtn.addEventListener('click', () => {{
        searchInput.value = '';
        currentQuery = '';
        filterCards();
        searchInput.focus();
      }});

      resetFiltersBtn.addEventListener('click', () => {{
        searchInput.value = '';
        currentQuery = '';
        pick('all');
        searchInput.focus();
      }});

      // Category filters. The address keeps the choice (index.html#backend), so a category can be linked to.
      const filterRow = document.querySelector('.category-filters');
      // Slide the filter row ourselves. The browser's own smooth scroll waits a second or two
      // to start while the search box has focus, so a tap on the arrow seemed to do nothing.
      let glide = 0, glideEnd = 0;
      function slideRow(to, smooth) {{
        to = Math.max(0, Math.min(filterRow.scrollWidth - filterRow.clientWidth, to));
        cancelAnimationFrame(glide);
        clearTimeout(glideEnd);
        const from = filterRow.scrollLeft, ms = 280;
        if (!smooth || Math.abs(to - from) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) {{
          filterRow.scrollLeft = to;
          return;
        }}
        const start = performance.now();
        const step = (now) => {{
          const t = Math.min(1, (now - start) / ms);
          filterRow.scrollLeft = from + (to - from) * (1 - Math.pow(1 - t, 3));
          if (t < 1) glide = requestAnimationFrame(step);
        }};
        glide = requestAnimationFrame(step);
        // Where frames do not run (a hidden tab), land at the end anyway.
        glideEnd = setTimeout(() => {{ cancelAnimationFrame(glide); filterRow.scrollLeft = to; }}, ms + 200);
      }}
      function pick(category, fromLink) {{
        const btn = Array.from(filterButtons).find(b => b.getAttribute('data-filter') === category);
        if (!btn) return;
        filterButtons.forEach(b => b.classList.toggle('active', b === btn));
        currentCategory = category;
        filterCards();
        history.replaceState(null, '', category === 'all' ? location.pathname + location.search : '#' + category);
        // In the one-line row, centre the chosen filter (its neighbours show there is more) without moving the page.
        slideRow(btn.offsetLeft - filterRow.offsetLeft - (filterRow.clientWidth - btn.offsetWidth) / 2, !fromLink);
        if (fromLink) filterRow.scrollIntoView({{ block: 'start' }});
      }}
      filterButtons.forEach(btn => btn.addEventListener('click', () => pick(btn.getAttribute('data-filter'))));
      // The label on each card is a link to its category.
      document.querySelectorAll('.card-badge').forEach(link => link.addEventListener('click', (e) => {{
        e.preventDefault();
        pick(link.getAttribute('data-filter'), true);
      }}));
      // When the row is wider than its box: fade the cut-off side and show a pencil arrow there.
      const filterBox = document.querySelector('.filter-box');
      function showMore() {{
        const end = filterRow.scrollWidth - filterRow.clientWidth;
        filterBox.classList.toggle('more-left', filterRow.scrollLeft > 2);
        filterBox.classList.toggle('more-right', filterRow.scrollLeft < end - 2);
      }}
      filterRow.addEventListener('scroll', showMore, {{ passive: true }});
      window.addEventListener('resize', showMore);
      if (document.fonts) document.fonts.ready.then(showMore);
      showMore();
      document.querySelectorAll('.filter-more').forEach(arrow => arrow.addEventListener('click', () => {{
        const way = arrow.classList.contains('filter-more-left') ? -1 : 1;
        slideRow(filterRow.scrollLeft + way * filterRow.clientWidth * 0.6, true);
      }}));

      const linked = location.hash.slice(1);
      if (linked) pick(linked, false);

      // Keyboard shortcut: '/' to focus search input
      window.addEventListener('keydown', (e) => {{
        if (e.key === '/' && document.activeElement !== searchInput && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {{
          e.preventDefault();
          searchInput.focus();
        }}
      }});
    }})();
  </script>
</body>
</html>"""

    with open(INDEX_FILE, "w", encoding="utf-8") as f:
        f.write(html_content)
    print("✓ Generated production index.html portal successfully.")


def css_version():
    """A short fingerprint of styles/main.css: browsers fetch the file again whenever it changes."""
    with open("styles/main.css", "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()[:10]


def bundle_styles():
    """Bundles modular CSS files into styles/main.css to avoid @import latency and cache issues."""
    order = [
        "styles/tokens.css",
        "styles/theme.css",
        "styles/typography.css",
        "styles/global.css",
        "styles/components/header.css",
        "styles/components/search.css",
        "styles/components/cards.css",
        "styles/components/buttons.css",
        "styles/components/footer.css"
    ]
    parts = []
    for path in order:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                parts.append(f"/* === {path} === */\n" + f.read())
    with open("styles/main.css", "w", encoding="utf-8") as out:
        out.write("\n\n".join(parts))
    print("✓ Bundled styles into styles/main.css successfully.")


def main():
    if not os.path.exists(HANDBOOKS_DIR):
        print(f"Error: {HANDBOOKS_DIR} directory does not exist.")
        return

    # Bundle modular CSS into main.css
    bundle_styles()

    html_files = sorted(glob.glob(os.path.join(HANDBOOKS_DIR, "*.html")))
    print(f"Found {len(html_files)} handbook(s) in {HANDBOOKS_DIR}/")

    handbooks = [extract_metadata(hf) for hf in html_files]
    rank = {name: i for i, name in enumerate(BOOK_ORDER)}
    handbooks.sort(key=lambda h: (rank.get(h["filename"], len(rank)), h["filename"]))

    # Generate or update README.md
    update_readme(handbooks)

    # Generate index.html portal
    generate_index_html(handbooks)


if __name__ == "__main__":
    main()
