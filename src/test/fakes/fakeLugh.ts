//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// Lugh's authorisation server as its docs/oauth.md describes it, as far as the console uses it: one
// public client, one person already signed in. It has no transport, so the unit tests call it and
// the spike serves it. It is strict where Lugh is, and it signs nothing.

import { createHash } from "node:crypto";
import type { HttpAnswer } from "../../ports/ports.ts";

type Code = { challenge: string; redirectUri: string; nonce: string; scopes: string[]; acr: string | null };
type Access = { scopes: string[]; expires: number; acr: string | null };

export type FakeLughSettings = {
	issuer: string;
	clientId: string;
	redirectUri: string;
	// What the application may ask for, and what the person signed in may have of it.
	registered: string[];
	permitted: string[];
	name: string;
	lifetime: number;
	now: () => number;
};

const refused = (error: string, description: string): HttpAnswer => ({ status: 400, body: { error, error_description: description } });

export class FakeLugh {
	readonly settings: FakeLughSettings;
	#count = 0;
	#ended = false;
	#family: { scopes: string[]; current: string; acr: string | null } | undefined;
	readonly #codes = new Map<string, Code>();
	readonly #access = new Map<string, Access>();

	constructor(settings: FakeLughSettings) {
		this.settings = settings;
	}

	// Ends the person's refresh tokens, as ending their session does.
	endSession() {
		this.#ended = true;
	}

	// Where an authorisation request sends the browser.
	authorize(query: URLSearchParams): string {
		const { issuer, clientId, redirectUri, registered, permitted } = this.settings;
		if (query.get("client_id") !== clientId || query.get("redirect_uri") !== redirectUri) throw new Error("refused on a page of Lugh's");
		const back = (fields: Record<string, string>) => `${redirectUri}?${new URLSearchParams({ ...fields, state: query.get("state") ?? "", iss: issuer })}`;

		const scopes = (query.get("scope") ?? "").split(" ");
		const unknown = scopes.find(scope => !registered.includes(scope));
		if (unknown !== undefined) return back({ error: "invalid_scope", error_description: `not this client's scope: ${unknown}` });
		const challenge = query.get("code_challenge");
		const nonce = query.get("nonce");
		if (query.get("response_type") !== "code" || query.get("code_challenge_method") !== "S256" || !challenge || !nonce || !query.get("state")) {
			return back({ error: "invalid_request", error_description: "PKCE with S256, a state and a nonce are required" });
		}

		const code = this.#make("code");
		this.#ended = false;
		this.#codes.set(code, { challenge, redirectUri, nonce, scopes: scopes.filter(scope => permitted.includes(scope)), acr: query.get("acr_values") });
		return back({ code });
	}

	token(form: Record<string, string>): HttpAnswer {
		if (form.client_id !== this.settings.clientId) return refused("invalid_client", "no such client");
		if (form.grant_type === "authorization_code") return this.#redeem(form);
		if (form.grant_type === "refresh_token") return this.#refresh(form);
		return refused("unsupported_grant_type", "not offered");
	}

	// What an access token says, while it is good.
	introspect(token: string): Access | undefined {
		const access = this.#access.get(token);
		return access && access.expires > this.settings.now() ? access : undefined;
	}

	#redeem(form: Record<string, string>): HttpAnswer {
		const code = this.#codes.get(form.code ?? "");
		this.#codes.delete(form.code ?? "");
		const challenge = createHash("sha256").update(form.code_verifier ?? "").digest("base64url");
		if (!code || code.redirectUri !== form.redirect_uri || code.challenge !== challenge) return refused("invalid_grant", "the code is not good");
		this.#family = { scopes: code.scopes, current: this.#make("refresh"), acr: code.acr };
		const { issuer, clientId, name } = this.settings;
		const claims = { iss: issuer, aud: clientId, sub: "person-1", nonce: code.nonce, name };
		const idToken = `${Buffer.from('{"typ":"JWT"}').toString("base64url")}.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.unsigned`;
		return this.#answer(code.scopes, { id_token: idToken });
	}

	#refresh(form: Record<string, string>): HttpAnswer {
		const family = this.#family;
		if (!family || this.#ended) return refused("invalid_grant", "the session has ended");
		if (form.refresh_token !== family.current) {
			this.#family = undefined;
			return refused("invalid_grant", "the refresh token was used before");
		}
		// As Lugh does: the token is spent before the scopes are looked at.
		family.current = this.#make("refresh");
		const asked = form.scope ? form.scope.split(" ") : family.scopes;
		const beyond = asked.find(scope => !family.scopes.includes(scope));
		if (beyond !== undefined) return refused("invalid_scope", `this grant does not hold ${beyond}`);
		return this.#answer(asked, {});
	}

	#answer(scopes: string[], more: Record<string, string>): HttpAnswer {
		const { lifetime, now } = this.settings;
		const token = this.#make("access");
		this.#access.set(token, { scopes, expires: now() + lifetime * 1000, acr: this.#family?.acr ?? null });
		return {
			status: 200,
			body: { access_token: token, token_type: "Bearer", expires_in: lifetime, refresh_token: this.#family?.current, scope: scopes.join(" "), ...more },
		};
	}

	#make(kind: string) {
		this.#count += 1;
		return `${kind}-${this.#count}`;
	}
}
