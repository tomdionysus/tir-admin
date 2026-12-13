//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A service's admin screens, as a service would write them: one route table, which asks the library's
// contexts for its service and so does not know how it is reached. `embedded` only tells the shell
// which of its parts the console already draws; `copy` is the root's way to the clipboard. The
// library's shared screens, the Overview and Dannan's, sit beside its own.

import { useState } from "react";
import { Link, Outlet, type RouteObject, useParams, useSearchParams } from "react-router";
import { AdminShell, ApiClient, type Copy, DataTable, dannanRoutes, dannanSections, errorOf, Messages, Overview as SharedOverview, SecretOnce, useAct, useApi, useConfirm, useEvents, useLoad, visible } from "tir-admin-ui";

declare const __FIXTURE__: { id: string; title: string; version: string; accent: string };
export const FIXTURE = __FIXTURE__;

type Client = { id: string; name: string };

export class FixtureApi extends ApiClient {
	ask = async (path: string) => (await this.send<unknown>("GET", path)).value;
	scopes = async () => (await this.send<{ scopes: string[] }>("GET", "/api/v1/whoami")).value.scopes;
	note = () => this.send<{ text: string }>("GET", "/api/v1/note");
	setNote = (text: string, etag: string) => this.change("PUT", "/api/v1/note", { text }, etag);
	addToNote = (more: string, etag: string) => this.change("PATCH", "/api/v1/note", { more }, etag);
	clearNote = (etag: string) => this.change("DELETE", "/api/v1/note", undefined, etag);
	clients = async () => (await this.send<{ items: Client[]; next: string | null }>("GET", "/api/v1/clients")).value.items;
	newSecret = async (id: string) => (await this.send<{ secret: string }>("POST", `/api/v1/clients/${id}/secret`)).value.secret;
	events = () => `${this.base}/api/v1/events`;
}

const SECTIONS = [
	{ to: "/", label: "Overview" },
	{ to: "/items/7?sort=name", label: "Item 7" },
	{ to: "/note", label: "Note" },
	{ to: "/clients", label: "Clients" },
	{ to: "/secrets", label: "Secrets" },
	{ to: "/status", label: "Status" },
	...dannanSections(FIXTURE.id).map(section => ({ ...section, to: `/${section.to}` })),
];

// The sections shown are those the person's scopes reach, as the service says them; none that need a
// scope until it has answered.
function Layout({ embedded }: { embedded: boolean }) {
	const api = useApi<FixtureApi>();
	const { value } = useLoad(() => api.scopes(), [api]);
	const scopes = value ?? [];
	return (
		<AdminShell embedded={embedded} brand={FIXTURE.title} sections={visible(SECTIONS, scopes)} scopes={scopes} account={{ name: "Standalone" }}>
			<Outlet />
		</AdminShell>
	);
}

function Page({ title, children }: { title: string; children?: React.ReactNode }) {
	return (
		<div className="page">
			<div className="page-header">
				<h2>{title}</h2>
			</div>
			{children}
		</div>
	);
}

function Answer({ path }: { path: string }) {
	const api = useApi<FixtureApi>();
	const { value, error } = useLoad(() => api.ask(path), [api, path]);
	return <output>{error ? `failed: ${error}` : JSON.stringify(value ?? "asking")}</output>;
}

function Overview() {
	const api = useApi<FixtureApi>();
	const [count, setCount] = useState(0);
	const { connected } = useEvents<{ count: number }>(api.events(), event => setCount(event.count));
	return (
		<Page title={`${FIXTURE.title} ${FIXTURE.version}`}>
			<Answer path="/api/v1/whoami" />
			<p>{connected ? `Events up, ${count} heard` : "Events down"}</p>
		</Page>
	);
}

function Item() {
	const { id } = useParams();
	const [query] = useSearchParams();
	return (
		<Page title={`Item ${id} by ${query.get("sort") ?? "nothing"}`}>
			<Link to="/">Back to the overview</Link>
		</Page>
	);
}

// Something versioned: changed only with the ETag it was read with.
function Note() {
	const api = useApi<FixtureApi>();
	const { value, error, reload } = useLoad(() => api.note(), [api]);
	const [failure, setFailure] = useState<string>();
	const etag = value?.etag ?? "";
	const change = (made: Promise<void>) => void made.then(reload).catch((cause: unknown) => setFailure(errorOf(cause)));
	return (
		<Page title="Note">
			<output>{failure ?? error ?? (value?.value.text === "" ? "nothing written" : value?.value.text)}</output>
			<button type="button" className="btn" onClick={() => change(api.setNote(`${value?.value.text}!`, etag))}>
				Change
			</button>
			<button type="button" className="btn" onClick={() => change(api.addToNote(" and more", etag))}>
				Add
			</button>
			<button type="button" className="btn" onClick={() => change(api.clearNote(etag))}>
				Clear
			</button>
		</Page>
	);
}

// A table whose rows open in place, and a change that is asked about first and answers a secret once.
function Clients() {
	const api = useApi<FixtureApi>();
	const { value, error: loadError } = useLoad(() => api.clients(), [api]);
	const [open, setOpen] = useState<string>();
	const [secret, setSecret] = useState<string>();
	const { act, error, message, busy } = useAct();
	const { ask, dialog } = useConfirm();
	const replace = async ({ id }: Client) => setSecret(await api.newSecret(id));
	return (
		<Page title="Clients">
			<Messages {...(loadError && { loadError })} error={error} message={message} />
			<SecretOnce label="The new secret" secret={secret} onDone={() => setSecret(undefined)} />
			<DataTable
				label="Clients"
				columns={[{ key: "name", label: "Name", sortBy: client => client.name }]}
				rows={value}
				rowKey={client => client.id}
				onRowClick={client => setOpen(open === client.id ? undefined : client.id)}
				expanded={client =>
					client.id === open && (
						<button type="button" className="btn" disabled={busy} onClick={() => ask("Replace the secret", <p>The old one stops working.</p>, "Replace", () => void act(() => replace(client), "Replaced"))}>
							New secret
						</button>
					)
				}
			/>
			{dialog}
		</Page>
	);
}

export function screens(embedded: boolean, copy: Copy): RouteObject[] {
	return [
		{
			element: <Layout embedded={embedded} />,
			children: [
				{ index: true, element: <Overview /> },
				{ path: "items/:id", element: <Item /> },
				{ path: "note", element: <Note /> },
				{ path: "clients", element: <Clients /> },
				{ path: "status", element: <SharedOverview service={FIXTURE.id} copy={copy} dannan /> },
				...dannanRoutes(FIXTURE.id, { copy }),
				{
					path: "secrets",
					element: (
						<Page title="Secrets">
							<Answer path="/api/v1/secrets" />
						</Page>
					),
				},
				{
					path: "refused",
					element: (
						<Page title="Refused">
							<Answer path="/api/v1/refused" />
						</Page>
					),
				},
				{ path: "*", element: <Page title="No such screen" /> },
			],
		},
	];
}
