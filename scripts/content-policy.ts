//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Prints the Content-Security-Policy to serve a console with, from its registry:
//   npm run --silent content-policy -- path/to/config.json

import { readFileSync } from "node:fs";
import { contentPolicy } from "../src/domain/contentPolicy.ts";
import { parseRegistry } from "../src/domain/registry.ts";

const path = process.argv[2];
if (path === undefined) {
	console.error("usage: content-policy <config.json>");
	process.exit(2);
}
console.log(contentPolicy(parseRegistry(JSON.parse(readFileSync(path, "utf8")))));
