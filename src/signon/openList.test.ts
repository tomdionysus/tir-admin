//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";
import type { HttpAnswer } from "../ports/ports.ts";
import { FakeLugh } from "../test/fakes/fakeLugh.ts";
import { FakeClock, FakeEntropy, FakeHttp, FakeNavigation, FakeTripStore } from "../test/fakes/fakes.ts";
import { arrive, takeTrip } from "./arrival.ts";
import { LughSignOn } from "./lughSignOn.ts";
import { CONSOLE, LIST_SCOPE, openList } from "./openList.ts";

const HOME_LUGH = "https://home.test";
const WEST_LUGH = "https://west.test";
const PLACE = "/c/west/lir/brokers?sort=name";
const LIST = { clusters: [] };
const ALWAYS = ["openid", "profile", "offline_access"];

// A console with a home Lugh, one cluster on a Lugh of its own, and a server that gives the list only
// for a token of the home Lugh's.
function closedConsole(path: string, { permitted = true }: { permitted?: boolean } = {}) {
	const clock = new FakeClock();
	const navigation = new FakeNavigation(path);
	const trips = new FakeTripStore();
	const lughAt = (issuer: string, scope: string, allowed: boolean) =>
		new FakeLugh({
			issuer,
			clientId: "console",
			redirectUri: `${navigation.origin}/signed-on`,
			registered: [...ALWAYS, scope],
			permitted: allowed ? [...ALWAYS, scope] : ALWAYS,
			name: "Ada",
			lifetime: 300,
			now: () => clock.now(),
		});
	const lughs = new Map([
		[HOME_LUGH, lughAt(HOME_LUGH, LIST_SCOPE, permitted)],
		[WEST_LUGH, lughAt(WEST_LUGH, "lir:admin", true)],
	]);
	const server = {
		config: (token?: string): HttpAnswer | Promise<HttpAnswer> =>
			lughs.get(HOME_LUGH)?.introspect(token ?? "")?.scopes.includes(LIST_SCOPE) ? { status: 200, body: LIST } : { status: 401, body: undefined },
	};
	const http = new FakeHttp((url, form, token) => (url.endsWith("/config.json") ? server.config(token) : (lughs.get(new URL(url).origin)?.token(form ?? {}) as HttpAnswer)));
	const signOn = (cluster: string, issuer: string, scope: string, list?: unknown) =>
		new LughSignOn({ cluster, issuer, clientId: "console", scopes: [scope], ...(list === undefined ? {} : { list }) }, http, navigation, trips, new FakeEntropy(), clock);

	// Each is one page load: what the last one held in memory is gone.
	const load = async () => {
		const trip = takeTrip(trips, clock);
		const opened = await openList(http, navigation, trip, signOn(CONSOLE, HOME_LUGH, LIST_SCOPE));
		const west = signOn("west", WEST_LUGH, "lir:admin", LIST);
		return { opened, west, arrival: opened.kind === "list" ? await arrive(navigation, trip, new Map([["west", west]])) : undefined };
	};
	const comeBack = () => {
		const left = new URL(navigation.left.at(-1) ?? "");
		const back = new URL(lughs.get(left.origin)?.authorize(left.searchParams) ?? "");
		navigation.replace(back.pathname + back.search);
		return load();
	};
	const configs = () => http.asked.filter(each => each.url.endsWith("/config.json"));
	return { clock, navigation, trips, http, server, load, comeBack, configs };
}

describe("a closed list", () => {
	it("is not asked for before a sign-on, which names no service", async () => {
		const { navigation, load, http } = closedConsole(PLACE);
		expect((await load()).opened).toEqual({ kind: "leaving" });
		expect(http.asked).toEqual([]);
		const left = new URL(navigation.left[0] ?? "");
		expect(left.origin).toBe(HOME_LUGH);
		expect(left.searchParams.get("scope")).toBe("openid profile offline_access tir-admin:read");
	});

	it("is read with the token of the home Lugh, back at the address it was opened at", async () => {
		const { navigation, load, comeBack, configs, trips } = closedConsole(PLACE);
		await load();
		expect((await comeBack()).opened).toEqual({ kind: "list", list: LIST });
		expect(navigation.current()).toEqual({ pathname: "/c/west/lir/brokers", search: "?sort=name" });
		expect(configs()).toEqual([{ url: "https://console.test/config.json", token: expect.stringMatching(/^access-/) }]);
		expect(trips.read()).toBeUndefined();
	});

	it("comes along on the trip to a second Lugh, which ends on the service's screen", async () => {
		const { navigation, load, comeBack, configs, trips } = closedConsole(PLACE);
		await load();
		const { west } = await comeBack();
		await west.begin(PLACE);
		const back = await comeBack();
		expect(back.opened).toEqual({ kind: "list", list: LIST });
		expect(back.arrival).toBeUndefined();
		expect(back.west.state()).toEqual({ phase: "on", name: "Ada" });
		expect(navigation.current().pathname).toBe("/c/west/lir/brokers");
		expect(navigation.left.map(url => new URL(url).origin)).toEqual([HOME_LUGH, WEST_LUGH]);
		expect(configs()).toHaveLength(1);
		expect(trips.read()).toBeUndefined();
	});

	it("is not left behind by a trip that was abandoned", async () => {
		const { navigation, load, comeBack, trips } = closedConsole(PLACE);
		await load();
		const { west } = await comeBack();
		await west.begin(PLACE);
		expect(trips.read()).toContain("clusters");
		navigation.replace("/");
		expect((await load()).opened).toEqual({ kind: "leaving" });
		expect(trips.read()).not.toContain("clusters");
	});

	it("is refused to an account without the scope, and not asked for", async () => {
		const { load, comeBack, configs } = closedConsole(PLACE, { permitted: false });
		await load();
		expect((await comeBack()).opened).toEqual({ kind: "refused", message: "This account may not use this console.", returnTo: PLACE });
		expect(configs()).toEqual([]);
	});

	it.each<[string, () => HttpAnswer | Promise<HttpAnswer>, string]>([
		["a refused token", () => ({ status: 401, body: undefined }), "did not accept the sign-on"],
		["a server without Lugh's keys", () => ({ status: 503, body: undefined }), "cannot check sign-ons at the moment"],
		["another failure", () => ({ status: 404, body: undefined }), "did not give the list of services (404)"],
		["no answer", () => Promise.reject(new TypeError("failed")), "did not answer"],
	])("says so after %s, and makes no other trip", async (_, config, message) => {
		const { navigation, load, comeBack, server } = closedConsole(PLACE);
		server.config = config;
		await load();
		expect((await comeBack()).opened).toEqual({ kind: "refused", message: expect.stringContaining(message), returnTo: PLACE });
		expect(navigation.left).toHaveLength(1);
	});
});

it("reads an open list with no token and no trip", async () => {
	const { http, navigation, server } = closedConsole("/");
	server.config = () => ({ status: 200, body: LIST });
	expect(await openList(http, navigation, undefined, undefined)).toEqual({ kind: "list", list: LIST });
	expect(http.asked).toEqual([{ url: "https://console.test/config.json" }]);
	expect(navigation.left).toEqual([]);
});
