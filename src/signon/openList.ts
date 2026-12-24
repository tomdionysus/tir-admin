//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The list of clusters and services, `config.json`. When the console has a home Lugh, whatever serves
// the list gives it only for a token of that Lugh's, so nobody reads it who has not signed on there.
//
// A trip to any Lugh is a page load and forgets the list, so the trip carries it.

import { HOME, SIGNED_ON } from "../domain/place.ts";
import type { Http, HttpAnswer, Navigation } from "../ports/ports.ts";
import { arrive } from "./arrival.ts";
import { type LughSignOn, SignOnError, type Trip } from "./lughSignOn.ts";

// The home Lugh's trips are marked with this; no cluster's id can be it.
export const CONSOLE = "@console";
export const LIST_SCOPE = "tir-admin:read";

// The list as it was written, or the page is on its way to Lugh, or why there is no list.
export type Opened = { kind: "list"; list: unknown } | { kind: "leaving" } | { kind: "refused"; message: string; returnTo: string };

export async function openList(http: Http, navigation: Navigation, trip: Trip | undefined, home: LughSignOn | undefined): Promise<Opened> {
	const address = `${navigation.origin}/config.json`;
	if (!home) return { kind: "list", list: (await http.getJson(address)).body };

	const { pathname, search } = navigation.current();
	const returning = pathname === SIGNED_ON ? trip : undefined;
	if (returning && returning.cluster !== CONSOLE && returning.list !== undefined) return { kind: "list", list: returning.list };
	if (returning?.cluster !== CONSOLE) {
		await home.begin(pathname === SIGNED_ON ? (returning?.returnTo ?? HOME) : pathname + search);
		return { kind: "leaving" };
	}

	const { returnTo } = returning;
	const refused = (message: string): Opened => ({ kind: "refused", message, returnTo });
	const failed = await arrive(navigation, returning, new Map([[CONSOLE, home]]));
	if (failed) return refused(failed.message);
	if (!home.granted(LIST_SCOPE)) return refused("This account may not use this console.");

	let answer: HttpAnswer;
	try {
		answer = await http.getJson(address, await home.accessToken([LIST_SCOPE]));
	} catch (cause) {
		return refused(cause instanceof SignOnError ? cause.message : "The console's server did not answer.");
	}
	if (answer.status === 200) return { kind: "list", list: answer.body };
	if (answer.status === 401) return refused("The console's server did not accept the sign-on.");
	if (answer.status === 503) return refused("The console's server cannot check sign-ons at the moment.");
	return refused(`The console's server did not give the list of services (${answer.status}).`);
}
