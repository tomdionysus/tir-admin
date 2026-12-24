//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Signing on to one cluster's Lugh, as a public client: the code flow with PKCE, and everything it
// gives held in memory alone. A reload forgets it, and costs one trip through Lugh, which has its
// own session and so asks nothing.
//
// Lugh has no audience per request: a token is narrowed to one service by its scopes, by a refresh.
// A refresh token is good once and using it twice ends the sign-on, so refreshes run one at a time.

import { SIGNED_ON } from "../domain/place.ts";
import type { Clock, Entropy, Http, HttpAnswer, Navigation, TripStore } from "../ports/ports.ts";

// `ended` is a sign-on that was good and is no longer: the page stays, and offers to renew it.
export type SignOnState = { phase: "out" } | { phase: "on"; name: string } | { phase: "ended"; name: string };

export class SignOnError extends Error {}

// What is remembered across the trip to Lugh, and until when.
export type Trip = { cluster: string; expires: number; state: string; nonce: string; verifier: string; returnTo: string; acr?: string; maxAge?: number; list?: unknown };

export type SignOnSettings = {
	cluster: string;
	issuer: string;
	clientId: string;
	// Every scope any of the cluster's services needs.
	scopes: string[];
	// A closed list, carried over each trip: the page that comes back could not read it again without
	// leaving once more.
	list?: unknown;
};

type Held = { token: string; goodUntil: number };
type Answer = { accessToken: string; lifetime: number; refreshToken: string; scopes: string[] | undefined; idToken: string | undefined };

// A token this near its end is not handed out.
const MARGIN_MS = 30_000;
// Asked again this soon for a sign-on just made, signing on is not the cure.
const FUTILE_MS = 30_000;
// Lugh's docs/oauth.md: an authorisation request waits 15 minutes on a sign-in, and its code then lives
// 60 seconds. A trip older than both cannot end well. This follows Lugh, if Lugh changes either.
const TRIP_MS = 16 * 60_000;

function base64url(bytes: Uint8Array): string {
	return btoa(String.fromCharCode(...bytes))
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");
}

function claimsOf(idToken: string): Record<string, unknown> {
	try {
		const payload = (idToken.split(".")[1] ?? "").replaceAll("-", "+").replaceAll("_", "/");
		const bytes = Uint8Array.from(atob(payload), character => character.charCodeAt(0));
		const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));
		if (typeof claims === "object" && claims !== null) return claims as Record<string, unknown>;
	} catch {
		// Said below.
	}
	throw new SignOnError("Lugh's ID token could not be read.");
}

export class LughSignOn {
	readonly #settings: SignOnSettings;
	readonly #http: Http;
	readonly #navigation: Navigation;
	readonly #trips: TripStore;
	readonly #entropy: Entropy;
	readonly #clock: Clock;

	#state: SignOnState = { phase: "out" };
	readonly #listeners = new Set<() => void>();
	#refreshToken = "";
	#idToken = "";
	#granted: string[] = [];
	#made: { at: number; acr: string | undefined; maxAge: number | undefined } | undefined;
	readonly #tokens = new Map<string, Held>();
	#queue: Promise<unknown> = Promise.resolve();

	constructor(settings: SignOnSettings, http: Http, navigation: Navigation, trips: TripStore, entropy: Entropy, clock: Clock) {
		this.#settings = settings;
		this.#http = http;
		this.#navigation = navigation;
		this.#trips = trips;
		this.#entropy = entropy;
		this.#clock = clock;
	}

	readonly state = (): SignOnState => this.#state;

	readonly subscribe = (listener: () => void): (() => void) => {
		this.#listeners.add(listener);
		return () => this.#listeners.delete(listener);
	};

	// Leaves for Lugh, to come back to `returnTo`, signed on at `acr` and within `maxAge` seconds when
	// they are given (RFC 9470's `acr_values` and `max_age`).
	async begin(returnTo: string, acr?: string, maxAge?: number): Promise<void> {
		const { cluster, issuer, clientId, scopes, list } = this.#settings;
		const random = (count: number) => base64url(this.#entropy.bytes(count));
		const trip: Trip = {
			cluster,
			expires: this.#clock.now() + TRIP_MS,
			state: random(16),
			nonce: random(16),
			verifier: random(32),
			returnTo,
			...(acr === undefined ? {} : { acr }),
			...(maxAge === undefined ? {} : { maxAge }),
			...(list === undefined ? {} : { list }),
		};
		const query = new URLSearchParams({
			response_type: "code",
			client_id: clientId,
			redirect_uri: this.#navigation.origin + SIGNED_ON,
			scope: ["openid", "profile", "offline_access", ...scopes].join(" "),
			state: trip.state,
			nonce: trip.nonce,
			code_challenge: base64url(await this.#entropy.sha256(trip.verifier)),
			code_challenge_method: "S256",
		});
		if (acr !== undefined) query.set("acr_values", acr);
		if (maxAge !== undefined) query.set("max_age", String(maxAge));
		// Together, so that if two begin at once the trip remembered is the one that is made.
		this.#trips.write(JSON.stringify(trip));
		this.#navigation.leave(`${issuer}/oauth2/authorize?${query}`);
	}

	// As `begin`, for a service that refused its token. One that refuses a sign-on just made, and asks
	// for no assurance but what that one asked for, would send the browser round for ever: that is an
	// error, not another trip. A sign-on is known to be recent only when its trip asked Lugh for that:
	// one that did not may have come back on a session that is hours old.
	async renew(returnTo: string, acr?: string, maxAge?: number): Promise<void> {
		const made = this.#made;
		const age = made ? this.#clock.now() - made.at : Infinity;
		const recent = maxAge === undefined || (made?.maxAge !== undefined && made.maxAge <= maxAge && age <= maxAge * 1000);
		if (this.#state.phase === "on" && made && (acr === undefined || acr === made.acr) && recent && age < FUTILE_MS) {
			throw new SignOnError(
				acr !== undefined
					? "The service asks for a stronger sign-on, and the one just made for it did not satisfy it."
					: maxAge !== undefined
						? "The service asks for a more recent sign-on, and the one just made for it did not satisfy it."
						: "The service does not accept the sign-on just made.",
			);
		}
		await this.begin(returnTo, acr, maxAge);
	}

	// Back from Lugh, with what it put in the address.
	async complete(trip: Trip, answer: URLSearchParams): Promise<void> {
		const { issuer, clientId } = this.#settings;
		if (answer.get("state") !== trip.state) throw new SignOnError("This sign-on is not the one this tab began.");
		if (answer.get("iss") !== issuer) throw new SignOnError("This sign-on was answered by another issuer.");
		const refusal = answer.get("error");
		if (refusal !== null) throw new SignOnError(`Lugh refused the sign-on: ${answer.get("error_description") ?? refusal}`);

		const got = await this.#token({
			grant_type: "authorization_code",
			code: answer.get("code") ?? "",
			redirect_uri: this.#navigation.origin + SIGNED_ON,
			code_verifier: trip.verifier,
		});
		// The ID token came straight from the issuer over TLS, so its signature adds nothing (OpenID
		// Connect Core 3.1.3.7); the nonce says it was made for this trip.
		const claims = claimsOf(got.idToken ?? "");
		const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
		if (claims.iss !== issuer || !audience.includes(clientId) || claims.nonce !== trip.nonce) {
			throw new SignOnError("Lugh's ID token is not for this sign-on.");
		}

		this.#refreshToken = got.refreshToken;
		this.#idToken = got.idToken ?? "";
		this.#granted = got.scopes ?? this.#settings.scopes;
		this.#made = { at: this.#clock.now(), acr: trip.acr, maxAge: trip.maxAge };
		this.#tokens.clear();
		const name = [claims.name, claims.preferred_username, claims.sub].find(each => typeof each === "string" && each !== "");
		this.#become({ phase: "on", name: String(name ?? "") });
	}

	granted(scope: string): boolean {
		return this.#granted.includes(scope);
	}

	// A token for a service that needs `scopes`, and good for no other.
	accessToken(scopes: string[]): Promise<string> {
		const turn = this.#queue.then(() => this.#narrowed(scopes));
		this.#queue = turn.catch(() => undefined);
		return turn;
	}

	// Ends the sign-on here and at Lugh, which sends the browser back to the console. A trip whose page
	// load was stopped may have left its record.
	signOut(): void {
		this.#trips.clear();
		const { issuer, clientId } = this.#settings;
		const query = new URLSearchParams({
			id_token_hint: this.#idToken,
			client_id: clientId,
			post_logout_redirect_uri: `${this.#navigation.origin}/`,
		});
		this.#navigation.leave(`${issuer}/oauth2/logout?${query}`);
	}

	async #narrowed(scopes: string[]): Promise<string> {
		if (this.#state.phase !== "on") throw new SignOnError("The sign-on has ended.");
		// Lugh spends the refresh token before it looks at the scopes, so none it did not grant is asked.
		const held = scopes.filter(scope => this.#granted.includes(scope));
		if (held.length === 0) throw new SignOnError("This account has no access to this service.");
		const key = held.join(" ");
		const known = this.#tokens.get(key);
		if (known && known.goodUntil > this.#clock.now()) return known.token;

		const got = await this.#token({ grant_type: "refresh_token", refresh_token: this.#refreshToken, scope: key });
		this.#refreshToken = got.refreshToken;
		this.#tokens.set(key, { token: got.accessToken, goodUntil: this.#clock.now() + got.lifetime - MARGIN_MS });
		return got.accessToken;
	}

	async #token(form: Record<string, string>): Promise<Answer> {
		let answer: HttpAnswer;
		try {
			answer = await this.#http.postForm(`${this.#settings.issuer}/oauth2/token`, { ...form, client_id: this.#settings.clientId });
		} catch (cause) {
			throw new SignOnError("Lugh did not answer.", { cause });
		}
		const body = (typeof answer.body === "object" && answer.body !== null ? answer.body : {}) as Record<string, unknown>;
		if (answer.status !== 200) {
			if (body.error === "invalid_grant" && this.#state.phase === "on") this.#become({ phase: "ended", name: this.#state.name });
			throw new SignOnError(`Lugh gave no token: ${String(body.error_description ?? body.error ?? answer.status)}`);
		}
		const { access_token: accessToken, expires_in: lifetime, refresh_token: refreshToken, scope, id_token: idToken } = body;
		if (typeof accessToken !== "string" || typeof lifetime !== "number" || typeof refreshToken !== "string") {
			throw new SignOnError("Lugh's answer has no access token, lifetime or refresh token.");
		}
		return {
			accessToken,
			lifetime: lifetime * 1000,
			refreshToken,
			scopes: typeof scope === "string" ? scope.split(" ") : undefined,
			idToken: typeof idToken === "string" ? idToken : undefined,
		};
	}

	#become(state: SignOnState) {
		this.#state = state;
		for (const listener of this.#listeners) listener();
	}
}
