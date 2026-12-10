//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The service's standalone root: the same screens, in the service's own page, with its own cookie.

import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { FIXTURE, screens } from "./screens.tsx";
import css from "./service.css?inline";

const sheet = new CSSStyleSheet();
sheet.replaceSync(css.replaceAll("ACCENT", FIXTURE.accent));
document.adoptedStyleSheets = [sheet];

const backend = { get: async (path: string) => (await fetch(path)).json() as Promise<unknown> };
createRoot(document.getElementById("root")!).render(<RouterProvider router={createBrowserRouter(screens(backend))} />);
