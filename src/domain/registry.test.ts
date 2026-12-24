//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { describe, expect, it } from "vitest";
import { contentPolicy } from "./contentPolicy.ts";
import { placeOf } from "./place.ts";
import { parseRegistry } from "./registry.ts";

const service = (more: object = {}) => ({ id: "lir", title: "Lir", origin: "https://lir.test", scopes: ["lir:admin"], reaches: [], ...more });
const cluster = (more: object = {}) => ({
	id: "west",
	title: "West",
	signIn: { kind: "lugh", issuer: "https://lugh.test", clientId: "console" },
	services: [service()],
	...more,
});

describe("the registry", () => {
	it("reads clusters and their services", () => {
		expect(parseRegistry({ clusters: [cluster()] }).clusters[0]).toEqual(cluster());
	});

	it("takes a service not yet on Lugh as a link to its own admin page", () => {
		const linked = { id: "router", title: "Router", standalone: "https://router.test/admin" };
		const registry = parseRegistry({ clusters: [{ id: "other", title: "Other", services: [linked] }] });
		expect(registry.clusters[0]?.services[0]).toEqual(linked);
	});

	it("takes a service with no admin page yet, when that is said and not only left out", () => {
		const unserved = { id: "forge", title: "Forge", standalone: null };
		const registry = parseRegistry({ clusters: [{ id: "other", title: "Other", services: [unserved] }] });
		expect(registry.clusters[0]?.services[0]).toEqual(unserved);
		expect(() => parseRegistry({ clusters: [cluster({ services: [{ id: "forge", title: "Forge" }] })] })).toThrow("services[0].origin must be text");
	});

	it("takes the further origins a service's plugin speaks to, and none when they are not written", () => {
		const { reaches: _, ...plain } = service();
		const registry = parseRegistry({ clusters: [cluster({ services: [plain, service({ id: "router", reaches: ["https://tenants.other.test"] })] })] });
		expect(registry.clusters[0]?.services.map(each => ("reaches" in each ? each.reaches : undefined))).toEqual([[], ["https://tenants.other.test"]]);
	});

	it("takes a service that signs people on itself, in a cluster with no sign-in", () => {
		const { scopes: _, ...plain } = service();
		const registry = parseRegistry({ clusters: [{ id: "other", title: "Other", services: [plain] }] });
		expect(registry.clusters[0]?.services[0]).toMatchObject({ scopes: [] });
	});

	it.each([
		["a list", [], "config.json must be an object"],
		["a misspelt field", { clusters: [cluster({ servces: [] })] }, 'clusters[0] has an unknown field "servces"'],
		["plain http", { clusters: [cluster({ services: [service({ origin: "http://lir.test" })] })] }, "services[0].origin must be https"],
		["an origin with a path", { clusters: [cluster({ services: [service({ origin: "https://lir.test/x" })] })] }, "must be an origin"],
		["an identifier that is no path segment", { clusters: [cluster({ id: "a/b" })] }, "clusters[0].id must be"],
		["one service twice", { clusters: [cluster({ services: [service(), service()] })] }, 'names "lir" twice'],
		["scopes without a sign-in", { clusters: [cluster({ signIn: undefined })] }, 'needs "signIn"'],
		["the old place of Lugh's settings", { clusters: [cluster({ signIn: undefined, lugh: { issuer: "https://lugh.test", clientId: "c" } })] }, 'unknown field "lugh"'],
		["a sign-in of no known kind", { clusters: [cluster({ signIn: { kind: "remote", entry: "https://x.test/signin.js" } })] }, 'clusters[0].signIn.kind must be "lugh"'],
		["a sign-in by pasted tokens", { clusters: [cluster({ signIn: { kind: "token" } })] }, 'clusters[0].signIn.kind must be "lugh"; nobody signs in by pasting a token'],
		["a linked service that also has an origin", { clusters: [cluster({ services: [{ id: "r", title: "R", origin: "https://r.test", standalone: "https://r.test/admin" }] })] }, 'clusters[0].services[0] has an unknown field "origin"'],
		["a linked service with scopes", { clusters: [cluster({ services: [{ id: "r", title: "R", standalone: "https://r.test/admin", scopes: ["r:read"] }] })] }, 'clusters[0].services[0] has an unknown field "scopes"'],
		["a linked service over plain http", { clusters: [cluster({ services: [{ id: "r", title: "R", standalone: "http://r.test/admin" }] })] }, "services[0].standalone must be https"],
		["a further origin with a path", { clusters: [cluster({ services: [service({ reaches: ["https://api.other.test/v1"] })] })] }, "services[0].reaches[0] must be an origin"],
		["a further origin over plain http", { clusters: [cluster({ services: [service({ reaches: ["http://api.other.test"] })] })] }, "services[0].reaches[0] must be https"],
		["an issuer with a trailing slash", { clusters: [cluster({ signIn: { kind: "lugh", issuer: "https://lugh.test/", clientId: "c" } })] }, 'must not end in "/"'],
	])("refuses %s, saying where", (_, value, message) => {
		expect(() => parseRegistry(value)).toThrow(message);
	});
});

describe("an address", () => {
	const registry = parseRegistry({ clusters: [cluster()] });

	it.each([
		["/", "home"],
		["/signed-on", "signed-on"],
		["/c/west", "cluster"],
		["/c/west/lir", "service"],
		["/c/west/lir/brokers/7", "service"],
		["/c/east", "nowhere"],
		["/c/west/other", "nowhere"],
		["/x", "nowhere"],
	])("%s is %s", (pathname, kind) => {
		expect(placeOf(registry, pathname).kind).toBe(kind);
	});
});

it("lets the registry's origins and no others run code or be spoken to", () => {
	const policy = contentPolicy(parseRegistry({ clusters: [cluster()] }));
	expect(policy).toContain("script-src 'self' https://lir.test;");
	expect(policy).toContain("connect-src 'self' blob: https://lugh.test https://lir.test wss://lir.test;");
	expect(policy).toContain("default-src 'none';");
});

it("speaks to no issuer for a cluster with no sign-on, and to no service it only links to", () => {
	const { scopes: _, ...plain } = service();
	const linked = { id: "router", title: "Router", standalone: "https://router.test/admin" };
	const policy = contentPolicy(parseRegistry({ clusters: [cluster({ signIn: undefined, services: [plain, linked] })] }));
	expect(policy).toContain("connect-src 'self' blob: https://lir.test wss://lir.test;");
	expect(policy).not.toContain("router.test");
});

it("lets a plugin speak to its service's further origins and draw from them, but run code only from its service", () => {
	const policy = contentPolicy(parseRegistry({ clusters: [cluster({ services: [service({ reaches: ["https://tenants.other.test"] })] })] }));
	expect(policy).toContain("script-src 'self' https://lir.test;");
	expect(policy).toContain("connect-src 'self' blob: https://lugh.test https://lir.test https://tenants.other.test wss://lir.test wss://tenants.other.test;");
	expect(policy).toContain("img-src 'self' data: blob: https://lir.test https://tenants.other.test;");
	expect(policy).toContain("font-src 'self' https://lir.test https://tenants.other.test;");
});

it("lets a plugin play sound, frame and run workers as its standalone page may, from its own origins", () => {
	const policy = contentPolicy(parseRegistry({ clusters: [cluster({ services: [service({ reaches: ["https://tenants.other.test"] })] })] }));
	expect(policy).toContain("media-src 'self' data: blob: https://lir.test https://tenants.other.test;");
	expect(policy).toContain("frame-src 'self' blob: https://lir.test https://tenants.other.test;");
	expect(policy).toContain("worker-src 'self' blob: https://lir.test;");
});

it("speaks to a service on this machine over a plain socket, as it does over http", () => {
	const policy = contentPolicy(parseRegistry({ clusters: [cluster({ services: [service({ origin: "http://127.0.0.1:4181" })] })] }));
	expect(policy).toContain("connect-src 'self' blob: https://lugh.test http://127.0.0.1:4181 ws://127.0.0.1:4181;");
});
