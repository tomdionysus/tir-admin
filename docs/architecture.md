# Architecture

## The pattern

Run-time integration of micro-frontends through JavaScript: the console loads an ES module from a
service with the browser's own `import()`, calls its `mount`, and calls what that returned to take
it away. There is no module federation, no import map and no framework for it.

A plugin carries everything it needs, its own React included, so services of different releases run
side by side and none waits on the console. The cost is each plugin's own copy of its libraries.

## What talks to what

| From | To | For |
|---|---|---|
| The console | its own origin | its files and `config.json` |
| The console | each cluster's Lugh | signing on, tokens, signing out |
| The console | a service's origin | its manifest and its plugin module, when the service is opened |
| A plugin | its service's origin | everything else |
| A plugin | the further origins its service names | that service's other APIs, or a system that is not Tir's |

The console calls no service's API. It hands a plugin a source of tokens, and the plugin calls.

## The source

| Directory | Holds |
|---|---|
| `src/contract/` | The check on what a service says of its plugin |
| `src/domain/` | The registry, addresses, the content policy: values and parsers |
| `src/ports/` | Interfaces for everything outside the page |
| `src/adapters/` | The browser behind those interfaces |
| `src/signon/` | Signing on to a Lugh, and coming back from it |
| `src/plugins/` | Loading a plugin, and the frame it is drawn in |
| `src/components/`, `src/screens/`, `src/App.tsx` | The bar and the few screens of the console's own |
| `src/main.tsx` | The composition root, which makes and wires all of it |
| `src/test/` | The fakes of the ports, and a Lugh that behaves as its documentation says |
| `scripts/` | The rules the source is held to, and the content policy printer |
| `spike/` | A fixture service, a small local stack, and the browser test |

`scripts/sourceRules.test.ts` fails if anything but the root and the adapters names the window, the
network, storage, a clock, a timer, randomness or an adapter, or holds state in a module.

The contract itself, the types a plugin and the console share, is in the library, `tir-admin-ui`. The
console takes only that and the library's base styles from it; its components are the plugins'. Code
that Node runs directly (`scripts/`, `spike/`) imports nothing from the library, which is TypeScript
source: Node strips no types under `node_modules`.

## The registry

`config.json`, read once at each load. An unknown field or a malformed value stops the console with
the place named. It is also the list of origins trusted to run code in the page.

A service's `reaches` lists further origins its plugin speaks to, draws images and fonts from, plays
and frames: another API of its own on another domain, or a system that is not Tir's. There may be any
number. An origin is written `https://host:port`, which allows its WebSockets (`wss://host:port`) too.
They run no code in the page: a plugin is built whole and loaded from its service's `origin`.

```json
{
	"clusters": [
		{
			"id": "west",
			"title": "West",
			"signIn": { "kind": "lugh", "issuer": "https://lugh.example.com", "clientId": "tir-admin" },
			"services": [
				{ "id": "lir", "title": "Lir", "origin": "https://lir.example.com", "scopes": ["lir:admin"] },
				{ "id": "router", "title": "Router", "origin": "https://router.example.com", "reaches": ["https://tenants.example.net"] },
				{ "id": "dns", "title": "DNS", "standalone": "https://dns.example.com/admin" },
				{ "id": "forge", "title": "Forge", "standalone": null }
			]
		}
	]
}
```

`signIn` says how the console gets the cluster's tokens: `{"kind": "lugh", ...}` signs on at the
cluster's Lugh. That is the only kind. Nobody signs in by pasting a token into a page, so
`{"kind": "token"}` is refused. The kind is built into the console and only chosen here, never loaded
from another origin, since whatever signs people on sees every token. `scopes` are those the service's
token is cut to by Lugh. A service without them signs people on itself, and a cluster without any needs
no `signIn`. Origins and issuers are https, or http on the local machine.

A service not yet on Lugh is written with `standalone`, the address of its own admin page, and no
`origin`, `scopes` or `reaches`. The console lists it, and its name in the bar, as a link to that page,
which signs people on in its own way. The console loads nothing of it, and the content policy does not
name it. When the service takes Lugh's tokens, its entry gains an `origin` and its plugin is loaded.

A service with no admin page yet is written with `"standalone": null`. The console names it and says so,
with nothing to open. Leaving the field out is an error, so that a forgotten address is not taken for this.

## Addresses

`/` lists the clusters, `/c/<cluster>` one of them, and `/c/<cluster>/<service>` is a service's. All
that follows a service's path is the plugin's own. The console announces its own moves with
`popstate`, as the browser does its own, so the plugin's router hears of them.

## Signing on

The console is a public client of each cluster's Lugh: the authorisation code flow with PKCE.
Opening a service signs on to its cluster if that has not been done since the page loaded. Lugh has
its own session, so a reload costs one redirect and asks nothing.

- Tokens are held in memory. What crosses the redirect (the state, the nonce, the PKCE verifier and
  the address to return to) is in session storage, and is removed on the way back.
- Lugh has no audience per request, so a token is narrowed to one service by its scopes, with a
  refresh. Every token names all the console's audiences, so only scopes keep the services apart.
- A refresh token is good once, and using one twice ends the sign-on, so refreshes run one at a time.
- When the sign-on ends, the plugin stays on the screen and the console offers to sign on again.
- A service can ask for more assurance (`acr`) or a more recent sign-on (`max_age`), which go to Lugh
  unchanged. One that refuses a sign-on made in the last thirty seconds, and asks for nothing that one
  did not ask for, is reported, not sent round again. A sign-on counts as recent only when its trip asked
  Lugh for that `max_age`: a trip that asked for none may have come back on a session hours old.

## Styles

A plugin is drawn in a shadow root, so its styles and the console's do not meet. The console's
custom properties and font do pass into it, by inheritance.

So the console sets its type on its own screens and not on the page, which would change a plugin's.
The console's class names differ from the library's, whose base styles it uses.

A plugin has the window below the console's bar, at a definite height, and scrolls within it.

## Trust

A plugin is trusted code. It runs in the console's page and could read what another plugin or the
console holds, tokens included. Shadow roots separate styles, not secrets. What limits this is the
registry: the content policy made from it lets no other origin run code in the page.
