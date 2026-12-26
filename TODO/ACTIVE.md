# Tir Admin: active plan

## Resume here

The console is built on the library, `tir-admin-ui` 0.1.7, and is on `develop`, pushed to
`origin` (GitHub, public) and `forge` (its backup); every branch and tag goes to both, always.

Stood down (2026-12-26, the maintainer's order, relayed by the coordinator): nothing new starts here until the coordinator says
work goes on. Then, in order: push `docs/etag-and-change-id` to `forge`, which refused it (it is on `origin`); on the
maintainer's yes, squash it into `develop`, push both and delete the branch; see whether the library's 0.1.8 is tagged.

Before that order: only the contract and the plugin table are kept current here. No code is in work, and none starts until the
routing work is given back, after the services' conformance. Waiting: the library's 0.1.8, with
the maintainer's yes to its merge and tag (2026-12-26), not seen tagged yet; and the maintainer's yes to merge
`docs/etag-and-change-id` here. A plugin whose service keeps merged objects must send `If-Held` by it before that
service's conformance reaches a live node, since the service will refuse a tag in `If-Match`.

The maintainer's orders of 2026-12-23: the console goes onto the live cluster with all the correct
services, and every service's admin plugin has a higher priority. In order:

0. The maintainer's stop of 2026-12-26 is lifted for every project the same day (relayed by the coordinator): all conform
   to the structure of Dannan and Dagda first. The trial on three build machines is ended, and this project's part of
   it is removed (`COMPLETED.md`). Carried on from it:
   - Lugh's limit on open routes (30 at once, 30 a minute an address) can stop a sign-on, and the console then says only
     "Lugh did not answer". Lugh plans its side; here, perhaps "try again in a minute".
   - `If-Held`, the guard on merged data (the web standard, 1.5; asked by Manannan): the rules on changes and the CORS headers are
     in `docs/admin-api.md`, approved by the coordinator. The library's client takes `{ held: etag }` beside a plain tag,
     on its `feature/one-look` (8b24b8c; by its report 295 of 295 in Chromium at 9602447), with `madeOf(error)` for whether a failed change was made; Dannan's kit adds the header and its CORS. The stand-ins here do neither yet.
   - A merged change short of its spread succeeds and says so twice (the maintainer, 2026-12-26: "Both"), as `Tir-Spread` and
     `spread`, the names fixed by Dannan's kit; in `docs/admin-api.md`. The library's `AdminShell` shows it as a notice, on the same branch.
     The answer's `ETag` leaves `spread` out, so that it can be sent as `If-Held` (the coordinator, 2026-12-26). The stand-ins
     here show none yet.
   - `Change-Id`: a service that takes it allows it in CORS (the coordinator, 2026-12-26), or a creation works standalone and
     fails in the console. Asked for by Lugh, which is told; the library sends it only when a caller passes one.
   - Never tried: Ilmarinen, Mimir and Lir in the trial, a step-up, any change through a plugin on it.
1. The live console waits for Lugh, by the maintainer's answer of 2026-12-24: nothing of it is installed until
   Lugh's directory runs on the cluster and the console can ask for a sign-on. The install plan
   (`build/live/install-plan.md`, ignored, draft 7) is accepted by the coordinator but for two parts held against
   the maintainer's order on any number of nodes (a copy of every file on every node; each proxy naming the others), and its other three
   parts have the maintainer's yes, to be done then: the proxies, a certificate for each node, and DNS by
   Manannan with fixed addresses first. Asked again the same day, knowing the wait
   has no date, the maintainer kept it. Nothing about the services may be read without a sign-on, on the
   screen or in a file: today the list is shown to anyone, `config.json` can be read by anyone, and the
   content policy's header names the services' hosts. The design is
   `build/designs/closed-list.md` (ignored, draft 4). It needs Aonbharr to check Lugh's tokens on
   a served file: that is its 0.2.0, after its first install, so the live console waits for that too. The console's side
   is done and on `develop` (`COMPLETED.md`). All four build machines have the test browsers.
2. Lugh's CORS for the page of a registered `spa` application is on its `develop` (631b9e8), not in a
   release: it covers the token endpoint, the only one this page calls. So the console is registered as
   `spa`, with a redirect on its own origin. Tried from Chromium against a real Lugh of that `develop` on
   2026-12-24 (`COMPLETED.md`): it works. Lugh refused to grant
   `lir:admin`, its prefix for topic scopes; its `develop` now grants `read`, `admin` and
   `<area>.write` under `lir` and `aonbharr` (04ec5b8, 2026-12-24), in no release yet. When it is in one: tell the
   coordinator, and correct the sentence on `lir:admin` in `docs/plugins.md`.
   Firefox and WebKit against a real Lugh are not tried.
3. One look for every admin, and real paths under an injected base (Decisions, 2026-12-25). The rule is
   `docs/admin-base.md`, accepted, every point ruled. No page is released before it follows it, so the live console
   waits for this too. The routing work comes back after the services' conformance work (the coordinator, 2026-12-26). In order:
   - The library, on its branch `feature/one-look`: light and dark, the path helper with the spelling of awkward
     names, the check and `checkRouting` (written, not yet run), and the standalone host, whose sign-on it is building.
     It has the facts of Lugh's and Dannan's sign-ons from us. It waits 500 ms for a duplicated tab's lock, a guess
     that its reload test is to measure in three browsers.
   - Dannan's part, in its 0.17.0: the base, the filled page, the page answering last, routes by media type, the spelling.
   - The console, once the routing work is back, tests first and red: its base by injection everywhere, tokens in session storage (in
     memory today) with the two cases of Lugh's refresh token, revoking it at sign-out, `checkRouting` and the library's
     check in `npm run check`, the manifest's form with a slash refused from 0.2.0, light and dark, and its own bar,
     cards and notices from the library. In `docs/admin-api.md` and `docs/plugins.md`: the shared standalone host, and
     that a service's user app and admin never share a host name.
   - Tried on the trial, 2026-12-25: HAProxy 3.0.11 passes `%2F`, trailing dots, `~.`, `%2E%2E` and `//` on unchanged, over
     HTTP/1.1 and HTTP/2, and Aonbharr's fallback answers the page for them (`//` not tried there). How each service's own
     router reads them is still owed, service by service.
   Still with the library's session: react-router 8 (widen the `^7` peer range, do not drop 7:
   Lugh's packages build on Node 20.19, and 8 needs 22.22), Firefox 162's console warning, Mimir's live rate
   tile, and a badge that breaks "NOT READY" over two lines in a narrow column.

**Releases, changed 2026-12-26** (the coordinator): one conformance line of Dannan and Dagda replaces Dannan 0.16.0 and Dagda
0.9.0 as releases. Where those two numbers stand below as something waited for, read that line.

**The live console, as decided** (see Decisions): behind Lugh's sign-on from its first day; four nodes; a host
name of its own, apart from Lugh's. Served by Aonbharr alone, over plain HTTP on loopback behind HAProxy.
The nodes drop inbound by default since 2026-12-25, and a new port goes to the coordinator first; the console needs
none but 443, already in use there.
What stands before it:

- Lugh's directory on the cluster, on a release with the CORS above. By Lugh's session (2026-12-24) that is
  several steps away, most not built: its post-quantum update, short-lived state, then accounts and keys in
  Dagda, then sign-on at any node, which needs a fix in Dagda for a follower that lags, not built and after
  0.9.0: the maintainer keeps it in Dagda 0.10.0. So the wait is for Dagda 0.10.0, sign-on at any node in
  Lugh, and Lugh's clustered release. No date.
- Dagda 0.9.0 (majority registers on Dannan 0.15.0): held by the maintainer (2026-12-24, relayed by the
  coordinator, who says when it lands) until no acknowledged register write is dropped when a split heals,
  and that is gated. No date. Then the maintainer's yes to the tag; then Aonbharr's gate, merge and hand
  install.
- Aonbharr's serving without a majority, by its reports of 2026-12-24 (its local `feature/register-majority`,
  411 of 413 tests, four simulated members with four copies): a member cut off goes on serving every file; an
  upload needs three of the four, and is 503 with two away. The two reds are what waits for Dagda 0.9.0: a
  member long cut off still commits a path's record, and so a DELETE, by itself. So the console's files are
  put up with every member up, and nothing is deleted through a member that is cut off. How many nodes hold
  each file is `storage.data.replicas`, 3 by default. Setting it to the number of nodes is held (Decisions, any number
  of nodes): the coordinator is asking Aonbharr whether a node can serve a file it does not hold. One real member
  has served the console's shape as wanted, over loopback and behind HAProxy 3.0.11 (its trial of 2026-12-24; a
  large upload without a key was once 502 in place of 401, which is Dannan's, for 0.17.0). Planned, not tried: the
  proxy takes GET and HEAD alone. Not run yet: four real nodes.
- Aonbharr's first live install is on Dannan 0.15.0 and Dagda 0.9.0, without the admin kit (the coordinator,
  2026-12-24). It serves the console as planned, but has no plugin until its move to Dannan 0.16.0: the live
  list shows it as "No admin page" until then, as the draft `config.json` already has it.
- Aonbharr on four nodes, by the maintainer's answer in its session. It is taking the number back to the
  maintainer with its costs, so it may change; the plan does not depend on it. The proxies' change has
  its own yes (2026-12-24), to be made once Lugh's directory runs on the cluster.
- Every hop takes request headers of at least 16 KiB, since Lugh's post-quantum tokens will be about 5 KiB, and over
  12 with a proof (the coordinator, 2026-12-25). HAProxy's default buffer did not, in the trial; a larger one did.
- The services' admin APIs stay on plain bearer tokens, and the console sends nothing else (the coordinator,
  2026-12-25): no service can check a token bound to a key today. If bound tokens come, the check is written once,
  below the services, and the contract changes first.
- Each service is rebuilt on Lugh's post-quantum client before the live directory is founded (the coordinator,
  2026-12-25): there a new API's tokens are ML-DSA-65 by default, and an older client refuses them all. A service that
  is not rebuilt is registered for ES256, listed by name, and switched afterwards.
- The host's frontend is hybrid-only from its first day (`X25519MLKEM768`, TLS 1.3), on a
  bind of its own; HAProxy there runs on OpenSSL 3.5, as Ilmarinen read. After the reload, a hybrid client
  must negotiate it and an X25519-only one be refused. An armed revert and `haproxy -c` before any reload;
  the forge is checked afterwards.
- Headers (the content policy, `nosniff`, `no-referrer`) are set by an operator on the node, so for a new
  service the policy goes first and `config.json` after. Before `config.json`, the rule that closes it. Upload order: assets,
  `config.json` and `sign-on.json`, `console.js`, `index.html`.

**What blocks every plugin on a live node:** Dannan 0.16.0's tag, which waits for Dannan's placement design (the
maintainer, 2026-12-24) (its admin kit is on its `develop`, with
the rule that `<service>:admin` passes every route of its service since 57a7fb25),
Lugh's verifier for the kit (to come in Lugh's release on 0.16.0, built ahead in a private prefix), and
each service's own work, below. A plugin is written now against its own stand-in.

| Project | Its plugin (Louhi, Lir, Mimir, Manannan and Ilmarinen as read in their trees, 2026-12-25) |
|---|---|
| Lugh | The move to 0.1.7 is on its `develop` (631b9e8), and was mounted here at daa731b over its stand-in (Chromium, Firefox and WebKit, 2026-12-24): every section, a change in each kind of record, a passkey step-up, a recent sign-on and refused tokens work. Its node does not serve the manifest yet, and its API answers no other origin, so the console cannot load it from a real Lugh. With its node's work on Dannan 0.16.0: those two, `lugh:read` and `lugh:admin`, `step_up_required`, lists as `{items, next}`, `If-Match` on every change, `Overview` and the Dannan screens |
| Aonbharr | Its admin API is on Dannan's kit, on its pushed `feature/admin-kit`, with the real manifest, module and CORS; 425 of 428 by its report (two wait on Dagda 0.9.0; the third is `aonbharr:admin` alone refused a read, mended in Dannan's 57a7fb25, which it has not run on, so a token carries both scopes until then) and its dashboard's 32 of 32. Its plugin was run here over one real member (9834102; Chromium, Firefox and WebKit, 2026-12-24), the first over a real service, and every step works; a refused save shows its message out of sight, which is Aonbharr's to mend. Not covered: a real Lugh, step-up, a second member. No sign-on by Lugh yet; it needs Dannan 0.16.0, so it is neither merged nor released |
| Louhi | Its server's half is on its `feature/admin-kit` (a58e81c, 2026-12-25), on a private build of Dannan's `develop` (c5f15a453): API, manifest, module, CORS and Lugh's verifier, tested in its suite; its node program's own wiring of them and a running cluster are not tried. Mounted here over its stand-in only, at 65dc28f (Chromium, 2026-12-23) |
| Lir | Its API is on its `feature/admin-api` (c5284ef), built and tested at 407d6fa on Dannan e48f8793; its screens are on `feature/admin-ui` (d89f6f1). Neither is merged. Never mounted here. Lacks Lugh's verifier, and node and page together |
| Mimir | API and screens on its `feature/admin-api` (2d9567d), on Dannan's `develop`; the built screens pass its own browser tests over one real node, 30 of 30 by its report. Never mounted here. Lacks Lugh's verifier and the repin |
| Manannan | API on Dannan's kit, manifest, module and screens on its `feature/tir-admin-kit` (224f970), with a local administrator's sign-on. Never mounted here; no run over a real node found in its record. Lacks Lugh's verifier; limits by group wait for the kit's principal and the verifier to carry groups |
| Ilmarinen | Screens built on 0.1.7 (478f52e on its `feature/admin-plugin`), mounted here over its own stand-in (Chromium, Firefox and WebKit, 2026-12-24): every screen, a refused scope, a refused token and step-up work. Its server, on its `feature/plugin-api`, has the manifest, CORS from configured origins, node health and its own HTTPS; by its report of 2026-12-26 1183 passed and 4 disabled, committed there and not pushed; two tests of the API over HTTPS are drafted, never run. Owed on that branch: the manifest's entry, the prefix and relative links, by `docs/admin-base.md`. Never mounted over its real server. Ships in its 0.1.2, by the maintainer |
| Kvasir | Designed, in its `TODO/2026-12-25-admin-plugin.md`; no code. After its storage work and Dannan 0.16.0. A node of one until its cluster is built, so with no Dannan readings: it answers 404 on all of `/api/v1/dannan/*` and leaves those screens out, which the console and the library's `Overview` allow (read in the code, 2026-12-25). `admin-api.md` says so |
| AthenaSIP | First step on its `develop` (483d384): the console build emits the module and manifest, and its server has CORS from configured origins. Its runnable stand-in is on its `develop` (89761ba); it is mounted here over that (Chromium, Firefox and WebKit, 2026-12-24), and every step works. Live needs its API to take Lugh's tokens, and its roles mapped to scopes (the maintainer's question) |
| Macha, Dagda, Ath | None, by the maintainer's rulings. Dannan has the kit only |

Only projects that are public are listed here; the others are in the session's own notes.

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

- **Changes reach `develop` only on the maintainer's yes** (the maintainer, 2026-12-26, relayed by the coordinator): feature
  branches, design documents included, are committed and pushed freely, to both remotes; merges to `develop`, tags and
  releases need that yes. It replaces the word of 2026-12-10 on `develop`, below.
- **The contract's error codes stand, and the web standard follows them** (the maintainer, 2026-12-26, relayed): "Contract
  wins, with explanations in standard form in the error body." So `no_majority` is 409 and not made, `internal` is the 500, `busy`
  and `unavailable` mean not made, `timed_out` and `short_of_majority` that it may have been; and a tag in `If-Match` on a
  merged object is `400 invalid`, naming `If-Held`.
- **The short-spread report's details stand** (the maintainer, 2026-12-26, relayed: "Merge, details stand"): neither sign when the
  spread was reached, `spread` alone when there is no resource, the field's name reserved, and of several writes in one
  request the one with the fewest held.
- **A merged change short of its spread never answers `204`** (the coordinator, 2026-12-26, on this project's advice, reading the
  maintainer's "Both"). Reason: a `204` has no body, so the field would have no place.
- **The trial is ended** (the maintainer, 2026-12-26, relayed): so that every project turns to conformance.
- **The trial was apart from the live console** (2026-12-25): the wait for Lugh's directory, for the live one, stands.
  In the trial alone `config.json` may be read without a sign-on (the coordinator), since Aonbharr cannot refuse it
  yet, and Lugh is one node, since its `develop` keeps its directory on one node's disk. Both are told to the
  maintainer with the trial.
- **Any number of nodes** (the maintainer, 2026-12-24, to every project that stores data): "All projects that store
  data need to be: any number of nodes. nodes can come and go. nodes add redundancy and capacity. No node special, no
  (permanent) role special." The console stores none. What follows here: a service's `origin` and a Lugh's `issuer` are
  names that any node answers, never one node's address (said in `docs/architecture.md`), and the install plan's fixed
  number of copies and fixed list of nodes are to be reworked before the install.
- **A trip to Lugh carries the list** (2026-12-24, agreed with the coordinator), in its own record in session storage,
  for at most 16 minutes. Reason: every trip is a page load, and a page back from a second Lugh without the list
  would go round for ever. The limit is Lugh's 15 minutes for a sign-in and the code's one.

- **Plugins are self-contained ES modules**, loaded by dynamic `import()`, each with its own React
  and its own copy of the UI library. Reason: clusters on different releases must coexist; shared
  run-time dependencies would tie every service's release to the console's.
- **Sign-on: tokens in memory.** (Replaced on 2026-12-25 by session storage for the tab, see the end of this list;
  the code still does this.) The console is a Lugh `spa` client (code flow, PKCE) and holds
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

- **The repository is public on GitHub** (the maintainer, 2026-12-10). Commits to `develop` needed no further word until
  2026-12-26 (see the top of this list).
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
- **A service with no Dannan node yet answers 404 on all of `/api/v1/dannan/*`** (Kvasir's question, the
  coordinator's yes, 2026-12-25; `admin-api.md`). Reason: it has no roster, clock or peers to report, and nothing
  asks for them unless its plugin does. It excuses no service from having a cluster.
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
  version already in use may go out as one patch release, batched, never one per bug. Pushes to `develop`: see 2026-12-26.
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

- **A browser's own known console noise is skipped only by its exact text and the one build that says
  it** (mine, 2026-12-23; `spike/e2e/browserNoise.ts`). Reason: the browser tests fail on anything a
  browser says, which is right; Firefox 162 warns of how it handles its streams' promises (Mozilla's bug
  2093538, gone in 163). Tied to the build, the exception lapses by itself, and nothing else is let through.

- **The Node floor is 24.15** (mine, 2026-12-23). Reason: jsdom 31's engine range.

- **The content policy lets a plugin use sockets, sound, video, frames, workers, `blob:` and WebAssembly** (mine,
  2026-12-23, under the capability principle). Media and frames come from the service's origin and its
  `reaches`, whose `https` form covers `wss` too; workers from the service's origin or a `blob:`. Reason:
  its standalone page may do all of these. Code still runs from no origin but the services' own. It may
  compile WebAssembly too (`'wasm-unsafe-eval'`; mine, 2026-12-25, by the same principle), in an open and a closed
  list; `eval` stays refused, and no service has asked for it.
- **The console speaks of clusters and services, not machines** (the maintainer, 2026-12-23: "tir admins
  a cluster"). So its cards name a service and not its host and port (mine, from that).
- **The console prescribes no `Permissions-Policy`** (mine, 2026-12-23). Reason: it would take the
  microphone, camera or speaker choice from a plugin whose standalone page has them.
- **The live console waits for Lugh's sign-on** (the maintainer, 2026-12-24, replacing "links first" of the day
  before). Asked whether a public page naming the cluster's services would do until then, the answer was to wait.
- **The live console is on four nodes, at a host name of its own** (the maintainer,
  2026-12-23, first three and then four in Aonbharr's session). Reason: every service there has only its own
  page or none so far. Services with no admin page are listed and marked so. Aonbharr takes the number back
  to the maintainer; what a node without a majority serves is under "Resume here".
- **`<service>:admin` includes every other scope of its service** (mine, 2026-12-23; `admin-api.md`).
  Reason: the stand-ins and the library's sections already work so, and a service may add a scope without
  its administrators losing a screen. `<service>:<area>.read` is for a reading kept apart, as Lugh's are.
- **`internal` (500) is in the error table** (mine, 2026-12-23). Reason: a service does fail, and Dannan's
  kit answers it; without it the table forbade the honest answer.
- **A token configured on a node is refused where step-up is asked, and which routes ask is a setting**
  (mine, 2026-12-23, on Mimir's question and the coordinator's advice). Reason: it carries no sign-on; and
  a cluster with no Lugh must still be administered whole.
- **Password sign-on is `POST` and `DELETE /session`, named by an optional `password` in the manifest, at the
  level `urn:dannan:acr:password`** (mine, 2026-12-23, for Dannan's kit; `admin-api.md`). Reason: a route
  under `/api/v1/` always needs a scope; the manifest is what a page can read before signing on, and an
  optional field leaves contract 1 as it is. It answers allowed origins too, since a plugin may sign on to
  a system outside its cluster's Lugh, as its standalone page does.
- **A change that lacks a majority has its own answers** (mine, with Aonbharr and Manannan; agreed by the
  coordinator as coordinator, 2026-12-24, not a ruling of the maintainer's; `admin-api.md`). `409 no_majority`
  is refused and not made; `503 short_of_majority` is kept by fewer members than it needs; `timed_out` also
  covers a service that does not know; an error may carry `evidence`, which no client acts on. Reason:
  `unavailable` says "not made", which is false of a kept change. Not `unsettled`: that is Dagda's word for a
  key holding two kept values.
- **Dagda's readings are served by each service that hosts it, under its own `<service>:read`, and drawn by
  the library; there is no Dagda plugin** (the coordinator, 2026-12-24; the maintainer's ruling of 2026-12-13
  stands). The common shape is written here when Dagda has its field names.
- **No token address apart from the issuer** (the maintainer ordered CORS of Lugh, 2026-12-23). Reason: with
  Lugh allowing a registered application's origin, neither a proxy rule nor a setting here is needed. The
  setting had been written and was taken out before it was committed.
- **No admin page is written `"standalone": null`, not left out** (mine, 2026-12-23). Reason: the registry is
  read strictly, and a forgotten address must stay an error.
- **A plugin takes the library from GitHub at its tag, locked by `npm ci`** (mine, 2026-12-23). Not a copy
  at a path on the build machines: linked by path it brings a second React, and the rest of the packages
  come from npm in any case.
- **A limit finer than a scope is the service's own** (2026-12-24, asked by Manannan for its zones). It is a
  setting of the service, applied after the kit's scope check: 404 for what the caller may not see, 403 for
  a change that reaches past it, and the same filter on lists, events, operations and the audit log. Reason:
  scopes are registered with the issuer, and such things come and go. The contract does not change.
- **A sign-on counts as recent only when its trip asked Lugh for that `max_age`** (2026-12-24). Reason: a
  trip that asked for none may come back on a session hours old, so judging by when it came back refused
  the person a sign-on that would have satisfied the service. Asked twice for the same age, it still stops.
- **A service with no plugin answers `404 not_found` for its manifest**, with `no-cache` and the CORS headers
  (Dannan's, for its kit in 0.16.0; the wording agreed with the coordinator, 2026-12-24; `admin-api.md`).
  It is on Dannan's `develop` (9fec587b; 3132 of 3132 by its report, not tried from here), as is HEAD beside GET.
  Reason: "no plugin" is then told from "no answer", and a stored 404 does not hide a plugin added later.
- **`/health` may answer 503 for "up, not ready"** (2026-12-24, agreed with the coordinator), from a service
  that gives Dannan's server its readiness; callers read the status alone and ask `/ready` why. Reason: proxies
  rely on that 503 to take a node out, and nothing here reads either path. No code changed.
  Such a service must answer `/health` and `/ready` from one source (raised by Dannan), or the two can disagree.
- **A service that does not take Lugh's tokens stays a link** (as decided 2026-12-13): no plugin with a
  sign-in form of its own in the interim. Reason: one sign-on is what the console is for.

- **Lugh has priority (2026-12-24).** Read here as: where work competes for a machine or a session's time,
  Lugh's goes before this project's, since the live console and every live plugin wait on it. In the
  build queue it stands third, after Dannan and Dagda, by the maintainer's ruling to the coordinator. This project takes no cores
  Lugh could use, and asks Lugh for nothing that can wait.
- **The live console still waits for Lugh (2026-12-24)**, answered again knowing that the wait has no date.
- **The list of services is closed to anyone not signed on (2026-12-24)**, the file as well as the screen,
  though it costs work in what serves the console. What the design must cover, read from the code:
  - `config.json` is fetched before any sign-on (`src/main.tsx`). It splits in two: how to sign on (issuer
    and client id, which must be public), and the list, given only for a good token of Lugh's.
  - The content policy (`src/domain/contentPolicy.ts`) is a header on a page anyone can fetch, and names
    every plugin's host. A page cannot widen its own policy after the sign-on, so either the header names
    no single service, or the page with the full policy is itself given only to the signed-on.
  - The first trip to Lugh asks for every service's scopes in its address, taken from the list. It must ask
    for the console's own alone, and for the services' once the list is known.
  - The policy's header (the maintainer, the same day): **the loader's trust for scripts, the domain for the
    rest.** `script-src` trusts a hashed inline script that makes the entry's `<script>` element, with
    `'strict-dynamic'`; every other directive names the operator's domain patterns. Reason: no service is named,
    and a script tag slipped into the page is refused. Its limit, accepted: code already running in the page can load
    more from any host. Tried on a small page in Chromium, Firefox and WebKit.
  - Several clusters: which cluster's Lugh opens the list, when the list names the clusters.

- One look, and no care for the address (the maintainer, 2026-12-25): "admin interfaces shouldn't care what they're
  served under"; each is "just containers for the admin plugin for that system"; and "they're expected to use the
  common component library and have compatible styling - there shouldn't be visual or stylistic jarring between the
  different system admins". From it, by the coordinator: a standalone page mounts the very module the console does,
  through one standalone host for every service, in the library; the console's own bar, cards and notices use the
  library too; and a check in the library, run by each project, fails on styling outside it. The order: the theme's
  gaps, the host, the components the projects asked for, the check. The trial comes first.
  The library's own session does the library's part, on a branch (the maintainer, 2026-12-25: "Talk to its session").
- Tokens in session storage, Lugh's too (the maintainer, 2026-12-25, relayed: "sessionStorage for all"): an ordinary
  reload keeps the sign-on with no redirect. A duplicated tab, or a reload that lost a refresh's answer, signs on afresh by
  one redirect, since Lugh's refresh token works once (the coordinator, 2026-12-25, telling the maintainer). Tokens in memory with a redirect on refresh was proposed and declined.
- No release or deployment with a page that does not follow `docs/admin-base.md` (the maintainer, 2026-12-25, relayed:
  "Hold the releases"): they wait for Dannan 0.17.0 and the library. A change of an API alone may merge to `develop`.
- One spelling for names that cannot stand in an address, limited to names made of `~` signs alone, or those with `.` or
  `..` after them (the coordinator, 2026-12-25). Reason: a wider rule would have made an old API call for `~bob` reach
  `bob`. A GET route may be limited to named media types, for addresses that other servers read (the same).
  The console's part, once that is there: its bar, cards and notices onto the library, the check in `npm run check`,
  and the shared host in `docs/plugins.md`. The host has two sign-ons, by password or by Lugh, and never a token
  typed in or put in a page's files.
  Both open questions are answered (the maintainer, the same day): "Dark and light", by the browser's own setting; and
  the path, last ruled the same day: "Routing for admin interfaces: Proper grown up RESTful paths, no amateur-hour hash
  or query routing, real paths, path base injection (that's what the admin shell is for), refreshes work properly, hard
  linking works properly. No exceptions." From it, by the coordinator: the shell is given its base and hands it to the
  plugin; nothing in a page or a plugin names a fixed path; and each project's gate opens a hard link, reloads and follows
  a link under a base that is not `/`. No admin page ships, merges or is tagged without that, after the trial, which keeps today's
  build. The same rule holds for services' user apps (the maintainer, the same day: "Yes, same rule"), and an admin has a listener of its
  own. Ruled by the coordinator with it: the
  console's install step writes the base into its page, since the store serves the bytes as they are; a plugin finds its files beside
  its module, since in the console `basePath` is the console's path; a route a service registered answers before the page; the
  manifest's form with a slash is refused from 0.2.0, so that the old form has an end. The design is accepted; so far the contract documents state only the rule on addresses and the manifest's form, and the rest follows the build. A standalone page keeps its token in session storage, so that a reload stays
  signed on and closing the tab signs out ("Survive reload, tab only"); a service's user pages and its admin are
  never on one host name, since a browser does not keep them apart there.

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
