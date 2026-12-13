//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Builds the console as it is released, and the fixture service as a service would build itself:
// its plugin as one ES module with nothing left out of it, and its standalone page.

import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { build } from "vite";

const at = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

export const CONSOLE_FILES = at("build/dist");
export const STANDALONE_PAGE = at("spike/service/index.html");

export type Fixture = { id: string; title: string; version: string; accent: string };

export const filesOf = (fixture: Fixture) => at(`build/spike/${fixture.id}`);

export async function buildConsole() {
	await build({ configFile: at("vite.config.ts"), root: at("."), logLevel: "warn" });
}

export async function buildFixture(fixture: Fixture) {
	const { id, title, version, accent } = fixture;
	for (const entry of ["plugin", "main"]) {
		await build({
			configFile: false,
			root: at("spike/service"),
			logLevel: "warn",
			plugins: [react()],
			define: {
				__FIXTURE__: JSON.stringify({ id, title, version, accent }),
				// A library build leaves this for an importer to settle, and here there is none.
				"process.env.NODE_ENV": JSON.stringify("production"),
			},
			build: {
				outDir: filesOf(fixture),
				emptyOutDir: entry === "plugin",
				lib: { entry: at(`spike/service/${entry}.tsx`), formats: ["es"], fileName: entry },
			},
		});
	}
}
