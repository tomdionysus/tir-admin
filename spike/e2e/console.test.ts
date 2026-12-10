//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The proof of the design, in a real browser across real origins, under the policy the console is to
// be served with. The fixture's screens are the same files in the console and standalone.

import { type Browser, type BrowserContext, chromium, type Page } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { FIXTURES, type Stack, startStack } from "../servers/stack.ts";

let stack: Stack;
let browser: Browser;
let context: BrowserContext;
let page: Page;
let complaints: string[];
let requested: string[];

beforeAll(async () => {
	stack = await startStack(0);
	browser = await chromium.launch();
});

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
	page.on("console", message => message.type() !== "info" && complaints.push(message.text()));
	page.on("pageerror", error => complaints.push(String(error)));
	page.on("request", request => requested.push(request.url()));
});

afterEach(async ({ task }) => {
	// What the browser said is most of the answer to why a test failed.
	if (task.result?.state === "fail") console.error(page.url(), complaints, await page.locator("body").innerText());
	await context.close();
});

const heading = () => page.locator("h1").first();
const bar = (name: string) => page.getByRole("banner").getByRole("link", { name });

it("draws its front page from its own files alone", async () => {
	await page.goto(stack.console);
	await page.getByRole("link", { name: "Lir" }).waitFor();
	expect(requested.filter(url => !url.startsWith(stack.console))).toEqual([]);
	expect(complaints).toEqual([]);
});

it("signs on and opens a deep address, then follows the plugin's own navigation", async () => {
	await page.goto(`${stack.console}/c/local/lir/items/7?sort=name`);
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	expect(page.url()).toBe(`${stack.console}/c/local/lir/items/7?sort=name`);
	expect(await page.getByRole("banner").innerText()).toContain("Ada");

	await page.getByRole("link", { name: "Back to the overview" }).click();
	await page.getByText('{"by":"bearer","scopes":["lir:admin"],"path":"/api/whoami"}').waitFor();
	expect(page.url()).toBe(`${stack.console}/c/local/lir`);
	await page.goBack();
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	// The bar's link to the service it is on takes the plugin to its front page, in place.
	await bar("Lir").click();
	await page.getByRole("heading", { name: "Lir 1.0.0" }).waitFor();
	expect(complaints).toEqual([]);
});

it("moves between services of two releases, whose styles do not meet", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await page.getByRole("heading", { name: "Lir 1.0.0" }).waitFor();
	const look = () => heading().evaluate(element => [getComputedStyle(element).color, getComputedStyle(element).fontSize, getComputedStyle(element).fontFamily]);
	const lir = await look();
	expect(lir.slice(0, 2)).toEqual([FIXTURES[0].accent, "30px"]);
	expect(lir[2]).toContain("Roboto Variable");

	const before = requested.length;
	await bar("Mimir").click();
	await page.getByRole("heading", { name: "Mimir 2.0.0" }).waitFor();
	await page.getByText('"scopes":["mimir:admin"]').waitFor();
	expect((await look()).slice(0, 2)).toEqual([FIXTURES[1].accent, "30px"]);
	expect(await page.locator(".plugin > div").count()).toBe(1);
	// No page load and no second sign-on: a manifest, a module, a token, an answer.
	expect(requested.slice(before).filter(url => url.includes("/oauth2/authorize") || url.startsWith(stack.console))).toEqual([]);

	await page.goBack();
	await page.getByRole("heading", { name: "Lir 1.0.0" }).waitFor();
	await bar("Tir Admin").click();
	expect(await heading().evaluate(element => getComputedStyle(element).fontSize)).toBe("18px");
	expect(complaints).toEqual([]);
});

it("steps up when a service asks for more assurance, and comes back to the same screen", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await page.getByRole("link", { name: "Secrets" }).click();
	await page.getByText('"path":"/api/secrets"').waitFor();
	expect(page.url()).toBe(`${stack.console}/c/local/lir/secrets`);
	expect(requested.filter(url => url.includes("acr_values=phr"))).toHaveLength(1);
});

it("keeps no token where another page could find it, and signs out at Lugh", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await page.getByText('"by":"bearer"').waitFor();
	expect(await page.evaluate(() => [sessionStorage.length, localStorage.length])).toEqual([0, 0]);
	await page.getByRole("button", { name: "Sign out" }).click();
	await page.waitForURL(`${stack.console}/`);
	expect(requested.some(url => url.startsWith(`${stack.lugh.settings.issuer}/oauth2/logout?`))).toBe(true);
});

it("runs the same screens standalone, with the service's own cookie", async () => {
	await page.goto(`${stack.services[0]}/items/7?sort=name`);
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	await page.getByRole("link", { name: "Overview", exact: true }).click();
	await page.getByText('"by":"cookie"').waitFor();
	expect(await heading().evaluate(element => getComputedStyle(element).color)).toBe(FIXTURES[0].accent);
	expect(requested.filter(url => !url.startsWith(stack.services[0]))).toEqual([]);
});
