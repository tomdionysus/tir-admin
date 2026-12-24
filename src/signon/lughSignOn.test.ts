//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";
import { ISSUER, signOnRig } from "../test/signOnRig.ts";
import { arrive, takeTrip } from "./arrival.ts";

const PLACE = "/c/west/lir/brokers?sort=name";
const PHR = "urn:lugh:acr:phr";

async function signedOn(options: { permitted?: string[] } = {}) {
	const rig = signOnRig(PLACE, options);
	await rig.signOn.begin(PLACE);
	expect(await rig.comeBack()).toBeUndefined();
	return rig;
}

describe("signing on", () => {
	it("comes back to the address it left, knowing who it is", async () => {
		const { navigation, signOn, trips } = await signedOn();
		expect(navigation.current()).toEqual({ pathname: "/c/west/lir/brokers", search: "?sort=name" });
		expect(signOn.state()).toEqual({ phase: "on", name: "Ada" });
		expect(trips.read()).toBeUndefined();
	});

	it("asks Lugh for the assurance it was told to", async () => {
		const rig = signOnRig(PLACE);
		await rig.signOn.begin(PLACE, PHR);
		const url = new URL(rig.navigation.left[0] ?? "");
		expect(url.origin + url.pathname).toBe(`${ISSUER}/oauth2/authorize`);
		expect(url.searchParams.get("acr_values")).toBe(PHR);
	});

	it("asks Lugh for a sign-on as recent as it was told to, with or without an assurance", async () => {
		const rig = signOnRig(PLACE);
		await rig.signOn.begin(PLACE, undefined, 300);
		const url = new URL(rig.navigation.left[0] ?? "");
		expect(url.searchParams.get("max_age")).toBe("300");
		expect(url.searchParams.has("acr_values")).toBe(false);
	});

	it.each([
		["another state", (url: URL) => url.searchParams.set("state", "x"), "not the one this tab began"],
		["another issuer", (url: URL) => url.searchParams.set("iss", "https://evil.test"), "another issuer"],
		["another code", (url: URL) => url.searchParams.set("code", "x"), "the code is not good"],
		["a refusal", (url: URL) => url.searchParams.set("error", "access_denied"), "Lugh refused the sign-on: access_denied"],
	])("refuses an answer with %s, and keeps the way back", async (_, alter, message) => {
		const rig = signOnRig(PLACE);
		await rig.signOn.begin(PLACE);
		expect(await rig.comeBack(alter)).toEqual({ message: expect.stringContaining(message), returnTo: PLACE });
		expect(rig.signOn.state().phase).toBe("out");
		expect(rig.navigation.current()).toEqual({ pathname: "/signed-on", search: "" });
	});

	it("goes home from the way back when no trip was made", async () => {
		const rig = signOnRig("/signed-on?code=x&state=y");
		expect(await arrive(rig.navigation, takeTrip(rig.trips, rig.clock), rig.signOns)).toBeUndefined();
		expect(rig.navigation.current().pathname).toBe("/");
		expect(rig.http.asked).toEqual([]);
	});

	it("forgets a trip that Lugh can no longer answer, unread", async () => {
		const rig = signOnRig(PLACE);
		await rig.signOn.begin(PLACE);
		rig.clock.advance(16 * 60_000);
		expect(await rig.comeBack()).toBeUndefined();
		expect(rig.navigation.current().pathname).toBe("/");
		expect(rig.trips.read()).toBeUndefined();
		expect(rig.http.asked).toEqual([]);
	});

	it("takes as long as Lugh gives a person to sign in", async () => {
		const rig = signOnRig(PLACE);
		await rig.signOn.begin(PLACE);
		rig.clock.advance(15 * 60_000);
		expect(await rig.comeBack()).toBeUndefined();
		expect(rig.signOn.state()).toEqual({ phase: "on", name: "Ada" });
	});

	it("leaves nothing of a trip behind when signing out", async () => {
		const rig = await signedOn();
		// A trip whose page load the person stopped.
		await rig.signOn.begin(PLACE);
		rig.signOn.signOut();
		expect(rig.trips.read()).toBeUndefined();
	});
});

describe("access tokens", () => {
	it("are good for the service they are for and no other", async () => {
		const { lugh, signOn } = await signedOn();
		expect(lugh.introspect(await signOn.accessToken(["lir:admin"]))?.scopes).toEqual(["lir:admin"]);
		expect(lugh.introspect(await signOn.accessToken(["mimir:admin"]))?.scopes).toEqual(["mimir:admin"]);
	});

	it("are asked for once while good, and again before they end", async () => {
		const { clock, http, signOn } = await signedOn();
		const first = await signOn.accessToken(["lir:admin"]);
		clock.advance(269_000);
		expect(await signOn.accessToken(["lir:admin"])).toBe(first);
		expect(http.asked).toHaveLength(2);
		clock.advance(1_000);
		expect(await signOn.accessToken(["lir:admin"])).not.toBe(first);
	});

	it("asked for all at once use each refresh token once", async () => {
		const { http, signOn } = await signedOn();
		const scopes = [["lir:admin"], ["mimir:admin"], ["lir:admin"]];
		const [lir, , again] = await Promise.all(scopes.map(each => signOn.accessToken(each)));
		expect(again).toBe(lir);
		expect(http.asked).toHaveLength(3);
		expect(signOn.state().phase).toBe("on");
	});

	it("are refused to an account with none of the scopes, without spoiling the sign-on", async () => {
		const { lugh, signOn } = await signedOn({ permitted: ["mimir:admin"] });
		await expect(signOn.accessToken(["lir:admin"])).rejects.toThrow("no access to this service");
		expect(lugh.introspect(await signOn.accessToken(["mimir:admin"]))).toBeDefined();
	});

	it("survive a moment when Lugh does not answer", async () => {
		const { http, signOn } = await signedOn();
		const respond = http.respond;
		http.respond = () => Promise.reject(new Error("offline"));
		await expect(signOn.accessToken(["lir:admin"])).rejects.toThrow("did not answer");
		http.respond = respond;
		await expect(signOn.accessToken(["lir:admin"])).resolves.toBeTruthy();
	});

	it("stop when the session ends, and those who listen are told", async () => {
		const { lugh, signOn } = await signedOn();
		const seen: string[] = [];
		signOn.subscribe(() => seen.push(signOn.state().phase));
		lugh.endSession();
		await expect(signOn.accessToken(["lir:admin"])).rejects.toThrow("the session has ended");
		await expect(signOn.accessToken(["lir:admin"])).rejects.toThrow("The sign-on has ended");
		expect(seen).toEqual(["ended"]);
	});
});

describe("a service that refuses its token", () => {
	it("gets one more trip, not an endless round of them", async () => {
		const { clock, navigation, signOn } = await signedOn();
		await expect(signOn.renew(PLACE)).rejects.toThrow("does not accept the sign-on just made");
		expect(navigation.left).toHaveLength(1);
		await signOn.renew(PLACE, PHR);
		expect(navigation.left).toHaveLength(2);
		clock.advance(30_000);
		await signOn.renew(PLACE);
		expect(navigation.left).toHaveLength(3);
	});

	it("for more assurance gets one trip for it, and a plain refusal after that gets none", async () => {
		const { comeBack, navigation, signOn } = await signedOn();
		await signOn.renew(PLACE, PHR);
		expect(new URL(navigation.left.at(-1) ?? "").searchParams.get("acr_values")).toBe(PHR);
		expect(await comeBack()).toBeUndefined();
		await expect(signOn.renew(PLACE, PHR)).rejects.toThrow("asks for a stronger sign-on");
		await expect(signOn.renew(PLACE)).rejects.toThrow("does not accept the sign-on just made");
		expect(navigation.left).toHaveLength(2);
	});

	// A trip that asked for no age may have come back on a session of Lugh's that is hours old.
	it("for a more recent sign-on gets one trip for it, however lately the last one came back", async () => {
		const { clock, comeBack, navigation, signOn } = await signedOn();
		await signOn.renew(PLACE, undefined, 60);
		expect(new URL(navigation.left.at(-1) ?? "").searchParams.get("max_age")).toBe("60");
		expect(await comeBack()).toBeUndefined();
		clock.advance(5_000);
		await expect(signOn.renew(PLACE, undefined, 60)).rejects.toThrow("asks for a more recent sign-on");
		await expect(signOn.renew(PLACE)).rejects.toThrow("does not accept the sign-on just made");
		expect(navigation.left).toHaveLength(2);
		await signOn.renew(PLACE, undefined, 30);
		expect(new URL(navigation.left.at(-1) ?? "").searchParams.get("max_age")).toBe("30");
	});

	it("for a more recent sign-on gets another trip once the one made for it is older than asked", async () => {
		const { clock, comeBack, navigation, signOn } = await signedOn();
		await signOn.renew(PLACE, undefined, 2);
		expect(await comeBack()).toBeUndefined();
		clock.advance(5_000);
		await signOn.renew(PLACE, undefined, 2);
		expect(navigation.left).toHaveLength(3);
	});

	it("refusing several at once still gets a sign-on that is accepted", async () => {
		const { clock, comeBack, navigation, signOn } = await signedOn();
		clock.advance(30_000);
		await Promise.all([signOn.renew(PLACE), signOn.renew(PLACE), signOn.renew(PLACE)]);
		expect(await comeBack()).toBeUndefined();
		expect(signOn.state().phase).toBe("on");
		expect(navigation.current()).toEqual({ pathname: "/c/west/lir/brokers", search: "?sort=name" });
	});
});

it("signs out at Lugh, and comes back to the console", async () => {
	const { navigation, signOn } = await signedOn();
	signOn.signOut();
	const url = new URL(navigation.left.at(-1) ?? "");
	expect(url.origin + url.pathname).toBe(`${ISSUER}/oauth2/logout`);
	expect(url.searchParams.get("post_logout_redirect_uri")).toBe("https://console.test/");
	expect(url.searchParams.get("id_token_hint")).toBeTruthy();
});
