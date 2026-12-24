//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The library's shared screens, the Overview and Dannan's, as the stand-in plugin draws them in the
// console, across real origins: the seven tests of docs/components.md. A reading other than the
// stand-in's own is made in the browser, from the service's real answer, so it keeps the service's
// headers.

import { type Browser, type BrowserContext, type Page, chromium, firefox, webkit } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { noiseOf } from "./browserNoise.ts";
import { type Stack, startStack } from "../servers/stack.ts";

const wanted = process.env.E2E_BROWSER ?? "chromium";
const engine = [chromium, firefox, webkit].find(each => each.name() === wanted);

let signedOn: Stack;
// Its services ask for their read scope as well, so a person holding either is let in.
let either: Stack;
let browser: Browser;
let context: BrowserContext;
let page: Page;
let complaints: string[];
let noise: (text: string) => boolean;

beforeAll(async () => {
	if (!engine) throw new Error(`E2E_BROWSER is ${wanted}, which is not one of them`);
	signedOn = await startStack(0);
	either = await startStack(0, id => [`${id}:read`, `${id}:admin`]);
	browser = await engine.launch();
	noise = noiseOf(browser);
}, 60_000);

afterAll(async () => {
	await browser?.close();
	await either?.stop();
	await signedOn?.stop();
});

beforeEach(async () => {
	context = await browser.newContext();
	page = await context.newPage();
	page.setDefaultTimeout(5_000);
	complaints = [];
	page.on("console", message => message.type() !== "info" && !noise(message.text()) && complaints.push(message.text()));
	page.on("pageerror", error => complaints.push(String(error)));
});

afterEach(async ({ task }) => {
	if (task.result?.state === "fail") console.error(page.url(), complaints, await page.locator("body").innerText());
	await context.close();
});

const lir = (path: string) => `${signedOn.console}/c/local/lir/${path}`;
const region = (name: string) => page.getByRole("region", { name, exact: true });

// Lir's answer to `path` made another: its body changed by `change`, or replaced by an error.
async function answer(path: string, made: { change: (body: Record<string, unknown>) => unknown } | { status: number; message: string }) {
	await page.route(`**/api/v1/${path}*`, async route => {
		if (route.request().method() === "OPTIONS") return route.continue();
		const response = await route.fetch();
		if ("status" in made) return route.fulfill({ response, status: made.status, json: { error: { code: "failed", message: made.message } } });
		return route.fulfill({ response, json: made.change((await response.json()) as Record<string, unknown>) });
	});
}

it("shows who you are, this node and the cluster, and a failing cluster leaves the other two drawn", async () => {
	await page.goto(lir("status"));
	await region("You").getByText("Ada", { exact: true }).waitFor();
	await region("This node").getByText("1.0.0", { exact: true }).waitFor();
	await region("The cluster").getByRole("row", { name: /node-1/ }).waitFor();
	await region("Dannan").waitFor();

	await answer("cluster", { status: 500, message: "The store is away" });
	await page.getByRole("button", { name: "Read again" }).click();
	await region("The cluster").getByText("The store is away").waitFor();
	await region("You").getByText("Ada", { exact: true }).waitFor();
	await region("This node").getByText("1.0.0", { exact: true }).waitFor();
	expect(complaints.filter(each => !each.includes("500"))).toEqual([]);
});

it("names the scope a 403 lacks, and reads again after a failure", async () => {
	await answer("dannan/members", { status: 403, message: "forbidden" });
	await page.goto(lir("dannan/members"));
	await page.getByText("Your scopes include neither lir:read nor lir:admin, one of which reading the members needs.").waitFor();

	await page.unrouteAll();
	await answer("dannan/peers", { status: 500, message: "Peers are being counted" });
	await page.goto(lir("dannan/peers"));
	await page.getByText("Peers are being counted").waitFor();
	await page.unrouteAll();
	await page.getByRole("button", { name: "Try again" }).click();
	await page.getByRole("row", { name: /node-3/ }).waitFor();
});

// The query of every read of Lir's `path` the page makes, in order.
function asked(path: string): URLSearchParams[] {
	const queries: URLSearchParams[] = [];
	page.on("request", request => {
		const url = new URL(request.url());
		if (request.method() === "GET" && url.pathname === `/api/v1/${path}`) queries.push(url.searchParams);
	});
	return queries;
}

// The nodes a table shows, in order, below its header row.
const shownIn = async (table: string) => (await page.getByRole("table", { name: table }).getByRole("row").allInnerTexts()).slice(1).map(text => /node-\d/.exec(text)?.[0] ?? text);

it("asks Dannan for its own order, the silent first, and shows how long it has been away", async () => {
	const queries = asked("dannan/members");
	await page.goto(lir("dannan/members"));
	const rows = page.getByRole("table", { name: "Members" }).getByRole("row");
	await rows.filter({ hasText: "node-2" }).waitFor();
	expect(queries.map(query => query.get("sort"))).toEqual(["state,id"]);
	expect(await shownIn("Members")).toEqual(["node-2", "node-3", "node-1"]);
	expect(await rows.nth(1).innerText()).toContain("42 s");
});

it("has the service order the whole list by the column picked, either way", async () => {
	const queries = asked("dannan/members");
	await page.goto(lir("dannan/members"));
	const members = page.getByRole("table", { name: "Members" });
	await members.getByRole("row", { name: /node-2/ }).waitFor();
	await members.getByRole("button", { name: "Id", exact: true }).click();
	await expect.poll(() => shownIn("Members")).toEqual(["node-1", "node-2", "node-3"]);
	expect(queries.at(-1)?.get("sort")).toBe("id");
	await members.getByRole("button", { name: "Id", exact: true }).click();
	await expect.poll(() => shownIn("Members")).toEqual(["node-3", "node-2", "node-1"]);
	expect(queries.at(-1)?.get("sort")).toBe("-id");
	expect(await members.locator("th[aria-sort=descending]").textContent()).toBe("Id");
});

it("has the service find what is typed once typing pauses, and keep one state", async () => {
	const queries = asked("dannan/members");
	await page.goto(lir("dannan/members"));
	await page.getByRole("row", { name: /node-2/ }).waitFor();
	await page.getByLabel("Find in Members").pressSequentially("node-3");
	await expect.poll(() => shownIn("Members")).toEqual(["node-3"]);
	expect(queries.filter(query => query.has("q")).map(query => query.get("q"))).toEqual(["node-3"]);
	expect(queries.at(-1)?.get("sort")).toBe("state,id");

	await page.getByLabel("Find in Members").fill("");
	await expect.poll(() => shownIn("Members")).toEqual(["node-2", "node-3", "node-1"]);
	await page.getByLabel("State", { exact: true }).selectOption("silent");
	await expect.poll(() => shownIn("Members")).toEqual(["node-2"]);
	expect(queries.at(-1)?.get("filter[state]")).toBe("silent");
});

it("keeps the rows in view while another search is read, and ends a read a later one replaces", async () => {
	const held: { release: () => Promise<void> }[] = [];
	const ended: string[] = [];
	const list = "/api/v1/dannan/members";
	// This list's reads alone: WebKit also cancels the console's font when the page leaves to sign on.
	page.on("requestfailed", request => {
		const url = new URL(request.url());
		if (request.method() === "GET" && url.pathname === list) ended.push(url.searchParams.get("q") ?? "");
	});
	await page.route(url => url.pathname === list && url.searchParams.get("q") === "node-1", route => {
		if (route.request().method() === "OPTIONS") return route.continue();
		held.push({ release: () => route.continue().catch(() => undefined) });
	});
	await page.goto(lir("dannan/members"));
	const members = page.getByRole("table", { name: "Members" });
	await members.getByRole("row", { name: /node-2/ }).waitFor();

	await page.getByLabel("Find in Members").fill("node-1");
	await expect.poll(() => held.length).toBe(1);
	await members.and(page.locator("[aria-busy=true]")).waitFor();
	expect(await shownIn("Members")).toEqual(["node-2", "node-3", "node-1"]);

	await page.getByLabel("Find in Members").fill("node-3");
	await expect.poll(() => shownIn("Members")).toEqual(["node-3"]);
	await expect.poll(() => ended).toEqual(["node-1"]);
	await held[0]?.release();
	expect(await shownIn("Members")).toEqual(["node-3"]);
	expect(await members.getAttribute("aria-busy")).not.toBe("true");
});

it("has the service order and search the peers", async () => {
	const queries = asked("dannan/peers");
	await page.goto(lir("dannan/peers"));
	const peers = page.getByRole("table", { name: "Peers" });
	await peers.getByRole("row", { name: /node-2/ }).waitFor();
	await peers.getByRole("button", { name: "Round trip", exact: true }).click();
	await expect.poll(() => queries.at(-1)?.get("sort")).toBe("rtt_ms");
	await expect.poll(() => shownIn("Peers")).toEqual(["node-3", "node-2"]);
	await page.getByLabel("Find in Peers").fill("node-2");
	await expect.poll(() => shownIn("Peers")).toEqual(["node-2"]);
	expect(queries.at(-1)?.get("q")).toBe("node-2");
	expect(queries.at(-1)?.get("sort")).toBe("rtt_ms");
});

it("says no route for a lane that has none", async () => {
	await page.goto(lir("dannan/peers"));
	const silent = page.getByRole("row", { name: /node-2/ });
	await silent.waitFor();
	expect(await silent.getByText("no route").count()).toBe(2);
	expect(await page.getByRole("row", { name: /node-3/ }).getByText("no route").count()).toBe(0);
});

it("says a node in a minority acts for nobody, and lists the unreachable", async () => {
	await answer("dannan/partition", { change: body => ({ ...body, reading: "minority", majority: false, reachable: 0, unreachable: ["node-2", "node-3"], draining: [] }) });
	await page.goto(lir("dannan/partition"));
	await page.getByText("This node acts for nobody").waitFor();
	await region("Unreachable").getByText("node-3").waitFor();
	expect(await region("Draining").count()).toBe(0);
});

it("says why a node issues no timestamps, with the bound", async () => {
	await answer("dannan/clock", { change: body => ({ ...body, issuing: false, out_of_bounds: true, why: "out_of_bounds", offsets: [{ id: "node-3", offset_ms: 2600 }] }) });
	await page.goto(lir("dannan/clock"));
	await page.getByText("Issues no timestamps").waitFor();
	await page.getByText("more than 2000 ms from most of the cluster's").waitFor();
	await page.locator(".tone.bad", { hasText: "+2600 ms" }).waitFor();
});

it.each([
	[["lir:read"], true],
	[["lir:admin"], true],
	[["mimir:read"], false],
])("signed on with %j, shows Dannan's sections in the plugin's bar: %s", async (scopes, shown) => {
	// The bar and the Overview each ask who the person is, in either order; the bar is drawn from its own
	// answer, so both answers are waited for.
	// Holding no scope of Lir's, the person is given no token for it, and the plugin is told so.
	let answered = 0;
	page.on("response", response => void (new URL(response.url()).pathname === "/api/v1/whoami" && response.request().method() === "GET" && answered++));
	either.lugh.settings.permitted = ["openid", "profile", "offline_access", ...scopes];
	await page.goto(`${either.console}/c/local/lir/status`);
	const nav = page.locator(".plugin nav");
	await nav.getByRole("link", { name: "Status" }).waitFor();
	if (shown) await expect.poll(() => answered).toBe(2);
	else await page.getByText("This account has no access to this service.").first().waitFor();
	if (shown) await nav.getByRole("link", { name: "Members", exact: true }).waitFor();
	expect(await nav.getByRole("link", { name: "Members", exact: true }).count()).toBe(shown ? 1 : 0);
	expect(await nav.getByRole("link", { name: "Clock", exact: true }).count()).toBe(shown ? 1 : 0);
});
