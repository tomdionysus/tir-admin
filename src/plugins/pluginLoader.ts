//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Fetches a service's plugin: its manifest, then its module. A plugin once loaded is kept for the
// life of the page, as the browser keeps the module itself; a failure is not, so it can be retried,
// and neither is the answer that a service has no plugin, since it may get one.

import { MANIFEST_PATH, type Plugin } from "tir-admin-ui/contract";
import { parseManifest, PluginRefused, pluginOf } from "../contract/manifest.ts";
import type { Http, HttpAnswer, ImportModule } from "../ports/ports.ts";

export class PluginLoader {
	readonly #http: Http;
	readonly #importModule: ImportModule;
	readonly #loaded = new Map<string, Promise<Plugin | undefined>>();

	constructor(http: Http, importModule: ImportModule) {
		this.#http = http;
		this.#importModule = importModule;
	}

	// Nothing, when the service says that it has no plugin.
	load(origin: string): Promise<Plugin | undefined> {
		const known = this.#loaded.get(origin);
		if (known) return known;
		const loading = this.#fetch(origin);
		this.#loaded.set(origin, loading);
		const forget = () => this.#loaded.delete(origin);
		loading.then(plugin => plugin ?? forget(), forget);
		return loading;
	}

	async #fetch(origin: string): Promise<Plugin | undefined> {
		let answer: HttpAnswer;
		try {
			answer = await this.#http.getJson(origin + MANIFEST_PATH);
		} catch (cause) {
			throw new PluginRefused(`${origin} did not answer with its manifest.`, { cause });
		}
		if (answer.status === 404) return undefined;
		if (answer.status !== 200) throw new PluginRefused(`${origin} did not answer with its manifest (${answer.status}).`);
		const { entry } = parseManifest(answer.body, origin);

		let module: unknown;
		try {
			module = await this.#importModule(entry);
		} catch (cause) {
			throw new PluginRefused(`The plugin at ${entry} could not be loaded.`, { cause });
		}
		return pluginOf(module);
	}
}
