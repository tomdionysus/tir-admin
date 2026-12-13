//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The Content-Security-Policy whatever serves the console must send. Only the registry's origins
// may run code here or be spoken to, so it is made from the registry and changes with it.

import type { Registry } from "./registry.ts";

export function contentPolicy(registry: Registry): string {
	const services = [...new Set(registry.clusters.flatMap(cluster => cluster.services.map(service => service.origin)))].sort();
	const lughs = [...new Set(registry.clusters.flatMap(cluster => (cluster.signIn?.kind === "lugh" ? [new URL(cluster.signIn.issuer).origin] : [])))].sort();
	const directives: [string, string[]][] = [
		["default-src", ["'none'"]],
		["script-src", ["'self'", ...services]],
		["connect-src", ["'self'", ...new Set([...lughs, ...services])]],
		["style-src", ["'self'"]],
		["font-src", ["'self'", ...services]],
		["img-src", ["'self'", "data:", ...services]],
		["base-uri", ["'none'"]],
		["form-action", ["'none'"]],
		["frame-ancestors", ["'none'"]],
	];
	return directives.map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ");
}
