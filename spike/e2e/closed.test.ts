//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The console with a closed list, in a real browser: what anyone can read of it names no service, the
// list opens after a sign-on, and its content policy runs what the console loads and nothing else.
// E2E_BROWSER names the browser, as in console.test.ts.

import { type Browser, type BrowserContext, type Page, chromium, firefox, webkit } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { noiseOf } from "./browserNoise.ts";
import { type Stack, startStack } from "../servers/stack.ts";

const wanted = process.env.E2E_BROWSER ?? "chromium";
const engine = [chromium, firefox, webkit].find(each => each.name() === wanted);
const DEEP = "/c/local/lir/items/7?sort=name";

let stack: Stack;
let browser: Browser;
let context: BrowserContext;
let page: Page;
let complaints: string[];
let noise: (text: string) => boolean;
let requested: string[];

beforeAll(async () => {
	if (!engine) throw new Error(`E2E_BROWSER is ${wanted}, which is not one of them`);
	stack = await startStack(0, undefined, true);
	browser = await engine.launch();
	noise = noiseOf(browser);
}, 60_000);

afterAll(async () => {
	await browser?.close();
	await stack?.stop();
});

beforeEach(async () => {
	context = await browser.newContext();
	page = await context.newPage();
	page.setDefaultTimeout(5_000);
	complaints = [];
	requested = [];
	page.on("console", message => message.type() !== "info" && !noise(message.text()) && complaints.push(message.text()));
	page.on("pageerror", error => complaints.push(String(error)));
	page.on("request", request => requested.push(request.url()));
});

afterEach(async ({ task }) => {
	if (task.result?.state === "fail") console.error(page.url(), complaints, requested, await page.locator("body").innerText());
	await context.close();
});

const homeIssuer = () => stack.home?.settings.issuer ?? "";
const trips = () => requested.filter(url => url.includes("/oauth2/authorize")).map(url => new URL(url).origin);
const stored = () => page.evaluate(() => [sessionStorage.length, localStorage.length]);
const listed = () => page.getByRole("link", { name: "Lir" }).waitFor();

it("names no service in anything that is read without a sign-on", async () => {
	const answers = await Promise.all(["/", "/c/local", "/config.json", "/sign-on.json", "/console.js"].map(path => fetch(stack.console + path)));
	expect(answers.map(answer => answer.status)).toEqual([200, 200, 401, 200, 200]);
	for (const answer of answers) {
		const said = JSON.stringify([...answer.headers]) + (await answer.text());
		for (const secret of [...stack.services, stack.lugh.settings.issuer, "lir:admin", "Mimir", "Example cluster"]) expect(said).not.toContain(secret);
	}
});

it("signs on for the list alone, then shows it, with who opened it", async () => {
	await page.goto(stack.console);
	await listed();
	expect(trips()).toEqual([homeIssuer()]);
	const asked = requested.find(url => url.includes("/oauth2/authorize")) ?? "";
	expect(new URL(asked).searchParams.get("scope")).toBe("openid profile offline_access tir-admin:read");
	expect(await page.getByRole("banner").innerText()).toContain("Ada");
	expect(await stored()).toEqual([0, 0]);
	// A plugin may compile WebAssembly here too; this is the smallest module there is.
	expect(await page.evaluate(() => WebAssembly.compile(new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0])).then(() => "compiled", String))).toBe("compiled");
	expect(complaints).toEqual([]);
});

it("ends on a service's screen after one trip to each Lugh, and again after a reload", async () => {
	await page.goto(stack.console + DEEP);
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	expect(page.url()).toBe(stack.console + DEEP);
	const once = [homeIssuer(), stack.lugh.settings.issuer];
	expect(trips()).toEqual(once);
	expect(requested.filter(url => url.endsWith("/config.json"))).toHaveLength(1);
	expect(await stored()).toEqual([0, 0]);

	await page.reload();
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	expect(trips()).toEqual([...once, ...once]);
	expect(complaints).toEqual([]);
});

it("tells an account without access so, naming nothing, and lets it try again", async () => {
	const { settings } = stack.home ?? stack.lugh;
	const { permitted } = settings;
	settings.permitted = ["openid", "profile", "offline_access"];
	try {
		await page.goto(stack.console);
		await page.getByText("This account may not use this console.").waitFor();
		expect(await page.locator("body").innerText()).not.toMatch(/Lir|Mimir|Example/);
		expect(requested.some(url => url.endsWith("/config.json"))).toBe(false);
	} finally {
		settings.permitted = permitted;
	}
	await page.getByRole("button", { name: "Try again" }).click();
	await listed();
});

it("forgets the list a trip carried, when the trip is abandoned or the person signs out", async () => {
	const atLugh = `${stack.lugh.settings.issuer}/oauth2/authorize?**`;
	await page.route(atLugh, route => route.fulfill({ contentType: "text/html", body: "<h1>Sign in</h1>" }));
	await page.goto(stack.console);
	await listed();
	await page.getByRole("link", { name: "Lir" }).click();
	await page.getByRole("heading", { name: "Sign in" }).waitFor();
	await page.goto(stack.console);
	await listed();
	expect(await stored()).toEqual([0, 0]);

	await page.unroute(atLugh);
	await page.getByRole("link", { name: "Lir" }).click();
	await page.getByRole("heading", { name: "Lir 1.0.0" }).waitFor();
	await page.getByRole("button", { name: "Sign out" }).click();
	await page.waitForURL(`${stack.console}/`);
	await listed();
	expect(await stored()).toEqual([0, 0]);
});

// The control has no policy, and shows that the stray scripts would have run. They say so on the browser's
// console, whichever page they are in: the page a sign-on comes back to is a redirect, which no route sees,
// so the tags are only in the page asked for first.
it.each([
	["runs no script a stray tag brings, from a listed service or in the page, and still runs its plugins", true],
	["(control: with no policy both stray scripts run)", false],
])("%s", async (_, guarded) => {
	const stray = `${stack.services[0]}/stray.js`;
	const ran: string[] = [];
	page.on("console", message => message.text().startsWith("stray ") && ran.push(message.text()));
	await page.route(stray, route => route.fulfill({ contentType: "text/javascript", body: "console.info('stray file')" }));
	await page.route(
		url => url.origin === stack.console && !url.pathname.includes("."),
		async route => {
			const response = await route.fetch();
			const headers = response.headers();
			if (!guarded) delete headers["content-security-policy"];
			const html = await response.text();
			const tags = `<script>console.info('stray inline')</script><script src="${stray}"></script>`;
			expect(html).toContain("<body>");
			await route.fulfill({ response, headers, body: html.replace("<body>", `<body>${tags}`) });
		},
	);
	await page.goto(stack.console + DEEP);
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	expect(ran).toEqual(guarded ? [] : ["stray inline", "stray file"]);
	expect(complaints.length > 0).toBe(guarded);
});
