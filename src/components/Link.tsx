//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// A link within the console: an ordinary anchor, so it can be opened in a new tab, whose plain click
// moves without a page load.

import type { MouseEvent, ReactNode } from "react";
import type { Navigation } from "../ports/ports.ts";

type Props = { navigation: Navigation; to: string; current?: boolean; className?: string; children: ReactNode };

export function Link({ navigation, to, current = false, className, children }: Props) {
	const follow = (event: MouseEvent) => {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		navigation.go(to);
	};
	return (
		<a href={to} className={className} aria-current={current ? "page" : undefined} onClick={follow}>
			{children}
		</a>
	);
}
