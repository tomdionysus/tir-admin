//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A whole small stack on this machine: the built console, a Lugh that behaves as Lugh does, and two
// fixture services of different releases, each on an origin of its own.

import { existsSync, readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import { contentPolicy } from "../../src/domain/contentPolicy.ts";
import { parseRegistry } from "../../src/domain/registry.ts";
import { FakeLugh } from "../../src/test/fakes/fakeLugh.ts";
import { CONSOLE_FILES, type Fixture, filesOf, STANDALONE_PAGE } from "./build.ts";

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

// An error as the stack's APIs answer it.
function refuse(response: ServerResponse, status: number, code: string) {
	json(response, status, { error: { code, message: code } });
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

export type Stack = { console: string; lugh: FakeLugh; services: [string, string]; stop(): Promise<void> };

// `port` is the console's; 0 takes any. The others always take any.
export async function startStack(port: number): Promise<Stack> {
	let config: unknown;
	let policy = "";
	const front = await listen(port, (_, response, url) => {
		response.setHeader("Content-Security-Policy", policy);
		response.setHeader("X-Content-Type-Options", "nosniff");
		response.setHeader("Referrer-Policy", "no-referrer");
		if (url.pathname === "/config.json") return json(response, 200, config);
		const path = join(CONSOLE_FILES, normalize(url.pathname));
		if (url.pathname.startsWith("/assets/") && !existsSync(path)) return void response.writeHead(404).end();
		file(response, extname(path) !== "" && existsSync(path) ? path : join(CONSOLE_FILES, "index.html"));
	});

	const always = ["openid", "profile", "offline_access"];
	const scopes = FIXTURES.map(({ id }) => `${id}:admin`);
	let lugh: FakeLugh | undefined;
	const signOn = await listen(0, async (request, response, url) => {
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
	});
	const known = new FakeLugh({
		issuer: signOn.origin,
		clientId: "tir-admin",
		redirectUri: `${front.origin}/signed-on`,
		registered: [...always, ...scopes],
		permitted: [...always, ...scopes],
		name: "Ada",
		lifetime: 300,
		now: () => Date.now(),
	});
	lugh = known;

	const service = (fixture: Fixture): Handler => {
		const note = { text: "first", version: 1 };
		return async (request, response, url) => {
			if (url.pathname === MANIFEST_PATH || url.pathname === "/plugin.js" || url.pathname.startsWith("/api/")) {
				if (allowConsole(request, response, front.origin)) return;
			}
			if (url.pathname === MANIFEST_PATH) return json(response, 200, { contract: CONTRACT, version: fixture.version, entry: "/plugin.js" });
			if (url.pathname.startsWith("/api/")) {
				const token = request.headers.authorization?.replace(/^Bearer /, "");
				const access = token === undefined ? undefined : known.introspect(token);
				const standalone = request.headers.cookie?.includes(`${fixture.id}=standalone`);
				if (!standalone && !access?.scopes.includes(`${fixture.id}:admin`)) return refuse(response, 401, "unauthorised");
				// Refuses whatever sign-on it is given, as a service set up wrongly would.
				if (url.pathname === "/api/refused") return refuse(response, 401, "unauthorised");
				if (url.pathname === "/api/secrets" && !standalone && access?.acr !== PHR) {
					response.setHeader("WWW-Authenticate", `Bearer error="insufficient_user_authentication", acr_values="${PHR}"`);
					return refuse(response, 401, "phr_required");
				}
				if (url.pathname === "/api/events") {
					response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
					return void response.write('data: {"count":1}\n\ndata: {"count":2}\n\n');
				}
				if (url.pathname === "/api/note") {
					if (request.method !== "GET") {
						if (request.headers["if-match"] !== `"${note.version}"`) return refuse(response, 412, "changed_since");
						let body = "";
						for await (const chunk of request) body += String(chunk);
						if (request.method === "PUT") note.text = (JSON.parse(body) as { text: string }).text;
						else if (request.method === "PATCH") note.text += (JSON.parse(body) as { more: string }).more;
						else if (request.method === "DELETE") note.text = "";
						else return refuse(response, 405, "no_such_method");
						note.version += 1;
						if (request.method === "DELETE") return void response.writeHead(204).end();
					}
					response.setHeader("ETag", `"${note.version}"`);
					return json(response, 200, { text: note.text });
				}
				if (url.pathname === "/api/clients") return json(response, 200, [{ id: "a", name: "Pump" }, { id: "b", name: "Meter" }]);
				if (url.pathname === "/api/clients/b/secret" && request.method === "POST") return json(response, 200, { secret: "shown-once" });
				return json(response, 200, { by: standalone ? "cookie" : "bearer", scopes: access?.scopes ?? [], path: url.pathname });
			}
			const path = join(filesOf(fixture), normalize(url.pathname));
			if (extname(path) !== "" && existsSync(path)) return file(response, path);
			response.setHeader("Set-Cookie", `${fixture.id}=standalone; HttpOnly; SameSite=Strict; Path=/`);
			file(response, STANDALONE_PAGE);
		};
	};
	const first = await listen(0, service(FIXTURES[0]));
	const second = await listen(0, service(FIXTURES[1]));

	config = {
		clusters: [
			{
				id: "local",
				title: "This machine",
				lugh: { issuer: signOn.origin, clientId: "tir-admin" },
				services: [first, second].map(({ origin }, index) => {
					const { id, title } = FIXTURES[index] as Fixture;
					return { id, title, origin, scopes: [`${id}:admin`] };
				}),
			},
		],
	};
	policy = contentPolicy(parseRegistry(config));

	return {
		console: front.origin,
		lugh: known,
		services: [first.origin, second.origin],
		async stop() {
			for (const { server } of [second, first, signOn, front]) {
				server.closeAllConnections();
				await new Promise(resolve => server.close(resolve));
			}
		},
	};
}
