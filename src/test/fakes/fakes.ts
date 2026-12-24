//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The fakes of every port. Time moves only when a test moves it.

import { createHash } from "node:crypto";
import type { Clock, Entropy, Http, HttpAnswer, Log, Navigation, TripStore } from "../../ports/ports.ts";

export class FakeClock implements Clock {
	#now = 1_000_000;

	now() {
		return this.#now;
	}

	advance(ms: number) {
		this.#now += ms;
	}
}

// Answers as `respond` says, and keeps what it was asked.
export class FakeHttp implements Http {
	readonly asked: { url: string; form?: Record<string, string>; token?: string }[] = [];
	respond: (url: string, form?: Record<string, string>, token?: string) => HttpAnswer | Promise<HttpAnswer>;

	constructor(respond: FakeHttp["respond"]) {
		this.respond = respond;
	}

	async getJson(url: string, token?: string) {
		this.asked.push({ url, ...(token === undefined ? {} : { token }) });
		return this.respond(url, undefined, token);
	}

	async postForm(url: string, form: Record<string, string>) {
		this.asked.push({ url, form });
		return this.respond(url, form);
	}
}

export class FakeNavigation implements Navigation {
	readonly origin = "https://console.test";
	readonly left: string[] = [];
	readonly #listeners = new Set<() => void>();
	#url: URL;

	constructor(path: string) {
		this.#url = new URL(path, this.origin);
	}

	current() {
		return { pathname: this.#url.pathname, search: this.#url.search };
	}

	go(path: string) {
		this.#url = new URL(path, this.origin);
		for (const listener of this.#listeners) listener();
	}

	replace(path: string) {
		this.go(path);
	}

	leave(url: string) {
		this.left.push(url);
	}

	subscribe(listener: () => void) {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	}
}

export class FakeTripStore implements TripStore {
	#value: string | undefined;

	read() {
		return this.#value;
	}

	write(value: string) {
		this.#value = value;
	}

	clear() {
		this.#value = undefined;
	}
}

// A different run of bytes each time, the same from one test run to the next.
export class FakeEntropy implements Entropy {
	#next = 0;

	bytes(count: number) {
		this.#next += 1;
		return new Uint8Array(count).fill(this.#next);
	}

	async sha256(text: string) {
		return new Uint8Array(createHash("sha256").update(text).digest());
	}
}

export class FakeLog implements Log {
	readonly infos: string[] = [];
	readonly errors: string[] = [];

	info(message: string) {
		this.infos.push(message);
	}

	error(message: string) {
		this.errors.push(message);
	}
}
