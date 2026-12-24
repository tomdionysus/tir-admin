//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Everything the console uses outside itself. Each has its real adapter in `adapters/` and its fake
// in `test/fakes/`; only the composition root, `main.tsx`, names the real ones.

import type { PluginLog } from "tir-admin-ui/contract";

export interface Clock {
	// Milliseconds since the epoch.
	now(): number;
}

export type HttpAnswer = { status: number; body: unknown };

// Requests that carry no cookie, each with a deadline of the adapter's own. They reject when nothing
// answered in time or the answer is not JSON.
export interface Http {
	// `token` is sent as a bearer token.
	getJson(url: string, token?: string): Promise<HttpAnswer>;
	postForm(url: string, form: Record<string, string>): Promise<HttpAnswer>;
}

// The address bar and the history.
export interface Navigation {
	readonly origin: string;
	// The path and the query of the present address.
	current(): { pathname: string; search: string };
	// Go to a path of the console, telling everyone who listens, the plugin's router included.
	go(path: string): void;
	replace(path: string): void;
	// Leave the console for another site.
	leave(url: string): void;
	subscribe(listener: () => void): () => void;
}

// What outlives the trip to Lugh and back, in this tab alone.
export interface TripStore {
	read(): string | undefined;
	write(value: string): void;
	clear(): void;
}

export interface Entropy {
	bytes(count: number): Uint8Array<ArrayBuffer>;
	sha256(text: string): Promise<Uint8Array<ArrayBuffer>>;
}

// Loads an ES module by its address.
export type ImportModule = (url: string) => Promise<unknown>;

export type Log = PluginLog;
