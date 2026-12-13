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
| `GET /health` | none | `200 {"status":"ok"}` while the process answers at all |
| `GET /ready` | none | `200 {"ready":true,"why":null}`, or `503 {"ready":false,"why":"<a sentence>"}` |
| `GET /.well-known/tir-admin.json` | none | the plugin's manifest ([plugins.md](plugins.md)) |
| the plugin's module | none | from the same listener, at the path the manifest names |

Every answer is JSON (`Content-Type: application/json`) apart from the module and event streams.

## Credentials and scopes

Auth is a plugin of the service's, behind one port of Dannan's kit: a verifier that turns a credential
into a subject and a set of scopes. Any service runs with no Lugh: Dannan's minimal verifier takes bearer
tokens configured on the node, stored hashed, each with its scopes. Lugh's verifier is another, packaged
apart, which takes Lugh's access tokens and can ask for stronger sign-on. The rules below hold whichever
is in use.

- The credential is `Authorization: Bearer <token>`. A standalone page may use a session cookie with a
  CSRF token instead; that is the service's own.
- Scopes are named `<service>:read`, `<service>:<area>.write` and `<service>:admin`. Every route under
  `/api/v1/` requires one, `whoami` included, and the service checks it on every request. An audience is
  not enough: a token Lugh gives the console names the audience of every service in the cluster.
- No credential, or one that does not resolve: `401`, code `unauthorized`, with
  `WWW-Authenticate: Bearer realm="<service>"`.
- A credential without the route's scope: `403`, code `forbidden`.
- A credential good but for its assurance: `401`, code `step_up_required`, with RFC 9470's challenge:
  `WWW-Authenticate: Bearer error="insufficient_user_authentication", acr_values="<level>"`. The
  challenge is the signal, and the library's client reads it; the code says the same to a person.
  Lugh's level is `urn:lugh:acr:phr`.

## Errors

Every error is `{"error":{"code":"<code>","message":"<a sentence>"}}`, from one table:

| Status | Code | When |
|---|---|---|
| 400 | `invalid` | the request is not understood: a field, a parameter, a body that is not JSON |
| 401 | `unauthorized` | no credential, or one that does not resolve |
| 401 | `step_up_required` | the credential is too weak for this route (above) |
| 403 | `forbidden` | the credential lacks the route's scope, or the change reaches past it |
| 404 | `not_found` | no such resource, or no such route |
| 409 | `duplicate` | the name or key is taken |
| 412 | `changed` | `If-Match` names a version that is no longer current |
| 413 | `invalid` | the body is larger than the route takes |
| 428 | `if_match_required` | a change came without `If-Match` |
| 429 | `rate_limited` | too many requests; `Retry-After` says when to try again |
| 503 | `busy` | the service cannot take the request now; it was not made |
| 503 | `unavailable` | something the service needs cannot be reached; it was not made |
| 503 | `timed_out` | the service gave up waiting: the change may still be made, so read before trying again |

A service adds a code only in its own namespace, as `<service>.<code>`, and only with one of the statuses
above. A plugin that meets a code it does not know shows the message.

## Changes

- A read of anything that can change carries a strong `ETag`.
- `PUT`, `PATCH` and `DELETE` carry `If-Match` with that ETag: without it `428 if_match_required`, with a
  stale one `412 changed`, and nothing is changed either way. A `POST` that makes something new or starts an
  action takes none.
- A change answers the resource as it now is, with its new `ETag`, or `204` with no body.

## Lists

A list that can grow is read in pages: `GET <list>?cursor=<cursor>&limit=<n>`, answering
`{"items":[...],"next":"<cursor>"}`, where `next` is `null` on the last page. The cursor is opaque: a
client sends back only what it was given. With no `limit` the service chooses; a `limit` above the
service's ceiling (at most 1000) is cut to it; one that is not a whole number from 1 is `400 invalid`.
A list bounded by its design (a cluster's members) may answer `{"items":[...],"next":null}` whole.

## Every request and answer

- Every answer under `/api/v1/`, and to `/health` and `/ready`, carries `Cache-Control: no-store`.
- Every request has a deadline, and a request body is read with a bound and refused past it.
- A body that is not understood is refused, not partly applied: unknown fields are `400 invalid`.
- `GET /api/v1/openapi.json` (scope `<service>:read`) describes the service's API, its own routes and these.

## CORS

The console runs on another origin, so the API, the manifest and the module answer it. The allowed origins
are configuration; none is the default.

- `Access-Control-Allow-Origin` with the console's origin, and `Vary: Origin`, on every answer, errors and
  event streams included: without it the plugin cannot see a 401.
- The preflight (`OPTIONS`) is answered without a credential, which it does not carry, with
  `Access-Control-Allow-Headers: Authorization, Content-Type, If-Match` and
  `Access-Control-Allow-Methods` naming every method the API uses.
- `Access-Control-Expose-Headers: ETag, WWW-Authenticate`: without the first nothing versioned can be
  changed, and without the second a request for more assurance looks like a plain 401.
- No cookies are sent, so never `Access-Control-Allow-Credentials`.

## What every service answers

Served by Dannan's kit, so every service answers alike and the library draws them with one `Overview`.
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

A member's `state` is one of `up`, `down`, `joining` and `leaving` until the Dannan routes below fix
Dannan's own names. Dannan's own state is served under `/api/v1/dannan/` (membership, peers and
transport, agreement, the clock); its shapes are agreed with Dannan and written here when they are.
