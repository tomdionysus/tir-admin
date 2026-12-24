//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";
import { FakeHttp } from "../test/fakes/fakes.ts";
import { PluginLoader } from "./pluginLoader.ts";

const ORIGIN = "https://lir.test";
const manifest = { contract: 1, version: "1.2.3", entry: "/admin/plugin-abc.js" };
const plugin = { contract: 1, mount: () => () => {} };

function loaderFor(body: unknown, module: unknown = { default: plugin }, status = 200) {
	const http = new FakeHttp(() => ({ status, body }));
	const imported: string[] = [];
	const loader = new PluginLoader(http, async url => {
		imported.push(url);
		return module;
	});
	return { http, imported, loader };
}

describe("loading a plugin", () => {
	it("reads the manifest, then the module it names, once for the page", async () => {
		const { http, imported, loader } = loaderFor(manifest);
		expect(await loader.load(ORIGIN)).toBe(plugin);
		expect(await loader.load(ORIGIN)).toBe(plugin);
		expect(http.asked.map(each => each.url)).toEqual([`${ORIGIN}/.well-known/tir-admin.json`]);
		expect(imported).toEqual([`${ORIGIN}/admin/plugin-abc.js`]);
	});

	it.each([
		["another origin's module", { ...manifest, entry: "https://elsewhere.test/x.js" }, "another origin"],
		["another origin's module, written without a scheme", { ...manifest, entry: "//elsewhere.test/x.js" }, "another origin"],
		["a newer contract", { ...manifest, contract: 2 }, "this console needs an upgrade"],
		["an older contract", { ...manifest, contract: 0 }, "the service needs an upgrade"],
		["no manifest at all", "hello", "not an object"],
	])("refuses %s and imports nothing", async (_, body, message) => {
		const { imported, loader } = loaderFor(body);
		await expect(loader.load(ORIGIN)).rejects.toThrow(message);
		expect(imported).toEqual([]);
	});

	it("refuses a module that is no plugin, or of another contract", async () => {
		await expect(loaderFor(manifest, {}).loader.load(ORIGIN)).rejects.toThrow("not a plugin");
		await expect(loaderFor(manifest, { default: { ...plugin, contract: 2 } }).loader.load(ORIGIN)).rejects.toThrow("needs an upgrade");
	});

	it("finds no plugin where the service has none, and asks again the next time", async () => {
		const { http, imported, loader } = loaderFor({ error: { code: "not_found" } }, undefined, 404);
		expect(await loader.load(ORIGIN)).toBeUndefined();
		expect(imported).toEqual([]);
		http.respond = () => ({ status: 200, body: manifest });
		expect(await loader.load(ORIGIN)).toMatchObject({ contract: 1 });
	});

	it("tries again after a failure", async () => {
		const { http, loader } = loaderFor(manifest);
		http.respond = () => ({ status: 503, body: undefined });
		await expect(loader.load(ORIGIN)).rejects.toThrow("did not answer with its manifest (503)");
		http.respond = () => ({ status: 200, body: manifest });
		expect(await loader.load(ORIGIN)).toBe(plugin);
	});
});
