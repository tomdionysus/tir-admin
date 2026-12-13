//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The Content-Security-Policy whatever serves the console must send. Only the registry's origins
// may run code here or be spoken to, so it is made from the registry and changes with it. Code runs
// only from a service's own origin; the further origins it reaches are spoken to and drawn from. A
// service the console only links to is not spoken to at all.

import { pluginServices, type Registry } from "./registry.ts";

export function contentPolicy(registry: Registry): string {
	const plugged = registry.clusters.flatMap(pluginServices);
	const services = [...new Set(plugged.map(service => service.origin))].sort();
	const reached = [...new Set(plugged.flatMap(service => service.reaches))].sort();
	const lughs = [...new Set(registry.clusters.flatMap(cluster => (cluster.signIn ? [new URL(cluster.signIn.issuer).origin] : [])))].sort();
	const directives: [string, string[]][] = [
		["default-src", ["'none'"]],
		["script-src", ["'self'", ...services]],
		["connect-src", ["'self'", ...new Set([...lughs, ...services, ...reached])]],
		["style-src", ["'self'"]],
		["font-src", ["'self'", ...new Set([...services, ...reached])]],
		["img-src", ["'self'", "data:", ...new Set([...services, ...reached])]],
		["base-uri", ["'none'"]],
		["form-action", ["'none'"]],
		["frame-ancestors", ["'none'"]],
	];
	return directives.map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ");
}
