//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Reading what a service says of its plugin. It comes from another machine and decides what code is
// loaded, so nothing in it is taken on trust.

import { CONTRACT, type Manifest, type Plugin } from "tir-admin-ui/contract";

export class PluginRefused extends Error {}

function checkContract(contract: unknown, what: string) {
	if (typeof contract !== "number") throw new PluginRefused(`${what} does not say which contract it follows.`);
	if (contract !== CONTRACT) {
		const behind = contract > CONTRACT ? "this console" : "the service";
		throw new PluginRefused(`${what} follows plugin contract ${contract} and this console follows ${CONTRACT}: ${behind} needs an upgrade.`);
	}
}

// The manifest, with `entry` made into the module's full address, which is on `origin` or refused.
export function parseManifest(value: unknown, origin: string): Manifest {
	if (typeof value !== "object" || value === null) throw new PluginRefused("The service's manifest is not an object.");
	const { contract, version, entry } = value as Record<string, unknown>;
	checkContract(contract, "The service");
	if (typeof version !== "string" || version === "") throw new PluginRefused("The service's manifest has no version.");
	if (typeof entry !== "string" || !URL.canParse(entry, origin)) throw new PluginRefused("The service's manifest has no entry.");
	const url = new URL(entry, origin);
	if (url.origin !== origin) throw new PluginRefused("The service's manifest names a module on another origin.");
	return { contract: CONTRACT, version, entry: url.href };
}

export function pluginOf(module: unknown): Plugin {
	const plugin = (module as { default?: Partial<Plugin> } | null)?.default;
	if (typeof plugin !== "object" || plugin === null || typeof plugin.mount !== "function") {
		throw new PluginRefused("The service's module is not a plugin.");
	}
	checkContract(plugin.contract, "The plugin");
	return plugin as Plugin;
}
