# Writing a plugin

A service keeps its admin screens as one route table, with two entries: its standalone page, and
the plugin. `spike/service/` is a complete small example.

The components, the styles, the API client and the contract's types are in the library,
`tir-admin-ui`, taken at a tag. A plugin may do without all but the contract.

```
npm install --save-exact github:tomdionysus/tir-admin-ui#0.1.2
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
		api.onUnauthorised = acr => host.reauthenticate(acr);
		const events = new BearerEvents(token, acr => host.reauthenticate(acr));
		const router = createBrowserRouter(screens(true), { basename: host.basePath });
		const react = createRoot(root);
		react.render(
			<ApiContext value={api}>
				<EventsContext value={events}>
					<RouterProvider router={router} />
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
contexts and do not know which they have.

- Draw only inside `root`. Return a function that undoes everything, listeners and streams included.
- Put every route under `host.basePath`.
- Send requests to `host.apiBase` with `Authorization: Bearer`, asking `host.accessToken()` for the
  token each time. The console keeps it while it is good.
- On a 401, call `host.reauthenticate()`. Where the 401 asks for more assurance, call it with the
  challenge's `acr_values` as they stand, which the library's client reads and hands to
  `onUnauthorised`: the console passes them to Lugh unchanged. The page leaves and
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
nothing in a shadow root: write `:root, :host`. An `@font-face` in a shadow root is ignored; the
console's page declares Roboto.

## Building it

A Vite library build with `formats: ["es"]` and nothing external. Define `process.env.NODE_ENV` as
`"production"`, which a library build otherwise leaves in the code, where the browser has no
`process`. Give the file a name that changes with its content.

The library is source, so the service's Vite compiles it and its TypeScript checks it under the
service's own options. Installed as a package it shares the
service's React and React Router. Linked by path it does not, and needs
`resolve.dedupe: ["react", "react-dom", "react-router"]`.

Vite 8 compiles the library's JSX as it is. Vite 7 does not apply the service's `tsconfig.json` to files
under `node_modules`, and the screens fail with "React is not defined", which the typecheck does not
show. There, the page's, the plugin's and Vitest's configuration each need:

```ts
esbuild: { jsx: "automatic" },
optimizeDeps: { esbuildOptions: { jsx: "automatic" } },
```

## Serving it

The service serves `/.well-known/tir-admin.json`:

```json
{ "contract": 1, "version": "1.4.0", "entry": "/admin/plugin-3f9c.js" }
```

`entry` is on the same origin. A contract the console does not follow is refused, and the message
says which side needs the upgrade.

The manifest, the module and the API need `Access-Control-Allow-Origin` with the console's origin, and
`Vary: Origin`. The API also needs:

- the preflight answered without a token, which it does not carry;
- `Access-Control-Allow-Headers: Authorization, Content-Type, If-Match`;
- `Access-Control-Allow-Methods` with every method it uses;
- `Access-Control-Expose-Headers: ETag, WWW-Authenticate`: without the first nothing versioned can be
  changed, and without the second a request for more assurance looks like a plain 401;
- `Access-Control-Allow-Origin` on its errors and event streams too, or the plugin cannot see a 401.

The API must require its own scope in the token on every route, those about the caller's own account
included, and refuse a token without it. The audience is not enough: every token Lugh gives the
console names the audiences of all its services.

A token good but for its assurance is answered as RFC 9470 says: a 401 with
`WWW-Authenticate: Bearer error="insufficient_user_authentication", acr_values="urn:lugh:acr:phr"`.

No cookies are sent, so `Access-Control-Allow-Credentials` is not needed.

## At Lugh

The console is one `spa` application in each cluster:

- redirect URI `<console>/signed-on`, and post-logout redirect URI `<console>/`;
- the `authorization_code` and `refresh_token` grants;
- the scopes `openid`, `profile`, `offline_access` and those of every service in the registry, with
  the services' APIs as its audiences.

`/oauth2/token` must allow the console's origin.
