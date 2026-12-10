//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A service's admin screens, as a service would write them: one route table, which neither knows
// nor asks whether it runs standalone or in the console. What differs is the `Backend` it is given.

import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, type RouteObject, useParams, useSearchParams } from "react-router";

declare const __FIXTURE__: { title: string; version: string; accent: string };
export const FIXTURE = __FIXTURE__;

export type Backend = { get(path: string): Promise<unknown> };

function Answer({ backend, path }: { backend: Backend; path: string }) {
	const [text, setText] = useState("asking");
	useEffect(() => {
		let live = true;
		backend.get(path).then(
			body => live && setText(JSON.stringify(body)),
			(cause: unknown) => live && setText(`failed: ${String(cause)}`),
		);
		return () => {
			live = false;
		};
	}, [backend, path]);
	return <output>{text}</output>;
}

function Layout() {
	return (
		<div className="screens">
			<nav aria-label={FIXTURE.title}>
				<NavLink to="/" end>
					Overview
				</NavLink>
				<NavLink to="/items/7?sort=name">Item 7</NavLink>
				<NavLink to="/secrets">Secrets</NavLink>
			</nav>
			<Outlet />
		</div>
	);
}

function Item() {
	const { id } = useParams();
	const [query] = useSearchParams();
	return (
		<>
			<h1>
				Item {id} by {query.get("sort") ?? "nothing"}
			</h1>
			<Link to="/">Back to the overview</Link>
		</>
	);
}

export function screens(backend: Backend): RouteObject[] {
	return [
		{
			element: <Layout />,
			children: [
				{
					index: true,
					element: (
						<>
							<h1>
								{FIXTURE.title} {FIXTURE.version}
							</h1>
							<Answer backend={backend} path="/api/whoami" />
						</>
					),
				},
				{ path: "items/:id", element: <Item /> },
				{ path: "secrets", element: <Answer backend={backend} path="/api/secrets" /> },
				{ path: "*", element: <h1>No such screen</h1> },
			],
		},
	];
}
