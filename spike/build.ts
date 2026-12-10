//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Builds everything the small stack serves. In a process of its own, since a build made inside the
// test runner would take that for its environment and not be the one that is released.

import { buildConsole, buildFixture } from "./servers/build.ts";
import { FIXTURES } from "./servers/stack.ts";

await buildConsole();
for (const fixture of FIXTURES) await buildFixture(fixture);
