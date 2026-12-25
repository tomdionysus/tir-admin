# How a page is given its base

The rule for every admin page of the stack, and for every service's user app: real paths, a base that is
injected, and refreshes and hard links that work, without exception (the maintainer, 2026-12-25).

**Status, 2026-12-25: accepted, not built.** The library (tir-admin-ui) builds its part first; Dannan's part
is planned for its 0.17.0; then each project's page follows, the console's included. No page is released or
deployed before it follows this. An admin API with no page, module or manifest entry may merge before.

Items 1 to 3, 7, 8, 10 and 11 hold for user apps too, with the same path helper and tests; a user app's
shell is its own. Items 4 to 6 are about the admin and its plugin only. An admin has a listener of its own,
apart from user apps and from an API that programs use.

## 1. The base

A path that starts and ends with `/`: `^/([A-Za-z0-9._~-]+/)*$`, with no segment `.` or `..`. `/` is allowed.
The service is configured with it, per listener. It is never in code and never taken from a request header.
The front door strips nothing and rewrites no path, so the server sees the address the browser sees, and
there is one value in one place. A malformed base stops the service at its start.

## 2. The page

`index.html` is a template with one placeholder, `%TIR_ADMIN_BASE%`, the same for every service. The server
fills it wherever it stands, escaped for an attribute: in `<meta name="tir-admin-base">`, and in the addresses
of the stylesheet and the entry script. The page is served `no-cache`, with an ETag over the filled bytes. It
has no inline script and no `<base>` element, so `script-src 'self'` and `base-uri 'none'` hold.

## 3. The shell

The shell is the page around the plugin: the library's standalone host, or the console. Before anything else
it reads the meta tag, through a port, and refuses with one fixed line a base that is missing, unfilled,
malformed, or not the start of the present address. There is no default in the page.

## 4. What the plugin is handed

| | `host.basePath` | `host.apiBase` |
|---|---|---|
| Standalone | the base without its last slash (empty at `/`) | the origin and the base, without its last slash |
| In the console | the console's base, then `c/<cluster>/<service>` | the service's admin address, without its last slash |

`apiBase` does not carry the API's version: a plugin adds `/api/v1/...`, so that it can move to a next version
by itself.

## 5. The plugin

Its router's base is `host.basePath`, and its calls go to `host.apiBase`. It finds its own files beside its
module, by `import.meta.url` and not from `basePath`: in the console that is the console's path, where the
service's files are not. It builds a screen's path with the library's helper, which spells (below) and
encodes each segment, and never by joining strings: an unencoded `/` in a name would become a separator.

## 6. The manifest

It stays at `<admin address>.well-known/tir-admin.json`. `entry` and `password` have no leading slash and are
read from the admin address, which the console's list gives and which may have a path. The form with a slash
is read by the console's 0.1 releases and refused from 0.2.0. The contract stays 1.

## 7. What answers under the base

In this order, whatever the order in which they were registered:

1. **A route the service has registered**, a catch-all for an older API (`/v1/{path...}`) included. Its first
   segment is then no screen's name. Under a base other than `/`, an older API stays at the listener's root.
2. **A reserved name**: `assets/`, `api/`, `.well-known/`, the module's prefix, `session`, `health`, `ready` and
   `metrics`. It answers its file or route, or 404. `health`, `ready` and `metrics` are served at the listener's
   root only, and are reserved under every base so that screen names do not depend on it.
3. **The page**, with 200, for GET and HEAD of everything else. Any other method on a screen's path is a 405.

- This is always on for a page, and not a setting.
- No other file is served, so no stray file hides a screen. A favicon goes under `assets/`. A service that
  must serve one more file registers a route for it.
- An extension decides nothing: `a.b` and `example.com.` are names of screens.
- The segments are taken as they were sent. A reserved name matches the first one only, and `%2F` is part of
  its segment, never a separator. **Not shown yet:** that a front door (HAProxy) and a file store (Aonbharr)
  pass `%2F` unchanged. It is tried before anyone relies on it.
- A screen's path with a trailing slash opens the same screen, with no redirect. The base without its last
  slash redirects to the base. Outside the base is a 404.
- **One address with two answers.** A GET route may be limited to named media types, matched against
  `Accept`: it fits only a request that names one of them with a `q` above 0, so `*/*` or no `Accept` gets the
  page. Every answer at such an address carries `Vary: Accept`, the page's and a 304 included, set by the
  router. Only such a route may share its first segment with a screen.

### Names that cannot stand in an address

A segment that is empty, `.` or `..` is refused, or removed by browsers and servers, escaped or not. So a name
made of nothing but `~` signs, or of none, followed by nothing, `.` or `..`, is written with one more `~` in
front, and reading takes one `~` off exactly those forms:

| Name | In the address |
|---|---|
| empty | `~` |
| `.` | `~.` |
| `..` | `~..` |
| `~` | `~~` |
| `~.` | `~~.` |
| `~bob`, `~foo.`, `~~x`, and every other name | unchanged |

- No two names share an address, and an address already in use keeps its meaning unless it is one of these
  forms. A project's release notes name that change for the API paths it touches.
- Spell, then percent-encode; decode, then read. So `%7E` is `~`.
- It holds for every name in a path, on screens and in the API. The library's helper has both halves. In
  Dannan's admin kit a route marks the path parameters that are read so; a server without the kit does the same.
- A name that is not text needs a path shape of its own. Mimir's is `keys/<db>/bytes/<base64url, no padding>`,
  used only for keys that are not valid UTF-8; every other key is `keys/<db>/<name>`.

## 8. Queries and unknown screens

A list may keep its page, filter and order in the query of its own path; the query never names a screen. An
unknown screen is the plugin's own not-found screen, under the shell's bar.

## 9. The console

It differs in two things.

- Its closed content policy may not name the services, so it trusts one inline loader by its hash, with
  `strict-dynamic`. It keeps that loader, whose fixed text reads the meta tag and adds the entry script and the
  stylesheet from the origin and the base.
- It is static files in a store that serves the bytes as they are. So its install step fills the page before
  the upload, as it writes `sign-on.json` and `config.json`: per deployment, not per build. That store may
  answer the page outside the base too; the shell's refusal (3) covers it. The console's few files at its base
  are exceptions of the store's fallback, and none is a screen's name.

## 10. Signing on

- Lugh has `<origin><base>signed-on` (the return) and `<origin><base>` (after signing out) registered, and
  matches them exactly. A service's `init` is told the admin's public address as registration data.
- The path asked for is kept in session storage under the `state`, checked to be under the base, and put in
  place of the return address after the exchange. So a hard link opened signed out ends on its screen,
  encoded as it was, after a sign-on by password too.
- `signed-on` is a reserved screen name under every base, which the page answers. Opened with a `state` that is
  unknown, used or missing, the shell exchanges nothing, shows nothing from the query, and replaces the address
  with the base. A kept path that fails its check becomes the base too.
- Tokens, Lugh's included, are kept in session storage for the tab (the maintainer, 2026-12-25), so an ordinary
  reload keeps the sign-on with no redirect, and closing the tab drops them. The keys carry the base. Signing out
  revokes the refresh token at Lugh and clears them.
- Lugh's refresh token is used once, with no grace period, and a second use ends the whole sign-on. Two
  ordinary things would do that by accident. The shell notices each and signs on afresh instead, by one
  redirect that ends on the same screen (the coordinator, 2026-12-25):
  - A duplicated tab gets a copy of the session storage. The shell holds a Web Lock named by a random id kept
    beside the tokens. If another tab still holds it after a short wait (a page being reloaded lets go of it
    late), this tab is a copy: it drops its copied tokens without revoking them, and signs on afresh.
  - A reload while a refresh is on its way loses the answer. The shell marks a refresh before it starts and
    clears the mark once the new tokens are kept. A page that finds the mark does not use that refresh token:
    it uses the access token while it lasts, then signs on afresh.

## 11. The checks

Each project's gate runs both. No page merges, ships or is tagged without them.

- **The library's source check** fails a hash or query router, a router not built on `host.basePath`, and a fixed
  address that the browser itself sees: `href`, `src`, `action`, `fetch`, XHR, `import()`, `EventSource`,
  `WebSocket`, `location`, CSS `url()`. Paths given to the router or to the API's client are allowed.
- **The library's `checkRouting`**, in Playwright Test, over the built page at a base that is not `/`: a hard
  link, a refresh and a link within, each with a dotted name, a trailing dot, a `%2F` and a spelt name in the
  path; a trailing slash; an unknown screen; a hard link opened signed out, which ends on its screen; and
  `signed-on` with a made-up code and state, which makes no token request and ends at the base.
- **The library's own browser tests of its shell**, for Lugh's refresh token: a signed-on tab is duplicated and
  both tabs refresh, and neither is signed out; a page is reloaded while a refresh is held back, and the person
  is still on their screen.
