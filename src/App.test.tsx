//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App.tsx";
import type { Plugin, PluginHost } from "tir-admin-ui/contract";
import { parseRegistry } from "./domain/registry.ts";
import { PluginLoader } from "./plugins/pluginLoader.ts";
import type { Arrival } from "./signon/arrival.ts";
import { FakeHttp, FakeLog } from "./test/fakes/fakes.ts";
import type { LughSignOn } from "./signon/lughSignOn.ts";
import { ISSUER, signOnRig } from "./test/signOnRig.ts";

const registry = parseRegistry({
	clusters: [
		{
			id: "west",
			title: "West",
			signIn: { kind: "lugh", issuer: ISSUER, clientId: "console" },
			services: [
				{ id: "lir", title: "Lir", origin: "https://lir.test", scopes: ["lir:admin"] },
				{ id: "router", title: "Router", origin: "https://router.test" },
			],
		},
		{
			id: "east",
			title: "East",
			services: [
				{ id: "lir", title: "Lir", standalone: "https://lir-east.test/admin" },
				{ id: "forge", title: "Forge", standalone: null },
			],
		},
	],
});

// A plugin that writes its own path and remembers what became of it.
function consoleAt(path: string, arrival?: Arrival, arrivedBy?: LughSignOn) {
	const rig = signOnRig(path);
	const log = new FakeLog();
	const hosts: PluginHost[] = [];
	const unmounted: string[] = [];
	const plugin: Plugin = {
		contract: 1,
		mount(root, host) {
			hosts.push(host);
			root.append(`screens at ${host.basePath}`);
			return () => unmounted.push(host.basePath);
		},
	};
	const manifests = new FakeHttp(() => ({ status: 200, body: { contract: 1, version: "1.0.0", entry: "/plugin.js" } }));
	const loader = new PluginLoader(manifests, async () => ({ default: plugin }));
	const show = () =>
		render(
			<App
				registry={registry}
				navigation={rig.navigation}
				loader={loader}
				signOns={rig.signOns}
				log={log}
				version="9.9.9"
				arrival={arrival}
				arrivedBy={arrivedBy}
			/>,
		);
	const drawn = () => [...document.querySelectorAll(".plugin > div")].map(each => each.shadowRoot?.textContent);
	return { ...rig, log, hosts, unmounted, plugin, manifests, show, drawn };
}

describe("the console", () => {
	it("lists every cluster's services and talks to none of them", () => {
		const { manifests, navigation, show } = consoleAt("/");
		show();
		expect(screen.getByRole("link", { name: "Lir" }).getAttribute("href")).toBe("/c/west/lir");
		expect(manifests.asked).toEqual([]);
		expect(navigation.left).toEqual([]);
	});

	it("names a service with no admin page yet, and gives nothing to open", () => {
		const { manifests, navigation, show } = consoleAt("/");
		show();
		expect(screen.getByText("No admin page yet").parentElement?.textContent).toBe("Forge No admin page yet");
		expect(screen.queryByRole("link", { name: /Forge/ })).toBeNull();

		act(() => navigation.go("/c/east"));
		expect(screen.queryByRole("link", { name: /Forge/ })).toBeNull();
		act(() => navigation.go("/c/east/forge"));
		expect(screen.getByRole("alert").textContent).toContain("Forge has no admin page yet");
		expect(manifests.asked).toEqual([]);
	});

	it("says so when an address names nothing", () => {
		consoleAt("/c/north/lir").show();
		expect(screen.getByRole("alert").textContent).toContain("nothing at this address");
	});

	it("leaves for Lugh, once, before a service that needs a sign-on", async () => {
		const { manifests, navigation, show } = consoleAt("/c/west/lir/brokers");
		show();
		await waitFor(() => expect(navigation.left).toHaveLength(1));
		expect(manifests.asked).toEqual([]);
	});

	it("offers the way back after a sign-on that failed", () => {
		consoleAt("/signed-on", { message: "Lugh refused", returnTo: "/c/west/lir" }).show();
		expect(screen.getByRole("alert").textContent).toContain("Lugh refused");
		expect(screen.getByRole("link", { name: "Try again" }).getAttribute("href")).toBe("/c/west/lir");
	});
});

describe("a closed list", () => {
	it.each(["/", "/c/west", "/c/east"])("shows at %s who opened it, and lets them sign out", async path => {
		const home = signOnRig("/");
		await home.signOn.begin("/");
		await home.comeBack();
		consoleAt(path, undefined, home.signOn).show();
		expect(screen.getByRole("banner").textContent).toContain("Ada");
		fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
		expect(home.navigation.left[1]).toContain("/oauth2/logout?");
	});
});

describe("a plugin", () => {
	it("is drawn in a shadow root and taken away when its service is left", async () => {
		const { drawn, hosts, navigation, show, unmounted } = consoleAt("/c/west/router/ports");
		show();
		await waitFor(() => expect(drawn()).toEqual(["screens at /c/west/router"]));
		expect(hosts[0]).toMatchObject({ apiBase: "https://router.test", cluster: { id: "west", title: "West" } });
		expect(hosts[0]?.account).toBeUndefined();
		await expect(hosts[0]?.accessToken()).rejects.toThrow("signs people on itself");

		act(() => navigation.go("/c/west/router/routes"));
		expect(hosts).toHaveLength(1);
		fireEvent.click(screen.getByRole("link", { name: "Tir Admin" }));
		expect(unmounted).toEqual(["/c/west/router"]);
		expect(drawn()).toEqual([]);
	});

	it("gets tokens for its own service, and keeps its screen when the sign-on ends", async () => {
		const rig = consoleAt("/c/west/lir");
		await rig.signOn.begin("/c/west/lir");
		await rig.comeBack();
		rig.show();
		await waitFor(() => expect(rig.hosts).toHaveLength(1));
		expect(rig.hosts[0]?.account).toEqual({ name: "Ada" });
		expect(rig.lugh.introspect((await rig.hosts[0]?.accessToken()) ?? "")?.scopes).toEqual(["lir:admin"]);

		rig.lugh.endSession();
		rig.clock.advance(300_000);
		await act(() => expect(rig.hosts[0]?.accessToken()).rejects.toThrow());
		expect(screen.getByRole("alert").textContent).toContain("Your sign-on to West has ended");
		expect(rig.drawn()).toEqual(["screens at /c/west/lir"]);
		expect(rig.hosts).toHaveLength(1);
		fireEvent.click(screen.getByRole("button", { name: "Sign on again" }));
		await waitFor(() => expect(rig.navigation.left).toHaveLength(2));
	});

	it("can ask for a sign-on while it is shown, and not once its service is left", async () => {
		const rig = consoleAt("/c/west/lir");
		await rig.signOn.begin("/c/west/lir");
		await rig.comeBack();
		rig.show();
		await waitFor(() => expect(rig.hosts).toHaveLength(1));
		rig.clock.advance(30_000);
		await act(async () => rig.hosts[0]?.reauthenticate(undefined, 10));
		expect(rig.navigation.left).toHaveLength(2);
		expect(new URL(rig.navigation.left[1] ?? "").searchParams.get("max_age")).toBe("10");

		act(() => rig.navigation.go("/"));
		await act(async () => rig.hosts[0]?.reauthenticate());
		expect(rig.navigation.left).toHaveLength(2);
	});

	it("that its service does not have is said, and is no failure", async () => {
		const rig = consoleAt("/c/west/router");
		rig.manifests.respond = () => ({ status: 404, body: undefined });
		rig.show();
		await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Router has no admin plugin"));
		expect(rig.drawn()).toEqual([]);
		expect(rig.log.errors).toEqual([]);
	});

	it("that fails is reported, and can be tried again", async () => {
		const rig = consoleAt("/c/west/router");
		const mount = rig.plugin.mount;
		rig.plugin.mount = () => {
			throw new Error("broken");
		};
		rig.show();
		await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("broken"));
		expect(rig.log.errors).toEqual(["west/router: the plugin failed"]);
		rig.plugin.mount = mount;
		fireEvent.click(screen.getByRole("button", { name: "Try again" }));
		await waitFor(() => expect(rig.drawn()).toEqual(["screens at /c/west/router"]));
	});
});

describe("a service not yet on Lugh", () => {
	it("is a link to its own admin page, from the list and the bar", () => {
		const { manifests, show } = consoleAt("/c/east");
		show();
		const links = screen.getAllByRole("link", { name: /^Lir/ }).map(each => each.getAttribute("href"));
		expect(links).toEqual(["https://lir-east.test/admin", "https://lir-east.test/admin"]);
		expect(manifests.asked).toEqual([]);
	});

	it("at its address in the console says where it is administered, and loads nothing", () => {
		const { manifests, navigation, show } = consoleAt("/c/east/lir");
		show();
		expect(screen.getByRole("alert").textContent).toContain("Lir is administered on its own page");
		expect(screen.getByRole("link", { name: "Open Lir's admin page" }).getAttribute("href")).toBe("https://lir-east.test/admin");
		expect(manifests.asked).toEqual([]);
		expect(navigation.left).toEqual([]);
	});
});
