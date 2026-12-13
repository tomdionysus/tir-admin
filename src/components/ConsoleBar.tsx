//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The console's one bar: where one is, the cluster's services, who is signed on. A service's own
// sections are drawn by its plugin, below.

import { useSyncExternalStore } from "react";
import { clusterPath, HOME, servicePath } from "../domain/place.ts";
import type { Cluster, Service } from "../domain/registry.ts";
import type { Navigation } from "../ports/ports.ts";
import type { LughSignOn } from "../signon/lughSignOn.ts";
import type { TokenSignIn } from "../signon/tokenSignIn.ts";
import { Link } from "./Link.tsx";

type Props = { navigation: Navigation; cluster?: Cluster; service?: Service; signOn?: LughSignOn; tokens?: TokenSignIn };

export function ConsoleBar({ navigation, cluster, service, signOn, tokens }: Props) {
	return (
		<header className="console-bar">
			<Link navigation={navigation} to={HOME} className="console-name">
				Tir Admin
			</Link>
			{cluster && (
				<nav aria-label="Services">
					<Link navigation={navigation} to={clusterPath(cluster)} current={!service} className="console-cluster">
						{cluster.title}
					</Link>
					{cluster.services.map(each => (
						<Link key={each.id} navigation={navigation} to={servicePath(cluster, each)} current={each === service}>
							{each.title}
						</Link>
					))}
				</nav>
			)}
			{signOn && <Account signOn={signOn} />}
			{tokens && (
				<div className="console-account">
					<button type="button" className="btn" onClick={() => tokens.forget()}>
						Forget tokens
					</button>
				</div>
			)}
		</header>
	);
}

function Account({ signOn }: { signOn: LughSignOn }) {
	const state = useSyncExternalStore(signOn.subscribe, signOn.state);
	if (state.phase === "out") return null;
	return (
		<div className="console-account">
			<span>{state.name}</span>
			<button type="button" className="btn" onClick={() => signOn.signOut()}>
				Sign out
			</button>
		</div>
	);
}
