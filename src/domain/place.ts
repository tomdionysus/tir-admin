//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Where in the console an address is. What follows a service's base path is the plugin's own, and
// the console never reads it.

import type { Cluster, Registry, Service } from "./registry.ts";

export type Place =
	| { kind: "home" }
	| { kind: "signed-on" }
	| { kind: "cluster"; cluster: Cluster }
	| { kind: "service"; cluster: Cluster; service: Service }
	| { kind: "nowhere" };

export const HOME = "/";
// Where Lugh sends the browser back to; registered with each Lugh exactly.
export const SIGNED_ON = "/signed-on";

export const clusterPath = (cluster: Cluster) => `/c/${cluster.id}`;
export const servicePath = (cluster: Cluster, service: Service) => `/c/${cluster.id}/${service.id}`;

export function placeOf(registry: Registry, pathname: string): Place {
	if (pathname === HOME) return { kind: "home" };
	if (pathname === SIGNED_ON) return { kind: "signed-on" };

	const [, marker, clusterId, serviceId] = pathname.split("/");
	const cluster = marker === "c" ? registry.clusters.find(each => each.id === clusterId) : undefined;
	if (!cluster) return { kind: "nowhere" };
	if (!serviceId) return { kind: "cluster", cluster };

	const service = cluster.services.find(each => each.id === serviceId);
	return service ? { kind: "service", cluster, service } : { kind: "nowhere" };
}
