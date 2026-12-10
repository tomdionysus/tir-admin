# Tir Admin: active plan

## Resume here

The spike and the console are built and pass (`TODO/COMPLETED.md`). Branch `develop`; only the first
commit (9aa2c58) is made, the rest is in the working tree and waits for the maintainer to ask for a
commit. No remote.

Next, in order:

1. The maintainer looks at it (`npm run spike`, http://127.0.0.1:4180) and answers open questions
   2 and 5.
2. On the maintainer's word, Lugh's session is told of question 6, and the services' sessions of the
   service-side work. `docs/plugins.md` is what to send them to.
3. The UI library, once it has a name and a repository: the contract moves there, and the console
   takes its styles from it.
4. A first real plugin against a real Lugh, then the first release, with `LLMS.yaml`.

Code is looked up with `basemind -q code grep <pattern>`; a hook blocks grep and git grep on code.

## What this project is

The unified admin console of the Tir stack: one static single-page app that loads each service's
own admin screens as plugins, from that service's own origin, across several clusters and
non-Tir systems. It administers nothing itself.

## Decisions (the maintainer, 2026-12-10)

- **Plugins are self-contained ES modules**, loaded by dynamic `import()`, each with its own React
  and its own copy of the UI library. Reason: clusters on different releases must coexist; shared
  run-time dependencies would tie every service's release to the console's.
- **Sign-on: tokens in memory.** The console is a Lugh `spa` client (code flow, PKCE) and holds
  short-lived access tokens per audience in memory only. Reason: SameSite session cookies do not
  travel across origins, and a gateway daemon was refused.
- **The UI library lives in its own repository** (not here, not in Lugh). It takes over
  `@lugh/admin-ui` (lugh/lugh/ui, 0.8.0) and adds the plugin contract.
- **Dashboards move from React Router framework mode to route objects**, one route table used by
  both the standalone root and the plugin entry.
- **The console talks to nothing directly, except Lugh for sign-on.** All administration happens
  in the services' own admin interfaces loaded as plugins. So the plugin, not the console, calls
  the service's API; the console only hands it a token source.
- **A common, well-known React pattern, no frills; IoC and minimal dependencies; fast, accurate,
  trouble free.** Downstream projects coalesce on the standard styling and components.

- **The contract types live here first**, and move to the library repository once a spike has
  proved them. Reason: nothing new is created outside this directory until the contract is known
  to work.
- **The registry is a static configuration file** beside the console. Reason: no service needs a
  new endpoint, and the list is also the allow-list of trusted origins.
- **The console draws one bar; the plugin draws its own navigation.** Reason: nothing about
  navigation crosses the boundary, so hosted and standalone behave the same.

- **Taken while building (mine, 2026-12-10; the maintainer may overrule them):**
  - The manifest is only `contract`, `version` and `entry`. Title, identifier and scopes are in the
    registry. Reason: scopes are needed before the sign-on, and a service should not choose its own
    reach.
  - A token is narrowed by scope, not audience. Reason: Lugh has no audience per request.
  - Lugh's endpoints are taken from its issuer, with no discovery request. Reason: they are fixed by
    Lugh's documentation, and it is one thing fewer to fail.
  - No timer port: the one deadline is the HTTP adapter's. No UI library yet, so the console carries
    the few styles it needs, with Lugh's values.

## Standing orders (the maintainer's, 2026-12-10, relayed by the Lir Development Cluster session)

- The repository carries an `LLMS.yaml` in its root, committed with the first release and written
  once the design has been reviewed. It refers to documents and does not contain them. The rules
  and steps: `/Users/tom/devroot/lir-develop-cluster/build/llms-yaml-order.md`.
- Useful additions to its schema are suggested by message to the LLMS.yaml session, with a real
  example; until reviewed, a field of our own begins with `x-`.

## Design (approved by the maintainer, 2026-12-10)

Built as `docs/architecture.md` and `docs/plugins.md` describe. Still to come from it: `AdminShell`
gains an embedded form without brand, account and sign-out, and the UI library is vendored at a tag.

Found in the library, to change when it moves (facts, read 2026-12-10):

- `ApiClient` is same-origin, cookie and CSRF only: it needs its authorisation injected (cookie
  and CSRF, or bearer from a token function) and `credentials` set to match.
- `useEvents` uses `EventSource`, which cannot carry an `Authorization` header: under bearer it
  needs a fetch stream.
- `Confirm` listens on `window` and renders in place (no portal): works in a shadow root.
- `AdminShell` reads `window.location.host` and posts a sign-out form: both standalone-only.
- `admin.css` selectors on `:root`/`body` must also match `:host`.

Service-side work (other sessions, on the maintainer's word): accept bearer tokens on the API
(Dannan's HTTP core plans it), CORS for the console's origin on the API and on the manifest and
module, the well-known manifest, the route-object migration, the plugin entry and library build.

## Open questions (for the maintainer)

2. The library repository's name and package name (working name `tir-admin-ui`), and who
   creates it, once the spike has proved the contract.
5. Unconfirmed scaffold choices: tagline "The Administration Console", accent tint, Node 24,
   `build/dist`. Formatting now follows Lugh's dashboard (tabs, double quotes), not
   corvus-hf-admin's.
6. For Lugh's session: CORS on `/oauth2/token` for the console's origin. A search of Lugh's index
   finds none, and without it no browser client on another origin can redeem a code, so this blocks
   the console against a real Lugh. Also how an API tells a token-bearing caller it needs a higher
   `acr`; and an application holds at most 32 audiences.

## Not considered further

Linked standalone apps with a shared header (what AWS itself does: separate apps, full page
loads, a common header) would need no tokens in the browser and no CORS, but every service would
have to carry the registry of every other, and the maintainer asked for plugins in one console.
