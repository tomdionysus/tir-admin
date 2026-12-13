//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A cluster whose services are given tokens by hand, in a real browser: no Lugh is spoken to, and
// nothing is kept where another page could find it.

import { type Browser, type BrowserContext, type Page, chromium, firefox, webkit } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { type Stack, startStack } from "../servers/stack.ts";

const PHR = "urn:lugh:acr:phr";
const wanted = process.env.E2E_BROWSER ?? "chromium";
const engine = [chromium, firefox, webkit].find(each => each.name() === wanted);

let stack: Stack;
let browser: Browser;
let context: BrowserContext;
let page: Page;
let complaints: string[];
let requested: string[];

beforeAll(async () => {
	if (!engine) throw new Error(`E2E_BROWSER is ${wanted}, which is not one of them`);
	stack = await startStack(0, "token");
	browser = await engine.launch();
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
	page.on("console", message => message.type() !== "info" && complaints.push(message.text()));
	page.on("pageerror", error => complaints.push(String(error)));
	page.on("request", request => requested.push(request.url()));
});

afterEach(async ({ task }) => {
	if (task.result?.state === "fail") console.error(page.url(), complaints, await page.locator("body").innerText());
	await context.close();
});

const paste = async (token: string) => {
	await page.getByLabel("Token for Lir").fill(token);
	await page.getByRole("button", { name: "Use this token" }).click();
};

it("asks for a token, uses it, keeps it nowhere, and asks again for a stronger one", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await paste(stack.mint(["lir:admin"]));
	await page.getByText('{"subject":"person-1","name":"Ada","scopes":["lir:admin"]}').waitFor();
	expect(await page.evaluate(() => [sessionStorage.length, localStorage.length, document.cookie])).toEqual([0, 0, ""]);

	await page.getByRole("link", { name: "Secrets" }).click();
	await page.getByText("Lir refused its token").waitFor();
	expect(await page.getByRole("alert").innerText()).toContain(PHR);
	await paste(stack.mint(["lir:admin"], PHR));
	await page.getByText('{"secrets":["s-1"]}').waitFor();
	expect(page.url()).toBe(`${stack.console}/c/local/lir/secrets`);

	await page.getByRole("button", { name: "Forget tokens" }).click();
	await page.getByLabel("Token for Lir").waitFor();
	expect(requested.filter(url => url.startsWith(stack.lugh.settings.issuer))).toEqual([]);
});
