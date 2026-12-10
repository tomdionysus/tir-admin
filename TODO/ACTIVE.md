# Tir Admin: active plan

## Resume here

The spike and the console are built, pass, and are on `develop`, pushed to `origin` (public,
GitHub). The UI library, `../tir-admin-ui`, was made here and
handed to its own session, "Tir Admin UI Library", on 2026-12-10; its tree is read-only from here.

Next, in order:

1. Wait for the library's 0.1.0 tag. Its session has fixed the three faults it was told of, the
   maintainer has approved the tag, and it waits only for the coordinator to read its `LLMS.yaml`.
   It says when the tag exists; tell the coordinator then, since the services' move to the library
   and their plugin builds wait on it.
2. Use it here, pinned at that tag: the contract and the styles from the library in place of
   `src/contract/contract.ts` and the copied values (`manifest.ts` stays), and the fixture's screens
   in its embedded shell. How the tag is fetched is settled here; the proposal is as Lugh's dependants
   do, the repository at a tag and a dependency by file path. Check that React is not bundled twice.
   The contract is unchanged; `Api` takes a timer as its second argument, `BearerEvents` takes
   `() => host.reauthenticate()` as its second, and a stream must send something every 60 s.
3. A first real plugin against a real Lugh, then the first release, with `LLMS.yaml`.

CORS on every API is the coordinator's (the Lir Development Cluster session): it is in its plan, it
has asked Dannan to judge doing it once in its HTTP core, and it follows the releases now in their
gates. Until then the console cannot sign on to a real Lugh, and the spike's stand-ins serve. It takes
to Lugh, after Lugh's 0.8.0, how an API asks a token-bearing caller for a higher `acr` (RFC 9470
proposed).

The service-side work below was sent to the coordinator on 2026-12-10, which orders it around the
services' releases. Suggested to it: Lugh all the way through first. Nothing waits on the maintainer.

Code is looked up with `basemind -q code grep <pattern>` and read with Read; a hook blocks grep, sed
and the like on code.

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

- **The contract types move to the library**, now that the spike has proved them. The library has its
  copy; the one here goes when the console takes the tag. Until then neither changes alone.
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

- **Every API does CORS** (the maintainer, 2026-12-10): a common duty of the stack, not Lugh's alone.
  Reason: plugins call their own services from the console's origin.
- **The library is `tir-admin-ui`** (the maintainer, 2026-12-10), a repository beside this one, with
  its own agent. The console takes it at a tag from the start, 0.1.0 first, not by a sibling path:
  the maintainer's choice, whose cost is a new tag for each library change.
- **The starting choices stand** (the maintainer, 2026-12-10): the tagline "The Administration
  Console", Node 24, builds in `build/dist`.

- **The repository is public on GitHub, and commits and pushes to `develop` need no further word**
  (the maintainer, 2026-12-10).
- **The service-side work is ordered by the coordinator** (the maintainer, 2026-12-10), not told to
  each service from here.

## Standing orders (the maintainer's, 2026-12-10, relayed by the Lir Development Cluster session)

- The repository carries an `LLMS.yaml` in its root, committed with the first release and written
  once the design has been reviewed. It refers to documents and does not contain them. The rules
  and steps: `../lir-develop-cluster/build/llms-yaml-order.md`.
- Useful additions to its schema are suggested by message to the LLMS.yaml session, with a real
  example; until reviewed, a field of our own begins with `x-`.

## Design (approved by the maintainer, 2026-12-10)

Built as `docs/architecture.md` and `docs/plugins.md` describe. Still to come from it: the
UI library, vendored at a tag.

Service-side work (other sessions, through the coordinator): accept bearer tokens on the API
(Dannan's HTTP core plans it), the well-known manifest, the route-object migration, the plugin entry and library build.

## Not considered further

Linked standalone apps with a shared header (what AWS itself does: separate apps, full page
loads, a common header) would need no tokens in the browser and no CORS, but every service would
have to carry the registry of every other, and the maintainer asked for plugins in one console.
