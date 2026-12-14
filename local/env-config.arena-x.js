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

// The frontend against the local SDE backend running against ARENA-X (sde-backend:
// local/docker-compose.arena-x.yml): logins through the central IdP with the public client CX-SDE (redirect URI
// http://localhost:3000/* must be allowed on it). Served as /env-config.js by `npm run start:arena-x`.
window._env_ = {
  REACT_APP_FILESIZE: '104857600', // the backend's SDE_MAX_UPLOAD_MB (100)
  REACT_APP_API_URL: 'http://localhost:8000/api/v1',
  REACT_APP_DEFAULT_COMPANY_BPN: '',
  REACT_APP_CLIENT_ID: 'CX-SDE',
  REACT_APP_KEYCLOAK_URL: 'https://centralidp-txcd.test.tractus-x.com/auth',
  REACT_APP_KEYCLOAK_REALM: 'CX-Central',
  REACT_APP_EMC_URL: 'https://emc.txcd.arena2036-x.de', // where companies deploy a connector
};
