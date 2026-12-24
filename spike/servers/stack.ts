//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A whole small stack on this machine: the built console, a Lugh that behaves as Lugh does, and two
// fixture services of different releases, each on an origin of its own.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import { contentPolicy } from "../../src/domain/contentPolicy.ts";
import { parseRegistry } from "../../src/domain/registry.ts";
import { FakeLugh } from "../../src/test/fakes/fakeLugh.ts";
import { LIST_SCOPE } from "../../src/signon/openList.ts";
import { CONSOLE_FILES, type Fixture, filesOf, STANDALONE_PAGE } from "./build.ts";
import { carried, type Field, listed } from "./lists.ts";

// As a service writes them, from docs/plugins.md and not from the types.
const MANIFEST_PATH = "/.well-known/tir-admin.json";
const CONTRACT = 1;
// Lugh's name for a sign-on with a passkey or security key.
const PHR = "urn:lugh:acr:phr";

export const FIXTURES: [Fixture, Fixture] = [
	{ id: "lir", title: "Lir", version: "1.0.0", accent: "rgb(0, 204, 68)" },
	{ id: "mimir", title: "Mimir", version: "2.0.0", accent: "rgb(255, 176, 32)" },
];

const TYPES: Record<string, string> = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript",
	".css": "text/css",
	".json": "application/json",
	".woff2": "font/woff2",
	".txt": "text/plain",
};

type Handler = (request: IncomingMessage, response: ServerResponse, url: URL) => void | Promise<void>;

async function listen(port: number, handler: Handler): Promise<{ origin: string; server: Server }> {
	const server = createServer((request, response) => {
		const url = new URL(request.url ?? "/", "http://127.0.0.1");
		Promise.resolve(handler(request, response, url)).catch((cause: unknown) => {
			console.error(cause);
			response.writeHead(500).end();
		});
	});
	await new Promise<void>((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve));
	return { origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, server };
}

function json(response: ServerResponse, status: number, body: unknown) {
	response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

// An error as docs/admin-api.md has every API answer it.
function refuse(response: ServerResponse, status: number, code: string) {
	json(response, status, { error: { code, message: code } });
}

// The most a request body may be, and a page of a list may hold.
const BODY_LIMIT = 64 * 1024;
const PAGE_CEILING = 1000;

// What each list sorts and filters by, as its OpenAPI would name them, with the values docs/admin-api.md
// lists in their order.
const MEMBER_FIELDS: Record<string, Field> = {
	id: { kind: "string" },
	failure_domain: { kind: "string" },
	incarnation: { kind: "string" },
	path_class: { kind: "string", listed: ["public", "punchable", "relay_only"] },
	vote: { kind: "string", listed: ["voting", "leaving", "stood_down"] },
	reachable: { kind: "boolean" },
	state: { kind: "string", listed: ["silent", "draining", "departed", "present"] },
	absent_for_ms: { kind: "number" },
};
const PEER_FIELDS: Record<string, Field> = { id: { kind: "string" }, direct: { kind: "boolean" }, inbound_capable: { kind: "boolean" }, rtt_ms: { kind: "number" } };
const CLIENT_FIELDS: Record<string, Field> = { id: { kind: "string" }, name: { kind: "string" } };
const CLUSTER_FIELDS: Record<string, Field> = { id: { kind: "string" }, address: { kind: "string" }, state: { kind: "string", listed: ["up", "down", "joining", "leaving"] }, version: { kind: "string" } };

// A list in the order and under the filters asked for, with the other fields of its answer, a page at a
// time by cursor and limit. A cursor is where the next page starts, with the query it was given for.
// With no limit a page is `chosen` items: a list bounded by its design is answered whole.
function answerList(response: ServerResponse, params: URLSearchParams, fields: Record<string, Field>, items: Record<string, unknown>[], also: Record<string, unknown> = {}, chosen = Number.POSITIVE_INFINITY) {
	const limit = params.get("limit");
	const query = Buffer.from(carried(params)).toString("base64url");
	const cursor = /^([0-9]+)\.(.*)$/.exec(params.get("cursor") ?? `0.${query}`);
	if ((limit !== null && !/^[1-9][0-9]*$/.test(limit)) || !cursor || cursor[2] !== query) return refuse(response, 400, "invalid");
	const all = listed(items, fields, params);
	if (!Array.isArray(all)) return refuse(response, 400, "invalid");
	const from = Number(cursor[1]);
	const to = from + (limit === null ? chosen : Math.min(Number(limit), PAGE_CEILING));
	json(response, 200, { ...also, items: all.slice(from, to), next: to < all.length ? `${to}.${query}` : null });
}

// A request's body, or undefined when it is larger than BODY_LIMIT.
async function readBody(request: IncomingMessage): Promise<string | undefined> {
	let body = "";
	for await (const chunk of request) {
		body += String(chunk);
		if (body.length > BODY_LIMIT) return undefined;
	}
	return body;
}

// The text as a JSON object, or null when it is not one.
function parseObject(text: string): Record<string, unknown> | null {
	try {
		const value: unknown = JSON.parse(text);
		return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
	} catch {
		return null;
	}
}

function file(response: ServerResponse, path: string) {
	response.writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
}

// What every origin the console reaches must say to the browser, and the answer to its preflight.
function allowConsole(request: IncomingMessage, response: ServerResponse, origin: string): boolean {
	response.setHeader("Access-Control-Allow-Origin", origin);
	response.setHeader("Vary", "Origin");
	response.setHeader("Access-Control-Expose-Headers", "ETag, WWW-Authenticate");
	if (request.method !== "OPTIONS") return false;
	response
		.writeHead(204, {
			"Access-Control-Allow-Headers": "Authorization, Content-Type, If-Match",
			"Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE",
			"Access-Control-Max-Age": "600",
		})
		.end();
	return true;
}

const signInAt = ({ settings }: FakeLugh) => ({ kind: "lugh" as const, issuer: settings.issuer, clientId: settings.clientId });

export type Stack = {
	console: string;
	lugh: FakeLugh;
	// The Lugh that opens the list, when it is closed.
	home?: FakeLugh;
	services: [string, string];
	// A token as Lugh gives one, for `scopes`, at `acr` when given: what a program holds when it asks a
	// service's API itself. Never pasted into the console, which signs on through Lugh alone.
	mint(scopes: string[], acr?: string): string;
	stop(): Promise<void>;
};

// `port` is the console's; 0 takes any. The others always take any. `asks` is the scopes each service's
// entry names, which the console asks Lugh for; what the person is given of them is Lugh's `permitted`.
// `closed` gives the list only to who has signed on, at a second Lugh.
export async function startStack(port: number, asks = (id: string) => [`${id}:admin`], closed = false): Promise<Stack> {
	let config: unknown;
	let home: FakeLugh | undefined;
	let policy = "";
	const front = await listen(port, (request, response, url) => {
		response.setHeader("Content-Security-Policy", policy);
		response.setHeader("X-Content-Type-Options", "nosniff");
		response.setHeader("Referrer-Policy", "no-referrer");
		if (!url.pathname.startsWith("/assets/")) response.setHeader("Cache-Control", "no-cache");
		if (url.pathname === "/config.json") {
			if (!closed) return json(response, 200, config);
			response.setHeader("Cache-Control", "no-store");
			const token = request.headers.authorization?.replace(/^Bearer /, "") ?? "";
			return home?.introspect(token)?.scopes.includes(LIST_SCOPE) ? json(response, 200, config) : refuse(response, 401, "unauthorized");
		}
		if (home && url.pathname === "/sign-on.json") return json(response, 200, { signIn: signInAt(home) });
		const path = join(CONSOLE_FILES, normalize(url.pathname));
		if (url.pathname.startsWith("/assets/") && !existsSync(path)) return void response.writeHead(404).end();
		file(response, extname(path) !== "" && existsSync(path) ? path : join(CONSOLE_FILES, "index.html"));
	});

	const always = ["openid", "profile", "offline_access"];
	const scopes = FIXTURES.flatMap(({ id }) => [`${id}:read`, `${id}:admin`]);
	const serveLugh = (of: () => FakeLugh | undefined): Handler => async (request, response, url) => {
		const lugh = of();
		if (!lugh) throw new Error("not started");
		if (url.pathname === "/oauth2/authorize") return void response.writeHead(303, { Location: lugh.authorize(url.searchParams) }).end();
		if (url.pathname === "/oauth2/logout") {
			lugh.endSession();
			return void response.writeHead(303, { Location: url.searchParams.get("post_logout_redirect_uri") ?? "/" }).end();
		}
		if (url.pathname !== "/oauth2/token") return void response.writeHead(404).end();
		if (allowConsole(request, response, front.origin)) return;
		let body = "";
		for await (const chunk of request) body += String(chunk);
		const answer = lugh.token(Object.fromEntries(new URLSearchParams(body)));
		json(response, answer.status, answer.body);
	};
	const lughAt = (issuer: string, given: string[]) =>
		new FakeLugh({
			issuer,
			clientId: "tir-admin",
			redirectUri: `${front.origin}/signed-on`,
			registered: [...always, ...given],
			permitted: [...always, ...given],
			name: "Ada",
			lifetime: 300,
			now: () => Date.now(),
		});
	let lugh: FakeLugh | undefined;
	const signOn = await listen(0, serveLugh(() => lugh));
	const known = lughAt(signOn.origin, scopes);
	lugh = known;
	const homeSignOn = closed ? await listen(0, serveLugh(() => home)) : undefined;
	if (homeSignOn) home = lughAt(homeSignOn.origin, [LIST_SCOPE]);

	const service = (fixture: Fixture): Handler => {
		const note = { text: "first", version: 1 };
		const clients = [
			{ id: "a", name: "Pump" },
			{ id: "b", name: "Meter" },
		];
		const started = Date.now();
		return async (request, response, url) => {
			const api = url.pathname.startsWith("/api/");
			if (url.pathname === MANIFEST_PATH || url.pathname === "/plugin.js" || api) {
				if (allowConsole(request, response, front.origin)) return;
			}
			if (api || url.pathname === "/health" || url.pathname === "/ready") response.setHeader("Cache-Control", "no-store");
			if (url.pathname === "/health") return json(response, 200, { status: "ok" });
			if (url.pathname === "/ready") return json(response, 200, { ready: true, why: null });
			if (url.pathname === MANIFEST_PATH) return json(response, 200, { contract: CONTRACT, version: fixture.version, entry: "/plugin.js" });
			if (api) return answerApi(fixture, request, response, url);
			const path = join(filesOf(fixture), normalize(url.pathname));
			if (extname(path) !== "" && existsSync(path)) return file(response, path);
			response.setHeader("Set-Cookie", `${fixture.id}=standalone; HttpOnly; SameSite=Strict; Path=/`);
			file(response, STANDALONE_PAGE);
		};

		// The service's API, as docs/admin-api.md has every service answer.
		async function answerApi(fixture: Fixture, request: IncomingMessage, response: ServerResponse, url: URL) {
			const token = request.headers.authorization?.replace(/^Bearer /, "");
			const access = token === undefined ? undefined : known.introspect(token);
			const standalone = request.headers.cookie?.includes(`${fixture.id}=standalone`) === true;
			const route = `${request.method ?? "GET"} ${url.pathname}`;
			if (!standalone && !access) {
				response.setHeader("WWW-Authenticate", `Bearer realm="${fixture.id}"`);
				return refuse(response, 401, "unauthorized");
			}
			// What every service answers needs its read scope, which its admin scope also gives; the rest needs admin.
			const reading = /^GET \/api\/v1\/(whoami|cluster|node|openapi\.json|dannan\/.*)$/.test(route);
			const allowed = [`${fixture.id}:admin`, ...(reading ? [`${fixture.id}:read`] : [])];
			if (!standalone && !access?.scopes.some(scope => allowed.includes(scope))) return refuse(response, 403, "forbidden");
			switch (route) {
				case "GET /api/v1/whoami":
					return json(response, 200, standalone ? { subject: "standalone", name: null, scopes: [`${fixture.id}:admin`] } : { subject: "person-1", name: "Ada", scopes: access?.scopes });
				case "GET /api/v1/cluster":
					return answerList(response, url.searchParams, CLUSTER_FIELDS, [{ id: "node-1", address: "127.0.0.1:7400", state: "up", version: fixture.version }], { id: fixture.id });
				case "GET /api/v1/node":
					return json(response, 200, { id: "node-1", version: fixture.version, uptime_s: Math.floor((Date.now() - started) / 1000), checks: [{ name: "store", ok: true, detail: null }] });
				// Dannan's readings, as the node that answered sees a cluster of three with one silent and one draining.
				case "GET /api/v1/dannan/members": {
					const asked = new URLSearchParams(url.searchParams);
					if (!asked.has("sort")) asked.set("sort", "state,id");
					return answerList(response, asked, MEMBER_FIELDS, [
						{ id: "node-1", failure_domain: "rack-a", capabilities: ["inbound", "relay"], incarnation: "a1", path_class: "public", vote: "voting", reachable: true, state: "present", absent_for_ms: null },
						{ id: "node-2", failure_domain: "rack-b", capabilities: ["inbound"], incarnation: "b7", path_class: "punchable", vote: "voting", reachable: false, state: "silent", absent_for_ms: 42000 },
						{ id: "node-3", failure_domain: null, capabilities: [], incarnation: null, path_class: null, vote: "leaving", reachable: true, state: "draining", absent_for_ms: null },
					]);
				}
				case "GET /api/v1/dannan/peers":
					return answerList(
						response,
						url.searchParams,
						PEER_FIELDS,
						[
							{ id: "node-2", direct: false, inbound_capable: true, lanes: { control: null, data: null }, rtt_ms: null },
							{ id: "node-3", direct: true, inbound_capable: false, lanes: { control: "punched", data: "relayed" }, rtt_ms: 18 },
						],
						{ path_class: "public" },
					);
				case "GET /api/v1/dannan/partition":
					return json(response, 200, { reading: "majority", majority: true, members: 3, voting: 2, reachable: 1, unreachable: ["node-2"], departed: [], draining: ["node-3"], read_unix_ms: Date.now() });
				case "GET /api/v1/dannan/clock":
					return json(response, 200, {
						issuing: true, out_of_bounds: false, why: null, wall_unix_ms: Date.now(), offset_bound_ms: 2000, max_ahead_ms: 5000,
						offsets: [{ id: "node-3", offset_ms: -3 }], not_merged: 0, overflows: 0, raises_off_loop: 0,
					});
				case "GET /api/v1/openapi.json":
					return json(response, 200, { openapi: "3.1.0", info: { title: fixture.title, version: fixture.version }, paths: {} });
				// Refuses whatever sign-on it is given, as a service set up wrongly would.
				case "GET /api/v1/refused":
					response.setHeader("WWW-Authenticate", `Bearer realm="${fixture.id}"`);
					return refuse(response, 401, "unauthorized");
				case "GET /api/v1/secrets":
					if (!standalone && access?.acr !== PHR) {
						response.setHeader("WWW-Authenticate", `Bearer error="insufficient_user_authentication", acr_values="${PHR}"`);
						return refuse(response, 401, "step_up_required");
					}
					return json(response, 200, { secrets: ["s-1"] });
				case "GET /api/v1/events":
					response.writeHead(200, { "Content-Type": "text/event-stream" });
					return void response.write('data: {"count":1}\n\ndata: {"count":2}\n\n');
				case "GET /api/v1/clients":
					return answerList(response, url.searchParams, CLIENT_FIELDS, clients, {}, 50);
				case "POST /api/v1/clients/b/secret":
					return json(response, 200, { secret: "shown-once" });
				case "GET /api/v1/note":
					response.setHeader("ETag", `"${note.version}"`);
					return json(response, 200, { text: note.text });
				case "PUT /api/v1/note":
				case "PATCH /api/v1/note":
				case "DELETE /api/v1/note": {
					const match = request.headers["if-match"];
					if (match === undefined) return refuse(response, 428, "if_match_required");
					if (match !== `"${note.version}"`) return refuse(response, 412, "changed");
					if (request.method === "DELETE") note.text = "";
					else {
						const text = await readBody(request);
						if (text === undefined) return refuse(response, 413, "invalid");
						// One field, and nothing it does not know.
						const field = request.method === "PUT" ? "text" : "more";
						const body = parseObject(text);
						const given = body?.[field];
						if (!body || Object.keys(body).length !== 1 || typeof given !== "string") return refuse(response, 400, "invalid");
						note.text = request.method === "PUT" ? given : note.text + given;
					}
					note.version += 1;
					if (request.method === "DELETE") return void response.writeHead(204).end();
					response.setHeader("ETag", `"${note.version}"`);
					return json(response, 200, { text: note.text });
				}
				default:
					return refuse(response, 404, "not_found");
			}
		}
	};
	const first = await listen(0, service(FIXTURES[0]));
	const second = await listen(0, service(FIXTURES[1]));

	config = {
		clusters: [
			{
				id: "local",
				title: "Example cluster",
				signIn: signInAt(known),
				services: [first, second].map(({ origin }, index) => {
					const { id, title } = FIXTURES[index] as Fixture;
					return { id, title, origin, scopes: asks(id) };
				}),
			},
		],
		...(closed ? { hosts: ["http://127.0.0.1:*"] } : {}),
	};
	policy = contentPolicy(parseRegistry(config), home && signInAt(home));

	return {
		console: front.origin,
		lugh: known,
		...(home ? { home } : {}),
		services: [first.origin, second.origin],
		mint(scopes, acr) {
			const { clientId, redirectUri } = known.settings;
			const verifier = "v".repeat(43);
			const query = new URLSearchParams({
				response_type: "code",
				client_id: clientId,
				redirect_uri: redirectUri,
				scope: scopes.join(" "),
				state: "s",
				nonce: "n",
				code_challenge: createHash("sha256").update(verifier).digest("base64url"),
				code_challenge_method: "S256",
				...(acr === undefined ? {} : { acr_values: acr }),
			});
			const code = new URL(known.authorize(query)).searchParams.get("code") ?? "";
			const answer = known.token({ grant_type: "authorization_code", client_id: clientId, code, redirect_uri: redirectUri, code_verifier: verifier });
			return (answer.body as { access_token: string }).access_token;
		},
		async stop() {
			for (const { server } of [second, first, ...(homeSignOn ? [homeSignOn] : []), signOn, front]) {
				server.closeAllConnections();
				await new Promise(resolve => server.close(resolve));
			}
		},
	};
}
