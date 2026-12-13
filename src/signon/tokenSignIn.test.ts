//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";
import { TokenSignIn } from "./tokenSignIn.ts";

describe("tokens given by hand", () => {
	it("are held for their own service alone", async () => {
		const tokens = new TokenSignIn();
		expect(tokens.state("lir")).toEqual({ phase: "none" });
		tokens.give("lir", "  abc.DEF-123_~+/=  ");
		expect(tokens.state("lir")).toEqual({ phase: "held" });
		expect(await tokens.accessToken("lir")).toBe("abc.DEF-123_~+/=");
		await expect(tokens.accessToken("mimir")).rejects.toThrow("No token has been given for this service.");
	});

	it("take a pasted header as the token in it", async () => {
		const tokens = new TokenSignIn();
		tokens.give("lir", "Bearer abc");
		expect(await tokens.accessToken("lir")).toBe("abc");
	});

	it.each([
		["nothing", ""],
		["spaces", "   "],
		["two words", "abc def"],
		["a line break", "abc\ndef"],
		["a quote", 'abc"def'],
	])("refuse %s", (_, given) => {
		const tokens = new TokenSignIn();
		expect(() => tokens.give("lir", given)).toThrow("A bearer token is letters, digits and");
		expect(tokens.state("lir")).toEqual({ phase: "none" });
	});

	it("are dropped when the service refuses one, and asked for again with the level it wants", async () => {
		const tokens = new TokenSignIn();
		let told = 0;
		tokens.subscribe(() => told++);
		tokens.give("lir", "abc");
		tokens.give("mimir", "xyz");
		tokens.drop("lir", "urn:lugh:acr:phr");
		expect(tokens.state("lir")).toEqual({ phase: "dropped", acr: "urn:lugh:acr:phr" });
		await expect(tokens.accessToken("lir")).rejects.toThrow("No token has been given for this service.");
		expect(await tokens.accessToken("mimir")).toBe("xyz");
		tokens.drop("mimir");
		expect(tokens.state("mimir")).toEqual({ phase: "dropped" });
		expect(told).toBe(4);
	});

	it("give the same state until it changes, as React asks", () => {
		const tokens = new TokenSignIn();
		tokens.give("lir", "abc");
		expect(tokens.state("lir")).toBe(tokens.state("lir"));
	});

	it("are all forgotten at once", async () => {
		const tokens = new TokenSignIn();
		tokens.give("lir", "abc");
		tokens.give("mimir", "xyz");
		tokens.forget();
		expect([tokens.state("lir"), tokens.state("mimir")]).toEqual([{ phase: "none" }, { phase: "none" }]);
	});
});
