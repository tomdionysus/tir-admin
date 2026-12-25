//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { LOADER } from "../loader.ts";
import { contentPolicy, LOADER_HASH } from "./contentPolicy.ts";
import { placeOf } from "./place.ts";
import { covers, parseRegistry, parseSignOn } from "./registry.ts";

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
	expect(policy).toContain(`script-src 'self' ${LOADER_HASH} 'wasm-unsafe-eval' https://lir.test;`);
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
	expect(policy).toContain(`script-src 'self' ${LOADER_HASH} 'wasm-unsafe-eval' https://lir.test;`);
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

it("trusts the page's first script by the hash of the text it has", () => {
	expect(LOADER_HASH).toBe(`'sha256-${createHash("sha256").update(LOADER).digest("base64")}'`);
});

describe("a closed list", () => {
	const home = { kind: "lugh" as const, issuer: "https://home.test", clientId: "console" };
	const closed = (hosts: unknown) => parseRegistry({ clusters: [cluster()], hosts });

	it("has a policy that names the operator's hosts and no service", () => {
		const policy = contentPolicy(closed(["https://*.test"]), home);
		expect(policy).toContain(`script-src ${LOADER_HASH} 'wasm-unsafe-eval' 'strict-dynamic';`);
		expect(policy).toContain("connect-src 'self' blob: https://home.test https://*.test wss://*.test;");
		expect(policy).not.toMatch(/lir|lugh/);
	});

	it.each([
		["no hosts", undefined],
		["hosts that leave a service out", ["https://lugh.test"]],
	])("gets no policy with %s", (_, hosts) => {
		expect(() => contentPolicy(closed(hosts), home)).toThrow('"hosts" does not let in https://lir.test');
	});

	it("reads the same when a trip has carried its clusters", () => {
		const linked = { id: "forge", title: "Forge", standalone: null };
		const { clusters } = parseRegistry({ clusters: [cluster(), { id: "east", title: "East", services: [linked] }] });
		expect(parseRegistry(JSON.parse(JSON.stringify({ clusters })))).toEqual({ clusters });
	});

	it("is opened by the Lugh that sign-on.json names, and is open without one", () => {
		expect(parseSignOn({ signIn: home })).toEqual(home);
		expect(parseSignOn({})).toBeUndefined();
		expect(() => parseSignOn({ lugh: home })).toThrow('sign-on.json has an unknown field "lugh"');
	});

	it.each([
		["https://*.example.com", "https://a.example.com", true],
		["https://*.example.com", "https://a.b.example.com", true],
		["https://*.example.com", "https://example.com", false],
		["https://*.example.com", "https://badexample.com", false],
		["https://*.example.com", "https://a.example.com:8443", false],
		["https://*.example.com:*", "https://a.example.com:8443", true],
		["https://a.example.com:8443", "https://a.example.com:8443", true],
		["http://127.0.0.1:*", "http://127.0.0.1:4181", true],
		["http://127.0.0.1:*", "https://127.0.0.1:4181", false],
	])("whose host is %s: %s is let in, %s", (host, reached, expected) => {
		expect(covers(host, reached)).toBe(expected);
	});

	it.each(["*", "https://*", "https://a.*.example.com", "https://*.example.com/", "https://*.example.com/x", "http://*.example.com", "https://x.test; script-src *"])("refuses the host %s", host => {
		expect(() => closed([host])).toThrow("hosts[0]");
	});
});
