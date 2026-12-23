//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The stand-in services against docs/admin-api.md, read from the document and not from their code, so
// that the console's other tests run against a service shaped as every real one must be.

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Stack, startStack } from "../servers/stack.ts";

const PHR = "urn:lugh:acr:phr";
let stack: Stack;
let service: string;

const tokenFor = (scopes: string[], acr?: string) => stack.mint(scopes, acr);

const ask = (path: string, init: RequestInit & { token?: string } = {}) =>
	fetch(service + path, {
		...init,
		headers: { Origin: stack.console, ...(init.token === undefined ? {} : { Authorization: `Bearer ${init.token}` }), ...(init.headers as Record<string, string>) },
	});

async function refusal(response: Response) {
	expect(response.headers.get("content-type")).toMatch(/^application\/json/);
	const body = (await response.json()) as { error: { code: string; message: string } };
	expect(Object.keys(body)).toEqual(["error"]);
	expect(typeof body.error.message).toBe("string");
	return body.error.code;
}

beforeAll(async () => {
	stack = await startStack(0);
	service = stack.services[0];
});
afterAll(() => stack.stop());

describe("a stand-in service, by docs/admin-api.md", () => {
	it("answers /health and /ready with no credential, and never to be kept", async () => {
		for (const [path, body] of [
			["/health", { status: "ok" }],
			["/ready", { ready: true, why: null }],
		] as const) {
			const response = await ask(path);
			expect(response.status).toBe(200);
			expect(response.headers.get("cache-control")).toBe("no-store");
			expect(await response.json()).toEqual(body);
		}
	});

	it("refuses no credential as unauthorized, with its realm", async () => {
		const response = await ask("/api/v1/whoami");
		expect(response.status).toBe(401);
		expect(response.headers.get("www-authenticate")).toBe('Bearer realm="lir"');
		expect(await refusal(response)).toBe("unauthorized");
	});

	it("refuses another service's token as forbidden: the audience is not enough", async () => {
		const response = await ask("/api/v1/whoami", { token: tokenFor(["mimir:admin"]) });
		expect(response.status).toBe(403);
		expect(await refusal(response)).toBe("forbidden");
	});

	it("asks for stronger sign-on by RFC 9470, with step_up_required in the body", async () => {
		const response = await ask("/api/v1/secrets", { token: tokenFor(["lir:admin"]) });
		expect(response.status).toBe(401);
		expect(response.headers.get("www-authenticate")).toBe(`Bearer error="insufficient_user_authentication", acr_values="${PHR}"`);
		expect(await refusal(response)).toBe("step_up_required");
		expect((await ask("/api/v1/secrets", { token: tokenFor(["lir:admin"], PHR) })).status).toBe(200);
	});

	it("answers whoami, cluster and node in the common shape", async () => {
		const token = tokenFor(["lir:admin"]);
		const whoami = await ask("/api/v1/whoami", { token });
		expect(whoami.headers.get("cache-control")).toBe("no-store");
		expect(await whoami.json()).toEqual({ subject: "person-1", name: "Ada", scopes: ["lir:admin"] });

		const cluster = (await (await ask("/api/v1/cluster", { token })).json()) as Record<string, unknown>;
		expect(Object.keys(cluster).sort()).toEqual(["id", "items", "next"]);
		expect(cluster.next).toBeNull();
		for (const member of cluster.items as Record<string, unknown>[]) {
			expect(Object.keys(member).sort()).toEqual(["address", "id", "state", "version"]);
			expect(["up", "down", "joining", "leaving"]).toContain(member.state);
		}

		const node = (await (await ask("/api/v1/node", { token })).json()) as Record<string, unknown>;
		expect(Object.keys(node).sort()).toEqual(["checks", "id", "uptime_s", "version"]);
		for (const check of node.checks as Record<string, unknown>[]) expect(Object.keys(check).sort()).toEqual(["detail", "name", "ok"]);
	});

	it("answers Dannan's four readings in their shapes, to <service>:read", async () => {
		const token = tokenFor(["lir:read"]);
		const read = async (path: string) => {
			const response = await ask(`/api/v1/dannan/${path}`, { token });
			expect(response.status).toBe(200);
			expect(response.headers.get("cache-control")).toBe("no-store");
			return (await response.json()) as Record<string, unknown>;
		};
		const keys = (value: unknown) => Object.keys(value as object).sort();

		const members = await read("members");
		expect(keys(members)).toEqual(["items", "next"]);
		for (const member of members.items as Record<string, unknown>[]) {
			expect(keys(member)).toEqual(["absent_for_ms", "capabilities", "failure_domain", "id", "incarnation", "path_class", "reachable", "state", "vote"]);
			expect(["present", "draining", "departed", "silent"]).toContain(member.state);
			expect(["voting", "leaving", "stood_down"]).toContain(member.vote);
			expect(member.reachable ? member.absent_for_ms : typeof member.absent_for_ms).toBe(member.reachable ? null : "number");
		}

		const peers = await read("peers");
		expect(keys(peers)).toEqual(["items", "next", "path_class"]);
		for (const peer of peers.items as Record<string, unknown>[]) {
			expect(keys(peer)).toEqual(["direct", "id", "inbound_capable", "lanes", "rtt_ms"]);
			expect(keys(peer.lanes)).toEqual(["control", "data"]);
			for (const lane of Object.values(peer.lanes as object)) expect(["ordinary", "punched", "relayed", null]).toContain(lane);
		}

		const partition = await read("partition");
		expect(keys(partition)).toEqual(["departed", "draining", "majority", "members", "reachable", "read_unix_ms", "reading", "unreachable", "voting"]);
		expect(["whole", "majority", "minority", "leaving"]).toContain(partition.reading);
		expect(partition.majority).toBe(partition.reading === "whole" || partition.reading === "majority");

		const clock = await read("clock");
		expect(keys(clock)).toEqual(["issuing", "max_ahead_ms", "not_merged", "offset_bound_ms", "offsets", "out_of_bounds", "overflows", "raises_off_loop", "wall_unix_ms", "why"]);
		expect(clock.why).toBe(clock.issuing ? null : clock.out_of_bounds ? "out_of_bounds" : "ahead");
		for (const offset of clock.offsets as unknown[]) expect(keys(offset)).toEqual(["id", "offset_ms"]);

		expect((await ask("/api/v1/dannan/agreement", { token })).status).toBe(404);
	});

	it("refuses Dannan's readings to a token without <service>:read", async () => {
		const response = await ask("/api/v1/dannan/partition", { token: tokenFor(["mimir:read"]) });
		expect(response.status).toBe(403);
		expect(await refusal(response)).toBe("forbidden");
	});

	it("answers no such route as not_found, in the error shape", async () => {
		const response = await ask("/api/v1/nothing-here", { token: tokenFor(["lir:admin"]) });
		expect(response.status).toBe(404);
		expect(await refusal(response)).toBe("not_found");
	});

	it("changes something versioned only with If-Match, and refuses a stale one", async () => {
		const token = tokenFor(["lir:admin"]);
		const read = await ask("/api/v1/note", { token });
		const etag = read.headers.get("etag") ?? "";
		expect(etag).toMatch(/^"[^"]+"$/);
		const put = (headers: Record<string, string>) => ask("/api/v1/note", { token, method: "PUT", headers: { "Content-Type": "application/json", ...headers }, body: '{"text":"second"}' });

		const bare = await put({});
		expect(bare.status).toBe(428);
		expect(await refusal(bare)).toBe("if_match_required");

		const made = await put({ "If-Match": etag });
		expect(made.status).toBe(200);
		expect(made.headers.get("etag")).not.toBe(etag);

		const stale = await put({ "If-Match": etag });
		expect(stale.status).toBe(412);
		expect(await refusal(stale)).toBe("changed");
	});

	it("refuses a body with a field it does not know, and changes nothing", async () => {
		const token = tokenFor(["lir:admin"]);
		const etag = (await ask("/api/v1/note", { token })).headers.get("etag") ?? "";
		const response = await ask("/api/v1/note", { token, method: "PUT", headers: { "Content-Type": "application/json", "If-Match": etag }, body: '{"text":"x","colour":"red"}' });
		expect(response.status).toBe(400);
		expect(await refusal(response)).toBe("invalid");
		expect((await ask("/api/v1/note", { token })).headers.get("etag")).toBe(etag);
	});

	it("hands out a list in pages by cursor, and refuses a limit that is not a whole number from 1", async () => {
		const token = tokenFor(["lir:admin"]);
		const first = (await (await ask("/api/v1/clients?limit=1", { token })).json()) as { items: unknown[]; next: string | null };
		expect(first.items).toHaveLength(1);
		expect(typeof first.next).toBe("string");
		const second = (await (await ask(`/api/v1/clients?limit=1&cursor=${encodeURIComponent(first.next ?? "")}`, { token })).json()) as { items: unknown[]; next: string | null };
		expect(second.items).toHaveLength(1);
		expect(second.items).not.toEqual(first.items);
		expect(second.next).toBeNull();
		for (const limit of ["0", "-1", "1.5", "many"]) {
			const response = await ask(`/api/v1/clients?limit=${limit}`, { token });
			expect(response.status).toBe(400);
			expect(await refusal(response)).toBe("invalid");
		}
	});

	it("pages a list bounded by its design by cursor and limit, answering it whole with neither", async () => {
		const token = tokenFor(["lir:read"]);
		const read = async (path: string) => {
			const response = await ask(path, { token });
			expect(response.status, path).toBe(200);
			return (await response.json()) as { items: { id: string }[]; next: string | null };
		};
		const seen: string[] = [];
		let page = await read("/api/v1/dannan/members?limit=1");
		for (;;) {
			expect(page.items).toHaveLength(1);
			seen.push(...page.items.map(item => item.id));
			if (page.next === null) break;
			page = await read(`/api/v1/dannan/members?limit=1&cursor=${encodeURIComponent(page.next)}`);
		}
		expect(seen).toEqual(["node-2", "node-3", "node-1"]);
		expect((await read("/api/v1/dannan/members")).next).toBeNull();
		expect((await read("/api/v1/dannan/members")).items).toHaveLength(3);
		const peers = await read("/api/v1/dannan/peers?limit=1");
		expect(peers.items).toHaveLength(1);
		expect(typeof peers.next).toBe("string");
		expect((await read("/api/v1/cluster?limit=50")).items.map(item => item.id)).toEqual(["node-1"]);
		expect((await read("/api/v1/cluster?filter%5Bstate%5D=down")).items).toEqual([]);
		for (const query of ["dannan/members?limit=0", "dannan/peers?limit=many", "cluster?limit=0", "cluster?sort=colour"]) {
			const response = await ask(`/api/v1/${query}`, { token });
			expect(response.status, query).toBe(400);
			expect(await refusal(response)).toBe("invalid");
		}
	});

	it("sorts, filters and searches a list whole, a listed field in its listed order and a null last", async () => {
		const token = tokenFor(["lir:read"]);
		const ids = async (path: string) => {
			const response = await ask(path, { token });
			expect(response.status).toBe(200);
			return ((await response.json()) as { items: { id: string }[] }).items.map(item => item.id);
		};
		expect(await ids("/api/v1/dannan/members")).toEqual(["node-2", "node-3", "node-1"]);
		expect(await ids("/api/v1/dannan/members?sort=state,id")).toEqual(["node-2", "node-3", "node-1"]);
		expect(await ids("/api/v1/dannan/members?sort=-state")).toEqual(["node-1", "node-3", "node-2"]);
		expect(await ids("/api/v1/dannan/members?sort=-id")).toEqual(["node-3", "node-2", "node-1"]);
		expect(await ids("/api/v1/dannan/members?sort=vote,-id")).toEqual(["node-2", "node-1", "node-3"]);
		expect(await ids("/api/v1/dannan/members?sort=failure_domain")).toEqual(["node-1", "node-2", "node-3"]);
		expect(await ids("/api/v1/dannan/members?sort=-failure_domain")).toEqual(["node-2", "node-1", "node-3"]);
		expect(await ids("/api/v1/dannan/members?sort=id&filter%5Bstate%5D=silent,draining")).toEqual(["node-2", "node-3"]);
		expect(await ids("/api/v1/dannan/members?filter%5Breachable%5D=true&filter%5Bvote%5D=voting")).toEqual(["node-1"]);
		expect(await ids("/api/v1/dannan/members?filter%5Babsent_for_ms%5D%5Bgte%5D=1000")).toEqual(["node-2"]);
		expect(await ids("/api/v1/dannan/members?q=RACK-B")).toEqual(["node-2"]);
		expect(await ids("/api/v1/dannan/members?q=node&filter%5Bstate%5D=present")).toEqual(["node-1"]);
		expect(await ids("/api/v1/dannan/peers?sort=-direct")).toEqual(["node-3", "node-2"]);
		expect(await ids("/api/v1/dannan/peers?sort=-rtt_ms")).toEqual(["node-3", "node-2"]);
		expect(await ids("/api/v1/dannan/peers?sort=rtt_ms")).toEqual(["node-3", "node-2"]);
		expect(await ids("/api/v1/dannan/peers?q=3")).toEqual(["node-3"]);
	});

	it("refuses a sort or filter on a field the list does not sort by, or a malformed one", async () => {
		const token = tokenFor(["lir:read"]);
		for (const query of ["sort=colour", "sort=capabilities", "sort=id,", "filter%5Bcolour%5D=red", "filter%5Babsent_for_ms%5D%5Bgte%5D=soon", "filter%5Bid%5D%5Bnear%5D=x", "filter=x"]) {
			const response = await ask(`/api/v1/dannan/members?${query}`, { token });
			expect(response.status, query).toBe(400);
			expect(await refusal(response)).toBe("invalid");
		}
	});

	it("carries a list's sort and filter in its cursor, and refuses the cursor sent with others", async () => {
		const token = tokenFor(["lir:admin"]);
		const read = async (path: string) => (await (await ask(path, { token })).json()) as { items: { name: string }[]; next: string | null };
		const first = await read("/api/v1/clients?limit=1&sort=-name");
		expect(first.items.map(each => each.name)).toEqual(["Pump"]);
		const next = encodeURIComponent(first.next ?? "");
		expect((await read(`/api/v1/clients?limit=1&sort=-name&cursor=${next}`)).items.map(each => each.name)).toEqual(["Meter"]);
		const changed = await ask(`/api/v1/clients?limit=1&sort=name&cursor=${next}`, { token });
		expect(changed.status).toBe(400);
		expect(await refusal(changed)).toBe("invalid");
		expect((await read("/api/v1/clients?q=met")).items.map(each => each.name)).toEqual(["Meter"]);
	});

	it("allows the console's origin on answers and errors alike,and answers the preflight with no credential", async () => {
		for (const response of [await ask("/api/v1/whoami", { token: tokenFor(["lir:admin"]) }), await ask("/api/v1/whoami")]) {
			expect(response.headers.get("access-control-allow-origin")).toBe(stack.console);
			expect(response.headers.get("vary")).toBe("Origin");
			expect(response.headers.get("access-control-expose-headers")).toBe("ETag, WWW-Authenticate");
			expect(response.headers.get("access-control-allow-credentials")).toBeNull();
		}
		const preflight = await ask("/api/v1/note", { method: "OPTIONS", headers: { "Access-Control-Request-Method": "PUT" } });
		expect(preflight.status).toBe(204);
		expect(preflight.headers.get("access-control-allow-headers")).toBe("Authorization, Content-Type, If-Match");
		expect(preflight.headers.get("access-control-allow-methods")?.split(", ")).toEqual(expect.arrayContaining(["GET", "POST", "PUT", "PATCH", "DELETE"]));
	});

	it("describes itself at /api/v1/openapi.json", async () => {
		const response = await ask("/api/v1/openapi.json", { token: tokenFor(["lir:admin"]) });
		expect(response.status).toBe(200);
		expect(((await response.json()) as { openapi?: string }).openapi).toMatch(/^3\./);
	});
});
