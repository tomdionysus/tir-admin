# Tir Admin: active plan

## Resume here

Stopped at the design, on the maintainer's word (2026-12-10): they are reviewing the design below
and will come back with changes. Build nothing until they say so. Nothing is built: configuration
files, the licence and empty directories only; no install, no test run, no source in `src/`. Work
happens on `develop`; there is no `main` and no remote yet.

Next, in order, each on the maintainer's word:

1. Take their changes to the design into this file.
2. A proving spike in this repository only (the console, a fixture plugin served from a second
   local origin, a fake Lugh), then the scaffold proper (composition root, ports, adapters,
   fakes, IoC check, header check, README, CONTRIBUTING, docs/architecture.md).

Waits on the maintainer: their review of the design, and open questions 5 and 6. Waits on other
sessions (told only on the maintainer's word): Lugh, Ilmarinen and the rest, for the
service-side work listed below.
basemind's MCP server did not connect in this session; code was read with the Read tool.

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

## Standing orders (the maintainer's, 2026-12-10, relayed by the Lir Development Cluster session)

- The repository carries an `LLMS.yaml` in its root, committed with the first release and written
  once the design has been reviewed. It refers to documents and does not contain them. The rules
  and steps: `/Users/tom/devroot/lir-develop-cluster/build/llms-yaml-order.md`.
- Useful additions to its schema are suggested by message to the LLMS.yaml session, with a real
  example; until reviewed, a field of our own begins with `x-`.

## Proposed design (mine; under the maintainer's review, not yet agreed as a whole)

Pattern: "run-time integration via JavaScript" from the micro-frontends literature (the
mount/unmount lifecycle single-spa formalised), written by hand over native `import()`. No
Module Federation, no single-spa, no import map.

- **One screen set, two entries per service.** `routes.tsx` (route objects and sections);
  `main.tsx`, the standalone composition root (cookie session, as now); `plugin.tsx`, exporting
  the plugin. Built by Vite: the app build as now, plus a library build (`formats: ['es']`,
  nothing external). Standalone users change nothing.
- **Manifest** at `/.well-known/tir-admin.json` on the service's origin: `contract` (1), `id`,
  `title`, `version`, `entry` (the module's hashed path), `audience`, `scopes`.
- **Contract 1** (types in the library): `mount(root: ShadowRoot, host): () => void`, where host
  gives `basePath`, `cluster {id,title}`, `apiBase`, `accessToken(): Promise<string>` for this
  plugin's audience only, `reauthenticate(acr?)`, `account`, `log`. Mismatched contract: refused
  with a plain message.
- **Shell split, as AWS does:** the console owns one bar (cluster, service, who is signed in,
  sign out); the plugin keeps its own section navigation. `AdminShell` gains an embedded form
  without brand, account and sign-out. No navigation API crosses the boundary.
- **Routing:** the console owns `/c/<cluster>/<service>/...` with a hand-written matcher over a
  navigation port (no router dependency in the console); the plugin runs
  `createBrowserRouter(routes, { basename: host.basePath })`.
- **Styles:** each plugin mounts in a shadow root and adopts its own stylesheet (`?inline`), so it
  renders exactly as it does standalone and two versions cannot collide. Tokens are CSS custom
  properties, which inherit through the boundary; the font is declared by the document.
- **Sign-on:** one Lugh issuer per cluster, signed in lazily; code flow with PKCE; refresh token
  in memory, rotated; an access token per audience. A reload costs one silent redirect through
  Lugh. Lugh already has `spa` and `api` kinds, per-audience tokens, rotation and DPoP.
- **Registry:** a static `config.json` beside the console: clusters, each with its Lugh issuer,
  the console's client id there and the plugin origins. The console's requests are exactly: its
  own files, Lugh's OIDC endpoints, and each listed origin's manifest and module.
- **Console dependencies:** react, react-dom, the UI library (vendored at a tag). Ports:
  navigation, module loader, HTTP, clock, timers, random and digest, session store (the PKCE
  verifier across the redirect), logger; real adapters and fakes; one composition root.
- **Trust:** a plugin is trusted code in the console's page (it could read other plugins'
  tokens). Origins are allow-listed in the configuration; there is no isolation short of iframes.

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

1. Go-ahead for the proving spike in this repository (asked 2026-12-10: not yet, design first).
2. The library repository's name and package name (working name `tir-admin-ui`), and who
   creates it, once the spike has proved the contract.
3. (Settled: a static configuration file.)
4. (Settled: console bar, plugin navigation.)
5. Unconfirmed scaffold choices: tagline "The Administration Console", accent tint, Node 24,
   `build/dist`. Formatting now follows Lugh's dashboard (tabs, double quotes), not
   corvus-hf-admin's.
6. For Lugh's session: how a public client gets tokens for several audiences (one refresh token
   narrowed per audience at the token endpoint, or a code flow per audience), CORS on
   `/oauth2/token` for the console's origin, and step-up (`acr`) for a token-bearing caller.

## Not considered further

Linked standalone apps with a shared header (what AWS itself does: separate apps, full page
loads, a common header) would need no tokens in the browser and no CORS, but every service would
have to carry the registry of every other, and the maintainer asked for plugins in one console.
