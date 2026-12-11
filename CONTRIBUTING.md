# Contributing

Work on `develop`; `main` changes only by merging. Releases are tagged `x.y.z`.

Before a change is offered, `npm run check` passes: types, unit tests, and the browser test.

## The rules

- **Inversion of control, by plain code.** A class or component is given what it uses. Only
  `src/main.tsx` makes the real things and only `src/adapters/` touches the browser. A test checks it.
- **The console administers nothing.** It talks to its own files, to Lugh, and to a service's
  manifest and plugin. Anything more belongs in a plugin.
- **The contract is small on purpose.** A change an older plugin could not live with raises its number.
- **Few dependencies.** The console ships React and a font. Prefer writing a little by hand.
- **Tests come with the code.** Time is injected and stepped, never slept. A fake behaves as the real
  thing is documented to, refusals included.
- **A test runs once.** No repeated runs, retries or loops over seeds to gain confidence. A race or a
  fault is found by reading, and shown by a test that forces it: red without the mend, green with it. If
  it cannot be forced, the missing seam is the work.
- **Documents state what is so now.** Plans go in `TODO/ACTIVE.md`, finished work in
  `TODO/COMPLETED.md`.

Tabs, double quotes, and the licence header on every source file. No emoji anywhere.
