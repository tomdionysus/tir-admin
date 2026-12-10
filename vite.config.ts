//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The build and the tests. The version is package.json's and nowhere else: it is compiled in as
// `__TIR_ADMIN_VERSION__`, which only the composition root reads. Everything made rather than
// written goes under `build/`.
//
// A `.test.ts` in `src` runs in Node with no DOM, a `.test.tsx` in jsdom, and `spike/e2e` drives a
// headless Chromium against the built console, on origins of its own.

import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const manifest = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
	plugins: [react()],
	define: { __TIR_ADMIN_VERSION__: JSON.stringify(manifest.version) },
	build: { outDir: "build/dist", emptyOutDir: true },
	test: {
		projects: [
			{ extends: true, test: { name: "node", environment: "node", include: ["src/**/*.test.ts", "scripts/**/*.test.ts"] } },
			{ extends: true, test: { name: "dom", environment: "jsdom", include: ["src/**/*.test.tsx"], setupFiles: ["./src/test/setup.ts"] } },
			{ extends: true, test: { name: "e2e", environment: "node", include: ["spike/e2e/**/*.test.ts"], testTimeout: 30_000 } },
		],
	},
});
