//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The service's plugin entry: its screens, in the console's shadow root, with the console's tokens.

import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import type { Plugin, PluginHost } from "../../src/contract/contract.ts";
import { type Backend, FIXTURE, screens } from "./screens.tsx";
import css from "./service.css?inline";

function bearerBackend(host: PluginHost): Backend {
	return {
		async get(path) {
			const answer = await fetch(host.apiBase + path, { headers: { Authorization: `Bearer ${await host.accessToken()}` } });
			if (answer.status === 401) {
				host.reauthenticate(((await answer.json()) as { acr?: string }).acr);
				return "signing on again";
			}
			return answer.json();
		},
	};
}

const plugin: Plugin = {
	contract: 1,
	mount(root, host) {
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(css.replaceAll("ACCENT", FIXTURE.accent));
		root.adoptedStyleSheets = [sheet];
		const router = createBrowserRouter(screens(bearerBackend(host)), { basename: host.basePath });
		const react = createRoot(root);
		react.render(<RouterProvider router={router} />);
		return () => {
			react.unmount();
			router.dispose();
		};
	},
};

export default plugin;
