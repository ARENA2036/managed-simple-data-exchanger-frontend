/********************************************************************************
 * Copyright (c) 2021,2022,2023 T-Systems International GmbH
 * Copyright (c) 2022,2023 Contributors to the Eclipse Foundation
 *
 * See the NOTICE file(s) distributed with this work for additional
 * information regarding copyright ownership.
 *
 * This program and the accompanying materials are made available under the
 * terms of the Apache License, Version 2.0 which is available at
 * https://www.apache.org/licenses/LICENSE-2.0.
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations
 * under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 ********************************************************************************/

// The frontend against the local SDE backend (sde-backend: local/docker-compose.yml with --profile app,
// then local/seed.sh). Served as /env-config.js by `npm run start:local` instead of public/env-config.js.
// Logins (password changeme):
//   Portal mode, as on ARENA-X: acme-admin (Company Admin of Acme GmbH), acme-user (CX User), beta-admin (IT Admin
//   of Beta AG), cx-operator (CX Admin). Their company is created on first login; its admin sets up the connector
//   with "Import from EMC" (the stub EMC lists acme-edc/acme-dtr, beta-edc/beta-dtr), API key local-edc-key.
//   Seeded by local/seed.sh: provider-user, consumer-user (both companies' tenant admins) and platform-admin.
window._env_ = {
  REACT_APP_FILESIZE: '52428800', // the backend's SDE_MAX_UPLOAD_MB (50)
  REACT_APP_API_URL: 'http://localhost:8000/api/v1',
  REACT_APP_DEFAULT_COMPANY_BPN: '',
  REACT_APP_CLIENT_ID: 'SDE-frontend', // the public client, as on ARENA-X
  REACT_APP_KEYCLOAK_URL: 'http://localhost:8080',
  REACT_APP_KEYCLOAK_REALM: 'CX-Central',
  REACT_APP_EMC_URL: 'https://emc.txcd.arena2036-x.de', // where companies deploy a connector
};
