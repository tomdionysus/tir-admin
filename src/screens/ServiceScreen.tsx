//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// One service: signed on to its cluster first if it needs that, or given its token, then its plugin.

import { type FormEvent, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Notice } from "../components/Notice.tsx";
import type { Cluster, Service } from "../domain/registry.ts";
import { type Credentials, PluginFrame } from "../plugins/PluginFrame.tsx";
import type { PluginLoader } from "../plugins/pluginLoader.ts";
import type { Log, Navigation } from "../ports/ports.ts";
import type { LughSignOn } from "../signon/lughSignOn.ts";
import type { TokenSignIn } from "../signon/tokenSignIn.ts";

type Common = { navigation: Navigation; loader: PluginLoader; log: Log; cluster: Cluster; service: Service };
type Props = Common & { signOn?: LughSignOn; tokens?: TokenSignIn };

const messageOf = (cause: unknown) => (cause instanceof Error ? cause.message : String(cause));

export function ServiceScreen({ signOn, tokens, ...rest }: Props) {
	if (rest.service.scopes.length > 0 && signOn) return <SignedOnService {...rest} signOn={signOn} />;
	if (rest.service.scopes.length > 0 && tokens) return <TokenService {...rest} tokens={tokens} />;
	return <PluginFrame {...rest} />;
}

function SignedOnService({ signOn, ...rest }: Common & { signOn: LughSignOn }) {
	const { navigation, log, cluster, service } = rest;
	const { phase } = useSyncExternalStore(signOn.subscribe, signOn.state);
	const [failure, setFailure] = useState<string>();
	const credentials = useMemo<Credentials>(
		() => ({
			account: () => {
				const state = signOn.state();
				return state.phase === "out" ? undefined : { name: state.name };
			},
			accessToken: () => signOn.accessToken(service.scopes),
			reauthenticate: (acr, maxAge) => {
				const { pathname, search } = navigation.current();
				return signOn.renew(pathname + search, acr, maxAge);
			},
		}),
		[signOn, service, navigation],
	);

	const begin = () => {
		const { pathname, search } = navigation.current();
		signOn.begin(pathname + search).catch((cause: unknown) => {
			log.error(`${cluster.id}: signing on could not begin`, cause);
			setFailure("The browser could not begin the sign-on.");
		});
	};
	// Once, on arriving here signed out. `begin` reads the address as it is when it runs.
	useEffect(() => {
		if (phase === "out") begin();
	}, [phase, signOn]);

	if (failure !== undefined) return <Notice title="Not signed on" message={failure} />;
	if (phase === "out") return <p className="waiting">Signing on to {cluster.title}</p>;
	return (
		<>
			{phase === "ended" && (
				// The plugin stays as it is below: what is typed in it can still be read and copied.
				<div className="ended" role="alert">
					<span>Your sign-on to {cluster.title} has ended.</span>
					<button type="button" className="btn" onClick={begin}>
						Sign on again
					</button>
				</div>
			)}
			<PluginFrame {...rest} credentials={credentials} />
		</>
	);
}

function TokenService({ tokens, ...rest }: Common & { tokens: TokenSignIn }) {
	const { service } = rest;
	const state = useSyncExternalStore(tokens.subscribe, () => tokens.state(service.id));
	// Each token given shows the plugin afresh, at the same address, as coming back from Lugh does.
	const [given, setGiven] = useState(0);
	const credentials = useMemo<Credentials>(
		() => ({
			account: () => undefined,
			accessToken: () => tokens.accessToken(service.id),
			reauthenticate: async acr => tokens.drop(service.id, acr),
		}),
		[tokens, service],
	);
	const form = <TokenForm service={service} tokens={tokens} onGiven={() => setGiven(given + 1)} />;

	if (state.phase === "none") return <div className="token-ask">{form}</div>;
	return (
		<>
			{state.phase === "dropped" && (
				// The plugin stays as it is below until a token is given: what is typed in it can be copied.
				<div className="ended" role="alert">
					<span>
						{service.title} refused its token{state.acr === undefined ? "" : `, and asks for one signed on at ${state.acr}`}.
					</span>
					{form}
				</div>
			)}
			<PluginFrame key={given} {...rest} credentials={credentials} />
		</>
	);
}

function TokenForm({ service, tokens, onGiven }: { service: Service; tokens: TokenSignIn; onGiven: () => void }) {
	const [pasted, setPasted] = useState("");
	const [failure, setFailure] = useState<string>();
	const submit = (event: FormEvent) => {
		event.preventDefault();
		try {
			tokens.give(service.id, pasted);
		} catch (cause) {
			return setFailure(messageOf(cause));
		}
		setPasted("");
		setFailure(undefined);
		onGiven();
	};
	return (
		<form className="token-form" onSubmit={submit}>
			<label>
				Token for {service.title}
				<input type="password" autoComplete="off" spellCheck={false} value={pasted} onChange={event => setPasted(event.target.value)} />
			</label>
			<button type="submit" className="btn">
				Use this token
			</button>
			<p className="hint">Held in this tab alone until it is closed. Best short-lived, with {service.scopes.join(" ")} and nothing more.</p>
			{failure !== undefined && <p role="alert">{failure}</p>}
		</form>
	);
}
