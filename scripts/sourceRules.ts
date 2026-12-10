//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The rules the source is held to, as functions over text so that each is proved on a planted
// breach: every file says whose it is, and nothing but the composition root and the adapters
// touches what is outside the console.

export const HEADER = `//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//
`;

export function headerMissing(path: string, text: string): boolean {
	if (!path.endsWith(".css")) return !text.startsWith(HEADER);
	const body = HEADER.trimEnd()
		.split("\n")
		.map(line => ` *${line.slice(2)}`)
		.join("\n");
	return !text.startsWith(`/*\n${body}\n */\n`);
}

const OUTSIDE: [string, RegExp][] = [
	["the window or a global of it", /\b(?:window|globalThis|self|document|navigator|location|history)\s*[.[]/],
	["browser storage", /\b(?:sessionStorage|localStorage|indexedDB|caches)\b/],
	["the network", /(?<![#\w])(?:fetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon)/],
	["a clock", /\bDate\.now\b|\bnew Date\(\s*\)|\bperformance\s*\./],
	["a timer", /\b(?:setTimeout|setInterval|requestAnimationFrame|queueMicrotask)\s*\(|\bAbortSignal\.timeout\b/],
	["randomness or digests", /\bMath\.random\b|\bcrypto\s*\./],
	["a module load", /\bimport\s*\(/],
	["the browser's log", /\bconsole\s*\.\w/],
	["the environment", /\bprocess\s*\.|\bimport\.meta\b/],
	["an adapter", /from\s+"[^"]*\/adapters\//],
	["state held by the module", /^(?:export\s+)?(?:let|var)\s/m],
	["state held by the class", /\bstatic\s+(?!readonly\b)[#\w]+\s*(?:[:=;])/],
];

// What is wrong with a file that is neither the root, an adapter, nor a test.
export function reachesOutside(text: string): string[] {
	const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
	return OUTSIDE.filter(([, pattern]) => pattern.test(code)).map(([what]) => what);
}
