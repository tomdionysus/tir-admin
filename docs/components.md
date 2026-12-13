# The shared screens every plugin shows

What `tir-admin-ui` gives every plugin over the routes of [admin-api.md](admin-api.md) that every
service answers: one `Overview`, and the Dannan screens of a service on Dannan. This is their contract:
the library's own session builds and tags them to it, and this repository's tests hold the console to it.
A plugin draws them; it writes none of its own for these routes.

## How they are used

Each reads through the `ApiClient` in `ApiContext`, as every screen of a plugin does, so a plugin
hosted in the console and the same screens standalone behave alike. None takes a token, a fetch or an
address. Each is a route object for the plugin's own router, so the plugin chooses where they sit.
Each is given the service's name, which is not the cluster's `id`, to name the scope a 403 lacks, and
may be given `copy`, the plugin's way to the clipboard from its root; without it an address or id is
plain text with no button:

```tsx
import { dannanRoutes, dannanSections, Overview } from "tir-admin-ui";

const routes = [
	{ index: true, element: <Overview service="lir" copy={copyText} /> },
	...dannanRoutes("lir", { copy: copyText }), // "dannan/members", "dannan/peers", "dannan/partition", "dannan/clock"
	// the service's own routes
];
const sections = [{ to: "", label: "Overview" }, ...dannanSections("lir"), /* its own */];
```

`dannanSections(service)` gives the four screens' `Section`s, each with
`scope: ["<service>:read", "<service>:admin"]`: a `Section`'s scope is one scope or a list of which any
one will do, as the service takes either for a reading. So `visible()` hides them from a person who
holds neither. A service that is not on Dannan uses neither.

## States, the same in each

- **Reading**: nothing is drawn but a quiet line saying what is being read; no empty table, no zero.
- **Read**: the answer, as below.
- **Refused**: a 403 says, in the screen's place, "Your scopes include neither `<service>:read` nor
  `<service>:admin`, one of which reading {what it reads} needs."
- **Failed**: any other error, a 401 included (the `ApiClient` has already asked the host to sign on
  again), by its `message` from the body, with "Try again", which reads again.
  The screen keeps nothing from a reading before.
- An answer that is not the shape below is a failure, saying which field: the screens read the JSON
  strictly, an unknown field excepted (a newer service may add one). A known field holding a value of
  the right type that this page does not list (a new state, say) is drawn plain, not refused.
- Every value from the service is text in the page, never markup; an address or id has a copy button
  when `copy` is given.

Nothing polls. Each screen has "Read again" in its heading, and reads afresh when it is opened.

A list screen asks the service for another order, search or filter, never reorders or filters a page
itself. While it reads, the rows shown stay in view, marked `aria-busy`. A read another has replaced is
ended (`load(cursor, query, signal)` passes the signal to `ApiClient.read(path, signal)`), and only
the last answer is drawn. The find box waits for a pause in typing by the timer the plugin's root puts
in `TimerContext` (300 ms); without one each key asks.

## Overview

Over `GET /api/v1/whoami`, `GET /api/v1/node` and `GET /api/v1/cluster`, read at once, each drawn as
it arrives and failing alone: a node that answers and a cluster that does not shows the node.

- **You**: `name`, or `subject` when there is no name; `subject` beneath; the scopes in force, each
  as a tag.
- **This node**: `id`, `version`, uptime as "3 d 4 h" (from `uptime_s`), and each check as a
  `StatusPill` (`ok` true `good`, false `bad`) with its name and, when given, its `detail`.
- **The cluster**: `id`, then a `DataTable` of members (id, address, state, version), paged with
  `useCursorPages` and `?limit=50`. `state` is a `StatusPill`: `up` good, `leaving` warn, `down` bad,
  `joining` unknown; any other value plain. The member that is this node is marked "this node".
- With `dannan` set (`<Overview service="lir" dannan />`), a fourth panel: the partition reading and whether the
  clock issues, as on the two screens below, each linking to its screen.

## The Dannan screens

Each says above its table that it is the reading of the node that answered, naming it (from
`/api/v1/node`), not the cluster's.

**Members** (`dannan/members`, `GET /api/v1/dannan/members`, paged, `?limit=50`): a `DataTable` with
id, state, vote, reachable, absent for, path class, failure domain, capabilities and incarnation.

- `state`: `present` good, `draining` warn, `silent` bad, `departed` unknown.
- `absent_for_ms` as a duration ("4 m 12 s"), blank while reachable; `null` record fields blank.
- `capabilities` as tags; a `bit:N` is shown as it came.
- In the service's order, asked for as `sort=state,id` (silent first, then draining, departed, present).
  A column header asks the service for its field's order, and again for the reverse; the find box asks
  for `q` once typing pauses; a State choice asks for `filter[state]`. So each holds across every page,
  not only the one shown. Every column sorts but capabilities.

**Peers** (`dannan/peers`, `GET /api/v1/dannan/peers`, paged): this node's `path_class` in the
heading, then a `DataTable` of id, direct, inbound capable, control lane, data lane and round trip.

- A lane `null` is "no route" in `bad`; `relayed` is `warn`; `ordinary` and `punched` are `good`.
- `rtt_ms` as "18 ms"; `null` blank.
- A column header (id, direct, inbound capable, round trip) and the find box ask the service, as on
  Members.

**Partition** (`dannan/partition`, `GET /api/v1/dannan/partition`): the reading, large, as a
`StatusPill`: `whole` good, `majority` warn, `minority` bad, `leaving` unknown. Beneath: "This node
may act for the cluster" when `majority` is true, else "This node acts for nobody"; the counts
(members, voting, reachable of voting); and the unreachable, departed and draining, each a list of ids,
left out when empty. `read_unix_ms` is shown as the time of the reading.

**Clock** (`dannan/clock`, `GET /api/v1/dannan/clock`): "Issues timestamps" `good`, or "Issues no
timestamps" `bad` with the reason: `out_of_bounds` "its clock is more than {offset_bound_ms} ms from
most of the cluster's", `ahead` "its last timestamp is more than {max_ahead_ms} ms ahead of its clock".
Then a `DataTable` of offsets (id, offset as "+3 ms" or "-3 ms"), largest absolute offset first, an offset past the
bound in `bad`; and the three counters, plainly, under "Counters".

## The tests that hold them to this

The console's tests serve these routes from the stand-in services (`spike/servers/stack.ts`), from the
shapes in admin-api.md, and check them there (`spike/e2e/apiShape.test.ts`), the Lists rules of sort, filter, search and cursor included. The
stand-in plugin draws
the Overview at `status` and the Dannan screens at their paths, its sections passed through `visible()`
with the scopes `whoami` answers, and `spike/e2e/shared.test.ts` reads each screen's states in all three
browsers, making a reading other than the stand-in's own in the browser from the service's real answer:

1. Overview: you, this node and the cluster are shown; a failing cluster leaves the other two drawn.
2. A 403 names the scope; a 500 shows its message and "Try again" reads again.
3. Members: asked for `sort=state,id`, a silent member is first and its absence is shown; a column
   asks the service for its order either way, the find box asks once typing pauses, a State keeps
   one state, and a search another replaces is ended with its rows kept in view meanwhile. Peers
   sorts and finds by the service alike.
4. Peers: a member with no route on a lane shows "no route".
5. Partition: a minority says the node acts for nobody and lists the unreachable.
6. Clock: a node that does not issue says why, with the bound.
7. Dannan's sections are in the plugin's bar for a person holding `<service>:read` or
   `<service>:admin`, and for nobody else.

The library's own tests cover each component alone, with a fake `ApiClient`, for every state above.
