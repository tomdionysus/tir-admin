//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// One cluster's sign-on over the fakes, with a Lugh that behaves as Lugh does.

import { LughSignOn } from "../signon/lughSignOn.ts";
import { arrive, takeTrip } from "../signon/arrival.ts";
import { FakeLugh } from "./fakes/fakeLugh.ts";
import { FakeClock, FakeEntropy, FakeHttp, FakeNavigation, FakeTripStore } from "./fakes/fakes.ts";

export const ISSUER = "https://lugh.test";
const ALWAYS = ["openid", "profile", "offline_access"];

export function signOnRig(path: string, { permitted = ["lir:admin", "mimir:admin"] }: { permitted?: string[] } = {}) {
	const clock = new FakeClock();
	const navigation = new FakeNavigation(path);
	const trips = new FakeTripStore();
	const lugh = new FakeLugh({
		issuer: ISSUER,
		clientId: "console",
		redirectUri: `${navigation.origin}/signed-on`,
		registered: [...ALWAYS, "lir:admin", "mimir:admin"],
		permitted: [...ALWAYS, ...permitted],
		name: "Ada",
		lifetime: 300,
		now: () => clock.now(),
	});
	const http = new FakeHttp((_, form) => lugh.token(form ?? {}));
	const settings = { cluster: "west", issuer: ISSUER, clientId: "console", scopes: ["lir:admin", "mimir:admin"] };
	const signOn = new LughSignOn(settings, http, navigation, trips, new FakeEntropy(), clock);
	const signOns = new Map([["west", signOn]]);

	// Follows the last departure to Lugh and comes back, `alter` standing for whoever interferes.
	const comeBack = (alter: (url: URL) => void = () => {}) => {
		const back = new URL(lugh.authorize(new URL(navigation.left.at(-1) ?? "").searchParams));
		alter(back);
		navigation.replace(back.pathname + back.search);
		return arrive(navigation, takeTrip(trips, clock), signOns);
	};
	return { clock, navigation, trips, lugh, http, signOn, signOns, comeBack };
}
