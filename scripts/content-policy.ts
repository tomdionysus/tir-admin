//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Prints the Content-Security-Policy to serve a console with, from its registry and, when its list is
// closed, its home Lugh:
//   npm run --silent content-policy -- path/to/config.json [path/to/sign-on.json]

import { readFileSync } from "node:fs";
import { contentPolicy } from "../src/domain/contentPolicy.ts";
import { parseRegistry, parseSignOn } from "../src/domain/registry.ts";

const [config, signOn] = process.argv.slice(2);
if (config === undefined) {
	console.error("usage: content-policy <config.json> [<sign-on.json>]");
	process.exit(2);
}
const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
console.log(contentPolicy(parseRegistry(read(config)), signOn === undefined ? undefined : parseSignOn(read(signOn))));
