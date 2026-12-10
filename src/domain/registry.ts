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

export type Service = {
	// The service's part of the address, and its name to people.
	id: string;
	title: string;
	origin: string;
	// The Lugh scopes its token is cut to. None: the service signs people on itself.
	scopes: string[];
};

export type Cluster = {
	id: string;
	title: string;
	// How the cluster's Lugh knows the console; absent when no service here uses Lugh.
	lugh?: { issuer: string; clientId: string };
	services: Service[];
};

export type Registry = { clusters: Cluster[] };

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

function distinct(ids: string[], where: string) {
	const twice = ids.find((id, index) => ids.indexOf(id) !== index);
	if (twice !== undefined) throw new RegistryError(`${where} names "${twice}" twice`);
}

function parseService(value: unknown, where: string): Service {
	const from = fields(value, where, ["id", "title", "origin", "scopes"]);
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
	};
}

function parseCluster(value: unknown, where: string): Cluster {
	const from = fields(value, where, ["id", "title", "lugh", "services"]);
	const services = list(from.services, `${where}.services`).map((service, index) => parseService(service, `${where}.services[${index}]`));
	distinct(services.map(service => service.id), `${where}.services`);

	const cluster: Cluster = { id: identifier(from.id, `${where}.id`), title: text(from.title, `${where}.title`), services };
	if (from.lugh !== undefined) {
		const lugh = fields(from.lugh, `${where}.lugh`, ["issuer", "clientId"]);
		// Kept as it is written: the issuer is compared letter for letter with what Lugh says of itself.
		address(lugh.issuer, `${where}.lugh.issuer`);
		const issuer = text(lugh.issuer, `${where}.lugh.issuer`);
		if (issuer.endsWith("/")) throw new RegistryError(`${where}.lugh.issuer must not end in "/"`);
		cluster.lugh = { issuer, clientId: text(lugh.clientId, `${where}.lugh.clientId`) };
	}
	const needy = services.find(service => service.scopes.length > 0);
	if (needy && !cluster.lugh) throw new RegistryError(`${where} needs "lugh", since "${needy.id}" has scopes`);
	return cluster;
}

export function parseRegistry(value: unknown): Registry {
	const from = fields(value, "config.json", ["clusters"]);
	const clusters = list(from.clusters, "clusters").map((cluster, index) => parseCluster(cluster, `clusters[${index}]`));
	distinct(clusters.map(cluster => cluster.id), "clusters");
	return { clusters };
}
