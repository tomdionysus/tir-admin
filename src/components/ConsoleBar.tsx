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
import { type Cluster, isLinked, type Service } from "../domain/registry.ts";
import type { Navigation } from "../ports/ports.ts";
import type { LughSignOn } from "../signon/lughSignOn.ts";
import { Link } from "./Link.tsx";

type Props = { navigation: Navigation; cluster?: Cluster; service?: Service; signOn?: LughSignOn; arrivedBy?: LughSignOn };

export function ConsoleBar({ navigation, cluster, service, signOn, arrivedBy }: Props) {
	const account = signOn ?? arrivedBy;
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
					{cluster.services.map(each =>
						isLinked(each) ? (
							// Without an address it has no admin page yet: a name, and no link.
							<a key={each.id} href={each.standalone ?? undefined}>
								{each.title}
							</a>
						) : (
							<Link key={each.id} navigation={navigation} to={servicePath(cluster, each)} current={each === service}>
								{each.title}
							</Link>
						),
					)}
				</nav>
			)}
			{account && <Account signOn={account} otherwise={arrivedBy} />}
		</header>
	);
}

// The cluster's own sign-on, or else the one that opened the list.
function Account({ signOn, otherwise }: { signOn: LughSignOn; otherwise?: LughSignOn }) {
	const state = useSyncExternalStore(signOn.subscribe, signOn.state);
	if (state.phase === "out") return otherwise && otherwise !== signOn ? <Account signOn={otherwise} /> : null;
	return (
		<div className="console-account">
			<span>{state.name}</span>
			<button type="button" className="btn" onClick={() => signOn.signOut()}>
				Sign out
			</button>
		</div>
	);
}
