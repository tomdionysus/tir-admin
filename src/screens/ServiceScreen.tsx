//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// One service: signed on to its cluster first if it needs that, then its plugin.

import { useEffect, useState, useSyncExternalStore } from "react";
import { Notice } from "../components/Notice.tsx";
import type { Cluster, Service } from "../domain/registry.ts";
import { PluginFrame } from "../plugins/PluginFrame.tsx";
import type { PluginLoader } from "../plugins/pluginLoader.ts";
import type { Log, Navigation } from "../ports/ports.ts";
import type { LughSignOn } from "../signon/lughSignOn.ts";

type Props = { navigation: Navigation; loader: PluginLoader; log: Log; cluster: Cluster; service: Service; signOn?: LughSignOn };

export function ServiceScreen({ signOn, ...rest }: Props) {
	if (!signOn || rest.service.scopes.length === 0) return <PluginFrame {...rest} />;
	return <SignedOnService {...rest} signOn={signOn} />;
}

function SignedOnService({ signOn, ...rest }: Props & { signOn: LughSignOn }) {
	const { navigation, log, cluster } = rest;
	const { phase } = useSyncExternalStore(signOn.subscribe, signOn.state);
	const [failure, setFailure] = useState<string>();

	const begin = () => {
		const { pathname, search } = navigation.current();
		signOn.begin(pathname + search).catch((cause: unknown) => {
			log.error(`${cluster.id}: signing on could not begin`, cause);
			setFailure("The browser could not begin the sign-on.");
		});
	};
	// Once, on arriving here signed out. `begin` reads the address as it is when it runs.
	useEffect(() => {
		if (phase === "out") begin();
	}, [phase, signOn]);

	if (failure !== undefined) return <Notice title="Not signed on" message={failure} />;
	if (phase === "out") return <p className="waiting">Signing on to {cluster.title}</p>;
	return (
		<>
			{phase === "ended" && (
				// The plugin stays as it is below: what is typed in it can still be read and copied.
				<div className="ended" role="alert">
					<span>Your sign-on to {cluster.title} has ended.</span>
					<button type="button" className="btn" onClick={begin}>
						Sign on again
					</button>
				</div>
			)}
			<PluginFrame {...rest} signOn={signOn} />
		</>
	);
}
