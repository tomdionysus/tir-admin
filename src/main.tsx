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
import { parseRegistry } from "./domain/registry.ts";
import { PluginLoader } from "./plugins/pluginLoader.ts";
import { arrive } from "./signon/arrival.ts";
import { LughSignOn } from "./signon/lughSignOn.ts";
import { TokenSignIn } from "./signon/tokenSignIn.ts";
import "tir-admin-ui/styles/reset.css";
import "tir-admin-ui/styles/admin.css";
import "./styles/console.css";

declare const __TIR_ADMIN_VERSION__: string;

const root = createRoot(document.getElementById("root")!);

async function start() {
	const http = new FetchHttp(15_000);
	const navigation = new BrowserNavigation(window);
	const trips = new SessionTripStore(sessionStorage);

	const config = await http.getJson(`${navigation.origin}/config.json`);
	const registry = parseRegistry(config.body);

	const signOns = new Map<string, LughSignOn>();
	const tokens = new Map<string, TokenSignIn>();
	for (const { id, signIn, services } of registry.clusters) {
		if (signIn?.kind === "token") tokens.set(id, new TokenSignIn());
		if (signIn?.kind !== "lugh") continue;
		const scopes = [...new Set(services.flatMap(service => service.scopes))];
		const { issuer, clientId } = signIn;
		signOns.set(id, new LughSignOn({ cluster: id, issuer, clientId, scopes }, http, navigation, trips, webEntropy, systemClock));
	}

	const arrival = await arrive(navigation, trips, signOns);
	root.render(
		<App
			registry={registry}
			navigation={navigation}
			loader={new PluginLoader(http, importModule)}
			signOns={signOns}
			tokens={tokens}
			log={consoleLog}
			version={__TIR_ADMIN_VERSION__}
			arrival={arrival}
		/>,
	);
}

start().catch((cause: unknown) => {
	consoleLog.error("The console did not start", cause);
	root.render(<Notice title="The console could not start" message={cause instanceof Error ? cause.message : String(cause)} />);
});
