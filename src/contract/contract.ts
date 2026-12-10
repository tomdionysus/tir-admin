//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The plugin contract: everything a service's admin screens and the console know of each other. A
// plugin is one ES module, served by the service itself, whose default export is a Plugin. It
// carries its own React and its own styles; nothing but these types is shared.

// Raised only by a change that an older plugin or console could not live with.
export const CONTRACT = 1;

// Where every service serves its manifest, on its own origin.
export const MANIFEST_PATH = "/.well-known/tir-admin.json";

export type Manifest = {
	contract: number;
	// The service's release, for people to read.
	version: string;
	// The plugin module, as a path on the service's origin.
	entry: string;
};

export type PluginLog = {
	info(message: string): void;
	error(message: string, cause?: unknown): void;
};

// What the console gives a plugin. A service's standalone root supplies the same things its own way.
export type PluginHost = {
	// The path every one of the plugin's routes is under, with no trailing slash.
	basePath: string;
	// The service's origin: where the plugin sends its requests.
	apiBase: string;
	cluster: { id: string; title: string };
	// Who is signed on through the console; absent for a service that signs people on itself.
	account?: { name: string };
	// A current access token for this service alone. Ask for one for each request and keep none: the
	// console answers from memory while the token is good. Rejects when the sign-on has ended.
	accessToken(): Promise<string>;
	// Leave to sign on again, at `acr` when the service asked for more assurance, and come back to
	// the same address.
	reauthenticate(acr?: string): void;
	log: PluginLog;
};

// Draws the screens in `root` and answers how to take them away again.
export type Mount = (root: ShadowRoot, host: PluginHost) => () => void;

export type Plugin = { contract: number; mount: Mount };
