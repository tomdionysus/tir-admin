//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The Content-Security-Policy whatever serves the console must send. Only the registry's origins
// may run code here or be spoken to, so it is made from the registry and changes with it. Code runs
// only from a service's own origin; the further origins it reaches are spoken to, drawn from, played
// and framed. A `blob:` is made by code already running here, so it lets in no one new. A service the
// console only links to is not spoken to at all.

import { pluginServices, type Registry } from "./registry.ts";

// The same origin's WebSockets: a policy that names https:// does not name wss:// in every browser.
const socketOf = (origin: string) => origin.replace(/^http/, "ws");

export function contentPolicy(registry: Registry): string {
	const plugged = registry.clusters.flatMap(pluginServices);
	const services = [...new Set(plugged.map(service => service.origin))].sort();
	const reached = [...new Set(plugged.flatMap(service => service.reaches))].sort();
	const lughs = [...new Set(registry.clusters.flatMap(cluster => (cluster.signIn ? [new URL(cluster.signIn.issuer).origin] : [])))].sort();
	const drawn = [...new Set([...services, ...reached])];
	const directives: [string, string[]][] = [
		["default-src", ["'none'"]],
		["script-src", ["'self'", ...services]],
		["connect-src", ["'self'", "blob:", ...new Set([...lughs, ...drawn]), ...drawn.map(socketOf)]],
		["style-src", ["'self'"]],
		["font-src", ["'self'", ...drawn]],
		["img-src", ["'self'", "data:", "blob:", ...drawn]],
		["media-src", ["'self'", "data:", "blob:", ...drawn]],
		["frame-src", ["'self'", "blob:", ...drawn]],
		["worker-src", ["'self'", "blob:", ...services]],
		["base-uri", ["'none'"]],
		["form-action", ["'none'"]],
		["frame-ancestors", ["'none'"]],
	];
	return directives.map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ");
}
