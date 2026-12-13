//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The tokens of a cluster whose services are given them by hand: one for each service, pasted by the
// person, held in memory alone, so a reload forgets them. One the service refuses is dropped, and the
// person is asked for another, at the level the service asked for when it did.

import { SignOnError } from "./lughSignOn.ts";

export type TokenState = { phase: "none" } | { phase: "held" } | { phase: "dropped"; acr?: string };

// A bearer token as RFC 6750 writes it (b64token).
const BEARER = /^[A-Za-z0-9\-._~+/]+=*$/;
const NONE: TokenState = { phase: "none" };
const HELD: TokenState = { phase: "held" };

export class TokenSignIn {
	readonly #tokens = new Map<string, string>();
	readonly #states = new Map<string, TokenState>();
	readonly #listeners = new Set<() => void>();

	readonly state = (service: string): TokenState => this.#states.get(service) ?? NONE;

	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	};

	// What the person pasted, as the token for `service`: a whole Authorization header is taken too.
	give(service: string, pasted: string): void {
		const token = pasted.trim().replace(/^Bearer\s+/i, "");
		if (!BEARER.test(token)) throw new SignOnError("A bearer token is letters, digits and - . _ ~ + / alone, perhaps ending in =.");
		this.#tokens.set(service, token);
		this.#become(service, HELD);
	}

	accessToken(service: string): Promise<string> {
		const token = this.#tokens.get(service);
		return token === undefined ? Promise.reject(new SignOnError("No token has been given for this service.")) : Promise.resolve(token);
	}

	// The service refused the token, asking for `acr` when it gave one.
	drop(service: string, acr?: string): void {
		this.#tokens.delete(service);
		this.#become(service, acr === undefined ? { phase: "dropped" } : { phase: "dropped", acr });
	}

	forget(): void {
		this.#tokens.clear();
		this.#states.clear();
		for (const listener of this.#listeners) listener();
	}

	#become(service: string, state: TokenState) {
		this.#states.set(service, state);
		for (const listener of this.#listeners) listener();
	}
}
