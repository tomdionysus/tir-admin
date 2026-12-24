//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Every cluster and its services: the console's front page, and, given one cluster, that cluster's.

import { Link } from "../components/Link.tsx";
import { clusterPath, servicePath } from "../domain/place.ts";
import { type Cluster, isLinked } from "../domain/registry.ts";
import type { Navigation } from "../ports/ports.ts";

type Props = { navigation: Navigation; clusters: Cluster[]; version: string };

export function Home({ navigation, clusters, version }: Props) {
	return (
		<main className="home">
			{clusters.length === 0 && <p>No clusters are configured. They are listed in config.json, beside the console.</p>}
			{clusters.map(cluster => (
				<section key={cluster.id} className="cluster" aria-label={cluster.title}>
					<h1>
						<Link navigation={navigation} to={clusterPath(cluster)}>
							{cluster.title}
						</Link>
					</h1>
					<ul>
						{cluster.services.map(service => (
							<li key={service.id}>
								{isLinked(service) && service.standalone === null ? (
									<div>
										<strong>{service.title}</strong> <span>No admin page yet</span>
									</div>
								) : isLinked(service) ? (
									// Not yet on Lugh: its own admin page, which signs people on in its own way.
									<a href={service.standalone ?? undefined}>
										<strong>{service.title}</strong> <span>On its own page</span>
									</a>
								) : (
									<Link navigation={navigation} to={servicePath(cluster, service)}>
										<strong>{service.title}</strong>
									</Link>
								)}
							</li>
						))}
					</ul>
				</section>
			))}
			<footer>Tir Admin {version}</footer>
		</main>
	);
}
