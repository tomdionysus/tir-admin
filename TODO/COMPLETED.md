# Tir Admin: completed work

## 2026-12-26: the contract on errors and on changes to merged data

- In `docs/admin-api.md`, on `develop` (9df95e6): `If-Held` for merged objects, `400 invalid` for a tag in `If-Match` on one,
  every error explaining itself, `retry_after_ms`; then the report of a change short of its spread. Documents only, so no gate was run; nothing here serves or tests it yet.

## 2026-12-26: the trial on three build machines, ended and removed

- Untagged builds and test data, 2026-12-25 to 26: Aonbharr on three nodes serving the console behind HAProxy, a real
  Lugh for the sign-on, and the Aonbharr, Louhi and Manannan plugins over their real services.
- Passed, headless: enrolment by link with a passkey (Chromium); sign-on, the list and a reload through each node in
  Chromium and Firefox; all 20 sections of the three plugins and a deep reload in each, in Chromium through one node.
- Found: the first upload carried no content types, so browsers saved the page as a file, though the status codes were
  right. "Up" now means opened in a browser. Lugh's limit on open routes can stop a sign-on.
- Not covered: WebKit (Playwright's cannot make the front's post-quantum handshake), Lugh's own pages in Firefox, a
  real device's passkey, step-up, any change through a plugin, Ilmarinen, Mimir and Lir.
- Removed from all four build machines: this project's proxies and their unit, the trial's authority, certificates
  and keys, the test person's sign-in, and the hosts line. Each service's session removes its own node.

## 2026-12-25: a plugin may compile WebAssembly

- `'wasm-unsafe-eval'` in the content policy, for an open and a closed list; `eval` stays refused, and tested so.
- Red without it: three unit tests, and a compile in Chromium, Firefox and WebKit. Green on a build machine: type
  check; 130 of 130 unit tests; `console.test.ts` and `closed.test.ts`, 22 of 22 in each of the three browsers.
- WebKit announces no refusal of WebAssembly, so there `console.test.ts` (the open list) would pass without the
  change; `closed.test.ts` compiles a module and does show it.
- Not run: the two other browser test files (`apiShape`, `shared`), and WebAssembly inside a worker.

## 2026-12-24: the closed list

- Nobody who has not signed on may read which services there are, on the screen, in a file or in the content policy:
  `sign-on.json`, a first sign-on at the home Lugh for `tir-admin:read`, `config.json` behind a token, `hosts`
  in the policy, and the loader trusted by its hash (`docs/architecture.md`, "A closed list").
- The gate, on a build machine: type check; 130 of 130 unit tests; the browser tests, 52, in Chromium, WebKit and
  Firefox, 51 passed in each. The one that failed was the stray script's control. Mended in the test alone, then
  `closed.test.ts` again, 7 of 7 in each of the three; the other 45 were not run again, and nothing they use changed.
- Seen red first: the expiry of a carried list and its removal at sign-out (unit); the second Lugh and an
  abandoned trip, with the carried list removed (unit), and the second Lugh in Chromium as well.
- Found by it: `hosts` took `https://*` and `https://a.*.example.com`; the page's loader stood where the source
  rules forbid it; and the stray script test looked at the page a sign-on returns to, which had no stray script in
  it, so it had proved less than it said. Its control, with no policy, caught that.
- Not covered: a real Lugh with a closed list, and a real server refusing `config.json` (Aonbharr 0.2.0).

## 2026-12-24: the console's sign-on against a real Lugh

- Lugh's `develop` (6d31d6a) on loopback, the console's build under its own content policy, two fixture
  services that check Lugh's tokens by its published keys, all https; headless Chromium; 11 of 11 checks.
  Sign-on with a password and passkey and back to the address asked for, a second service with its own scope alone,
  a refresh, a reload, a session ended at Lugh and said, sign-out at both. CORS for the console's origin only.
- Found: `lir:admin` cannot be granted (Lugh's prefix for topic scopes); a group needs access to the
  console's application, now in `plugins.md`; a console with only links never signs anybody on.
- Not covered: Firefox, WebKit, a step-up, a real service.

## 2026-12-24: the pass-on between nodes, with a silent node

- HAProxy 3.0.11, three nodes on loopback in a network namespace, packets dropped. With one node silent a
  visitor passed on waits about 2 s until the checks see it (up to 14 s after it went), and is answered; with
  every other node silent, 503.
- Found and cured: a visitor already connected got a 504, from a connection still held to the silent node
  (`option http-server-close`). A check sent without the mark counted a node as up whose own server was down.
- Not covered: real machines, the front-end that routes by name, a browser.

## 2026-12-24: Aonbharr's plugin over a real member

- The first plugin run here over a real service: the built console, Aonbharr's daemon (9834102), one member on
  loopback, its own manifest, module, CORS and token check; the stand-in Lugh for sign-on. Headless in
  Chromium, Firefox and WebKit: all eight steps pass in each. The manifest, module and preflight, with
  another origin not allowed; every link; a tenant and its paths; a tenant added, changed and kept over a
  reload; a change refused when another was made meanwhile (412); an unknown path, leaving and returning;
  390 px; a refused token, with one sign-on trip and no loop, then recovery.
- The steps did not catch what the pictures show: when a save is refused, the message is at the top of a long
  form and the person is at its foot, so nothing seems to happen. Aonbharr's to mend. The form's `textarea`
  fields are unstyled, which is the library's.
- WebKit alone logged a stylesheet refused by the content policy, 22 times for 23 pictures. The likely cause is
  the style Playwright adds to take a picture; that is not proven.
- Not covered: a real Lugh, step-up, more than one member, a token with `aonbharr:admin` alone.

## 2026-12-24: a service with no plugin

- A 404 for a manifest is shown as "has no admin plugin", with nothing logged, and is asked for again when the
  service is next opened. Any other bad answer is still a failure, now naming its status.
- Red on the old source (3 tests: two of the loader, one of the console), green on the new. The gate: 92 unit
  and 45 end to end in Chromium; 45 in Firefox; 45 in WebKit.
- WebKit failed one test at first, a fault of the test: it counted every cancelled GET, and WebKit cancels the
  console's font when the page leaves to sign on (7 runs in 8 on one slow core). It now counts only the reads
  of the list it is about: 4 in 4 the same way, then WebKit's whole set. Chromium and Firefox were not run
  again after that change, which touches that one test.

## 2026-12-24: AthenaSIP's plugin mounted

- Its plugin (89761ba) in the built console, over its own stand-in and the stand-in Lugh, headless in
  Chromium, Firefox and WebKit: all eight steps pass in each. Every link by click, 13 sections by address, a
  subscriber added and deleted, focus kept in a dialogue, an unknown path, leaving and returning, 390 px, a
  passkey step-up asked for, 403, 401 to all and recovery. No fault found in the plugin or the console.
- In the first run WebKit showed no links for 8 s on one load. Timed again on idle cores, 18 loads took 0.6
  to 1.4 s. The first run was pinned to cores other jobs probably used; that is the likely cause, not a
  proven one.
- Firefox had not drawn three narrow screens when they were measured; the step now waits for the page, and
  passes.

## 2026-12-24: Lugh's plugin mounted, and a fault it found in the console

- Its plugin (daa731b) in the built console, over its own stand-in and the stand-in Lugh, headless in
  Chromium, Firefox and WebKit: all ten steps pass in each. Every section by click and by reload; a user, a
  group with a member, an application with its one-time secret, and a key rotated; the audit log; 390 px; a
  passkey step-up and a recent sign-on, each asked for, taken and the change then made; 403, and 401 to all.
- Two steps failed in the first run. One was the trial's own mistake. The other was the console's: a request
  for a recent sign-on just after any trip was refused, though that trip had asked Lugh for no age and may
  have come back on an old session. The trip now remembers the age it asked for.
- The two new cases red on the old source, then green, then the gate once: 90 unit; e2e Chromium 45,
  Firefox 45, WebKit 45. The two steps run once more in each browser on that build.

## 2026-12-24: Ilmarinen's plugin mounted, and three trials for the live console

- Its plugin (478f52e) in the built console, over its own stand-in and the stand-in Lugh, headless in
  Chromium, Firefox and WebKit, once each: every link by click and by reload, an unknown path, back,
  leaving and returning, 390 px, 403, 401 to every request, recovery and step-up. No fault found.
- A hybrid-only HAProxy 3.0.11 bind took X25519MLKEM768, and refused X25519 alone and TLS 1.2.
- A silent first address cost Firefox 30.6 s on its first visit, WebKit on Linux 0.3 s and Chromium 0.1 s.
  The first run was void (the resolver put the silent address last), so its script was mended and run again.
- A proxy that rejects the name moved only Firefox to another address. One that passes the request to
  another node's proxy answered from every node, and with all down gave a 503 and no loop.

## 2026-12-24: what a plugin may use, one bar height, services with no admin page

- The content policy lets a plugin use sockets, sound, video, frames, workers and `blob:` from its
  service's origins; code still runs from the service alone.
- From the maintainer's look at the local stack: the bar is one height on every screen, the example is
  a cluster and not a machine, and the cards carry no addresses.
- A service with no admin page yet is `"standalone": null`, listed and marked so.
- The contract, `admin-api.md`: `<service>:admin` includes the narrower scopes, `<service>:<area>.read`,
  `internal`, a node's token at a step-up route, signing on with a password at `/session` (and the
  manifest's optional `password`), and the answers for a change that lacks a majority.
- The new cases red once on the old source (6 unit, `App.test.tsx` whole, since its registry was refused,
  and 2 e2e), then the gate once: 89 unit; e2e Chromium 45, Firefox 45, WebKit 45.

## 2026-12-23: own dependencies to latest (the maintainer's order)

- @types/react 19.3.4, @vitejs/plugin-react 6.4.0, playwright 1.66.1, react-router 7.18.8 (8 waits on
  the library's `^7` peer), typescript 7.1.2, vite 8.4.5, jsdom 31.3.0; the Node floor to 24.15 for
  jsdom 31. Stack pins and system packages untouched. `npm audit` 0 before and after; no Actions.
- Gate once: 85 unit, Chromium 43, WebKit 43, Firefox 40 of 43, the three on Firefox 162's own
  microtask warning (Mozilla's bug 2093538, gone in 163). `spike/e2e/browserNoise.ts` skips that text
  from that build only. Gate once again: 85 unit; e2e Chromium 43, Firefox 43, WebKit 43.

## 2026-12-23: the stand-in pages its bounded lists

- `answerList` pages every list by `cursor` and `limit`, as `admin-api.md` now has a bounded list do
  (on Aonbharr's question; whole with neither, `/clients` 50 by default), and `/cluster` sorts and
  filters. New test in `apiShape.test.ts`, red once on the cluster (3 items for `limit=1`), then the gate
  once: 85 unit; e2e Chromium 43, Firefox 43, WebKit 43 (the gate machine set up anew; its first
  Chromium run lacked Playwright 1.63's browser, installed, then run once).

## 2026-12-14: the shared screens merged, on the library's 0.1.7

- After both histories were rewritten to the maintainer's address, `develop`'s lock moved to the
  library's new 0.1.6 (8000bda); its gate on the cluster (5cc9d38) showed the known lost-confirmation
  fault: 83 unit, 23 of 25 e2e.
- The library's 0.1.7 (091f620, with the keyed `Confirm`), approved by the maintainer and the
  coordinator, taken on `develop` (cb9ed3e) and merged into the branch (a993bcc). Gate once on the
  cluster: `develop` 83 unit and 25 e2e, Firefox 25, WebKit 25; the merge 85 unit and 42 e2e, Firefox
  42, WebKit 42. `develop` fast-forwarded to a993bcc; `LLMS.yaml` and `plugins.md` name 0.1.7.

## 2026-12-14: Dannan's admin kit note read against the contract

- Its dd48d228 read against `admin-api.md`: six points, all accepted and folded into its d9714df9 (max_age
  with auth_time; an acr allow-list per route, no ordering; lists from a store in version one; CORS and
  cache headers for the manifest and module; streams end at the credential's expiry, `stream_idle_ms`;
  busy and rate_limited a host's own, `page_default` 100, a body not JSON `400 invalid`). The revision
  read again and fits. `max_age` named in the contract's challenge (c9324fa). Docs only; no gate.

## 2026-12-13: the lost confirmation, and LLMS.yaml

- The dialog keyboard fault, found by reading and not by reruns: Escape shuts a dialog at once and
  queues its `close` event; `getByRole` leaves out a closed dialog still mounted, so the test went on
  before that event, and an ask in between kept the same `Confirm` (not shown again) for the late close
  to cancel. A real fault for a quick Escape then a new ask. Forced in `console.test.ts`, red once;
  the library keys a `Confirm` to each ask (its e81efbe, red first there). Gate once on the branch:
  `npm run check` 85 unit and 42 e2e; Firefox 42, WebKit 42.
- `LLMS.yaml` brought current and passing the format's checker: on `develop` the admin API as an
  interface this project defines, Dannan in the stack, `reaches` and `standalone` links in the
  registry, sign-on by Lugh only and no pasted tokens, bounds as settings, `admin-api.md` and
  `components.md` in the documentation; on the branch also `max_age`, the whole-list query with a null
  last, and `shared.test.ts`. No `version` or `checked_against` until a release.

## 2026-12-13: the whole-list sort, filter and search

- The stand-in's members, peers and clients answer `sort`, `filter[...]` and `q` by the contract
  (`spike/servers/lists.ts`), the clients cursor carrying its query; both stand-in roots give
  `TimerContext` the browser timer. Eight tests red first. Gate once on the library's 6e1e9cc:
  `npm run check` 85 unit and 41 e2e; Firefox 41, WebKit 41.

## 2026-12-13: no sign-in by pasting a token

The maintainer's rule: nobody signs in by pasting a token into a page. The registry refuses
`{"kind": "token"}`; the token adapter, its form, the bar's "Forget tokens", the token stack and its
browser test are gone. A service not yet on Lugh is written `{id, title, standalone}` and shown as a
link to its own admin page from the list and the bar; nothing of it is loaded and the content policy
omits it (route (b), accepted by the coordinator). On `feature/shared-screens` the plugin bar's scope
test signs on at the stand-in Lugh with the person's scopes set per case. Red first: six registry and
console tests. Gate on develop (3a54e4d): 83 unit, 25 e2e on each of Chromium, Firefox and WebKit; on
the branch (b178523, library 0fdf191): 85 unit, 34 e2e on each.

## 2026-12-13: the Dannan routes and the shared screens' contract

`docs/admin-api.md` has Dannan's four read-only readings (`members`, `peers`, `partition`, `clock`),
agreed field by field with Dannan's session against its code, under `<service>:read`, with
`/api/v1/cluster`'s state derived from Dannan's member state. `docs/components.md` is the contract of
the library's `Overview` and Dannan screens: route objects, sections, states and the tests that will
hold them. The stand-ins serve the readings, and a read scope now reaches what every service answers.
Red first: the two new shape cases (401 where 200 and 403 were due). Gate: 88 unit, 26 e2e on each of
Chromium, Firefox and WebKit.

## 2026-12-13: pluggable sign-in

Each cluster's `signIn` in `config.json` has a kind built into the console: `lugh` (issuer, clientId:
the old `lugh` field moved, which is now refused) or `token`. Under `token`, `src/signon/tokenSignIn.ts`
holds a token per service in memory only. It is given through a form before the plugin, dropped when
the service refuses it, and asked for again in a banner naming the `acr`, with the plugin shown afresh
once one is given. "Forget tokens" in the bar drops them all. `PluginFrame` takes the credentials of
either kind, and `PluginHost` is unchanged. The stand-in stack takes `startStack(port, "token")` and
`stack.mint()`. Red first: 3 unit files, then every e2e file at setup (the registry refused `signIn`).
Gate: 88 unit, 24 e2e on each of Chromium, Firefox and WebKit.

## 2026-12-13: the common shape of the admin APIs

`docs/admin-api.md` is the normative contract of every service's admin API, and `docs/plugins.md`
points to it. The spike's stand-in services answer it under `/api/v1/` (health and ready, nested errors
on the common code table, 401 with a realm against 403, RFC 9470 with `step_up_required`, 428 and 412,
`{items,next}` pages, `no-store`, whoami, cluster, node and openapi), and the screens and console tests
follow. `spike/e2e/apiShape.test.ts` checks the stand-ins against the document. On the old stand-ins it
ran red, 10 of 11 failing: the CORS case passed, since CORS did not change. Gate: 69 unit, 23 e2e on each
of Chromium, Firefox and WebKit.

## 2026-12-11: how the console is to be served

The README says what a server must do: `index.html` for unknown paths but 404 under `assets/`, three
headers, caching, and the order of an upload. The test stack serves it so, except for the caching and the
order, which are not tested. Gate: types clean, 69 unit tests, 12 browser tests on each of Chromium,
Firefox and WebKit.

## 2026-12-11: tir-admin-ui 0.1.6

It mends the dialog's focus, found here on 0.1.5. The browser test now has both: Tab never reaches what is
behind the dialog, and closing it by Escape gives the focus back to the button that opened it, mounted and
standalone. Gate: types clean, 69 unit tests, 12 browser tests on each of Chromium, Firefox and WebKit,
production build 235 kB.

## 2026-12-11: tir-admin-ui 0.1.5

Its new pieces work in a mounted plugin and standalone: a table row that opens in place by click and by
Enter, a dialog whose shade covers the console's bar too and which Escape and the shade cancel, a button
disabled while a change runs, and a secret shown once. The fixture has a Clients screen for them. Found:
the dialog neither keeps the focus nor gives it back, in both forms; that is the library's. Gate: types
clean, 69 unit tests, 12 browser tests on each of Chromium, Firefox and WebKit, production build 235 kB.

## 2026-12-10: LLMS.yaml

The first one, on `develop` in one commit (14bd1bc) with the README's link to it. The format's checker
passes it, every link in it opens, and the public copy is the same as the file here. No code changed.

## 2026-12-10: tir-admin-ui 0.1.4

A slow old answer no longer replaces a newer one in a plugin's screens. Nothing changes here. Gate: types
clean, 69 unit tests, 10 browser tests on each of three browsers, production build 235 kB.

## 2026-12-10: Firefox and WebKit, and the last gaps in the fixture

The browser test runs on Firefox 155 and WebKit 26.6 as well as Chromium (`E2E_BROWSER`), and passes on
each with no change to the console. New in it: PATCH and DELETE across origins, and a service that
refuses the sign-on just made, which is reported after one trip. Gate: types clean, 69 unit tests, 10
browser tests on each of the three. Not proved: Safari itself, and scrollbars that take space.

## 2026-12-10: tir-admin-ui 0.1.3

It compiles under Vite 7 with no setting in the service, which 0.1.2 did not; nothing changes here. Gate:
types clean, 69 unit tests, 9 browser tests, production build 235 kB.

## 2026-12-10: step-up by RFC 9470, on tir-admin-ui 0.1.2

A service asks for more assurance by a 401 whose challenge names the `acr`; the library reads it and the
console sends it to Lugh unchanged. Proved in the browser across origins against the stand-ins, where
the test fails unless the service exposes `WWW-Authenticate`. The console now stops at any refusal of a
sign-on just made that asks for nothing new, a plain one after a step-up included. Gate: types clean,
69 unit tests, 9 browser tests, production build 235 kB (74 kB compressed).

## 2026-12-10: backed up on the forge

`develop`, the only branch, is on both servers at the same commit. There were no tags and no merged
branches to remove.

## 2026-12-10: tir-admin-ui 0.1.1

It fixes the three faults the console's first use found: a second banner, sections out of line with
the page, and source that `erasableSyntaxOnly` refused, which is on again here. The browser test now
checks the first two, and fails on 0.1.0. Gate: types clean, 68 unit tests, 9 browser tests,
production build 235 kB.

## 2026-12-10: the console takes the library, tir-admin-ui 0.1.0

The contract's types and the base styles come from the library, and the fixture service is written
with it: its client, its shell, its event stream, standalone and in the console. Gate: types clean, 68
unit tests, 9 browser tests, production build 235 kB (74 kB compressed); the fixture's plugin is
439 kB (117 kB compressed), with one copy of React.

Newly proved in the browser: a versioned change and an event stream across origins (the first fails
unless the service exposes `ETag`), step-up by a 403, the embedded shell filling the window below the
bar, and text of the same size in the console and standalone (it was not, until the console stopped
setting its type on the page).

## 2026-12-10: published, and a late call for a sign-on ignored

The repository is public on GitHub. A plugin already unmounted could still send the page to Lugh, by
a 401 that arrived late; its call now does nothing (the test failed before the fix). Several calls at
once were already safe, and now have a test. Gate: types clean, 68 unit tests, 6 browser tests,
production build.

## 2026-12-10: the UI library made, and handed over

`../tir-admin-ui`, from a copy of `lugh/lugh/ui` at Lugh d32e055, with bearer requests and event
streams, the embedded shell, styles that reach a shadow root, the plugin contract, and the browser
injected throughout. Gate at the handover: types clean, 47 of 47 tests, `npm audit` clean; nothing
committed there. Its own `TODO/COMPLETED.md` has the detail.

## 2026-12-10: the proving spike and the console's structure

The design holds in headless Chromium, with the console, a stand-in Lugh and two fixture services on
four local origins and the content policy on: sign-on, deep addresses, plugin navigation and Back,
two releases with separate styles, a token cut to each service, step-up, sign-out, and the same
screens standalone.

Gate, on the maintainer's Mac: types clean; 66 unit tests; 6 browser tests; production build 235 kB
(73 kB compressed). The fixture's plugin, with its own React and router, is 111 kB compressed.

Proved by breaking it: the source rules on planted breaches (in their own test), and the refresh
queue (removing it fails the test of simultaneous requests).

Not proved: a real Lugh, a real service, Firefox or Safari.
