//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A stand-in list sorted, filtered and searched whole, as docs/admin-api.md ("Lists") has every list
// be: sort=a,-b with the last tie broken by id, a field whose values the contract lists in that order
// and a null after every value either way; filter[f]=v,w and filter[f][gt|gte|lt|lte]=n; q over the
// text fields, case ignored. Anything else is invalid.

// A field the list sorts and filters by: its kind, and for a listed one its values in their order.
export type Field = { kind: "string" | "number" | "boolean"; listed?: readonly string[] };

type Item = Record<string, unknown>;

const RANGE = ["gt", "gte", "lt", "lte"] as const;

// The items in the order and under the filters the query asks for, or why the query is invalid.
export function listed<T extends Item>(items: readonly T[], fields: Readonly<Record<string, Field>>, params: URLSearchParams): T[] | { invalid: string } {
	let out = [...items];
	for (const [key, value] of params) {
		if (!key.startsWith("filter")) continue;
		const named = /^filter\[([^\]]+)\](?:\[([a-z]+)\])?$/.exec(key);
		if (!named) return { invalid: `${key} is not a filter` };
		const [, name = "", op] = named;
		const field = fields[name];
		if (!field) return { invalid: `the list does not filter by ${name}` };
		if (op === undefined) {
			const wanted = value.split(",");
			out = out.filter(item => item[name] !== null && wanted.includes(String(item[name])));
			continue;
		}
		const bound = Number(value);
		if (!(RANGE as readonly string[]).includes(op) || field.kind !== "number" || value === "" || !Number.isFinite(bound)) return { invalid: `${key}=${value} is not a range of a number` };
		out = out.filter(item => typeof item[name] === "number" && passes(op, item[name], bound));
	}

	const q = params.get("q")?.toLowerCase() ?? "";
	if (q) out = out.filter(item => Object.entries(fields).some(([name, field]) => field.kind === "string" && typeof item[name] === "string" && item[name].toLowerCase().includes(q)));

	const sort = params.get("sort");
	const keys = sort === null ? [] : sort.split(",");
	for (const key of keys) if (!fields[key.replace(/^-/, "")]) return { invalid: `the list does not sort by ${key || "nothing"}` };
	if (!keys.some(key => key.replace(/^-/, "") === "id")) keys.push("id");
	return out.sort((a, b) => {
		for (const key of keys) {
			const name = key.replace(/^-/, "");
			const order = compare(a[name], b[name], fields[name]?.listed, key.startsWith("-"));
			if (order !== 0) return order;
		}
		return 0;
	});
}

function passes(op: string, value: number, bound: number): boolean {
	if (op === "gt") return value > bound;
	if (op === "gte") return value >= bound;
	if (op === "lt") return value < bound;
	return value <= bound;
}

// Two values of a field, a null after every value whichever way the field is sorted.
function compare(x: unknown, y: unknown, listed: readonly string[] | undefined, descending: boolean): number {
	if (x === null || x === undefined || y === null || y === undefined) return (x ?? null) === (y ?? null) ? 0 : x === null || x === undefined ? 1 : -1;
	const a = listed ? listed.indexOf(String(x)) : x;
	const b = listed ? listed.indexOf(String(y)) : y;
	const order = (a as number | string | boolean) < (b as number | string | boolean) ? -1 : (a as number | string | boolean) > (b as number | string | boolean) ? 1 : 0;
	return descending ? -order : order;
}

// What of a list's query its cursor carries: its sort, filters and search, in a fixed order.
export function carried(params: URLSearchParams): string {
	const kept = [...params].filter(([key]) => key !== "cursor" && key !== "limit");
	return new URLSearchParams(kept.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))).toString();
}
