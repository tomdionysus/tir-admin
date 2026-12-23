//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// What a browser says of itself that is no complaint about the page. The tests fail on anything else
// it says, so each entry names the one build that says it, and lapses when the browser moves on.

import type { Browser } from "playwright";

type Noise = { browser: string; version: RegExp; text: string };

const NOISE: Noise[] = [
	// Firefox 162 defers resolving any promise with another one and says so, from inside its own
	// streams; Mozilla's bug 2093538 removes the deferral, and the warning, in Firefox 163.
	{
		browser: "firefox",
		version: /^162\./,
		text: "The execution of microtasks on this page was reordered to avoid unsafe execution.",
	},
];

// Whether a console message from this browser is only the browser talking about itself.
export function noiseOf(browser: Browser): (text: string) => boolean {
	const name = browser.browserType().name();
	const known = NOISE.filter(each => each.browser === name && each.version.test(browser.version()));
	return text => known.some(each => text.includes(each.text));
}
