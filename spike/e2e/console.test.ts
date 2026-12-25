//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The proof of the design, in a real browser across real origins, under the policy the console is to
// be served with. The fixture's screens are the same files in the console and standalone.
// E2E_BROWSER names the browser: chromium, which is the default, firefox or webkit.

import { type Browser, type BrowserContext, type Page, chromium, firefox, webkit } from "playwright";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { noiseOf } from "./browserNoise.ts";
import { FIXTURES, type Stack, startStack } from "../servers/stack.ts";

const wanted = process.env.E2E_BROWSER ?? "chromium";
const engine = [chromium, firefox, webkit].find(each => each.name() === wanted);

let stack: Stack;
let browser: Browser;
let context: BrowserContext;
let page: Page;
let complaints: string[];
let noise: (text: string) => boolean;
let requested: string[];

beforeAll(async () => {
	if (!engine) throw new Error(`E2E_BROWSER is ${wanted}, which is not one of them`);
	stack = await startStack(0);
	browser = await engine.launch();
	noise = noiseOf(browser);
	// A browser's first start on a machine can take long.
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
	// What the browser said is most of the answer to why a test failed.
	if (task.result?.state === "fail") console.error(page.url(), complaints, await page.locator("body").innerText());
	await context.close();
});

// The heading of a service's screen; the console's own screens have an h1.
const heading = () => page.locator(".page-header h2");
// By its role, which fails if a plugin draws a second banner.
const consoleBar = () => page.getByRole("banner");
const bar = (name: string) => consoleBar().getByRole("link", { name });

it("draws its front page from its own files alone", async () => {
	await page.goto(stack.console);
	await page.getByRole("link", { name: "Lir" }).waitFor();
	expect(requested.filter(url => !url.startsWith(stack.console))).toEqual([]);
	expect(complaints).toEqual([]);
});

it("lets a plugin use sockets, sound, frames, workers, blobs and WebAssembly, and still refuses text as code and an origin not listed", async () => {
	await page.goto(stack.console);
	await page.getByRole("link", { name: "Lir" }).waitFor();
	// Only what the policy refuses is counted: nothing here answers a socket, nor need the browser play.
	const refused = await page.evaluate(async () => {
		const found: string[] = [];
		document.addEventListener("securitypolicyviolation", event => found.push(event.effectiveDirective));
		const { clusters } = await (await fetch("/config.json")).json();
		const socket = clusters[0].services[0].origin.replace(/^http/, "ws");
		const blob = (text: string, type: string) => URL.createObjectURL(new Blob([text], { type }));
		const settled = (target: EventTarget, ...names: string[]) =>
			Promise.race([...names.map(name => new Promise(done => target.addEventListener(name, done))), new Promise(done => setTimeout(done, 1_000))]);
		const attempt = async (start: () => Promise<unknown>) => {
			const before = found.length;
			await start().catch(() => undefined);
			// The refusal is announced in a task of its own.
			await new Promise(done => setTimeout(done, 100));
			return found.slice(before);
		};
		const drawn = (name: "img" | "audio" | "iframe", src: string) => async () => {
			const element = document.createElement(name);
			const done = settled(element, "load", "loadedmetadata", "error");
			element.src = src;
			document.body.append(element);
			await done;
			element.remove();
		};
		// The smallest module there is: the header alone.
		const module = new Uint8Array([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0]);
		return {
			socket: await attempt(() => settled(new WebSocket(socket), "open", "error", "close")),
			request: await attempt(() => fetch(blob("x", "text/plain"))),
			image: await attempt(drawn("img", blob("<svg xmlns='http://www.w3.org/2000/svg'/>", "image/svg+xml"))),
			sound: await attempt(drawn("audio", blob("x", "audio/wav"))),
			frame: await attempt(drawn("iframe", blob("<p>framed</p>", "text/html"))),
			worker: await attempt(() => settled(new Worker(blob("postMessage(1)", "text/javascript")), "message", "error")),
			compiled: await attempt(() => WebAssembly.compile(module)),
			text: await attempt(async () => new Function("return 1")),
			unlisted: await attempt(() => fetch("https://unlisted.invalid/")),
		};
	});
	expect(refused).toEqual({ socket: [], request: [], image: [], sound: [], frame: [], worker: [], compiled: [], text: ["script-src"], unlisted: ["connect-src"] });
});

it("signs on and opens a deep address, then follows the plugin's own navigation", async () => {
	await page.goto(`${stack.console}/c/local/lir/items/7?sort=name`);
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	expect(page.url()).toBe(`${stack.console}/c/local/lir/items/7?sort=name`);
	expect(await consoleBar().innerText()).toContain("Ada");

	await page.getByRole("link", { name: "Back to the overview" }).click();
	await page.getByText('{"subject":"person-1","name":"Ada","scopes":["lir:admin"]}').waitFor();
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
	expect(lir[0]).toBe(FIXTURES[0].accent);
	expect(lir[2]).toContain("Roboto Variable");

	const before = requested.length;
	await bar("Mimir").click();
	await page.getByRole("heading", { name: "Mimir 2.0.0" }).waitFor();
	await page.getByText('"scopes":["mimir:admin"]').waitFor();
	expect((await look())[0]).toBe(FIXTURES[1].accent);
	expect(await page.locator(".plugin > div").count()).toBe(1);
	// No page load and no second sign-on: a manifest, a module, a token, an answer.
	expect(requested.slice(before).filter(url => url.includes("/oauth2/authorize") || url.startsWith(stack.console))).toEqual([]);

	await page.goBack();
	await page.getByRole("heading", { name: "Lir 1.0.0" }).waitFor();
	await bar("Tir Admin").click();
	expect(await page.locator("h1").first().evaluate(element => getComputedStyle(element).color)).not.toBe(FIXTURES[0].accent);
	expect(complaints).toEqual([]);
});

it("gives the plugin the rest of the window, and draws no second wordmark or account", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await heading().waitFor();
	const [space, shell, top] = await Promise.all([".plugin", ".admin", ".console-bar"].map(selector => page.locator(selector).boundingBox()));
	const window = page.viewportSize();
	expect(Math.round(space?.y ?? 0)).toBe(Math.round(top?.height ?? -1));
	expect(Math.round((space?.y ?? 0) + (space?.height ?? 0))).toBe(window?.height);
	expect(Math.round(shell?.height ?? 0)).toBe(Math.round(space?.height ?? -1));
	expect(await page.locator(".plugin .brand-name, .plugin .account").count()).toBe(0);
	// Its sections begin where the page below them does.
	const [first, screen] = await Promise.all([".plugin nav a", ".page-header"].map(selector => page.locator(selector).first().boundingBox()));
	expect(Math.abs((first?.x ?? 0) - (screen?.x ?? -100))).toBeLessThan(2);
	// The page itself does not scroll.
	expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(window?.height);
});

it("keeps its bar one height on every screen, signed on or not", async () => {
	const height = async () => (await page.locator(".console-bar").boundingBox())?.height;
	await page.goto(stack.console);
	await page.locator(".home").waitFor();
	const front = await height();
	await page.goto(`${stack.console}/c/local`);
	await page.locator(".home").waitFor();
	expect(await height()).toBe(front);
	await page.goto(`${stack.console}/c/local/lir`);
	await heading().waitFor();
	await consoleBar().getByRole("button", { name: "Sign out" }).waitFor();
	expect(await height()).toBe(front);
});

it("hears a service's events, and changes what is versioned, across origins", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await page.getByText("Events up, 2 heard").waitFor();
	await page.getByRole("link", { name: "Note", exact: true }).click();
	await page.getByText("first", { exact: true }).waitFor();
	await page.getByRole("button", { name: "Change" }).click();
	await page.getByText("first!", { exact: true }).waitFor();
	// The second change needs the ETag the first one's reload read.
	await page.getByRole("button", { name: "Change" }).click();
	await page.getByText("first!!", { exact: true }).waitFor();
	await page.getByRole("button", { name: "Add" }).click();
	await page.getByText("first!! and more", { exact: true }).waitFor();
	await page.getByRole("button", { name: "Clear" }).click();
	await page.getByText("nothing written", { exact: true }).waitFor();
	expect(complaints).toEqual([]);
});

// Run in the page: where the focus is, looked for through shadow roots. Between its turns round the
// dialog it may be on the body or the browser's own controls.
function focusedPart() {
	let at = document.activeElement;
	while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
	if (!at || at === document.body || at === document.documentElement) return "nowhere";
	return at.closest("dialog") ? "dialog" : "behind";
}

// A dialog closed by Escape is shut at once, and told of it ("close") by a task the browser queues.
// Asked again before that task, the confirmation must still open, and stay open after it. The cause of
// the keyboard fault once seen below: getByRole leaves out the closed dialog still in the page, so a
// wait for it to go ends before that task, and the next Enter asks again in between. The library's
// useConfirm kept the same Confirm for the new ask, which was not shown again, and the late close
// cancelled it. The library now keys a Confirm to each ask (its e81efbe).
it("opens a confirmation asked for again before the last one's close was told", async () => {
	await page.goto(`${stack.console}/c/local/lir/clients`);
	await page.getByRole("row", { name: "Meter" }).click();
	const button = page.getByRole("button", { name: "New secret" });
	await button.click();
	await page.locator("button:focus", { hasText: "Cancel" }).waitFor();

	await page.evaluate(async () => {
		const all = (root: Document | ShadowRoot): Element[] => [...root.querySelectorAll("*")].flatMap(each => [each, ...(each.shadowRoot ? all(each.shadowRoot) : [])]);
		const dialog = all(document).find(each => each instanceof HTMLDialogElement) as HTMLDialogElement;
		const again = all(document).find(each => each.textContent === "New secret" && each instanceof HTMLButtonElement) as HTMLButtonElement;
		const told = new Promise<void>(resolve => dialog.addEventListener("close", () => resolve(), { once: true }));
		// As Escape does: shut now, told later; and the person asks again in between.
		dialog.close();
		again.click();
		await told;
		// What the close set going in React has been drawn.
		await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));
	});

	expect(await page.getByRole("dialog", { name: "Replace the secret" }).isVisible()).toBe(true);
	await page.locator("button:focus", { hasText: "Cancel" }).waitFor();
});

it.each([
	["in the console", () => `${stack.console}/c/local/lir/clients`],
	["standalone", () => `${stack.services[0]}/clients`],
])("opens a row, asks before a change and shows its secret once, %s", async (_, address) => {
	await page.goto(address());
	const row = page.getByRole("row", { name: "Meter" });
	const button = page.getByRole("button", { name: "New secret" });
	const dialog = page.getByRole("dialog", { name: "Replace the secret" });

	// By the keyboard, and by a click.
	await row.focus();
	await page.keyboard.press("Enter");
	await button.waitFor();
	expect(await row.getAttribute("aria-expanded")).toBe("true");
	await row.click();
	await button.waitFor({ state: "detached" });
	await row.click();

	await button.click();
	await page.locator("button:focus", { hasText: "Cancel" }).waitFor();
	// The dialog's shade covers the whole window, the console's bar included.
	const shade = await page.locator(".dialog-backdrop").boundingBox();
	expect(shade).toEqual({ x: 0, y: 0, ...page.viewportSize() });
	await page.keyboard.press("Escape");
	await dialog.waitFor({ state: "detached" });

	// By the keyboard alone: nothing behind the dialog is reached, and the focus comes back.
	await button.focus();
	await page.keyboard.press("Enter");
	await page.locator("button:focus", { hasText: "Cancel" }).waitFor();
	const reached: string[] = [];
	for (let press = 0; press < 6; press++) {
		await page.keyboard.press("Tab");
		reached.push(await page.evaluate(focusedPart));
	}
	expect(reached).not.toContain("behind");
	expect(reached).toContain("dialog");
	await page.keyboard.press("Escape");
	await dialog.waitFor({ state: "detached" });
	await page.locator("button:focus", { hasText: "New secret" }).waitFor();

	await button.click();
	// On the shade, where the console's bar is under it.
	await page.mouse.click(10, 10);
	await dialog.waitFor({ state: "detached" });
	expect(requested.filter(url => url.endsWith("/secret"))).toEqual([]);

	// Held, so that the button is seen disabled meanwhile.
	const held = Promise.withResolvers<void>();
	await page.route("**/secret", async route => {
		await held.promise;
		await route.continue();
	});
	await button.click();
	await dialog.getByRole("button", { name: "Replace" }).click();
	await page.locator("button:disabled", { hasText: "New secret" }).waitFor();
	held.resolve();
	await page.getByText("shown-once").waitFor();
	await page.getByText("Replaced", { exact: true }).waitFor();
	expect(await button.isEnabled()).toBe(true);
	await page.getByRole("button", { name: "Done" }).click();
	expect(await page.getByText("shown-once").count()).toBe(0);
	expect(complaints).toEqual([]);
});

it("says so, and makes no second trip, when a service refuses the sign-on just made", async () => {
	await page.goto(`${stack.console}/c/local/lir/refused`);
	await page.getByText("The service does not accept the sign-on just made.").waitFor();
	await page.getByRole("heading", { name: "Lir could not be shown" }).waitFor();
	expect(page.url()).toBe(`${stack.console}/c/local/lir/refused`);
	expect(requested.filter(url => url.includes("/oauth2/authorize"))).toHaveLength(1);
	// The rest of the console is not harmed.
	await bar("Mimir").click();
	await page.getByRole("heading", { name: "Mimir 2.0.0" }).waitFor();
});

it("steps up when a service asks for more assurance, and comes back to the same screen", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await page.getByRole("link", { name: "Secrets" }).click();
	await page.getByText('{"secrets":["s-1"]}').waitFor();
	expect(page.url()).toBe(`${stack.console}/c/local/lir/secrets`);
	expect(requested.filter(url => new URL(url).searchParams.get("acr_values") === "urn:lugh:acr:phr")).toHaveLength(1);
});

it("keeps no token where another page could find it, and signs out at Lugh", async () => {
	await page.goto(`${stack.console}/c/local/lir`);
	await page.getByText('"subject":"person-1"').waitFor();
	expect(await page.evaluate(() => [sessionStorage.length, localStorage.length])).toEqual([0, 0]);
	await page.getByRole("button", { name: "Sign out" }).click();
	await page.waitForURL(`${stack.console}/`);
	expect(requested.some(url => url.startsWith(`${stack.lugh.settings.issuer}/oauth2/logout?`))).toBe(true);
});

it("draws a service's text in the console as it is drawn standalone", async () => {
	const type = async (address: string) => {
		await page.goto(address);
		return page.locator("output").evaluate(element => [getComputedStyle(element).fontSize, getComputedStyle(element).lineHeight, getComputedStyle(element).fontFamily]);
	};
	expect(await type(`${stack.console}/c/local/lir`)).toEqual(await type(stack.services[0]));
});

it("runs the same screens standalone, with the service's own cookie", async () => {
	await page.goto(`${stack.services[0]}/items/7?sort=name`);
	await page.getByRole("heading", { name: "Item 7 by name" }).waitFor();
	await page.getByRole("link", { name: "Overview", exact: true }).click();
	await page.getByText('"subject":"standalone"').waitFor();
	await page.getByText("Events up, 2 heard").waitFor();
	expect(await heading().evaluate(element => getComputedStyle(element).color)).toBe(FIXTURES[0].accent);
	expect(await page.locator(".brand-name").count()).toBe(1);
	expect(requested.filter(url => !url.startsWith(stack.services[0]))).toEqual([]);
});
