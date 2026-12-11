# Tir Admin: active plan

## Resume here

**Stopped by the maintainer's order (2026-12-11, through the coordinator): start nothing, and push, tag,
merge or deploy nothing, until the maintainer says so here or the coordinator passes it on.** Nothing was
cut off. This commit is local only. When work resumes: push `origin`, and `forge` once its hold is
lifted too.

The console is built on the library, `tir-admin-ui`, and is on `develop`, pushed to `origin` (GitHub,
public) and `forge` (its backup, the same commits). Every push goes to both, but pushes to `forge`
are held since 2026-12-11 13:18Z: push to `origin` alone until the coordinator says so, then bring `forge`
level. The first real plugin
waits on Lugh.

The library is taken at 0.1.6.

In hand, the maintainer's order (2026-12-11): deploy the console on a live cluster, served by Aonbharr,
with the admin UI of every service installed there as a plugin, a Lugh cluster to sign on with (installed
if there is none) and example users of differing roles. Answered the same day: it cannot be done yet.

- Aonbharr cannot serve a browser: its listeners wait for Dannan 0.15.0, Dagda 0.9.0 and a Lugh release
  on both, and a certificate browsers accept comes later still.
- No installed service serves a plugin. Lugh's, the first, needs its release on Dannan 0.16.0.
- No Lugh is recorded on that cluster. Lugh's session would install it.

Lugh goes onto that cluster with its 0.15.0-based release; its session asks the maintainer first. The
auditor and the ordinary member are for the live cluster; the directory manager and the support user are
for the trial only, until Lugh says whether they could make themselves administrators.

Ready here, in ignored `build/live/` with placeholder names: `config.json`, the application to register in
Lugh, and the example users and groups. Aonbharr's design covers what the build needs of a server
(the README's "Deploying it"); the maintainer approved it and it is not built yet. For our upload to it:

- each file goes with its own `Content-Type` and `Cache-Control`: `max-age=31536000, immutable` for
  `assets/`, without `public`, which it refuses; `no-cache` for `index.html` and `config.json`;
- the content policy is not part of the upload: an operator sets it by a command as root on one node, so
  for a new service that is done first, then `config.json`;
- no 304 at first, and no switch of a whole set, so the README's order of upload matters.

The coordinator writes when Lugh's plugin can be tried; nothing else waits on this
session. The cluster's details are in the session's own notes.

Next, in order:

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
| Manannan | In. Its planned dashboard will be a plugin from the start. Paused; waits for Dannan 0.16.0, which it takes after Dagda 0.10.0 |
| Kvasir | In. Its dashboard is planned, not started, and will be a plugin from the start. Waits for Dannan 0.16.0 |
| Aonbharr | In. Its dashboard is planned, not started, and will be a plugin from the start. Waits for Dannan 0.16.0 |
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
- **The live deployment: trial first, then live** (the maintainer, 2026-12-11). The trial waits for Lugh's
  plugin, the live console for Aonbharr; no other web server stands in for it. Example users there hold
  limited roles, since the sign-in faces the internet.
- **A test runs once** (the maintainer, 2026-12-11); the rule is in `CONTRIBUTING.md`. Reason: repeated
  runs are poor engineering; a fault is shown by a test that forces it.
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
