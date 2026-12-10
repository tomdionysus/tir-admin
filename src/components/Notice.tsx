//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The one way the console says that something is not there or went wrong.

import type { ReactNode } from "react";

type Props = { title: string; message?: string; children?: ReactNode };

export function Notice({ title, message, children }: Props) {
	return (
		<section className="console-notice" role="alert">
			<h1>{title}</h1>
			{message !== undefined && <p>{message}</p>}
			{children}
		</section>
	);
}
