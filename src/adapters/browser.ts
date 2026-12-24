//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The real adapters: the browser itself. Nothing else in the console names any of it.

import type { Clock, Entropy, Http, HttpAnswer, ImportModule, Log, Navigation, TripStore } from "../ports/ports.ts";

export const systemClock: Clock = { now: () => Date.now() };

export class FetchHttp implements Http {
	readonly #deadlineMs: number;

	constructor(deadlineMs: number) {
		this.#deadlineMs = deadlineMs;
	}

	getJson(url: string, token?: string): Promise<HttpAnswer> {
		// Asked afresh each time, so that an upgraded service or registry is seen at the next load.
		return this.#send(url, { cache: "no-cache", ...(token === undefined ? {} : { headers: { Authorization: `Bearer ${token}` } }) });
	}

	postForm(url: string, form: Record<string, string>): Promise<HttpAnswer> {
		return this.#send(url, { method: "POST", body: new URLSearchParams(form) });
	}

	async #send(url: string, init: RequestInit): Promise<HttpAnswer> {
		const answer = await fetch(url, { ...init, credentials: "omit", redirect: "error", signal: AbortSignal.timeout(this.#deadlineMs) });
		const text = await answer.text();
		try {
			return { status: answer.status, body: JSON.parse(text) };
		} catch (cause) {
			// An error page need not be JSON; its status still says what happened.
			if (!answer.ok) return { status: answer.status, body: undefined };
			throw cause;
		}
	}
}

// A plugin runs its own router on the same history. A push of ours is announced as the browser
// announces its own moves, by `popstate`, so every router on the page hears of it.
export class BrowserNavigation implements Navigation {
	readonly #window: Window;

	constructor(window: Window) {
		this.#window = window;
	}

	get origin() {
		return this.#window.location.origin;
	}

	current() {
		const { pathname, search } = this.#window.location;
		return { pathname, search };
	}

	go(path: string) {
		this.#window.history.pushState(null, "", path);
		this.#window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
	}

	replace(path: string) {
		this.#window.history.replaceState(null, "", path);
		this.#window.dispatchEvent(new PopStateEvent("popstate", { state: null }));
	}

	// In place of the present page, so that Back does not return to a page that leaves again.
	leave(url: string) {
		this.#window.location.replace(url);
	}

	subscribe(listener: () => void) {
		this.#window.addEventListener("popstate", listener);
		return () => this.#window.removeEventListener("popstate", listener);
	}
}

export class SessionTripStore implements TripStore {
	readonly #storage: Storage;

	constructor(storage: Storage) {
		this.#storage = storage;
	}

	read() {
		return this.#storage.getItem("tir-admin.trip") ?? undefined;
	}

	write(value: string) {
		this.#storage.setItem("tir-admin.trip", value);
	}

	clear() {
		this.#storage.removeItem("tir-admin.trip");
	}
}

export const webEntropy: Entropy = {
	bytes: count => crypto.getRandomValues(new Uint8Array(count)),
	sha256: async text => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))),
};

export const importModule: ImportModule = url => import(/* @vite-ignore */ url);

export const consoleLog: Log = {
	info: message => console.info(message),
	error: (message, cause) => console.error(message, cause),
};
