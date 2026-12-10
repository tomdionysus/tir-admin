//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Runs the small stack, to look at it: npm run spike

import { startStack } from "./servers/stack.ts";

const stack = await startStack(4180);
console.log(`The console:         ${stack.console}`);
console.log(`The same screens,    ${stack.services[0]}`);
console.log(`each standalone:     ${stack.services[1]}`);
process.once("SIGINT", () => void stack.stop());
