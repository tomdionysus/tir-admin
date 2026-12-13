//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The stand-in services against docs/admin-api.md, read from the document and not from their code, so
// that the console's other tests run against a service shaped as every real one must be.

import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Stack, startStack } from "../servers/stack.ts";

const PHR = "urn:lugh:acr:phr";
let stack: Stack;
let service: string;

// A token as Lugh gives one, for `scopes`, at `acr` when given.
function tokenFor(scopes: string[], acr?: string): string {
	const { lugh } = stack;
	const verifier = "v".repeat(43);
	const query = new URLSearchParams({
		response_type: "code",
		client_id: lugh.settings.clientId,
		redirect_uri: lugh.settings.redirectUri,
		scope: scopes.join(" "),
		state: "s",
		nonce: "n",
		code_challenge: createHash("sha256").update(verifier).digest("base64url"),
		code_challenge_method: "S256",
		...(acr === undefined ? {} : { acr_values: acr }),
	});
	const code = new URL(lugh.authorize(query)).searchParams.get("code") ?? "";
	const answer = lugh.token({ grant_type: "authorization_code", client_id: lugh.settings.clientId, code, redirect_uri: lugh.settings.redirectUri, code_verifier: verifier });
	return (answer.body as { access_token: string }).access_token;
}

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

	it("allows the console's origin on answers and errors alike, and answers the preflight with no credential", async () => {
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
