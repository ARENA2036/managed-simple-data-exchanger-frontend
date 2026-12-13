# Frontend on the SDE backend v1

The new SDE backend ([ARENA2036/sde-backend](https://github.com/ARENA2036/sde-backend)) is multi-tenant and DID-first. Its API lives under `/api/v1`, answers errors as RFC 9457 problem details, and decides access by Keycloak client roles (`provider`, `consumer`, `tenant_admin`, `platform_admin`) of the company the user's `bpn` claim names. This branch (`feature/sde-backend-v1`) moves the frontend over in small steps, one reviewable change each.

`REACT_APP_API_URL` now points at `<backend>/api/v1` (was `<backend>/api`).

## Steps

| Step | What | Status |
| --- | --- | --- |
| 1 | API base and errors, roles from `GET /me` instead of permissions, use cases from model tags, company status notice | done |
| 2 | Provider upload: semantic models, templates, records upload (CSV, Excel, JSON), manual entry, Help page | done |
| 2b | File mode: publish any file as-is (PDF, ...) with a title | done |
| 3 | Upload history: jobs and their rows, delete, download of the original | done |
| 4 | Policies: partner DIDs, policy templates; the Policy Hub page goes | done |
| 5 | Consumer: partner search, catalog, negotiation and transfer or consume job, downloads | done (catalog flow) |
| 6 | Contracts: agreements, terminate, retire | done |
| 7 | Optional: admin view for tenants and the audit log | |

## Endpoint map

| Frontend call (old backend) | New backend | Step |
| --- | --- | --- |
| `GET /user/role/permissions` | `GET /me` (`roles`, `did`, `bpn`, `name`, `tenantStatus`) | 1 |
| `GET /usecases` | `GET /semantic-models` (the models' `tags`) | 1 |
| `GET /submodels?usecases=`, `GET /submodels/{name}`, `GET /submodels/schema-details` | `GET /semantic-models?tag=`, `GET /semantic-models/{id}`, `?include=schema` | 2 |
| `GET /submodels/csvfile/{name}?type=` | `GET /semantic-models/{id}/template?format=csv\|xlsx` | 2 |
| - | `PUT /semantic-models/{id}/enablement` (tenant admin) | 2 |
| `POST /{submodel}/upload` | `POST /datasets` (multipart: `mode=records`, `semanticModelId`, `accessPolicyId`, `usagePolicyId`) | 2 |
| `POST /{submodel}/manualentry` | `POST /datasets/inline` (`format=csv`) | 2 |
| - | `GET /jobs/{id}` (status, counts, first failed rows) | 2 |
| - | `POST /datasets` with `mode=file` and `title` | 2b |
| `GET /processing-report`, `/{id}`, `/failure-details/{id}` | `GET /datasets` (one row per upload, with its last job's counts), `GET /jobs/{id}/items?status=failed` | 3 |
| `DELETE /{submodel}/delete/{processId}` | `DELETE /datasets/{id}` (202, a delete job) | 3 |
| `GET /{submodel}/download/{processId}/csv` | `GET /datasets/{id}/content` (the original file) | 3 |
| `GET/POST/PUT/DELETE /policy[/{uuid}]` | `/policies[/{id}]` (one type per policy; partners as DIDs: `partnerDids`) | 4 |
| `GET /policy-hub/policy-types`, `/unified-bpn-validation/{bpn}` | `GET /policy-templates`, `GET /partners?q=` (name, BPN or DID) | 4 |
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

## Step 2 in detail

- **Models.** `Select Submodel` lists `GET /semantic-models` (all pages), filtered by the tags of the selected use cases, the company's enabled models first. Records can only be published for enabled models: a notice says so, and a tenant admin gets an "Enable for my company" button (`PUT /semantic-models/{id}/enablement`).
- **Columns.** The model's fields are the leaves of its JSON schema as dotted paths (`localIdentifiers.0.value`), computed by `src/helpers/SchemaFields.ts`, a port of the backend's `app/domain/models/paths.py`. It gives the same paths as the backend for all 293 schemas of `eclipse-tractusx/sldt-semantic-models` (checked once against the backend; the unit test keeps a small schema with `$ref`, `allOf`, arrays, an enum and recursion). The preview table, the manual-entry columns and the Help page use them.
- **Templates.** "Template CSV" and "Template Excel" download `GET /semantic-models/{id}/template?format=csv|xlsx`; the sample CSV of the old backend has no successor.
- **Upload.** A CSV (`,` or `;`), Excel or JSON file goes to `POST /datasets` with `mode=records`. The old check of the CSV header in the browser is gone: the backend checks the file and every row.
- **Manual entry.** The table is sent as CSV with the dotted columns to `POST /datasets/inline`; the backend converts the values to the schema's types. A new row gets a fresh `catenaXId`; a row with the `catenaXId` of an existing part adds the data to that twin. The client-side schema check (`SchemaValidator`) is gone: the backend answers 422 `invalid-records` with `errors[{row, path, message}]`, which the dialog lists (rows counted from 1 for the table, as file lines for files).
- **Policies.** The dialog lets the user choose one access and one usage policy of the company (`GET /policies?type=`). Creating policies inline while uploading is gone; policies are managed under Policies (Step 4). Without policies the dialog says that a tenant admin creates them first.
- **Job.** Both calls answer 202 with `jobId`; the dialog polls `GET /jobs/{id}` every 2 s until `succeeded`, `partially_failed` or `failed` and shows the counts and the first failed rows. The full history is Step 3.
- **Help.** The field reference shows the enabled models of the selected use cases, one `GET /semantic-models/{id}` each.
- Removed: `features/provider/upload/apiSlice.ts` (`/{submodel}/upload`, `/manualentry`), `helpers/SchemaValidator.ts`, the hard-coded list of unsupported submodels.

## Step 3 in detail

- **List.** One row per upload: `GET /datasets?limit=&offset=`, paged on the server, newest first. The columns are the file (or title), the model (names from `/semantic-models`), published rows (`succeeded / total` of the last publish job), failed rows, status (`processing`, `published`, `partially_failed`, `failed`, `deleted`) and the time; the tooltip shows the dataset id and size, or who uploaded it. Deleted uploads stay in the list as history. While an upload is `processing` the list refreshes every 3 s.
- **Failed rows.** A status with failed rows opens the failed rows of the last job (`GET /jobs/{id}/items?status=failed`, paged): row (line in the file), field, problem. The old error log by process id is gone.
- **Download.** The original file as uploaded (`GET /datasets/{id}/content`), under its own name. The old "download as CSV" re-export is not offered here; `GET /records?datasetId=&format=csv` can add it later.
- **Delete.** `DELETE /datasets/{id}` answers 202 with a job that removes the twins, offers and records it published, then the original; the page follows the job and reloads the list. Delete is hidden while the upload is still processing (the backend answers 409 then) and for deleted uploads.
- The old buttons were hidden behind permissions of the old backend (`provider_delete_contract_offer`, `provider_download_own_data`); the page is for the `provider` role (Step 1), so they are shown to every provider.
- Removed: `features/provider/history/slice.ts`, `models/ProcessReport.tsx`, `services/appService.ts` and the `/processing-report` calls.

## Step 4 in detail

- **One type per policy.** The old backend kept access and usage in one policy; the new one has `access` and `usage` policies, and an upload picks one of each (Step 2). The page lists both (`GET /policies`, paged on the server) with type, partners (BPNs) and a one-line summary of the conditions.
- **Conditions.** The dialog builds constraints from `GET /policy-templates`, the Catena-X 2025/9 policy profile: per condition its operators and either a choice of the profile's values, free values (Enter adds one), text or a number. Access policies take the `access` conditions; usage policies take permission conditions, prohibitions and at most one obligation. A preset (e.g. "Catena-X members", "Data Exchange Governance, Industry Core") fills them in.
- **Partners.** An access policy names partners, searched by name, BPN or DID (`GET /partners?q=`, from 3 characters) and sent as `partnerDids`; the backend turns them into the `BusinessPartnerNumber` constraint, so that condition is not offered by hand. Without partners, every company meeting the conditions may negotiate. The old BPN validation (`/unified-bpn-validation`) and the company search of the old dialog are gone.
- **Errors.** Create and change answer 422 with `errors[{path, message}]` against the profile (e.g. "a usage permission needs at least 2 constraints"); the dialog lists them. A name already used or a policy still used by offers answers 409; the message is shown.
- **Roles.** Providers see the policies; only `tenant_admin` gets Add, Edit and Delete (the backend enforces the same).
- Removed: `pages/PolicyHub.tsx`, `components/policies/{AddEditPolicy,PolicySelection,ValidateBpn,FormLabelDescription}.tsx`, `models/Polices.models.tsx`, `constants/policies.ts`, the policy Redux slice and thunks, and the old dialog test in `App.test.tsx`.

## Step 5 in detail

- **Partner.** One search box (name, BPN or DID, from 3 characters) on `GET /partners?q=`; the old choice of search type, the BPN field, the connector URL and the connector discovery are gone: the backend resolves the partner's DSP endpoint from its DID.
- **Catalog.** `GET /partners/{did}/catalog` reads the partner's catalog over DSP 2025-1 through the company's own connector. The table shows the title (or the model name from the semantic ID), the asset ID and the usage policy of the first offer in one line.
- **Fetching.** For each selected offer the page runs the consumer flow on the backend: `POST /negotiations` (asset and offer), polling `GET /negotiations/{id}` every 2 s until there is an `agreementId`, then `POST /transfers`, polling `GET /transfers/{id}` until `edrAvailable`, then `GET /transfers/{id}/data`, saved as a file named after the asset. The status column shows each step, or the reason it failed (terminated negotiation, no answer within two minutes). Offers are fetched in parallel.
- **Not yet in the UI:** the lookup of twins by asset IDs (`POST /consume/submodels`, a job) with its download history (`GET /downloads`); the catalog flow covers the old subscribe-and-download.
- The old consumer Redux state, `ConsumerService` methods and offer dialogs are still used by the contracts pages; Step 6 replaces those and removes them.

## Step 6 in detail

- **Agreements.** Both contracts pages use `GET /agreements?role=provider|consumer` (up to 500, paged in the browser; the backend reads them from the own connector and gives no total). Columns: agreement ID, asset ID, the partner (name, else BPN or DID), the usage policy in one line, signing time and status (Active, or Retired with the reason as tooltip).
- **Retire (provider).** `POST /agreements/{id}/retire` stops the use of an agreement on the company's data; it replaces the old cancel. Retired agreements stay listed.
- **Terminate (consumer).** The consumer page lists negotiations not yet `FINALIZED` or `TERMINATED` (`GET /negotiations`) with a terminate button (`POST /negotiations/{id}/terminate`); it replaces the old decline.
- Removed: `features/consumer/{apiSlice,slice,types}.ts`, the old `ConsumerService` calls (`/query-data-offers`, `/subscribe-download-data-offers`, `/legal-entities`, `/connectors-discovery`, `/contract-agreements`), `components/dialogs/{OfferDetailsDialog,ConfirmTermsDialog,UsagePolicies}.tsx`, `helpers/ConsumerOfferHelper.tsx` and their tests.

## Step 2b in detail

- Create Data starts with a choice: "Records of a semantic model" (Step 2) or "A file as it is".
- File mode takes any file (up to `REACT_APP_FILESIZE` and the backend's `SDE_MAX_UPLOAD_MB`), a title (required; the file name is proposed) and an optional description, then the same policy dialog as records. It sends `POST /datasets` as multipart with `mode=file`, `title`, `description`, `accessPolicyId` and `usagePolicyId` and no `semanticModelId` (the backend refuses one in file mode). The job publishes one asset and offer; the dialog says when the file is in the catalog.
- Upload History lists file uploads with "File as-is" as model and without row counts; download and delete work as for records. Consumers see the file in the partner's catalog under its title and Consume Data downloads it byte for byte (checked with a PDF).

## Companies from the Portal (backend Step 14)

- With the backend's `SDE_TENANT_AUTO_CREATE`, a Portal user of a company SDE does not know creates it on login; `/me` answers `tenantStatus: "no_connector"`.
- The notice for `no_connector` (and `pending`) links to EMC (`REACT_APP_EMC_URL`, the button is hidden when empty), offers "Check again" (reloads `/me`) and, for tenant admins, "Set up connector".
- "Set up connector" (`components/company/CompanyConnectorDialog.tsx`) loads `GET /company` and sends `PUT /company/connector`: company name, EDC management, DSP and data plane URLs, API key (write-only; empty keeps the stored one) and DTR URL. It shows each check of the answer; when all pass the company is active and the notice goes away.
- The dialog's DID field holds the DID SDE made from the BPN (`SDE_PORTAL_DID_TEMPLATE`). While the company is `no_connector` or `pending` the admin can enter the DID the company's wallet really uses (e.g. the Portal's IdentityHub DID); it is sent as `did` only when changed. Once active, the field is read-only.
- "Import from EMC" (only when `REACT_APP_EMC_URL` is set) calls `GET /company/emc-components` and shows a picker for the company's connectors and one for its registries, each with its EMC phase; picking one fills the URLs (a single one is filled in at once). EMC does not hand out the management API key, so the admin still enters it. Without EMC settings in the backend the call answers 503 and the message bar says so.
- Until the company is active, `/provider/*` and `/consumer/*` show only the notice (`AppLayout`), instead of pages whose calls answer 403.
- The partner search of the policy dialog sends `registeredOnly=true`: only companies active on this SDE can be named. Consume Data still finds connectors outside SDE by DID or BPN.
