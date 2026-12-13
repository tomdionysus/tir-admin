# Tir Admin: active plan

## Resume here

Working again on the maintainer's word (2026-12-13). The console is built on the library, `tir-admin-ui`
(taken at 0.1.6), and is on `develop`, pushed to `origin` (GitHub, public) and `forge` (its backup, the
same commits); every push goes to both (the forge's hold ended 2026-12-13).

In hand, the maintainer's order: the console on a live cluster, with the admin UI of every service there
as a plugin, a Lugh to sign on with and example users of differing roles. Where it stands (2026-12-13):

- The maintainer asked for it the same day, then chose to wait for Aonbharr to serve it. Aonbharr has no
  listener or package until after Dannan 0.15.0 (days); it tells us when both exist. The maintainer allowed
  it a plain-HTTP listener on loopback behind the node's HAProxy, which holds 443 with an ECDSA certificate.
  Nothing else serves the console there: not a Node server, and not HAProxy itself, whose `return file`
  answers only within one buffer (16 kB by default).
- Lugh 0.8.1 goes onto the node as one temporary directory, installed by Lugh's session on the
  maintainer's yes there; everyone enrols again on the later cluster.
- Sign-on is through Lugh, with no other gate. One host name serves the console and Lugh: Lugh's paths go
  to Lugh, the rest to the console, so Lugh 0.8.1 needs no CORS. Its API takes Lugh's tokens already.
- Lugh's plugin is built from Lugh's `develop` (5ed38f8; the maintainer's choice), in ignored
  `build/lugh-plugin/`: one module, 598 kB (142 kB gzipped), with its manifest.
- With Aonbharr serving: the host name is put to the maintainer, Manannan's session makes the record, and
  this session adds a host route and backends to that node's HAProxy on the maintainer's yes, with an
  armed revert and `haproxy -c` before a reload, and checks the forge still answers afterwards.
- Aonbharr builds its own plugin now, alongside its listeners (the maintainer, 2026-12-13); told the contract,
  the library and the rules, and asked for its scopes. This session tries it in the console once it builds.
- The example users: Lugh's rule that nobody reaches past what they hold means a directory manager cannot
  join the administrators' group, so all four may go live.

Ready here, in ignored `build/live/` with placeholder names: `config.json`, the application to register in
Lugh, and the example users and groups. Aonbharr's design covers what the build needs of a server
(the README's "Deploying it"); the maintainer approved it and it is not built yet. For our upload to it:

- each file goes with its own `Content-Type` and `Cache-Control`: `max-age=31536000, immutable` for
  `assets/`, without `public`, which it refuses; `no-cache` for `index.html` and `config.json`;
- the content policy is not part of the upload: an operator sets it by a command as root on one node, so
  for a new service that is done first, then `config.json`;
- no 304 at first, and no switch of a whole set, so the README's order of upload matters.

Aonbharr writes when it can serve; nothing else waits on this session. The cluster's details are in the
session's own notes.

**In progress: the common shape of every admin API and plugin** (the coordinator's plan, under the
maintainer's rulings of 2026-12-13: the coordinator's own tree, read in
full). This repository owns the contract. Agreed with the coordinator, in this order, each step tested from
the contract and seen red once, with an input read of the readers:

1. (a) Done, 2026-12-13: `docs/admin-api.md`, with the stand-ins on it (see COMPLETED). Waiting on the
   coordinator, who has the red run and the green one. Accepted by the coordinator 2026-12-13.
2. (b) In progress. Tests are written, and the unit run went red (3 files: the token module was missing
   and the registry refused `signIn`): `src/domain/registry.test.ts`, `src/signon/tokenSignIn.test.ts`,
   the "given tokens by hand" block of `src/App.test.tsx`, and `spike/e2e/tokens.test.ts`. The e2e red
   run is still to do. The stand-in stack takes `startStack(port, "token")` and `stack.mint(scopes, acr)`.
   Still to write: the `signIn` field in `registry.ts`; `src/signon/tokenSignIn.ts`, a class holding
   tokens per service with states none, held and dropped (with acr), `give` (RFC 6750 characters, an
   optional `Bearer ` taken off), `drop`, `forget`, `accessToken`; a `tokens` map in `App`; the token form
   and banner in `ServiceScreen`, with the plugin remounted after a re-give; "Forget tokens" in
   `ConsoleBar`; `main.tsx`, `contentPolicy.ts`, and the docs (architecture, plugins, README config).
   Pluggable sign-in, as agreed: Each cluster in `config.json` has a `signIn` of kind `lugh` (issuer, clientId:
   today's flow, moved) or kind `token`. The kinds are built into the console's bundle and never loaded
   from another origin, since sign-in sees every token. Under `token`, a token is asked for per service the
   first time its plugin needs one, held in memory only, dropped on a 401, and asked for again by
   `reauthenticate`. `PluginHost` is unchanged.
3. (c) The Dannan route shapes under `/api/v1/dannan/` (membership, peers, transport, agreement, clock),
   agreed with Dannan's session directly and written into `admin-api.md`. Then the contract of a shared
   `Overview` (over `whoami`, `cluster`, `node`) and of the Dannan components (props, routes, states), with
   the console's tests. The library's own session builds and tags them; the coordinator asks the
   maintainer to start that session when this is ready. No sibling edits.

Next, after that:

1. A first real plugin against a real Lugh. The coordinator (the Lir Development Cluster session) says
   when there is one: after Lugh's 0.8.0 tag come its UI on the library and its plugin build, then
   bearer tokens and CORS on its API through Dannan's HTTP core (0.16.0). The other services follow
   once that plugin works here. Until then the spike's stand-ins serve.
2. The first release. `LLMS.yaml` is in, written for the branch as it is; before the tag it is checked
   whole against the release, run through its checker, and given `version` and `checked_against`. Its
   `status`, "no release" and "no real service" lines are the ones that will be out of date.

The maintainer (2026-12-11): every project with a suitable admin UI adds the plugin split and
refactoring to its plan. Planning only: Lugh's plugin still comes first, and nobody starts ahead of
their current release. The coordinator collects the answers:

| Project | Its plan |
|---|---|
| Lugh | In. Route table, two entries and the library done; every screen still to be tested in both forms. Serving the plugin, CORS and bearer tokens wait for Dannan 0.16.0 |
| Ilmarinen | In. After its 0.1.1 is deployed; the administrator's screens only, the forge's pages stay standalone |
| Lir | In. Its dashboard is planned, not started, and will be a plugin from the start. Waits for Dannan 0.16.0 |
| Louhi | In. Its dashboard is designed, not begun, and will be built on the library. Waits for Dannan 0.16.0 |
| Manannan | In, as its 0.7 on Dannan 0.16.0 (the maintainer, 2026-12-13); 0.6.0 keeps the admin password. One origin per cluster, through each node's HAProxy with an ECDSA certificate, Lugh tokens and a scope on every route, RFC 9470 step-up on a roll commit and DNSSEC changes. Scopes proposed: `manannan:read`, `manannan:records.write`, `manannan:zones.write`, `manannan:keys.write`, `manannan:keys.commit`, `manannan:dnssec.write` |
| Kvasir | In. Its dashboard is planned, not started, and will be a plugin from the start. Waits for Dannan 0.16.0 |
| Aonbharr | In, building it now against stand-ins, read and write (the maintainer, 2026-12-13). Scopes: `aonbharr:read`, `aonbharr:admin`. Its real API waits for its listeners (Dannan 0.15.0), Lugh token checks, CORS (Dannan 0.16.0) and a tenant API |
| Mimir | In, as its 0.4.0, after 0.3.0 (the maintainer's ruling, 2026-12-13): an HTTPS JSON admin API on Dannan's HTTP server with CORS, Lugh tokens on every route, RFC 9470 step-up. Scopes proposed: `mimir:read`, `mimir:admin` |
| Macha | Does not apply: its server has no admin UI and plans none. Its client repositories were not checked |
| AthenaSIP | Missing: no session is running |

Only projects that are public are listed here; the others are in the session's own notes.

Lugh says (2026-12-10) that a narrowed refresh keeps the sign-on's `acr` (read in its code, a test to
come with its bearer work) and that `acr_values` makes a signed-in person step up (tested there). The
first real plugin proves both from here. The console is not registered with Lugh's audience until
Lugh says that its release on Dannan 0.15.0 is out.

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

- **The contract types are the library's**, now that the spike has proved them. The check on a manifest
  stays here.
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
  - No timer port: the one deadline is the HTTP adapter's.
  - The console takes the contract and the base styles from the library, and none of its components.
    Reason: its bar is not a service's shell.
  - The stand-in services write the manifest by hand. Reason: Node strips no types under
    `node_modules`, and a real service has only the document to go by.

- **A service asks for more assurance by RFC 9470** (agreed with the coordinator, 2026-12-10): 401 with
  `WWW-Authenticate: Bearer error="insufficient_user_authentication", acr_values="..."`. The plugin,
  by the library's client, reads it and passes the `acr` to `host.reauthenticate`; the console sends it
  to Lugh unchanged. Reason: the console never sees the service's answers. The console stops when a
  sign-on just made is refused again with nothing new asked for.

- **Every API does CORS** (the maintainer, 2026-12-10): a common duty of the stack, not Lugh's alone.
  Reason: plugins call their own services from the console's origin.
- **The library is `tir-admin-ui`** (the maintainer, 2026-12-10), a repository beside this one, with
  its own agent, and public on GitHub. The console takes it from there at a tag, not by a sibling path:
  the maintainer's choice, whose cost is a new tag for each library change.
- **The starting choices stand** (the maintainer, 2026-12-10): the tagline "The Administration
  Console", Node 24, builds in `build/dist`.

- **The repository is public on GitHub, and commits and pushes to `develop` need no further word**
  (the maintainer, 2026-12-10).
- **Tracked files name only projects that are public** (mine, 2026-12-11). Reason: this repository is
  public, so a project is looked up signed out before it is named here.
- **The live deployment: served by Aonbharr, signed on through Lugh 0.8.1** (the maintainer, 2026-12-13,
  replacing 2026-12-11's trial first). No other server stands in, HAProxy's own file answers and its Lua
  included: the maintainer chose to wait for Aonbharr. Lugh's plugin comes from Lugh's `develop`. Access is
  by Lugh's sign-on alone, since that is what the integration is for. Example users hold limited roles.
- **A test runs once** (the maintainer, 2026-12-11); the rule is in `CONTRIBUTING.md`. Reason: repeated
  runs are poor engineering; a fault is shown by a test that forces it.
- **The common shape of admin APIs is this repository's contract** (the maintainer's rulings, 2026-12-13,
  through the coordinator). Auth is always by plugin, and Lugh is one of them: any project runs on Dannan
  and Dagda alone. Dagda gets no admin module; Dannan's state is shown by components in the library.
- **Sign-in kinds are built into the console** (mine, agreed by the coordinator, 2026-12-13). Reason:
  sign-in sees every token, so it is never loaded from another origin.
- **Under `token`, a re-given token remounts the plugin at the same address** (mine, 2026-12-13).
  Reason: the request that was refused has failed on the plugin's screen, and a trip to Lugh reloads
  the page too. The plugin stays drawn under the banner until then, so what is typed can be copied.
- **A service with no scopes signs people on itself under either kind** (mine, 2026-12-13). Under
  `token`, its scopes are what the pasted token should hold, and are shown as advice.
- **The library's session writes the library's components; this one writes their contract and the
  console's tests** (agreed by the coordinator, 2026-12-13). Reason: no sibling edits.
- **The service-side work is ordered by the coordinator** (the maintainer, 2026-12-10), not told to
  each service from here.

## Standing orders (the maintainer's, 2026-12-10, relayed by the Lir Development Cluster session)

- The repository carries an `LLMS.yaml` in its root, on the default branch since 2026-12-10. It refers
  to documents and does not contain them. The rules: the coordinator's own tree.
- "Before any release, LLMS.yaml MUST be updated and rationalised." No tag, patch releases included,
  until it is done; what that means is under "Before every release" in the same document.
- "ALL commits that exist on github.com must be backed up on the forge", and branches
  merged and done with are removed from both. Part of every merge; the steps are in
  the coordinator's own tree.
- Useful additions to its schema are suggested by message to the LLMS.yaml session, with a real
  example; until reviewed, a field of our own begins with `x-`.

## Design (approved by the maintainer, 2026-12-10)

Built as `docs/architecture.md` and `docs/plugins.md` describe.

## Not considered further

Linked standalone apps with a shared header (what AWS itself does: separate apps, full page
loads, a common header) would need no tokens in the browser and no CORS, but every service would
have to carry the registry of every other, and the maintainer asked for plugins in one console.
