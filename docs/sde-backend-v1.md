# Frontend on the SDE backend v1

The new SDE backend ([ARENA2036/sde-backend](https://github.com/ARENA2036/sde-backend)) is multi-tenant and DID-first. Its API lives under `/api/v1`, answers errors as RFC 9457 problem details, and decides access by Keycloak client roles (`provider`, `consumer`, `tenant_admin`, `platform_admin`) of the company the user's `bpn` claim names. This branch (`feature/sde-backend-v1`) moves the frontend over in small steps, one reviewable change each.

`REACT_APP_API_URL` now points at `<backend>/api/v1` (was `<backend>/api`).

## Steps

| Step | What | Status |
| --- | --- | --- |
| 1 | API base and errors, roles from `GET /me` instead of permissions, use cases from model tags, company status notice | done |
| 2 | Provider upload: semantic models, templates, records upload (CSV, Excel, JSON), file mode, typed entry | |
| 3 | Upload history: jobs and their rows, delete, download of the original | |
| 4 | Policies: partner DIDs, policy templates; the Policy Hub page goes | |
| 5 | Consumer: partner search, catalog, negotiation and transfer or consume job, downloads | |
| 6 | Contracts: agreements, terminate, retire | |
| 7 | Optional: admin view for tenants and the audit log | |

## Endpoint map

| Frontend call (old backend) | New backend | Step |
| --- | --- | --- |
| `GET /user/role/permissions` | `GET /me` (`roles`, `did`, `bpn`, `name`, `tenantStatus`) | 1 |
| `GET /usecases` | `GET /semantic-models` (the models' `tags`) | 1 |
| `GET /submodels?usecases=`, `GET /submodels/{name}`, `GET /submodels/schema-details` | `GET /semantic-models?tag=`, `GET /semantic-models/{id}`, `?include=schema` | 2 |
| `GET /submodels/csvfile/{name}?type=` | `GET /semantic-models/{id}/template?format=csv\|xlsx` | 2 |
| `POST /{submodel}/upload` | `POST /datasets` (multipart: `semanticModelId`, `mode=records\|file`, policy ids) | 2 |
| `POST /{submodel}/manualentry` | `POST /records`, `POST /datasets/inline` | 2 |
| `GET /processing-report`, `/{id}`, `/failure-details/{id}` | `GET /jobs`, `/jobs/{id}`, `/jobs/{id}/items?status=failed` | 3 |
| `DELETE /{submodel}/delete/{processId}` | `DELETE /datasets/{id}`, `DELETE /records/{id}` | 3 |
| `GET /{submodel}/download/{processId}/csv` | `GET /datasets/{id}/content`, `GET /records?datasetId=&format=csv` | 3 |
| `GET/POST/PUT/DELETE /policy[/{uuid}]` | `/policies[/{id}]` (partners as DIDs: `partnerDids`) | 4 |
| `GET /policy-hub/policy-types`, `/unified-bpn-validation/{bpn}` | `GET /policy-templates`, `GET /identity/resolve?bpn=` | 4 |
| `GET /legal-entities`, `POST /connectors-discovery` | `GET /partners?q=` (name, BPN or DID) | 5 |
| `GET /query-data-offers`, `POST /offer-policy-details` | `GET /partners/{did}/catalog` (offers carry their policy) | 5 |
| `POST /subscribe-download-data-offers` | `POST /negotiations` + `POST /transfers` + `GET /transfers/{id}/data`, or `POST /consume/submodels` (job) with `GET /downloads` | 5 |
| `GET /contract-agreements/{provider\|consumer}` | `GET /agreements?role=` | 6 |
| `POST /contract-agreements/{id}/{type}/decline` | `POST /negotiations/{id}/terminate`; cancel: `POST /agreements/{id}/retire` | 6 |

## Step 1 in detail

- `GET /me` replaces the permission list. Routes and menu entries name roles (`src/helpers/RoleHelper.ts`): provider pages need `provider`, policies `provider` or `tenant_admin`, consumer pages `consumer`. The old check on the frontend client's `resource_access` is gone: the backend's roles decide, so the frontend's Keycloak client may differ from the backend's.
- A notice above every page explains why the APIs answer 403 when the user's company is not registered, still being set up, or suspended (`content.tenant.*`).
- Use cases are the tags of the semantic models; the tile image is the tag without separators (`circular-economy` -> `images/circulareconomy.png`).
- Errors show the problem's `detail` (or `title`); downloads' error bodies are parsed too.
- `Main` rendered the app twice (once inside the access check, once after it); it renders it once.
