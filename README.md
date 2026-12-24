# Tir Admin

The administration console of the Tir stack: one page that brings together the admin screens of
every service, in every cluster, behind one sign-on.

It administers nothing itself. Each service serves its own admin screens as a plugin, and the
console loads them from there. The same screens still run standalone at the service's own address.

What it promises: in the console, a service's admin screens do everything they do standalone, for any
number of services, clusters and origins, Tir or not, as one console fronts many services in a cloud
provider's. Nothing in how the console is built may become a limit on what a plugin can do.

## Running it

Node 24.15 or later.

```
npm ci
npm run check      # types, unit tests, and the browser test on local origins
npm run build      # the console, into build/dist
npm run spike      # the console, a stand-in Lugh and two fixture services, on this machine
```

The browser test needs Playwright's Chromium once: `npx playwright install chromium`. It runs on
Firefox or WebKit too, once installed the same way: `E2E_BROWSER=firefox npm run test:e2e`.

## Deploying it

`build/dist` is static files. Whatever serves them must:

- answer every path that is not a file with `index.html` and status 200, but a missing file under
  `assets/` with 404;
- serve a `config.json` beside it that lists the clusters and services ([docs/architecture.md](docs/architecture.md#the-registry));
- send the `Content-Security-Policy` that `npm run --silent content-policy -- config.json` prints,
  made again whenever `config.json` or the console's release changes, with `X-Content-Type-Options: nosniff` and
  `Referrer-Policy: no-referrer`. If it sends a `Permissions-Policy` too, that must allow the console
  whatever its plugins use, a microphone say;
- send `Cache-Control: no-cache` with `index.html`, `console.js`, `sign-on.json` and `config.json`. Files under `assets/` have names
  that change with their content, and may be kept for ever;
- when putting up a new release, put `assets/` up before `console.js` and `index.html`, and keep the old ones a while for
  pages that are open.

As shipped, anyone who can reach the console can read `config.json`, and so which services there are. To
give the list only to people who have signed on, see [A closed list](docs/architecture.md#a-closed-list).

Each cluster's Lugh needs the console registered as an application, and each service must serve a
plugin: [docs/plugins.md](docs/plugins.md).

## Project map

[`LLMS.yaml`](LLMS.yaml) describes this project for people and for AI agents: what it is, how to
integrate with it, the standards it follows and where the documentation is.

## Licence

GPLv3. See [LICENSE](LICENSE).
