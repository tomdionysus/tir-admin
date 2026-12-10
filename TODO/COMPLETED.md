# Tir Admin: completed work

## 2026-12-10: the proving spike and the console's structure

The design holds in headless Chromium, with the console, a stand-in Lugh and two fixture services on
four local origins and the content policy on: sign-on, deep addresses, plugin navigation and Back,
two releases with separate styles, a token cut to each service, step-up, sign-out, and the same
screens standalone.

Gate, on the maintainer's Mac: types clean; 66 unit tests; 6 browser tests; production build 235 kB
(73 kB compressed). The fixture's plugin, with its own React and router, is 111 kB compressed.

Proved by breaking it: the source rules on planted breaches (in their own test), and the refresh
queue (removing it fails the test of simultaneous requests).

Not proved: a real Lugh, a real service, Firefox or Safari.
