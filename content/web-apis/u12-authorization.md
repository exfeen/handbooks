title: Authorization, Roles, Permissions and Policies

Signing someone in tells you who they are. Authorization decides, on every request, what they may do to which thing. Most real data leaks are not broken logins but missing authorization checks, so this chapter shows where checks belong and the models (ACL, RBAC, ABAC, ReBAC) that big systems use.

## Cheat sheet

| Term | What it means |
| --- | --- |
| Authorization | Deciding whether this user may do this action on this resource, now |
| 401 Unauthorized | "Who are you?" No valid authentication; sign in |
| 403 Forbidden | "I know who you are, and you may not do this" |
| Deny by default | Anything not explicitly allowed is refused |
| IDOR / BOLA | Insecure direct object reference, broken object level authorization: changing an id in a request reaches someone else's data |
| ACL | Access control list: on each object, a list of who may do what |
| RBAC | Role-based access control: users get roles, roles carry permissions |
| ABAC | Attribute-based access control: rules over attributes of the user, the resource, the action and the context |
| ReBAC | Relationship-based access control: access follows relationships (owner of, member of, inside folder) |
| Zanzibar | Google's global ReBAC system; inspired SpiceDB and OpenFGA |
| Tenant | One customer organisation in a shared (multi-tenant) system |
| Row-level security (RLS) | A database rule that hides rows the current tenant or user may not see |
| Scope | What an app may do for a user (OAuth); it narrows, never widens, the user's own rights |
| Policy engine | A separate component that answers "allow or deny?", like OPA or Cedar |
| PEP / PDP | Policy enforcement point (where the check is made) and policy decision point (what decides) |
| Audit log | An append-only record of who did what, and what was allowed or denied |

> remember Words first: a **resource** is the thing being acted on, like invoice 1002 or a document. A **permission** is one allowed action on a kind of resource, like `invoice:edit`. A **role** is a named bundle of permissions, like "editor". An **attribute** is a fact about someone or something, like department, owner or country. **Middleware** is code that runs on every request before your route's handler, in Express and similar frameworks.

## Authentication first, then authorization

Every request to a protected API passes two gates, in order:

1. **Authentication**: who is this? The session cookie or token is checked. If missing or bad, answer **401**.
2. **Authorization**: may this user do this action on this resource? If not, answer **403**.

| Situation | Status |
| --- | --- |
| No token, expired token, bad signature | 401, with a `WWW-Authenticate` header for token APIs |
| Valid user, but a viewer tries to delete | 403 |
| Valid user asks for another tenant's invoice | 404 is often better: do not even confirm it exists |

> trap 401 is badly named: HTTP calls it "Unauthorized", but it means **unauthenticated**. 403 is the real "not allowed". Mixing them up confuses clients: on a 401 a good client refreshes its token or signs in again; on a 403 it should not retry.

### A signed-in user with the viewer role sends `DELETE /docs/42`. Which status fits?
level: easy
options: 401 | 400 | 403 | 500
answer: c
1. The user's token is valid, so authentication passed; 401 would wrongly tell the client to sign in again.
2. They are not allowed to delete, so this is an authorization failure: 403 Forbidden.
3. Nothing is wrong with the request's format (400) or with the server (500).

## Where checks belong

The rules for **where** to check are short and absolute:

- **On the server.** Hiding the Delete button in the UI is a nicety, not security. Anyone can send the request with `curl` or the browser's devtools.
- **On every request.** Not only at login, and not only on the page that lists items. Each API endpoint checks for itself.
- **Deny by default.** A new endpoint with no rule is closed, not open.
- **On the specific object**, not only the type: "may edit documents" is not enough; "may edit **this** document" is the question.
- **Using server-side facts**: the user id and tenant come from the verified session or token, never from the request body or a header the client controls.

A typical request pipeline, in order:

```sim arrange
items=Check the session or token (401 if bad)|Check the scope or role for this route|Load the resource by its id|Check this user may act on this resource (403 or 404)|Run the handler|Write the audit log
lines=yes
```

```js middleware.js
// coarse check: may this kind of user call this route at all?
const requirePermission = (perm) => (req, res, next) =>
  req.user.permissions.includes(perm) ? next() : res.status(403).json({ error: "forbidden" });

app.delete("/docs/:id", requireLogin, requirePermission("doc:delete"), async (req, res) => {
  const doc = await docs.find(req.params.id, req.user.tenantId);        // fine check: this object, this tenant
  if (!doc) return res.status(404).end();
  if (doc.ownerId !== req.user.id && !req.user.roles.includes("admin")) return res.status(403).end();
  await docs.remove(doc.id);
  audit.log({ who: req.user.id, did: "doc:delete", on: doc.id, result: "allowed" });
  res.status(204).end();
});
```

### A team removes the "Export all users" button for non-admins and says the feature is now secure. What is missing?
level: easy
options: A server-side check on the export endpoint, because anyone can call the API directly | Nothing, users cannot click a button they cannot see | Encrypting the button's code | Moving the button to another page
answer: a
1. The UI only decides what people see; the API decides what happens.
2. Anyone can open the browser's network tab, copy the request and send it again, or guess the endpoint.
3. The export endpoint itself must check the caller's role on every request.
why: Client-side checks are for convenience; server-side checks are for security.

## Ownership checks and IDOR

The most common serious API bug in the world is this one. OWASP lists it first in its API Security Top 10 as **broken object level authorization** (BOLA), also called **IDOR**:

```js the bug
// any signed-in user can read any invoice by changing the number in the URL
app.get("/invoices/:id", requireLogin, async (req, res) => {
  const invoice = await db.one("SELECT * FROM invoices WHERE id = $1", [req.params.id]);
  res.json(invoice);
});
```

Asha's invoice is 1001. She types 1002 and sees another company's invoice. A script that counts from 1 to 1,000,000 downloads them all.

```js the fix: scope the query to what the caller may see
app.get("/invoices/:id", requireLogin, async (req, res) => {
  const invoice = await db.oneOrNone(
    "SELECT * FROM invoices WHERE id = $1 AND tenant_id = $2",
    [req.params.id, req.user.tenantId],                 // from the verified session, not the request
  );
  if (!invoice) return res.status(404).end();
  res.json(invoice);
});
```

> trap Random ids do not fix IDOR: switching ids to UUIDs makes them hard to guess, but ids leak through URLs, logs, emails, shared links and other API responses. It is a good extra layer, never the check itself.

More places IDOR hides:

- Ids inside the **body**, not just the URL: `{"accountId": 77, "amount": 10}`.
- **Nested** resources: `/projects/5/tasks/900`, where task 900 belongs to project 6.
- **Write** endpoints: `PUT /users/12` with `"role": "admin"` in the body (mass assignment: only copy fields the caller may change).
- **Files**: `/download?file=invoice-1002.pdf`.
- **GraphQL** and batch endpoints that look up many ids at once.

See the [OWASP chapter](#s10) for the rest of the list.

### Users can view their order at `/orders/5531`. A user changes it to `/orders/5530` and sees a stranger's address. What is the bug, and the fix?
level: easy
options: XSS; escape the output | Weak password hashing; use bcrypt | CSRF; add a token | IDOR; the server must check the order belongs to the signed-in user (scope the query by user id)
answer: d
1. The server fetched the order by id alone and trusted that the caller should see it.
2. That is an insecure direct object reference (broken object level authorization).
3. Fix: look it up with `WHERE id = $1 AND user_id = $2`, using the user id from the session, and answer 404 when nothing matches.

### An API changes order ids from 1, 2, 3 to random UUIDs and closes the IDOR ticket. Is that right?
level: medium
options: Yes, UUIDs cannot be guessed | No: UUIDs only make ids harder to guess; they still leak through links, logs and other responses, so the ownership check is still needed | Yes, if the UUIDs are version 4 | No, UUIDs are slower
answer: b
1. Unguessable ids reduce blind enumeration, which helps.
2. But ids are not secrets: they appear in shared URLs, emails, analytics and other API calls.
3. Anyone who sees one can use it, so the server must still check the caller may access that object.

## ACLs: a list on each object

An **access control list** stores, on each object, who may do what:

| Document | Who | May |
| --- | --- | --- |
| roadmap.doc | asha | owner |
| roadmap.doc | ben | edit |
| roadmap.doc | team:design | view |

File systems (Unix permissions, Windows ACLs), S3 bucket ACLs and the "Share" dialog of Google Docs all work this way.

- **Good**: very precise; easy to answer "who can see this file?".
- **Bad**: hard to answer "what can Ben see?" across millions of objects; hard to change policy for everyone at once ("contractors may no longer export"); lists grow and go stale.

## RBAC: roles

**Role-based access control** puts a layer in between: users get **roles**, roles carry **permissions**.

```sql rbac tables
CREATE TABLE roles            (id serial PRIMARY KEY, name text UNIQUE);          -- viewer, editor, admin
CREATE TABLE permissions      (id serial PRIMARY KEY, name text UNIQUE);          -- doc:read, doc:edit, doc:delete
CREATE TABLE role_permissions (role_id int REFERENCES roles, permission_id int REFERENCES permissions,
                               PRIMARY KEY (role_id, permission_id));
CREATE TABLE user_roles       (user_id bigint, role_id int REFERENCES roles, tenant_id bigint,
                               PRIMARY KEY (user_id, role_id, tenant_id));       -- a role is per tenant
```

Check **permissions** in code, not role names: `can(user, "doc:delete")`, not `user.role === "admin"`. Then adding a "moderator" role is a data change, not a code change.

- **Good**: simple to understand and audit ("what can editors do?"); matches how companies think about jobs; cheap to check.
- **Bad**: it cannot see the **object** or the **context**. "Editors may edit documents" means every document. Fixing that with roles leads to **role explosion**: `editor-marketing`, `editor-marketing-eu`, `editor-marketing-eu-readonly`, and so on.

> tip Roles per tenant: in a SaaS app, a user can be an admin in one workspace and a viewer in another. Store roles with the tenant (or workspace) they apply to, as in the table above.

### A company has 40 departments and wants "editors may only edit their own department's documents" with RBAC alone. What happens?
level: medium
options: It works with one editor role | They need a role per department (editor-sales, editor-legal...), and the roles multiply with every new rule; an attribute or relationship check fits better | RBAC cannot have more than 10 roles | They must use ACLs only
answer: b
1. A role cannot refer to a property of the document, like its department.
2. So each department needs its own editor role, and the next rule (by region, by project) multiplies them again: role explosion.
3. ABAC handles it with one rule: edit if user.department == doc.department.

## ABAC: rules over attributes

**Attribute-based access control** decides with rules over four kinds of attribute:

| Kind | Examples |
| --- | --- |
| Subject (the user) | role, department, clearance, employment type, MFA used |
| Resource | owner, department, classification, tenant, status (draft, published) |
| Action | read, edit, delete, approve |
| Environment | time, IP range, device managed or not, country |

A policy is a list of rules such as "the owner may edit", "anyone in the same department may read", "only during work hours may anything be deleted". Pick a user, an action and a document, and compare plain roles with attributes:

```sim u12-policy
role=editor
action=edit
dept=other
```

- **Good**: expressive; one rule replaces dozens of roles; handles context like time and device.
- **Bad**: harder to answer "who can access X?" (you must evaluate rules against every user); harder to audit; rules can interact in surprising ways.

Most real systems mix: **RBAC for the coarse question** (may an editor use the edit endpoint?) and **attribute or ownership checks for the fine one** (this document, this tenant, this state).

### Under the policy above, an editor from another department tries to edit a document they do not own. RBAC alone says allow. What does ABAC say, and why?
level: medium
options: Allow, because editors may edit | Deny, because editors can never edit | Allow, if it is during work hours | Deny, because no rule matches: editors may only edit in their own department, and they are not the owner
answer: d
sim: u12-policy role=editor action=edit owner=no dept=other
1. RBAC only knows the role has `edit`, so it allows every document.
2. ABAC checks the rules: not admin, not reading, not the owner, and the department differs, so no rule matches.
3. Deny by default applies.

### Which request does ABAC allow but plain RBAC deny, in that policy?
level: hard
options: A viewer editing a document they own | An admin deleting at night | An editor reading a document from their own department | A viewer reading a document from another department
answer: a
sim: u12-policy role=viewer action=edit owner=yes dept=same
1. RBAC gives viewers only `read`, so editing is denied whatever the document.
2. ABAC has the rule "the owner may read and edit", and ownership is a fact about this user and this document.
3. The admin case is allowed by both; the editor reading their own department is allowed by both; a viewer reading another department is denied by ABAC and allowed by RBAC.
why: Ownership is per object. Roles are not.

## ReBAC: relationships, the Google Zanzibar idea

In apps like Google Drive, GitHub or Notion, access follows **relationships**: Asha owns a folder, the folder contains a document, Ben is in a team that can view the folder, so Ben can view the document. **Relationship-based access control** stores these relationships as simple facts called **tuples**:

```text tuples: object # relation @ user
folder:plans#owner@user:asha
folder:plans#viewer@team:design#member
team:design#member@user:ben
doc:roadmap#parent@folder:plans
```

And a small **model** says how relations imply each other. In OpenFGA's language:

```text an OpenFGA model
model
  schema 1.1
type user
type team
  relations
    define member: [user]
type folder
  relations
    define owner: [user]
    define viewer: [user, team#member] or owner
type doc
  relations
    define parent: [folder]
    define owner: [user]
    define editor: [user] or owner
    define viewer: [user] or editor or viewer from parent
```

The question "can Ben view doc:roadmap?" becomes a walk through the graph: roadmap's parent is plans; plans' viewers include team design's members; Ben is a member. Yes.

Google described its system, **Zanzibar**, in a 2019 paper. It stores trillions of tuples and answers checks in milliseconds for Drive, YouTube, Calendar and more. Open-source and hosted systems built on the idea: **SpiceDB** (AuthZed), **OpenFGA** (from Auth0/Okta, a CNCF project), **Permify**, **Ory Keto**.

- **Good**: models sharing, nesting and groups naturally; one central service answers "can X do Y on Z?" for many apps; it can also list "which docs can Ben see?".
- **Bad**: another critical service to run; every relationship change must be written to it, in step with your database; consistency is subtle (Zanzibar uses "zookies", consistency tokens, so a check is never answered from data older than the change that removed someone's access).

### In a Drive-like app, a user is added to a team that can view a folder. Why does ReBAC let them see a document deep inside that folder without any new rule?
level: medium
options: Because the document's ACL is copied to every member | Because RBAC gives every team member the viewer role everywhere | Because the model says a doc's viewers include its parent folder's viewers, and the team membership tuple connects the user to that folder | Because documents inside folders have no access control
answer: c
1. One new tuple was written: team:x#member@user:new.
2. The check walks the relationships: doc's parent is the folder, the folder's viewers include team:x members, the user is a member.
3. Nothing was copied, so removing the user from the team removes access everywhere at once.

## Multi-tenant isolation

In a **multi-tenant** SaaS app, many customer companies (tenants) share one database. The worst bug you can ship is one customer seeing another's data. Layers of defence:

1. **A tenant id on every row** of every tenant-owned table, and in every unique index (`UNIQUE (tenant_id, invoice_number)`).
2. **The tenant comes from the verified session or token**, never from the URL, body or a header the client sets.
3. **Every query filters by tenant**. Make it hard to forget: a repository layer or ORM scope that adds `tenant_id` automatically.
4. **Row-level security** in the database as a safety net, so a forgotten filter returns nothing instead of everything.
5. **Tests** that sign in as tenant A and try to read, list, update and delete tenant B's objects through every endpoint.

Ask for invoices as Asha from acme, then make a developer forget the filter, with and without RLS:

```sim u12-tenant
request=list
guard=app filter
```

PostgreSQL's row-level security looks like this:

```sql row-level security in PostgreSQL
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;          -- applies to the table's owner too
CREATE POLICY tenant_isolation ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid);

-- the app, at the start of each request's transaction:
BEGIN;
SELECT set_config('app.tenant_id', '6f1c2a9e-1d4b-4c1e-9a7e-2b5d8c0f3e11', true);   -- true: this transaction only
SELECT * FROM invoices;                                 -- only this tenant's rows, even with no WHERE
COMMIT;
```

> trap RLS has a few sharp edges: superusers and roles with `BYPASSRLS` skip it, so the app must connect as an ordinary role. With a connection pool, set the tenant **per transaction** (`set_config(..., true)` or `SET LOCAL`), or a pooled connection could carry the last request's tenant into the next one.

Other isolation models trade cost for stronger walls:

| Model | Isolation | Cost and effort |
| --- | --- | --- |
| Shared tables with `tenant_id` | Logical, needs discipline (and RLS) | Cheapest, easiest to run |
| Schema per tenant | Stronger; a query can only see one schema | Migrations across many schemas |
| Database per tenant | Strongest; easy per-tenant backup and deletion | Most expensive; for large or regulated customers |

### A bug report: after a deploy, one endpoint returns invoices from all customers. The team uses a tenant filter in application code. Which change would have prevented the leak even with the bug?
level: medium
options: Longer session timeouts | Caching the query results | Switching to UUIDs | Row-level security in the database, so rows of other tenants are invisible whatever the query says
answer: d
sim: u12-tenant guard=app+RLS bug=yes
1. The application filter is only as good as every developer remembering it in every query.
2. RLS makes the database add the tenant condition itself, using the tenant set for this transaction.
3. A forgotten `WHERE` then returns only the current tenant's rows, so the bug is harmless.
why: Defence in depth: the app filters, and the database refuses anyway.

### An API reads the tenant from a header `X-Tenant-Id` sent by the browser and uses it in every query. What is wrong?
level: medium
options: Headers are slower than cookies | The client controls the header, so any user can set another tenant's id and read its data; take the tenant from the verified session or token | Header names must be lowercase | Nothing, as long as HTTPS is used
answer: b
1. Anything in a request (URL, body, headers) is chosen by the client.
2. A user of tenant A can send `X-Tenant-Id: B` and the server would happily filter by B.
3. The tenant must come from what the server verified: the session record, or a signed claim in the token, and the user's membership in that tenant must be checked.

## Scopes and permissions are different things

In [OAuth](#u09), an app gets a token with **scopes**, like `invoices:read`. Scopes describe what the **app** may do on the user's behalf. Permissions describe what the **user** may do. The API must check both:

```text the rule
allowed = user may do it (roles, ownership, tenant)  AND  token's scopes include it
```

- An intern's token with `invoices:write` still cannot edit invoices the intern may not edit.
- An admin's token with only `invoices:read` cannot delete, even though the admin could in the web app.
- In machine-to-machine calls (client credentials), there is no user, so the service's own permissions are what count.

### An admin connects a reporting app with the scope `reports:read`. The app calls `DELETE /reports/9` with that token. Result?
level: easy
options: Allowed, because the user is an admin | Allowed, because the token is valid | Denied, because the token's scopes do not include deleting | Denied, because admins cannot delete reports
answer: c
1. The effective rights are the overlap of the user's permissions and the token's scopes.
2. The admin may delete, but only delegated reading to this app.
3. So the API refuses with 403 (`insufficient_scope`).

## Policy engines

As rules grow, scattering `if` statements through hundreds of endpoints makes them impossible to review. A **policy engine** pulls the rules out into one place:

- the **policy enforcement point** (PEP) is your code at the check: "may this user do this?";
- the **policy decision point** (PDP) is the engine that evaluates the policy and answers allow or deny.

**Open Policy Agent (OPA)** is the best-known general engine, with policies written in Rego. It also guards Kubernetes and API gateways:

```text docs.rego (OPA)
package docs.authz

default allow := false

allow if input.user.role == "admin"

allow if {
	input.action == "read"
	input.user.department == input.resource.department
}

allow if {
	input.action in {"read", "edit"}
	input.resource.owner == input.user.id
}
```

The service sends a JSON input (`user`, `action`, `resource`) and gets `{"result": true}` back, either over HTTP to an OPA sidecar or from an embedded library.

Other engines you will hear about:

- **Casbin**: a library for many languages; you describe the model (ACL, RBAC, ABAC) in a small config file and keep policies in a database.
- **Cedar**: Amazon's policy language, used by Amazon Verified Permissions; designed to be analysed and proven correct.
- **OpenFGA, SpiceDB**: the ReBAC engines from the section above.

The benefits: one reviewed place for rules, tests for policies, a decision log for audits, and the same answer from every service. The costs: another moving part, and the engine needs the right attributes, so you must send them or let it fetch them.

## Enforce in middleware or in the data layer?

Both, for different questions:

| Layer | Good for | Example |
| --- | --- | --- |
| Gateway or middleware | Coarse checks before any work | Valid token, scope `orders:write`, role may use this route |
| Service / handler | Checks needing the loaded object | Owner of this order, order not yet shipped |
| Data layer | Filtering what can be seen at all | `tenant_id` in every query, RLS, list endpoints |

Lists need special care. Checking each row after loading 10,000 rows is slow and breaks pagination (page 1 shows 3 items out of 20). Push the rule **into the query** instead: `WHERE tenant_id = $1 AND (owner_id = $2 OR department = $3)`, or ask the ReBAC engine for the list of allowed ids.

### A list endpoint loads 20 documents per page, then removes the ones the user may not see. Users complain that pages show 3 or 4 documents. What is the better design?
level: medium
options: Put the permission rule into the database query, so each page holds only allowed documents | Load 100 per page instead | Hide the page numbers | Check permissions in the browser instead
answer: a
1. Filtering after loading breaks pagination and wastes work.
2. Pushing the rule into the query (or asking the policy engine for allowed ids first) returns full pages of allowed items.
3. Checking in the browser would expose data the user may not see.

## Auditing

Authorization is not finished when the check passes. You also need to be able to answer, months later, "who accessed this, and who changed their permissions?":

- Log **every decision on sensitive data**, allowed and denied: who (user, tenant, IP, client app), what action, which resource, the result and the reason (which rule or role).
- Log **every change to permissions**: role grants, sharing, admin actions, impersonation by support staff.
- Make logs **append-only** and keep them away from the people they record (a separate store or account).
- Alert on patterns: many 403s from one user (someone probing for IDOR), a sudden mass export.
- Run periodic **access reviews**: managers confirm who still needs which role.

```json one audit event
{"at":"2026-12-17T09:41:07Z","actor":"user:asha","tenant":"acme","client":"web",
 "action":"invoice:export","resource":"invoice:1001","decision":"allow","rule":"owner","ip":"203.0.113.7"}
```

## Interview questions

### What is the difference between authentication and authorization, and between 401 and 403? *
level: easy
- **Authentication** answers "who are you?": checking a password, passkey, session cookie or token.
- **Authorization** answers "what may you do?": checking roles, permissions, ownership, tenant and scopes for this action on this resource.

Authentication always comes first, since you cannot decide what someone may do before you know who they are.

- **401 Unauthorized** really means **unauthenticated**: no credentials or invalid ones (missing, expired, bad signature). The client should sign in or refresh its token. Token APIs add a `WWW-Authenticate` header.
- **403 Forbidden** means authenticated but not allowed. Retrying will not help.
- **404** is often returned instead of 403 for objects the user may not even know exist (another tenant's invoice), to avoid leaking that they exist.

### Compare RBAC, ABAC and ReBAC. When would you use each? *
level: medium
| | RBAC | ABAC | ReBAC |
| --- | --- | --- | --- |
| Decides by | The user's roles | Rules over attributes (user, resource, action, context) | Relationships between users and objects |
| Example | Editors may edit | Same department may read; delete only in work hours | Viewers of a folder can view its documents |
| Strength | Simple, easy to audit | Expressive, context-aware | Sharing, nesting, groups; can list what a user can see |
| Weakness | Role explosion; blind to the object | Hard to audit "who can access X" | Another service to run and keep in sync |
| Typical use | Internal tools, admin panels, coarse API permissions | Regulated data, context rules | Collaboration apps: Drive, GitHub, Notion |

In practice you combine them: RBAC for coarse route access, plus ownership/tenant (attribute) checks on objects, and ReBAC when users share objects with each other. Mention **ACLs** as the per-object ancestor of ReBAC, and that checks should use permission names, not role names, in code.

### What is IDOR (BOLA), and how do you prevent it systematically? *
level: medium
**IDOR**, or **broken object level authorization**, is when an API uses an id from the request to fetch an object without checking that the caller may access that object. Changing `/orders/5531` to `/orders/5530` shows another user's order. It is number one in the OWASP API Security Top 10.

Prevention:

- **Scope every query** by the caller: `WHERE id = $1 AND user_id = $2` or `AND tenant_id = $2`, with the ids taken from the verified session or token.
- Build it into the **data access layer** (repositories or ORM scopes that require a tenant/user context), so a developer cannot forget it.
- **Row-level security** in the database as a backstop.
- Check **writes and nested resources** too (`/projects/5/tasks/900`), and use an allow-list of fields on updates (mass assignment).
- Return **404** for objects the caller may not see.
- **Tests**: for every endpoint, an automated test that tenant A cannot read or change tenant B's objects.
- **Monitoring**: alert on many 403/404s across sequential ids.

UUIDs make enumeration harder but are not a fix, because ids leak.

### How would you design data isolation for a multi-tenant SaaS application?
level: hard
Start with the model, then the defences.

**Model**, by customer size and regulation:

- Shared tables with a `tenant_id` column: cheapest and simplest, the default for most SaaS.
- Schema per tenant, or database per tenant for large or regulated customers (easy per-tenant backup, restore, deletion and data residency). Many companies run a mix: pooled for small tenants, silos for big ones.

**Defences** for the shared model:

1. `tenant_id` on every tenant-owned row and in composite keys and unique indexes.
2. The tenant comes from the verified session or token (and the user's membership is checked), never from client input.
3. A data access layer that requires a tenant context for every query.
4. **Row-level security** in PostgreSQL, set per transaction with `set_config('app.tenant_id', ..., true)`, the app connecting as a role without `BYPASSRLS`.
5. Tenant-aware caches (tenant id in every cache key), search indexes, file storage paths and background jobs (jobs carry the tenant id; workers set the context).
6. Cross-tenant tests in CI, and per-tenant rate limits so one tenant cannot starve others.
7. Audit logs with the tenant id; alerts on cross-tenant access attempts.

Trade-offs to mention: RLS adds a little query planning overhead and needs care with connection pools; silos isolate better but multiply migrations and cost.

### Where should authorization checks be enforced in a system with a frontend, an API gateway and several services?
level: medium
- **Never only in the frontend.** The UI may hide buttons for usability, but anyone can call the API directly.
- **API gateway**: coarse, cheap checks before traffic reaches services: token valid, not expired, right audience, required scope for the route, rate limits.
- **Each service**: the real decisions, because only the service knows the object: ownership, tenant, state ("cannot edit a shipped order"). Services should not trust that the gateway checked; they verify the token or the signed identity they receive (zero trust).
- **Data layer**: tenant filters and row-level security, so mistakes in code fail closed.
- **Centralised policy**: for consistency, services can ask a policy engine (OPA sidecar, OpenFGA, Cedar) instead of each writing its own rules.

The principle: check as early as possible for cheap rejections, and as close to the data as possible for correctness, with deny by default everywhere.

### How does Google Zanzibar work, at a high level?
level: hard
Zanzibar (Google, 2019 paper) is a global authorization service for ReBAC, used by Drive, YouTube, Calendar, Cloud and more.

- **Data**: relationship tuples `object#relation@user`, where the user can be a user or a set like `group:eng#member`. For example `doc:readme#viewer@group:eng#member`.
- **Namespace configuration**: per object type, rules that derive relations from others, such as "editors are also viewers" and "viewers of the parent folder are viewers of the doc" (tuple-to-userset rewrites).
- **APIs**: **Check** (can user U do R on object O?), **Read** and **Write** tuples, **Expand** (who has R on O, as a tree), and **Watch** for changes. Open-source descendants add **ListObjects** (which docs can U view?).
- **Consistency**: the "new enemy problem": if Ben is removed from a folder and then new secret content is added, a check must not use data from before the removal. Zanzibar returns a **zookie** (a consistency token) on writes; content stores it, and later checks are evaluated at least as fresh as that zookie. It is built on Spanner's globally consistent timestamps.
- **Performance**: heavy caching, request hedging and denormalised group membership (the Leopard index) give checks in a few milliseconds at millions of requests per second.

Open-source implementations: SpiceDB, OpenFGA, Permify, Ory Keto. The trade-off is running another critical service and keeping tuples in sync with your own database.

### What is the difference between OAuth scopes and user permissions?
level: medium
- **Scopes** limit what an **application** may do on a user's behalf. The user grants them on a consent screen, and they live in the access token (`orders:read`).
- **Permissions** (roles, ownership, tenant membership) describe what the **user** may do in your system, whatever app they use.

An API must enforce both: the action is allowed only if the user may do it **and** the token's scopes include it. Scopes can only narrow a user's power; they never grant something the user could not do. A token with `orders:write` held by a viewer still cannot edit orders.

For machine-to-machine tokens (client credentials) there is no user, so the client's own granted scopes or roles are the permissions. Some systems put fine-grained permissions into tokens as claims, but that makes tokens large and stale when permissions change, so most keep the token coarse and look up fine-grained permissions at request time.

### Design the permission system for a document collaboration app (like Google Docs).
level: hard
Requirements to state first: users belong to organisations; documents live in folders, which nest; documents can be shared with users, groups, the whole organisation or "anyone with the link"; roles per share are owner, editor, commenter, viewer; access must be revoked instantly.

Design:

- **Model**: ReBAC. Tuples such as `doc:d1#parent@folder:f1`, `folder:f1#editor@group:design#member`, `doc:d1#viewer@user:*` for link sharing. Rules: owner implies editor implies commenter implies viewer; a document inherits viewers and editors from its parent folder.
- **Engine**: SpiceDB or OpenFGA as a central authorization service, rather than per-document ACL rows checked by hand. Every share, unshare, move and group change writes tuples (through an outbox so they stay in step with the main database).
- **Checks**: every API call (open, edit, comment, export) calls `Check(user, permission, doc)`; the editor's real-time channel re-checks on connect and listens for revocations.
- **Lists**: "shared with me" and search use `ListObjects` or a permission-aware search index, not filtering after the fact.
- **Organisation policy** (ABAC on top): admins can forbid sharing outside the domain or forbid "anyone with the link" for confidential labels.
- **Consistency**: use consistency tokens so a removed user cannot read content written after their removal.
- **Audit**: log shares, permission changes and access to sensitive docs; show owners "who has access".

Trade-offs: a central authorization service adds latency (cache checks briefly, batch them) and is a critical dependency (run it highly available). It pays off in correctness and in answering "who can see this?" instantly.

### How do you audit authorization, and why does it matter?
level: easy
Audit logs answer "who did what to which data, and was it allowed?" after the fact, for incident response, compliance (SOC 2, ISO 27001, HIPAA, GDPR) and spotting abuse.

What to record:

- Sensitive reads and every write: actor (user, tenant, client app, IP), action, resource, time, decision and reason (which rule or role).
- **Denied** attempts too: many 403s are a sign of probing.
- Every change to permissions: role grants, shares, admin impersonation, policy changes.

How to keep them trustworthy:

- Append-only, separate storage, restricted access; no one should be able to delete their own trail.
- Structured (JSON) with stable fields so they can be searched and alerted on.
- Retention that matches your compliance needs, and no secrets or tokens in the log.

Then use them: alerts on anomalies (mass export, cross-tenant attempts) and regular access reviews where managers confirm each role is still needed.
