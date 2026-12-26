# The admin API every service serves

Every service of the Tir stack, Macha apart, serves an admin API of one shape, and an admin plugin
for the console over it ([plugins.md](plugins.md)). This document is the contract of that API. What is
common is served by Dannan's HTTP kit (Dannan 0.16.0), so a service writes only its own resources. The
words "must" and "never" mean what they say; anything not written here is the service's own.

The stand-in services in `spike/servers/stack.ts` answer as this document says, and
`spike/e2e/apiShape.test.ts` checks them against it.

## Paths

Everything is under `/api/v1/` on the service's own HTTPS listener, beside:

| Path | Credential | Answer |
|---|---|---|
| `GET /health` | none | `200` while the process answers at all, with `{"status":"ok"}` from Dannan's kit; or `503` for "up, not ready", from a service that chooses it (below) |
| `GET /ready` | none | `200 {"ready":true,"why":null}`, or `503 {"ready":false,"why":"<a sentence>"}` |
| `GET /.well-known/tir-admin.json` | none | the plugin's manifest ([plugins.md](plugins.md)), or `404 not_found` from a service with no plugin; either with `Cache-Control: no-cache` and the CORS headers (below) |
| the plugin's module | none | from the same listener, at the path the manifest names |
| `POST /session`, `DELETE /session` | none; the session's token | signing on with a password, where the service offers it (below) |

Every answer is JSON (`Content-Type: application/json`) apart from the module and event streams.

The `404` for a service with no plugin takes effect with Dannan 0.16.0, whose kit answers it; a service that
serves its manifest without the kit follows when it next moves. It tells "no plugin" from "no answer", and
`no-cache` keeps a stored `404` from hiding a plugin added later.

A service whose proxy takes a node out by `/health` may answer `503` there while the node is not ready. It
means only "up, not ready", and callers read the status alone. A service does this by giving Dannan's HTTP
server its readiness: the server then answers `/health` itself, ahead of the kit, and its body, with either
status, is a summary: the node's health, and the names of the checks that are not ready. It leaves each
check's detail out on purpose, since the route takes no credential. `/ready` is the one place a caller asks
why.

The answer to `/ready` comes from the service, through the kit, and not from Dannan's server. So a service that
also gives the server its readiness must answer both from the same source: the proxy and the caller are never
told different things.

## Credentials and scopes

Auth is a plugin of the service's, behind one port of Dannan's kit: a verifier that turns a credential
into a subject and a set of scopes. Any service runs with no Lugh: Dannan's minimal verifier takes bearer
tokens configured on the node, stored hashed, each with its scopes. Lugh's verifier is another, packaged
apart, which takes Lugh's access tokens and can ask for stronger sign-on. The rules below hold whichever
is in use.

- The credential is `Authorization: Bearer <token>`. A standalone page may use a session cookie with a
  CSRF token instead; that is the service's own.
- Scopes are named `<service>:read`, `<service>:<area>.write` and `<service>:admin`, and
  `<service>:<area>.read` for a reading that `<service>:read` alone must not give (users' data, an audit
  log). `<service>` is the service's id in the registry. Every service has `<service>:read` and
  `<service>:admin`, whatever others it has.
- `<service>:admin` includes every other scope of that service: a route that needs one takes either. No
  other scope includes another. The service applies this, and `whoami` answers the scopes as granted.
- Every route under `/api/v1/` requires a scope, `whoami` included, and the service checks it on every
  request. An audience is not enough: a token Lugh gives the console names the audience of every service in
  the cluster.
- No credential, or one that does not resolve: `401`, code `unauthorized`, with
  `WWW-Authenticate: Bearer realm="<service>"`.
- A credential without the route's scope: `403`, code `forbidden`.
- A credential good but for its assurance: `401`, code `step_up_required`, with RFC 9470's challenge:
  `WWW-Authenticate: Bearer error="insufficient_user_authentication", acr_values="<level>"` when the
  route needs a stronger sign-on, and `max_age="<seconds>"` when it needs one made more recently, or
  both. The challenge is the signal, and the library's client reads it; the code says the same to a
  person. Lugh's level is `urn:lugh:acr:phr`.
- A session signed on with a password (below) has the level `urn:dannan:acr:password` and the time the
  password was checked. A route takes it only if that level is among those the route accepts, and only
  while it is as recent as the route asks.
- A token configured on the node carries no sign-on, so a route that asks for step-up refuses it. Which
  routes ask is the service's setting, so that a cluster with no Lugh can still be administered whole.

## Signing on with a password

For a standalone page, and for a plugin that signs on to a system outside its cluster's Lugh. A service
need not offer it. One that does says so in its manifest, `"password": "session"`, and Dannan's kit serves
it. The console itself never asks for a service's password.

- `POST /session` with `{"username": "...", "password": "..."}` answers `200` with `token`, `token_type`
  (`"Bearer"`), `expires_unix_ms`, `subject`, `name` and `scopes`. `name` may be left out; the page then shows
  the subject. The token is then the credential of every request, as any bearer token is.
- A wrong password and an unknown user are answered alike: `401 unauthorized`. Too many attempts are
  `429 rate_limited` with `Retry-After`.
- The body is taken only as `Content-Type: application/json`, else `400 invalid`, so that another site's
  page cannot send one from a visitor's browser without the preflight.
- `DELETE /session` with the token ends that session: `204`, whether or not there was one. It takes no
  `If-Match`.
- Both carry `Cache-Control: no-store`, and follow the rules for errors and CORS below.
- On `step_up_required`, a page with such a session asks for the password again if the challenge's
  `acr_values` has `urn:dannan:acr:password`, or it has only `max_age`. Otherwise it says that the route
  needs a stronger sign-on than a password.

## Errors

Every error is `{"error":{"code":"<code>","message":"<a sentence>"}}`, and explains itself: `message` tells a
person what happened, and for a change whether it was made; the facts stand beside `code`, never in place of
it. The codes are one table:

| Status | Code | When |
|---|---|---|
| 400 | `invalid` | the request is not understood: a field, a parameter, a body that is not JSON, a tag in `If-Match` on a merged object ("Changes", below) |
| 401 | `unauthorized` | no credential, or one that does not resolve |
| 401 | `step_up_required` | the credential is too weak for this route (above) |
| 403 | `forbidden` | the credential lacks the route's scope, or the change reaches past it |
| 404 | `not_found` | no such resource, or no such route |
| 409 | `duplicate` | the name or key is taken |
| 409 | `no_majority` | the change needs a majority of the members and this node does not reach one; it was not made, here or anywhere |
| 412 | `changed` | `If-Match` names a version that is no longer current |
| 413 | `invalid` | the body is larger than the route takes |
| 428 | `if_match_required` | a change came without `If-Match` |
| 429 | `rate_limited` | too many requests; `Retry-After` says when to try again, in seconds, and `retry_after_ms` beside `code` in milliseconds |
| 500 | `internal` | the service failed: the change may have been made, so read before trying again |
| 503 | `busy` | the service cannot take the request now; it was not made |
| 503 | `unavailable` | something the service needs cannot be reached; it was not made |
| 503 | `timed_out` | the service gave up waiting, or does not know whether the change was made: it may still be, so read before trying again |
| 503 | `short_of_majority` | the change is kept, by fewer members than it needs: it may take effect, so read before trying again |

An error may carry `evidence` beside `code` and `message`: an object with the figures behind it, for a
person to judge by. Every field of it is optional, since a service may know only some:

- With `no_majority`: `reachable`, the members this node reaches, itself included; `needed`, how many the
  change needs; `members`, how many `needed` is judged against, which may be fewer than the cluster has.
- With `short_of_majority`: `held`, how many members hold the change; `needed` and `members`, as above.

A client acts on the code, never on the evidence, and ignores a field it does not know. That evidence is
missing says nothing about whether the change was made. After `short_of_majority` or `timed_out`, a read
shows what the node that answers it has, which may be a change not yet safe.

A service adds a code only in its own namespace, as `<service>.<code>`, and only with one of the statuses
above. A plugin that meets a code it does not know shows the message.

## Changes

- A read of anything that can change carries a strong `ETag`. A service's documentation says of each object
  whether it is decided or merged.
- Decided (a change needs a majority): `PUT`, `PATCH` and `DELETE` carry `If-Match` with that ETag. Without it
  `428 if_match_required` where the route requires it; with a stale one `412 changed`. Nothing is changed
  either way.
- Merged (a node cut off from the others accepts the change): never `If-Match` with a tag, and a route never
  forces `If-Match`. A tag sent in it is `400 invalid`, with a message that says the object is merged and names
  `If-Held`. A change may carry the ETag as `If-Held`; `412 <service>.not_held` when the answering
  node holds something else, and nothing is changed. It promises that this node held what the person saw, not
  that nobody else changed it; the documentation names the merge rule.
- `If-Match: *` (it exists, whatever its version) is allowed on both.
- A `POST` that makes something new or starts an action takes neither header.
- A change answers the resource as it now is, with its new `ETag`, or `204` with no body.
- A merged change that reaches fewer nodes than its spread, the number meant to hold it, still succeeds, and says
  so twice: in the header `Tir-Spread: held=<n>, sought=<m>` and in the body's top-level field
  `"spread": {"held": <n>, "sought": <m>}`, the nodes that hold it and the nodes sought. It answers `200` or
  `201`, never `204`, so that there is a body: with no resource to answer, `spread` stands there alone. A change
  that reached its spread carries neither. One request that makes several writes reports the write that the
  fewest nodes hold. No resource has a top-level field `spread` of its own.
  The `ETag` of an answer that carries `spread` is the resource's own, computed without that field, so that it
  matches a later read and can be sent as `If-Held`. The service's
  log names the nodes not seen to hold it. A client takes any 2xx as success.

## Lists

A list that can grow is read in pages: `GET <list>?cursor=<cursor>&limit=<n>`, answering
`{"items":[...],"next":"<cursor>"}`, where `next` is `null` on the last page. The cursor is opaque: a
client sends back only what it was given. With no `limit` the service chooses; a `limit` above the
service's ceiling is cut to it; one that is not a whole number from 1 is `400 invalid`. The ceiling is
the service's setting, 1000 by default. It bounds a page, never a list: a client reads on with `next`.

The whole list is sorted and filtered by the service, never one page by the client, so a screen's
order and filter are true of every item:

- `sort=<field>[,<field>...]`, each `-<field>` for descending. The last tie is broken by the item's id,
  so the order is total and stable across pages. A field whose values this contract lists (a state)
  sorts in the order they are listed. A `null` sorts after every value, ascending or descending, and
  passes no filter on its field. With no `sort` the list is in its documented default order.
- `filter[<field>]=<value>` keeps items whose field equals the value; values joined by `,` keep any of
  them. `filter[<field>][gt|gte|lt|lte]=<value>` keeps a range of a number or a time. `q=<text>` keeps
  items whose text fields contain it, case ignored. Several filters keep the items that pass them all.
- A list sorts and filters on every field of its items that is a string, number, boolean or time.
  Its OpenAPI names them. Another field, or a malformed value, is `400 invalid`.
- A cursor carries its list's sort and filter. Sent with different ones it is `400 invalid`.

A list bounded by its design (a cluster's members, say) still takes `cursor`, `limit`, `sort`,
`filter` and `q` like any list, and pages by them, so one client reads every list alike. With no
`limit` it may answer whole, `{"items":[...],"next":null}`.

## Every request and answer

- Every answer under `/api/v1/`, and to `/health`, `/ready` and `/session`, carries `Cache-Control: no-store`.
- Every request has a deadline, and a request body is read with a bound and refused past it. Both are
  the service's settings, set per route where one needs more, and their defaults are high enough that
  no legitimate request meets them: a route's deadline covers the work it promises, and a body bound
  covers the largest thing the route takes. A route whose input has no natural size (an import)
  streams it and takes it whole rather than bound it.
- A body that is not understood is refused, not partly applied: unknown fields are `400 invalid`.
- `GET /api/v1/openapi.json` (scope `<service>:read`) describes the service's API, its own routes and these.

## TLS

The admin listener is reached by browsers, which the stack does not control, so its TLS is the one
place classical crypto is allowed, and only where browsers leave no choice:

- Key exchange is the hybrid `X25519MLKEM768` alone: no classical group is offered. Browsers offer it.
- The listener serves two certificates: ML-DSA-65, from the cluster's CA, to a client that offers it
  (another service, a tool), and ECDSA (P-256 or P-384) to the rest, which are browsers. Never RSA, with
  no RSA certificate anywhere in a chain served.
- The ECDSA certificate is a named relaxation of the post-quantum rule, because browsers do not yet accept
  ML-DSA certificates. It warns on every handshake that serves it, naming the peer, and counts them. It
  is retired, its refuse setting becoming the default and the certificate moving to ML-DSA, once the
  count shows the browsers the console supports no longer need it.
- TLS 1.3 only.

## CORS

The console runs on another origin, so the API, `/session`, the manifest and the module answer it. The
allowed origins are configuration; none is the default.

- `Access-Control-Allow-Origin` with the console's origin, and `Vary: Origin`, on every answer, errors and
  event streams included: without it the plugin cannot see a 401.
- The preflight (`OPTIONS`) is answered without a credential, which it does not carry, with
  `Access-Control-Allow-Headers: Authorization, Content-Type, If-Match, If-Held` and
  `Access-Control-Allow-Methods` naming every method the API uses. A service that takes `Change-Id` on any admin
  route also names it in `Access-Control-Allow-Headers`; a plugin's client sends it only to a service that does.
- `Access-Control-Expose-Headers: ETag, WWW-Authenticate, Tir-Spread`: without the first nothing versioned can
  be changed, without the second a request for more assurance looks like a plain 401, and without the third a
  plugin cannot read that header.
- No cookies are sent, so never `Access-Control-Allow-Credentials`.

## What every service answers

Served by Dannan's kit, so every service answers alike and the library draws them with one `Overview`
([components.md](components.md)).
Each needs `<service>:read`.

`GET /api/v1/whoami`: the caller, as the service sees them.

```json
{ "subject": "person-1", "name": "Ada", "scopes": ["lir:read", "lir:admin"] }
```

`name` is `null` when the verifier knows none; `scopes` are those in force for this service.

`GET /api/v1/cluster`: the service's cluster, from the roster it keeps.

```json
{ "id": "lir", "items": [{ "id": "node-1", "address": "10.0.0.1:7400", "state": "up", "version": "1.0.0" }], "next": null }
```

`GET /api/v1/node`: the node that answered.

```json
{ "id": "node-1", "version": "1.0.0", "uptime_s": 3600, "checks": [{ "name": "store", "ok": true, "detail": null }] }
```

A member's `state` is one of `up`, `down`, `joining` and `leaving`. A service on Dannan derives it from
the member's state below: `present` is `up`, `draining` is `leaving`, and `silent` and `departed` are
`down`. Dannan never says `joining`: a node is in the agreed roster the moment it is seen. The value is
kept for a service that has a joining phase of its own.

## What Dannan answers

Every service on Dannan serves these from its kit, under `/api/v1/dannan/`, agreed with Dannan for its
0.16.0. Each is read-only, needs `<service>:read`, and gives the reading of the node that answered,
not the cluster's. Durations are in milliseconds, with `_ms`; wall times are Unix milliseconds, with
`_unix_ms`. A field Dannan has no value for is `null`. `/api/v1/dannan/agreement` is reserved: Dannan's
`agree` (its registers and transactions) is not yet described here.

A service that does not yet run a Dannan node has none of these readings. It answers `404 not_found` on
all of them, never some, and leaves them out of its `openapi.json`; its plugin leaves out the Dannan
screens; and `/api/v1/cluster` lists the service's one node. The routes and the screens come together,
when the service runs as a cluster.

`GET /api/v1/dannan/members`: the agreed roster, every node seen to join that no operator has retired,
paged, sorted and filtered as any list is. Its default order is `state,id`, with `state` in the order
`silent`, `draining`, `departed`, `present`.

```json
{
	"items": [
		{
			"id": "node-2", "failure_domain": "rack-b", "capabilities": ["inbound", "relay"],
			"incarnation": "7f3a", "path_class": "public", "vote": "voting", "reachable": false,
			"state": "silent", "absent_for_ms": 42000
		}
	],
	"next": null
}
```

- `failure_domain`, `capabilities`, `incarnation` and `path_class` come from the member's record, and
  are `null` when none is known.
- `capabilities` holds `inbound` and `relay`, and `bit:N` for a bit this release does not know.
- `incarnation` is opaque: a change says the node's process is another, never which is newer.
- `path_class` is `public`, `punchable` or `relay_only`.
- `vote` is `voting`, `leaving` (the member's own word) or `stood_down` (an operator's, while the
  member was silent).
- `reachable` is heard of within Dannan's `dead_after`, directly or by gossip.
- `state` is what the partition reading counts: `present` (voting, reachable), `draining` (reachable,
  not voting), `departed` (neither) or `silent` (voting, not reachable).
- `absent_for_ms` is `null` while the member is reachable; it is kept across a restart.

The member's adverts are its hosted system's, and are not served here.

`GET /api/v1/dannan/peers`: how this node reaches each peer it knows, paged.

```json
{
	"path_class": "punchable",
	"items": [{ "id": "node-2", "direct": true, "inbound_capable": true, "lanes": { "control": "punched", "data": "relayed" }, "rtt_ms": 18 }],
	"next": null
}
```

- `path_class` is this node's own.
- `direct` is authenticated directly within `dead_after`; gossip does not count.
- Each lane, `control` and `data`, is `ordinary` (dialled either way), `punched`, `relayed` or `null`
  when there is no route.
- `rtt_ms` is the smoothed round trip on the control lane, from health pings alone; `null` before one.

`GET /api/v1/dannan/partition`: whether this node is on the side that may act.

```json
{
	"reading": "majority", "majority": true, "members": 3, "voting": 3, "reachable": 2,
	"unreachable": ["node-2"], "departed": [], "draining": [], "read_unix_ms": 1797148800000
}
```

- `reading` is `whole` (every voting member reachable), `majority` (some silent, this node with more
  than half the voters), `minority` (half or fewer: an even split is a minority on both sides) or
  `leaving` (this node has given up its vote).
- `majority` is true for `whole` and `majority`.
- `members` counts the agreed roster, `voting` its voters, and `reachable` the reachable voters, this
  node among them if it votes.
- `unreachable` names the silent members; `departed` and `draining` name theirs.

`GET /api/v1/dannan/clock`: whether this node issues timestamps, and how far its peers' clocks are from
its own. Reading it never issues one.

```json
{
	"issuing": true, "out_of_bounds": false, "why": null, "wall_unix_ms": 1797148800000,
	"offset_bound_ms": 2000, "max_ahead_ms": 5000, "offsets": [{ "id": "node-2", "offset_ms": -3 }],
	"not_merged": 0, "overflows": 0, "raises_off_loop": 0
}
```

- `out_of_bounds` is true when this node's clock is past `offset_bound_ms` from more than half of the
  agreed roster.
- `why` is `null` while issuing, `out_of_bounds` for that, and `ahead` when the node is in bounds but
  its last timestamp is past `max_ahead_ms` beyond its wall clock.
- `offset_bound_ms` and `max_ahead_ms` are the node's settings.
- `offsets` holds each member measured so far; a positive offset is a peer ahead of this node.
- `not_merged`, `overflows` and `raises_off_loop` are Dannan's clock counters.
