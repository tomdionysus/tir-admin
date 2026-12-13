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
import { TokenSignIn } from "./signon/tokenSignIn.ts";
import { FakeHttp, FakeLog } from "./test/fakes/fakes.ts";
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
			signIn: { kind: "token" },
			services: [{ id: "lir", title: "Lir", origin: "https://lir-east.test", scopes: ["lir:admin"] }],
		},
	],
});

// A plugin that writes its own path and remembers what became of it.
function consoleAt(path: string, arrival?: Arrival) {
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
	const tokens = new TokenSignIn();
	const show = () =>
		render(
			<App
				registry={registry}
				navigation={rig.navigation}
				loader={loader}
				signOns={rig.signOns}
				tokens={new Map([["east", tokens]])}
				log={log}
				version="9.9.9"
				arrival={arrival}
			/>,
		);
	const drawn = () => [...document.querySelectorAll(".plugin > div")].map(each => each.shadowRoot?.textContent);
	return { ...rig, log, hosts, unmounted, plugin, manifests, tokens, show, drawn };
}

describe("the console", () => {
	it("lists every cluster's services and talks to none of them", () => {
		const { manifests, navigation, show } = consoleAt("/");
		show();
		expect(screen.getByRole("link", { name: "Lir lir.test" }).getAttribute("href")).toBe("/c/west/lir");
		expect(manifests.asked).toEqual([]);
		expect(navigation.left).toEqual([]);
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

describe("a cluster given tokens by hand", () => {
	const paste = (token: string) => {
		fireEvent.change(screen.getByLabelText("Token for Lir"), { target: { value: token } });
		fireEvent.click(screen.getByRole("button", { name: "Use this token" }));
	};

	it("asks for a service's token before its plugin, and goes nowhere for it", async () => {
		const rig = consoleAt("/c/east/lir");
		rig.show();
		expect(screen.getByText("lir:admin", { exact: false })).toBeTruthy();
		expect(rig.manifests.asked).toEqual([]);
		paste("Bearer not-a-good-token");
		await waitFor(() => expect(rig.hosts).toHaveLength(1));
		expect(rig.hosts[0]).toMatchObject({ apiBase: "https://lir-east.test", cluster: { id: "east", title: "East" } });
		expect(rig.hosts[0]?.account).toBeUndefined();
		expect(await rig.hosts[0]?.accessToken()).toBe("not-a-good-token");
		expect(rig.navigation.left).toEqual([]);
		expect(rig.trips.read()).toBeUndefined();
	});

	it("says what is wrong with what was pasted, and keeps asking", () => {
		const rig = consoleAt("/c/east/lir");
		rig.show();
		paste("two words");
		expect(screen.getByRole("alert").textContent).toContain("A bearer token is letters, digits and");
		expect(rig.hosts).toEqual([]);
	});

	it("drops a token the service refuses and asks again, keeping the plugin's screen until it is given", async () => {
		const rig = consoleAt("/c/east/lir");
		rig.show();
		paste("first");
		await waitFor(() => expect(rig.hosts).toHaveLength(1));
		await act(async () => rig.hosts[0]?.reauthenticate("urn:lugh:acr:phr"));
		expect(screen.getByRole("alert").textContent).toContain("Lir refused its token");
		expect(screen.getByRole("alert").textContent).toContain("urn:lugh:acr:phr");
		await expect(rig.hosts[0]?.accessToken()).rejects.toThrow("No token has been given");
		expect(rig.drawn()).toEqual(["screens at /c/east/lir"]);
		// Shown again with it, at the same address, as after a trip to Lugh.
		paste("second");
		await waitFor(() => expect(rig.hosts).toHaveLength(2));
		expect(await rig.hosts[1]?.accessToken()).toBe("second");
		expect(rig.drawn()).toEqual(["screens at /c/east/lir"]);
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("forgets every token from the bar, and the plugin goes with them", async () => {
		const rig = consoleAt("/c/east/lir");
		rig.show();
		paste("first");
		await waitFor(() => expect(rig.drawn()).toEqual(["screens at /c/east/lir"]));
		fireEvent.click(screen.getByRole("button", { name: "Forget tokens" }));
		expect(rig.unmounted).toEqual(["/c/east/lir"]);
		expect(screen.getByLabelText("Token for Lir")).toBeTruthy();
		expect(rig.navigation.left).toEqual([]);
	});
});
