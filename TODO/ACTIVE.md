# Tir Admin: active plan

## Resume here

Working again on the maintainer's word (2026-12-13). The console is built on the library, `tir-admin-ui`
(taken at 0.1.7), and is on `develop`, pushed to `origin` (GitHub, public) and `forge` (its backup, the
same commits); every branch and tag goes to both, always.

Resumed 2026-12-23. In progress, uncommitted in the working tree (not yet gated):

1. The stand-in pages its bounded lists: `answerList` in `spike/servers/stack.ts` pages every list by
   `cursor` and `limit` (whole with neither; `/clients` 50 by default), and `/cluster` sorts and
   filters; new test "pages a list bounded by its design..." in `spike/e2e/apiShape.test.ts`. Shown red
   once on the cluster (2026-12-23: 3 items for `limit=1`). Next: the whole gate once with the fix
   (`npm run check`, then Firefox and WebKit), then commit and push both.
2. Then the maintainer's dependency order of 2026-12-23 (relayed by the coordinator; low priority):
   own third-party dependencies to latest, audit before and after, stack pins and system packages left
   alone, nothing tagged or deployed. Audit before: 0 vulnerabilities; no GitHub Actions here. Planned:
   @types/react 19.3.4, @vitejs/plugin-react 6.4.0, playwright 1.66.1 (browsers reinstalled on the gate
   machine), react-router 7.18.8, typescript 7.1.2, vite 8.4.5, jsdom 31.3.0 (major, tests only). Gate
   once, audit after, report to the coordinator (any fixed CVE reachable in deployed code at once).
   Tell the library react-router 8 is out.

The gate machine is now one set up on 2026-12-23 (in the session's own notes); the earlier one left the
pool. A queue wait for it runs in the background. Otherwise waiting on Aonbharr (after Dagda's release,
then Dannan 0.16.0's kit) and a Lugh session started by the maintainer; see "Waiting on others".

In hand, the maintainer's order: the console on a live cluster, with the admin UI of every service there
as a plugin, a Lugh to sign on with and example users of differing roles. Where it stands (2026-12-14):

- The maintainer asked for it the same day, then chose to wait for Aonbharr to serve it. Aonbharr has no
  listener or package yet: its listeners wait on a Dagda release on Dannan 0.15.0, and its admin API on
  Dannan 0.16.0's kit (details below). Aonbharr tells us when both exist. The maintainer allowed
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
  armed revert and `haproxy -c` before a reload, and checks the forge still answers afterwards. The
  frontend is hybrid-only from its first day (`X25519MLKEM768` alone, TLS 1.3, `admin-api.md`'s TLS rule):
  the node is reported to run HAProxy 3.0.11 on OpenSSL 3.5, so first, read-only, check that the binary
  links OpenSSL 3.5's `libssl.so.3`, and after the reload that a hybrid-capable client negotiates
  `X25519MLKEM768`; both go in the record. Other frontends' curves are not this session's.
- Aonbharr's plugin builds (its `dashboard/`, branch `feature/single-page-app`, on the library at 0.1.6).
  Tried here 2026-12-13 from a copy in ignored `build/aonbharr-dashboard/` (script `build/try-aonbharr.ts`):
  it mounts in the built console under the real content policy, and asks `node`, `cluster` and
  `whoami` (then with a pasted token; the script now mounts it with no sign-on, and a real token will
  come from the stand-in Lugh). Aonbharr was told to alias react-router to its production
  build (react-router 7.18's exports name only the development one) and to take the library's
  `Overview` once tagged. Next: its real manifest once its listeners are packaged.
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

**The common shape of every admin API and plugin** (the coordinator's plan, in its own tree): steps (a) `admin-api.md`, (b) sign-in kinds
and (c) the Dannan routes and the shared screens' contract (`components.md`) are done and accepted (see
COMPLETED). Waiting on others:

- The shared screens are on `develop` (a993bcc), on the library's 0.1.7 with the keyed `Confirm`; the
  branch `feature/shared-screens` is merged and removed from both remotes (the maintainer's yes).
- Aonbharr (its answer, 2026-12-14; no date): its listeners (`feature/listeners`) merge and package only
  after Dagda releases on Dannan 0.15.0 (its plan pins Dagda 0.9.0; the maintainer's ruling); its
  manifest, CORS, `whoami`, `cluster` and `node` are Dannan 0.16.0's admin kit, parked on Dannan's
  `feature/admin-kit` behind register forwarding, and until then its admin API answers 401. It moves
  its dashboard to the library's 0.1.7 next, and tells us at each step. Then its real manifest is
  tried here as its copy was.
- Lugh's session (stopped; the maintainer starts it): its plugin on the shared shape on the library's
  0.1.7, and Lugh 0.8.1 on the live node on the maintainer's yes. The coordinator holds both for it.

## 0.1.0, the version in work: all that is planned

Every planned feature is in 0.1.0, the first release (`package.json`); a descope is proposed to the
coordinator with its reason, never assumed. No descope is proposed: each item below is the console's
own, and the services' plugins are theirs, which the console takes whenever they come.

1. The shared screens: done, on the library's 0.1.7 (see COMPLETED).
2. The live console, served by Aonbharr with Lugh's sign-on and example users (above).
3. A first real plugin against a real Lugh: its UI on the library and its plugin build, then bearer
   tokens and CORS on its API through Dannan's HTTP core. It proves step-up and a narrowed refresh
   keeping `acr` from here. Until then the stand-ins serve.
4. Aonbharr's real manifest tried as its copy was, and each other service's plugin as it arrives.
5. The release, only on the coordinator's fresh yes (see Decisions). `LLMS.yaml` is in, written for the
   branch as it is; before the tag it is checked whole against the release, run through its checker,
   and given `version` and `checked_against`. Its `status`, "no release" and "no real service" lines
   are the ones that will be out of date.

The maintainer (2026-12-11): every project with a suitable admin UI adds the plugin split and
refactoring to its plan. Planning only: Lugh's plugin still comes first, and nobody starts ahead of
their current release. The coordinator collects the answers:

| Project | Its plan |
|---|---|
| Lugh | In. Route table, two entries and the library done; every screen still to be tested in both forms. Serving the plugin, CORS and bearer tokens wait for Dannan 0.16.0 |
| Ilmarinen | In. After its 0.1.1 is deployed; the administrator's screens only, the forge's pages stay standalone |
| Lir | In. Its dashboard is planned, not started, and will be a plugin from the start. Waits for Dannan 0.16.0 |
| Louhi | In. Its dashboard is designed, not begun, and will be built on the library. Waits for Dannan 0.16.0 |
| Manannan | In, in its plan on Dannan 0.16.0 (the maintainer, 2026-12-13); its current release keeps the admin password. One origin per cluster, through each node's HAProxy with an ECDSA certificate, Lugh tokens and a scope on every route, RFC 9470 step-up on a roll commit and DNSSEC changes. Scopes proposed: `manannan:read`, `manannan:records.write`, `manannan:zones.write`, `manannan:keys.write`, `manannan:keys.commit`, `manannan:dnssec.write` |
| Kvasir | In. Its dashboard is planned, not started, and will be a plugin from the start. Waits for Dannan 0.16.0 |
| Aonbharr | In, building it now against stand-ins, read and write (the maintainer, 2026-12-13). Scopes: `aonbharr:read`, `aonbharr:admin`. Its real API waits for its listeners (Dannan 0.15.0), Lugh token checks, CORS (Dannan 0.16.0) and a tenant API |
| Mimir | In, in its plan (the maintainer's ruling, 2026-12-13): an HTTPS JSON admin API on Dannan's HTTP server with CORS, Lugh tokens on every route, RFC 9470 step-up. Scopes proposed: `mimir:read`, `mimir:admin` |
| Macha | Does not apply: its server has no admin UI and plans none. Its client repositories were not checked |
| AthenaSIP | Missing: no session is running |

Only projects that are public are listed here; the others are in the session's own notes.

Lugh says (2026-12-10) that a narrowed refresh keeps the sign-on's `acr` and that `acr_values` makes a
signed-in person step up. The console is not registered with Lugh's audience until
Lugh says that its release on Dannan 0.15.0 is out.

Code is looked up with `basemind -q code grep <pattern>` and read with Read; a hook blocks grep, sed
and the like on code.

## What this project is

The unified admin console of the Tir stack: one static single-page app that loads each service's
own admin screens as plugins, from that service's own origin, across several clusters and
non-Tir systems. It administers nothing itself.

Its promise, under the maintainer's capability principle (2026-12-13): a plugin in the console does
everything the same screens do standalone, for any number of services, clusters and origins, Tir or
not, behind one sign-on. No limit may come from how the console is built; the only bounds are
configurable, and set so that no legitimate use meets them.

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
- **Dannan's readings take the host's scope, `<service>:read`** (the coordinator, agreed with Dannan,
  2026-12-13). Reason: each host serves them from its kit. `/api/v1/dannan/agreement` stays reserved:
  the coordinator meant the partition reading, and a view of Dannan's `agree` belongs to a host's data.
- **The shared screens are route objects and sections from the library** (mine, 2026-12-13, in
  `components.md`). Reason: the plugin's router places them, and `visible()` already hides by scope.
- **A read scope reaches what every service answers; admin gives it too** (mine, 2026-12-13, the
  stand-ins). Reason: admin-api.md has every such route need `<service>:read`.
- **Post-quantum: the admin listener is hybrid-only, its ECDSA certificate a named relaxation** (the
  maintainer's direction of 2026-12-13, relayed by the coordinator; in `admin-api.md`). Reason: browsers
  offer `X25519MLKEM768` but accept no ML-DSA certificate yet. The console's own code has no asymmetric
  crypto (SHA-256 for PKCE, random bytes), so nothing else here moves.
- **No version step without the coordinator's fresh yes** (the maintainer, 2026-12-13, relayed by the
  coordinator): no tag, version bump, release, package or announcement without asking first, the first
  release included; say what it carries and why it cannot be folded into a later one. Reason: less
  version churn. And a release only for new functionality or something that needs it (the maintainer,
  2026-12-13): fixes alone wait, and being ready is no reason to ship, except that bug fixes to a
  version already in use may go out as one patch release, batched, never one per bug. Work, gates and pushes to `develop` go on as before.
- **The shared screens take the service's name and an optional `copy`** (the library's session,
  2026-12-13, in `components.md`): `dannanRoutes("lir", { copy })`, `<Overview service="lir" copy />`.
  Reason: the cluster's `id` is not the service's name, which a 403 must name, and the clipboard is
  reached only through the plugin's root. A 401 shows as failed.
- **A section's scope may be a list, any one of which will do** (agreed with the library's session,
  2026-12-13; `components.md`). Reason: a reading takes `<service>:read` or `<service>:admin`, and a
  person holding only admin must still see Dannan's sections.
- **Lists are sorted and filtered by the service, over the whole list** (the capability audit, agreed
  by the coordinator, 2026-12-13; `admin-api.md`). Reason: a screen sorting one page shows an order
  that is false of the list; the silent members of 5,000 must come first. Dannan's 0.16.0 kit
  implements it, the library's table and pages pass it through.
- **A body that is not JSON, or not sent as JSON, is `400 invalid`; the table has no 415** (the
  coordinator, 2026-12-14, on my proposal). Reason: a code may use only the table's statuses, and the
  library's client shows the message either way, so a second code adds nothing.
- **A step-up challenge may carry `max_age` as well as `acr_values`** (mine, agreed by the coordinator,
  2026-12-14). Reason: RFC 9470 has both, the console passes both to Lugh, and Dannan's kit sets both
  per route.
- **No fixed bound in the contract** (same): the page ceiling, the deadline and the body bound are each
  service's settings, defaulting high enough that no legitimate request meets them; an import streams.
- **A service may name further origins its plugin reaches** (same; the registry's `reaches`). Reason:
  a plugin must do what its standalone page does, another domain's API or a non-Tir system included.
  They are spoken to and drawn from, and run no code: a plugin is built whole from its own origin.
- **No sign-in by pasting a token, anywhere** (the maintainer, 2026-12-13, relayed by the coordinator):
  "You never sign in by pasting a token in a webpage - this is a hard rule everywhere for everything."
  The console's token sign-in is gone; it signs in through Lugh only, and `{"kind": "token"}` is refused.
  A service not yet on Lugh is a link to its own admin page (`standalone`), from the list and the bar,
  and nothing of it is loaded (the coordinator accepted this route, 2026-12-13). Dannan's minimal token
  verifier stays, for programs.
- **All planned work is in the version in work, 0.1.0** (the maintainer, 2026-12-13, relayed and
  corrected by the coordinator): only one minor is planned ahead; leaving something out is a descope,
  proposed to the coordinator with its reason. None is proposed.
- **Sign-in kinds are built into the console** (mine, agreed by the coordinator, 2026-12-13). Reason:
  sign-in sees every token, so it is never loaded from another origin.
- **The library's session writes the library's components; this one writes their contract and the
  console's tests** (agreed by the coordinator, 2026-12-13). Reason: no sibling edits.
- **The service-side work is ordered by the coordinator** (the maintainer, 2026-12-10), not told to
  each service from here.
- **In a list's sort a `null` comes after every value, either way, and passes no filter on its
  field** (mine, 2026-12-13, in `admin-api.md`). Reason: the contract left it unsaid while Dannan's
  `rtt_ms`, `absent_for_ms` and record fields can be null, and an unknown value is least useful first.

- **A list bounded by its design still takes `cursor` and `limit` and pages by them** (mine, 2026-12-14,
  on Aonbharr's question; `admin-api.md`). Reason: the library's `Overview` asks
  `/api/v1/cluster?limit=50`, and a list refusing paging would show as refused on every service; one
  client reads every list alike. Dannan's kit serves that route, so it must accept them.

- **react-router stays on 7.x in the console's stand-in** (mine, 2026-12-23). Reason: the library
  declares it `^7` as a peer; 8 waits until the library moves.

## Standing orders (the maintainer's, 2026-12-10, relayed by the Lir Development Cluster session)

- The repository carries an `LLMS.yaml` in its root, on the default branch since 2026-12-10. It refers
  to documents and does not contain them. The rules are the coordinator's, in its own tree.
- "Before any release, LLMS.yaml MUST be updated and rationalised." No tag, patch releases included,
  until it is done; what that means is under "Before every release" in the same document.
- Every commit on GitHub (`origin`) is backed up on the forge (`forge`), and branches merged and done
  with are removed from both. Part of every merge; the steps are the coordinator's.
- Work continuously (the maintainer, 2026-12-13): while waiting for cluster cores, queue with
  `claim-board wait` in the background, never poll, and take the next item that needs no cluster
  (tests written ahead, docs, `LLMS.yaml`, reading for a cause, plan upkeep). No local builds or test
  runs on the Mac: they go on a claimed cluster machine, released when the step ends. Waiting on a
  session or the maintainer is the same: ask, then carry on. This project's gate (`npm run check`,
  then the e2e project with `E2E_BROWSER=firefox` and `webkit`) runs on a claimed cluster machine
  (the maintainer's rule of 2026-11-20), 2 cores at nice 19, from a clone with the browsers
  installed there; which machine is in the session's own notes.
- Useful additions to its schema are suggested by message to the LLMS.yaml session, with a real
  example; until reviewed, a field of our own begins with `x-`.

## Design (approved by the maintainer, 2026-12-10)

Built as `docs/architecture.md` and `docs/plugins.md` describe.

## Not considered further

Linked standalone apps with a shared header (what AWS itself does: separate apps, full page
loads, a common header) would need no tokens in the browser and no CORS, but every service would
have to carry the registry of every other, and the maintainer asked for plugins in one console.
