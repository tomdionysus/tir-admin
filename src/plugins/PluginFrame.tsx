//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Where a service's plugin is drawn: a shadow root of its own, made for each mounting, so that
// nothing of its styles gets out, nothing of the console's gets in, and nothing is left behind.

import { useEffect, useRef, useState } from "react";
import { Notice } from "../components/Notice.tsx";
import type { PluginHost } from "tir-admin-ui/contract";
import { servicePath } from "../domain/place.ts";
import type { Cluster, PluginService } from "../domain/registry.ts";
import type { Log, Navigation } from "../ports/ports.ts";
import type { PluginLoader } from "./pluginLoader.ts";

type Props = {
	navigation: Navigation;
	loader: PluginLoader;
	log: Log;
	cluster: Cluster;
	service: PluginService;
	// Absent for a service that signs people on itself.
	credentials?: Credentials;
};

// How a plugin's service is signed on to, whatever the cluster's kind of sign-in.
export type Credentials = {
	// Who is signed on, when the sign-in knows.
	account: () => { name: string } | undefined;
	accessToken: () => Promise<string>;
	// The service refused its token, asking for `acr`, and a sign-on within `maxAge` seconds, when it
	// gave them.
	reauthenticate: (acr?: string, maxAge?: number) => Promise<void>;
};

const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

export function PluginFrame({ navigation, loader, log, cluster, service, credentials }: Props) {
	const slot = useRef<HTMLDivElement>(null);
	const [phase, setPhase] = useState<"loading" | "shown" | "none" | { failure: string }>("loading");
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		const place = slot.current;
		if (!place) return;
		let live = true;
		let unmount: (() => void) | undefined;
		const element = place.ownerDocument.createElement("div");

		const fail = (cause: unknown) => {
			if (!live) return;
			log.error(`${cluster.id}/${service.id}: the plugin failed`, cause);
			setPhase({ failure: messageOf(cause) });
		};

		const account = credentials?.account();
		const host: PluginHost = {
			basePath: servicePath(cluster, service),
			apiBase: service.origin,
			cluster: { id: cluster.id, title: cluster.title },
			...(account ? { account } : {}),
			accessToken: () => (credentials ? credentials.accessToken() : Promise.reject(new Error("This service signs people on itself."))),
			reauthenticate: (acr, maxAge) => {
				// A refusal that arrives late must not take the person from where they went next.
				if (!live) return;
				if (!credentials) return fail(new Error("This service signs people on itself."));
				credentials.reauthenticate(acr, maxAge).catch(fail);
			},
			log: {
				info: message => log.info(`${cluster.id}/${service.id}: ${message}`),
				error: (message, cause) => log.error(`${cluster.id}/${service.id}: ${message}`, cause),
			},
		};

		setPhase("loading");
		loader
			.load(service.origin)
			.then(plugin => {
				if (!live) return;
				if (!plugin) return setPhase("none");
				place.append(element);
				unmount = plugin.mount(element.attachShadow({ mode: "open" }), host);
				setPhase("shown");
			})
			.catch(fail);

		return () => {
			live = false;
			try {
				unmount?.();
			} catch (cause) {
				log.error(`${cluster.id}/${service.id}: the plugin did not unmount cleanly`, cause);
			}
			element.remove();
		};
	}, [navigation, loader, log, cluster, service, credentials, attempt]);

	const failed = typeof phase === "object";
	return (
		<>
			{phase === "loading" && <p className="waiting">Loading {service.title}</p>}
			{phase === "none" && <Notice title={`${service.title} has no admin plugin`} message="The service answered, and offers the console no screens." />}
			{failed && (
				<Notice title={`${service.title} could not be shown`} message={phase.failure}>
					<button type="button" className="btn" onClick={() => setAttempt(attempt + 1)}>
						Try again
					</button>
				</Notice>
			)}
			<div ref={slot} className="plugin" hidden={failed || phase === "none"} />
		</>
	);
}
