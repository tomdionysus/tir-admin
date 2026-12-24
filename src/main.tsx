//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The composition root: the one place that makes the real adapters and wires them together.

import { createRoot } from "react-dom/client";
import "@fontsource-variable/roboto";
import { BrowserNavigation, consoleLog, FetchHttp, importModule, SessionTripStore, systemClock, webEntropy } from "./adapters/browser.ts";
import { App } from "./App.tsx";
import { Notice } from "./components/Notice.tsx";
import { parseRegistry, parseSignOn, pluginServices } from "./domain/registry.ts";
import { PluginLoader } from "./plugins/pluginLoader.ts";
import { arrive, takeTrip } from "./signon/arrival.ts";
import { LughSignOn } from "./signon/lughSignOn.ts";
import { CONSOLE, LIST_SCOPE, openList } from "./signon/openList.ts";
import "tir-admin-ui/styles/reset.css";
import "tir-admin-ui/styles/admin.css";
import "./styles/console.css";

declare const __TIR_ADMIN_VERSION__: string;

const root = createRoot(document.getElementById("root")!);

async function start() {
	const http = new FetchHttp(15_000);
	const navigation = new BrowserNavigation(window);
	const trips = new SessionTripStore(sessionStorage);

	const trip = takeTrip(trips, systemClock);

	// Only a plain "there is none" leaves the list open: any other failure to read it stops here.
	const signOnFile = await http.getJson(`${navigation.origin}/sign-on.json`);
	if (signOnFile.status !== 200 && signOnFile.status !== 404) throw new Error(`sign-on.json could not be read (${signOnFile.status})`);
	const signIn = parseSignOn(signOnFile.status === 404 ? {} : signOnFile.body);
	const home =
		signIn &&
		new LughSignOn({ cluster: CONSOLE, issuer: signIn.issuer, clientId: signIn.clientId, scopes: [LIST_SCOPE] }, http, navigation, trips, webEntropy, systemClock);

	const opened = await openList(http, navigation, trip, home);
	if (opened.kind === "leaving") return;
	if (opened.kind === "refused") {
		const again = () => home?.begin(opened.returnTo).catch(stopped);
		root.render(
			<Notice title="Not signed on" message={opened.message}>
				<button type="button" className="btn" onClick={again}>
					Try again
				</button>
			</Notice>,
		);
		return;
	}
	const registry = parseRegistry(opened.list);

	const signOns = new Map<string, LughSignOn>();
	for (const cluster of registry.clusters) {
		const { id, signIn } = cluster;
		if (!signIn) continue;
		const scopes = [...new Set(pluginServices(cluster).flatMap(service => service.scopes))];
		const { issuer, clientId } = signIn;
		signOns.set(id, new LughSignOn({ cluster: id, issuer, clientId, scopes, ...(home ? { list: { clusters: registry.clusters } } : {}) }, http, navigation, trips, webEntropy, systemClock));
	}

	const arrival = await arrive(navigation, trip, signOns);
	root.render(
		<App
			registry={registry}
			navigation={navigation}
			loader={new PluginLoader(http, importModule)}
			signOns={signOns}
			log={consoleLog}
			version={__TIR_ADMIN_VERSION__}
			arrival={arrival}
			arrivedBy={home && (trip?.cluster === CONSOLE ? home : signOns.get(trip?.cluster ?? ""))}
		/>,
	);
}

function stopped(cause: unknown) {
	consoleLog.error("The console did not start", cause);
	root.render(<Notice title="The console could not start" message={cause instanceof Error ? cause.message : String(cause)} />);
}

start().catch(stopped);
