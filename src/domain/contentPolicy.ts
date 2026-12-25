//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The Content-Security-Policy whatever serves the console must send, made from the registry, so it
// changes with it. The page's own first script is trusted by its hash. A `blob:` is made by code already
// running here, so it lets in no one new. A service the console only links to is not spoken to at all.
//
// With an open list, only the services' origins may run code here; the further origins they reach are
// spoken to, drawn from, played and framed. With a closed one the policy may name no service, since it is
// sent with a page anyone can fetch: code runs when the console itself loads it, which it does from the
// listed origins alone, and everything else is held to the operator's `hosts`.

import { covers, pluginServices, type Registry, RegistryError, type SignIn } from "./registry.ts";

// The hash of the page's first script, `src/loader.ts`, kept here since the policy is made without a
// digest at hand; a test compares them.
export const LOADER_HASH = "'sha256-nAtOtjLnWuLkeTH0MpThBdYVYj305ZjMLsf3gNs5nFI='";

// Lets code that already runs here compile WebAssembly, as it may on a plugin's standalone page. Text is
// still not run as code.
const WASM = "'wasm-unsafe-eval'";

// The same origin's WebSockets: a policy that names https:// does not name wss:// in every browser.
const socketOf = (origin: string) => origin.replace(/^http/, "ws");

const distinct = (origins: string[]) => [...new Set(origins)].sort();

export function contentPolicy(registry: Registry, home?: SignIn): string {
	const plugged = registry.clusters.flatMap(pluginServices);
	const services = distinct(plugged.map(service => service.origin));
	const reached = distinct(plugged.flatMap(service => service.reaches));
	const lughs = distinct(registry.clusters.flatMap(cluster => (cluster.signIn ? [new URL(cluster.signIn.issuer).origin] : [])));
	if (!home) return written(["'self'", LOADER_HASH, WASM, ...services], lughs, [...new Set([...services, ...reached])], services);

	const own = new URL(home.issuer).origin;
	const hosts = registry.hosts ?? [];
	const outside = [...services, ...reached, ...lughs].find(origin => origin !== own && !hosts.some(host => covers(host, origin)));
	if (outside !== undefined) throw new RegistryError(`"hosts" does not let in ${outside}`);
	return written([LOADER_HASH, WASM, "'strict-dynamic'"], [own], hosts, hosts);
}

function written(scripts: string[], lughs: string[], drawn: string[], workers: string[]): string {
	const directives: [string, string[]][] = [
		["default-src", ["'none'"]],
		["script-src", scripts],
		["connect-src", ["'self'", "blob:", ...new Set([...lughs, ...drawn]), ...drawn.map(socketOf)]],
		["style-src", ["'self'"]],
		["font-src", ["'self'", ...drawn]],
		["img-src", ["'self'", "data:", "blob:", ...drawn]],
		["media-src", ["'self'", "data:", "blob:", ...drawn]],
		["frame-src", ["'self'", "blob:", ...drawn]],
		["worker-src", ["'self'", "blob:", ...workers]],
		["base-uri", ["'none'"]],
		["form-action", ["'none'"]],
		["frame-ancestors", ["'none'"]],
	];
	return directives.map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ");
}
