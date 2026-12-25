# Writing a plugin

A service keeps its admin screens as one route table, with two entries: its standalone page, and
the plugin. `spike/service/` is a complete small example.

The components, the styles, the API client and the contract's types are in the library,
`tir-admin-ui`, taken at a tag. Its `docs/components.md` lists what there is. Every admin is built on it,
so that one service's screens look like another's, alone and in the console: where the library has a
component, a colour, a size or a font, a service has none of its own. What it lacks is added to it.

```
npm install --save-exact github:tomdionysus/tir-admin-ui#0.1.7
```

Move to a new tag with the same command. Editing the tag in `package.json` and running `npm install`
leaves the locked commit, and so the old library, in place without a word.

## The module

An ES module whose default export is a `Plugin`:

```ts
const plugin: Plugin = {
	contract: 1,
	mount(root, host) {
		root.adoptedStyleSheets = [sheet];
		const token = () => host.accessToken();
		const api = new Api(browserFetch, browserTimer, host.apiBase, token);
		api.onUnauthorised = (acr, maxAge) => host.reauthenticate(acr, maxAge);
		const events = new BearerEvents(token, (acr, maxAge) => host.reauthenticate(acr, maxAge));
		const router = createBrowserRouter(screens(true), { basename: host.basePath });
		const react = createRoot(root);
		react.render(
			<ApiContext value={api}>
				<EventsContext value={events}>
					<TimerContext value={browserTimer}>
						<RouterProvider router={router} />
					</TimerContext>
				</EventsContext>
			</ApiContext>,
		);
		return () => {
			react.unmount();
			router.dispose();
		};
	},
};
export default plugin;
```

`Api` is the service's own subclass of the library's `ApiClient`. The standalone page renders the same
tree with `new Api(browserFetch, browserTimer)` and `cookieEvents`. The screens take both from the
contexts and do not know which they have. `TimerContext` gives the screens the root's timer, by which a
table's find box waits for a pause in typing before it asks the service; without it each key asks.

- Draw only inside `root`. Return a function that undoes everything, listeners and streams included.
- Put every route under `host.basePath`.
- Send requests to `host.apiBase` with `Authorization: Bearer`, asking `host.accessToken()` for the
  token each time. The console keeps it while it is good.
- A plugin may speak to any further origin its service lists in the registry's `reaches`, as its
  standalone page would. Send the console's token only to an API that takes the cluster's Lugh tokens;
  sign on to such a further system as the standalone page does, the plugin holding that credential itself.
  That is not for the service's own API: one that does not take Lugh's tokens yet is a link in the registry.
  The console's content policy allows the origins listed; where the list is closed it allows the registry's
  `hosts` instead, which must cover them ([architecture.md](architecture.md)). It refuses any other, so a
  service tells the operator every origin its screens need. WebSockets, sound, video, images and frames work with the service's own
  origin and those listed, and from a `blob:` the plugin makes. A worker is started from a `blob:`,
  since a browser starts none from another origin's address. WebAssembly compiles; text is never run as
  code (`eval`, `new Function`).
- On a 401, call `host.reauthenticate()`. Where the 401 asks for more assurance, or a more recent
  sign-on, call it with the challenge's `acr_values` and `max_age` as they stand, which the library's
  client reads and hands to `onUnauthorised`: the console passes them to Lugh unchanged. The page leaves and
  comes back to the same address, so what was typed is lost: where a change can be refused for want of
  assurance, offer a button that makes the call rather than making it at once. Several requests refused at once may each
  call it. Called again straight after a sign-on, for nothing that one did not ask for, it makes no
  second trip: the console says so in place of the plugin. After the plugin is unmounted it does
  nothing.
- Draw the service's own sections, but not who is signed on or a way to sign out: the console's bar
  has those. The library's `AdminShell` does so when `embedded`, and fills the height it is given.

## Styles

Import `tir-admin-ui/styles/all.css`, and the service's own stylesheet after it, as text (`?inline`)
and adopt them in `root`. A rule for `:root` or `body` finds
nothing in a shadow root: write `:root, :host`. A `rem` is measured from the page's `html`
element, whose size the console leaves at the browser's own (16px by default): a service whose standalone
page sets another size there converts its `rem` sizes in the plugin, or they are drawn out of scale. The console's page declares Roboto, which is the
font of every admin. The console refuses no plugin over its look.

## Building it

A Vite library build with `formats: ["es"]` and nothing external. Define `process.env.NODE_ENV` as
`"production"`, which a library build otherwise leaves in the code, where the browser has no
`process`. Give the file a name that changes with its content.

The library is source, so the service's Vite compiles it and its TypeScript checks it under the
service's own options. Installed as a package it shares the
service's React and React Router. Linked by path it does not, and needs
`resolve.dedupe: ["react", "react-dom", "react-router"]`.

## Serving it

The service serves `/.well-known/tir-admin.json`:

```json
{ "contract": 1, "version": "1.4.0", "entry": "admin/plugin-3f9c.js" }
```

`entry` is on the same origin, and is written without a leading slash. The form with one
(`"/admin/plugin-3f9c.js"`) is read by the console's 0.1 releases and refused from 0.2.0; the same holds for
`password`. A contract the console does not follow is refused, and the message
says which side needs the upgrade. A service whose standalone page signs people on with a password adds
`"password": "session"` ([admin-api.md](admin-api.md)); the console passes over it, as it does any field
it does not know.

The manifest, the module and the API answer the console's origin, and the API is shaped as every
service's is: its paths, errors, scopes, versioned changes, pages and CORS are in
[admin-api.md](admin-api.md), which is normative. In short, the API requires its own scope on every route
(the audience is not enough), answers a token too weak for a route as RFC 9470 says, and allows the
console's origin on its errors and event streams too, or the plugin cannot see a 401.

## Addresses

Every screen has a real path: no hash and no query names a screen, though a list may keep its page, filter
and order in the query. The page is given its base by whatever serves it and hands it to the plugin as
`host.basePath`; nothing in a page or a plugin names a fixed path. A hard link and a refresh open the same
screen under any base, and each project's own browser tests show it under one that is not `/`. A service's
user app keeps the same rule for its base, its fallback and its tests; its shell is its own.

The whole rule is in [admin-base.md](admin-base.md). It is the rule for what is built from here on. The console itself still expects the root of its host.

## At Lugh

The console is one `spa` application in each cluster:

- redirect URI `<console>/signed-on`, and post-logout redirect URI `<console>/`;
- the `authorization_code` and `refresh_token` grants;
- the scopes `openid`, `profile`, `offline_access` and those of every service in the registry, with
  the services' APIs as its audiences;
- access for the groups that may use the console. Lugh refuses everybody else, and the console says so.

Each service is registered first as an `api` application whose scope prefix is the service's, and a
group grants the scopes. Lugh keeps the prefix `lir` for topic scopes, so it does not grant `lir:admin`.

Where the service list is closed, the console itself is an `api` application at the home Lugh too, with the prefix
`tir-admin`, and `tir-admin:read` is granted to the groups that may read the list.

`/oauth2/token` must allow the console's origin.
