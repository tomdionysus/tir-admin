//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The service's standalone root: the same screens, in the service's own page, with its own cookie.

import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { ApiContext, browserFetch, browserTimer, cookieEvents, copyText, EventsContext, TimerContext } from "tir-admin-ui";
import library from "tir-admin-ui/styles/all.css?inline";
import { FIXTURE, FixtureApi, screens } from "./screens.tsx";
import own from "./service.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(library + own.replaceAll("ACCENT", FIXTURE.accent));
document.adoptedStyleSheets = [sheet];

createRoot(document.getElementById("root")!).render(
	<ApiContext value={new FixtureApi(browserFetch, browserTimer)}>
		<EventsContext value={cookieEvents}>
			<TimerContext value={browserTimer}>
				<RouterProvider router={createBrowserRouter(screens(false, copyText))} />
			</TimerContext>
		</EventsContext>
	</ApiContext>,
);
