//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The way back in from Lugh. It runs once, before anything is drawn: the trip is good for one use, and
// one that was abandoned is forgotten at the next load, with the list it carried.

import { HOME, SIGNED_ON } from "../domain/place.ts";
import type { Clock, Navigation, TripStore } from "../ports/ports.ts";
import { type LughSignOn, SignOnError, type Trip } from "./lughSignOn.ts";

// What went wrong with the sign-on, and where it was for.
export type Arrival = { message: string; returnTo: string } | undefined;

function readTrip(written: string | undefined): Trip | undefined {
	try {
		return written === undefined ? undefined : (JSON.parse(written) as Trip);
	} catch {
		return undefined;
	}
}

export function takeTrip(trips: TripStore, clock: Clock): Trip | undefined {
	const trip = readTrip(trips.read());
	trips.clear();
	return trip && trip.expires > clock.now() ? trip : undefined;
}

export async function arrive(navigation: Navigation, trip: Trip | undefined, signOns: ReadonlyMap<string, LughSignOn>): Promise<Arrival> {
	const { pathname, search } = navigation.current();
	if (pathname !== SIGNED_ON) return undefined;

	const signOn = trip && signOns.get(trip.cluster);
	// A bookmark of this page, or the back button: there is nothing to finish.
	if (!trip || !signOn) {
		navigation.replace(HOME);
		return undefined;
	}

	try {
		await signOn.complete(trip, new URLSearchParams(search));
	} catch (cause) {
		// The code is spent or refused: it does not stay in the address.
		navigation.replace(SIGNED_ON);
		if (cause instanceof SignOnError) return { message: cause.message, returnTo: trip.returnTo };
		throw cause;
	}
	navigation.replace(trip.returnTo);
	return undefined;
}
