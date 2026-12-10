# Writing a plugin

A service keeps its admin screens as one route table, with two entries: its standalone page, and
the plugin. `spike/service/` is a complete small example. The types are in
`src/contract/contract.ts`.

## The module

An ES module whose default export is a `Plugin`:

```ts
const plugin: Plugin = {
	contract: 1,
	mount(root, host) {
		root.adoptedStyleSheets = [sheet];
		const router = createBrowserRouter(screens(backend(host)), { basename: host.basePath });
		const react = createRoot(root);
		react.render(<RouterProvider router={router} />);
		return () => {
			react.unmount();
			router.dispose();
		};
	},
};
export default plugin;
```

- Draw only inside `root`. Return a function that undoes everything, listeners and streams included.
- Put every route under `host.basePath`.
- Send requests to `host.apiBase` with `Authorization: Bearer`, asking `host.accessToken()` for the
  token each time. The console keeps it while it is good.
- On a 401, call `host.reauthenticate()`, with the `acr` the service asked for if it did. The page
  leaves and comes back to the same address, so what was typed is lost. Several requests refused at
  once may each call it. After the plugin is unmounted it does nothing.
- Draw the service's own sections, but not who is signed on or a way to sign out: the console's bar
  has those.

## Styles

Import the stylesheet as text (`?inline`) and adopt it in `root`. A rule for `:root` or `body` finds
nothing in a shadow root: write `:root, :host`. An `@font-face` in a shadow root is ignored; the
console's page declares Roboto.

## Building it

A Vite library build with `formats: ["es"]` and nothing external. Define `process.env.NODE_ENV` as
`"production"`, which a library build otherwise leaves in the code, where the browser has no
`process`. Give the file a name that changes with its content.

## Serving it

The service serves `/.well-known/tir-admin.json`:

```json
{ "contract": 1, "version": "1.4.0", "entry": "/admin/plugin-3f9c.js" }
```

`entry` is on the same origin. A contract the console does not follow is refused, and the message
says which side needs the upgrade.

The manifest, the module and the API need `Access-Control-Allow-Origin` with the console's origin.
The API must also answer the preflight and allow the `Authorization` header. The console sends no
cookies, so `Access-Control-Allow-Credentials` is not needed.

## At Lugh

The console is one `spa` application in each cluster:

- redirect URI `<console>/signed-on`, and post-logout redirect URI `<console>/`;
- the `authorization_code` and `refresh_token` grants;
- the scopes `openid`, `profile`, `offline_access` and those of every service in the registry, with
  the services' APIs as its audiences.

`/oauth2/token` must allow the console's origin.
