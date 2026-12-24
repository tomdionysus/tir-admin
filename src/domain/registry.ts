//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The registry: which clusters there are, how each signs people on, and which services' admin
// screens may be loaded. It comes from `config.json` beside the console, and it is also the list of
// origins trusted to run code in the console's page, so it is read strictly: anything unexpected is
// refused, with the place in the file.

// A service whose admin screens are a plugin, loaded into the console.
export type PluginService = {
	// The service's part of the address, and its name to people.
	id: string;
	title: string;
	origin: string;
	// The scopes its token is cut to by Lugh. None: the service signs people on itself.
	scopes: string[];
	// Further origins its plugin speaks to and draws from, beyond its own: another API of the same
	// service, or a system that is not Tir's. Code is still run only from `origin`.
	reaches: string[];
};

// A service not yet on Lugh: shown as a link to its own admin page, which signs people on in its own
// way. Nobody gives the console a token by pasting it, so the console loads nothing of it. With a null
// address it has no admin page yet: it is named, and there is nothing to open.
export type LinkedService = { id: string; title: string; standalone: string | null };

export type Service = PluginService | LinkedService;

export const isLinked = (service: Service): service is LinkedService => "standalone" in service;

export const pluginServices = (cluster: Cluster) => cluster.services.filter((service): service is PluginService => !isLinked(service));

// How the console gets a cluster's tokens: signed on at the cluster's Lugh, which knows the console as
// `clientId`. Built into the console and chosen here, never loaded from elsewhere, since whatever signs
// people on sees every token. There is no other kind: nobody signs in by pasting a token.
export type SignIn = { kind: "lugh"; issuer: string; clientId: string };

export type Cluster = {
	id: string;
	title: string;
	// Absent when every service here signs people on itself.
	signIn?: SignIn;
	services: Service[];
};

// `hosts` are what the content policy names in place of each service when the list is closed: origins,
// or every host under a domain, as `https://*.example.com`, with `:*` for any port.
export type Registry = { clusters: Cluster[]; hosts?: string[] };

export class RegistryError extends Error {}

type Fields = Record<string, unknown>;

function fields(value: unknown, where: string, allowed: string[]): Fields {
	if (typeof value !== "object" || value === null || Array.isArray(value)) throw new RegistryError(`${where} must be an object`);
	for (const key of Object.keys(value)) {
		if (!allowed.includes(key)) throw new RegistryError(`${where} has an unknown field "${key}"`);
	}
	return value as Fields;
}

function text(value: unknown, where: string): string {
	if (typeof value !== "string" || value.trim() === "") throw new RegistryError(`${where} must be text`);
	return value;
}

function identifier(value: unknown, where: string): string {
	const id = text(value, where);
	if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new RegistryError(`${where} must be lower-case letters, digits and "-"`);
	return id;
}

function list(value: unknown, where: string): unknown[] {
	if (!Array.isArray(value)) throw new RegistryError(`${where} must be a list`);
	return value;
}

// An https address, or http on this machine alone, for development.
function address(value: unknown, where: string): URL {
	const written = text(value, where);
	const url = URL.canParse(written) ? new URL(written) : undefined;
	if (!url) throw new RegistryError(`${where} is not an address`);
	const local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
	if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) throw new RegistryError(`${where} must be https`);
	if (url.username || url.password || url.search || url.hash) throw new RegistryError(`${where} must be a plain address`);
	return url;
}

function origin(value: unknown, where: string): string {
	const url = address(value, where);
	if (url.pathname !== "/") throw new RegistryError(`${where} must be an origin, with no path`);
	return url.origin;
}

function pattern(value: unknown, where: string): string {
	const written = text(value, where);
	// Checked as the origin it would be with its wildcards filled in.
	const filled = written.replace("://*.", "://any.").replace(/:\*$/, "");
	if (filled.includes("*")) throw new RegistryError(`${where} may have "*." before a domain and ":*" after it, and no other "*"`);
	origin(filled, where);
	if (written.endsWith("/")) throw new RegistryError(`${where} must not end in "/"`);
	return written;
}

// Whether a pattern lets in an origin, by the content policy's own rule: `*.` is one name or more, and
// a pattern with no port is the scheme's own port.
export function covers(host: string, reached: string): boolean {
	const url = new URL(reached);
	const [, scheme, name, port] = /^(https?:)\/\/(.+?)(?::(\*|\d+))?$/.exec(host) ?? [];
	if (name === undefined || url.protocol !== scheme) return false;
	const own = scheme === "https:" ? "443" : "80";
	const portFits = port === "*" || (port ?? own) === (url.port || own);
	return portFits && (name.startsWith("*.") ? url.hostname.endsWith(name.slice(1)) : url.hostname === name);
}

function distinct(ids: string[], where: string) {
	const twice = ids.find((id, index) => ids.indexOf(id) !== index);
	if (twice !== undefined) throw new RegistryError(`${where} names "${twice}" twice`);
}

function parseService(value: unknown, where: string): Service {
	if (typeof value === "object" && value !== null && "standalone" in value) {
		const from = fields(value, where, ["id", "title", "standalone"]);
		const standalone = from.standalone === null ? null : address(from.standalone, `${where}.standalone`).href;
		return { id: identifier(from.id, `${where}.id`), title: text(from.title, `${where}.title`), standalone };
	}
	const from = fields(value, where, ["id", "title", "origin", "scopes", "reaches"]);
	const scopes = list(from.scopes ?? [], `${where}.scopes`).map((scope, index) => {
		const name = text(scope, `${where}.scopes[${index}]`);
		if (/\s/.test(name)) throw new RegistryError(`${where}.scopes[${index}] must be one scope`);
		return name;
	});
	return {
		id: identifier(from.id, `${where}.id`),
		title: text(from.title, `${where}.title`),
		origin: origin(from.origin, `${where}.origin`),
		scopes,
		reaches: list(from.reaches ?? [], `${where}.reaches`).map((reached, index) => origin(reached, `${where}.reaches[${index}]`)),
	};
}

function parseCluster(value: unknown, where: string): Cluster {
	const from = fields(value, where, ["id", "title", "signIn", "services"]);
	const services = list(from.services, `${where}.services`).map((service, index) => parseService(service, `${where}.services[${index}]`));
	distinct(services.map(service => service.id), `${where}.services`);

	const cluster: Cluster = { id: identifier(from.id, `${where}.id`), title: text(from.title, `${where}.title`), services };
	if (from.signIn !== undefined) cluster.signIn = parseSignIn(from.signIn, `${where}.signIn`);
	const needy = pluginServices(cluster).find(service => service.scopes.length > 0);
	if (needy && !cluster.signIn) throw new RegistryError(`${where} needs "signIn", since "${needy.id}" has scopes`);
	return cluster;
}

function parseSignIn(value: unknown, where: string): SignIn {
	// The kind first: what else may be written depends on it.
	const kind = fields(value, where, Object.keys(value ?? {})).kind;
	if (kind === "token") throw new RegistryError(`${where}.kind must be "lugh"; nobody signs in by pasting a token`);
	if (kind !== "lugh") throw new RegistryError(`${where}.kind must be "lugh"`);
	const lugh = fields(value, where, ["kind", "issuer", "clientId"]);
	// Kept as it is written: the issuer is compared letter for letter with what Lugh says of itself.
	address(lugh.issuer, `${where}.issuer`);
	const issuer = text(lugh.issuer, `${where}.issuer`);
	if (issuer.endsWith("/")) throw new RegistryError(`${where}.issuer must not end in "/"`);
	return { kind, issuer, clientId: text(lugh.clientId, `${where}.clientId`) };
}

export function parseRegistry(value: unknown): Registry {
	const from = fields(value, "config.json", ["clusters", "hosts"]);
	const clusters = list(from.clusters, "clusters").map((cluster, index) => parseCluster(cluster, `clusters[${index}]`));
	distinct(clusters.map(cluster => cluster.id), "clusters");
	if (from.hosts === undefined) return { clusters };
	return { clusters, hosts: list(from.hosts, "hosts").map((host, index) => pattern(host, `hosts[${index}]`)) };
}

// `sign-on.json`, which anyone may read: the Lugh to sign on at before the list is given. Without one
// the list is open.
export function parseSignOn(value: unknown): SignIn | undefined {
	const { signIn } = fields(value, "sign-on.json", ["signIn"]);
	return signIn === undefined ? undefined : parseSignIn(signIn, "signIn");
}
