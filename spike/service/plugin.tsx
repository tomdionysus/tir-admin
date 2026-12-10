//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The service's plugin entry: its screens, in the console's shadow root, with the console's tokens.

import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { ApiContext, BearerEvents, browserFetch, browserTimer, EventsContext } from "tir-admin-ui";
import type { Plugin } from "tir-admin-ui/contract";
import library from "tir-admin-ui/styles/all.css?inline";
import { FIXTURE, FixtureApi, screens } from "./screens.tsx";
import own from "./service.css?inline";

const plugin: Plugin = {
	contract: 1,
	mount(root, host) {
		const sheet = new CSSStyleSheet();
		sheet.replaceSync(library + own.replaceAll("ACCENT", FIXTURE.accent));
		root.adoptedStyleSheets = [sheet];

		const token = () => host.accessToken();
		const api = new FixtureApi(browserFetch, browserTimer, host.apiBase, token);
		api.onUnauthorised = () => host.reauthenticate();
		api.onForbidden = code => code === "phr_required" && host.reauthenticate("urn:lugh:acr:phr");
		const events = new BearerEvents(token, () => host.reauthenticate());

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
