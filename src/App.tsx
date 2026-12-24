//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The console: the bar, and what the address names beneath it.

import { useSyncExternalStore } from "react";
import { ConsoleBar } from "./components/ConsoleBar.tsx";
import { Link } from "./components/Link.tsx";
import { Notice } from "./components/Notice.tsx";
import { HOME, type Place, placeOf } from "./domain/place.ts";
import { isLinked, type Registry } from "./domain/registry.ts";
import type { PluginLoader } from "./plugins/pluginLoader.ts";
import type { Log, Navigation } from "./ports/ports.ts";
import { Home } from "./screens/Home.tsx";
import { ServiceScreen } from "./screens/ServiceScreen.tsx";
import type { Arrival } from "./signon/arrival.ts";
import type { LughSignOn } from "./signon/lughSignOn.ts";

type Props = {
	registry: Registry;
	navigation: Navigation;
	loader: PluginLoader;
	signOns: ReadonlyMap<string, LughSignOn>;
	log: Log;
	version: string;
	arrival: Arrival;
	// With a closed list, the sign-on this page came back with: the bar shows it where the cluster has none.
	arrivedBy?: LughSignOn;
};

export function App(props: Props) {
	const { registry, navigation, signOns, arrivedBy } = props;
	const pathname = useSyncExternalStore(
		listener => navigation.subscribe(listener),
		() => navigation.current().pathname,
	);
	const place = placeOf(registry, pathname);
	const cluster = "cluster" in place ? place.cluster : undefined;
	const service = place.kind === "service" ? place.service : undefined;
	const title = [service?.title, cluster?.title, "Tir Admin"].filter(each => each !== undefined).join(" - ");
	return (
		<>
			<title>{title}</title>
			<ConsoleBar navigation={navigation} cluster={cluster} service={service} signOn={cluster && signOns.get(cluster.id)} arrivedBy={arrivedBy} />
			<Screen {...props} place={place} />
		</>
	);
}

function Screen({ registry, navigation, loader, signOns, log, version, arrival, place }: Props & { place: Place }) {
	switch (place.kind) {
		case "home":
			return <Home navigation={navigation} clusters={registry.clusters} version={version} />;
		case "cluster":
			return <Home navigation={navigation} clusters={[place.cluster]} version={version} />;
		case "service": {
			const { cluster, service } = place;
			if (isLinked(service) && service.standalone === null) return <Notice title={service.title} message={`${service.title} has no admin page yet.`} />;
			if (isLinked(service))
				return (
					<Notice title={service.title} message={`${service.title} is administered on its own page until it signs people on through Lugh.`}>
						<a href={service.standalone ?? undefined}>Open {service.title}'s admin page</a>
					</Notice>
				);
			// Keyed, so that nothing of one service's screen is carried into the next.
			const key = `${cluster.id}/${service.id}`;
			return <ServiceScreen key={key} navigation={navigation} loader={loader} log={log} cluster={cluster} service={service} signOn={signOns.get(cluster.id)} />;
		}
		case "signed-on":
			return (
				<Notice title="Not signed on" message={arrival?.message}>
					<Link navigation={navigation} to={arrival?.returnTo ?? HOME}>
						Try again
					</Link>
				</Notice>
			);
		case "nowhere":
			return (
				<Notice title="There is nothing at this address">
					<Link navigation={navigation} to={HOME}>
						All clusters
					</Link>
				</Notice>
			);
	}
}
