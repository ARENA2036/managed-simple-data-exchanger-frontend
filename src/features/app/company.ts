/********************************************************************************
 * Copyright (c) 2026 ARENA2036 e.V.
 * Copyright (c) 2026 Contributors to the Eclipse Foundation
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

// The own company on the SDE backend (GET /company, PUT /company/connector): companies created on their
// first login have status no_connector until their tenant admin enters the company's connector.

export interface ICompany {
  did: string;
  bpn: string | null;
  name: string;
  status: string;
  connector: {
    managementUrl: string | null;
    dspUrl: string | null;
    dataplaneUrl: string | null;
    apiKeySecretRef: string | null;
  };
  dtr: { url: string | null };
}

export interface ICompanyConnectorInput {
  name?: string;
  did?: string; // only while the company is not active yet
  connector: { managementUrl: string; dspUrl: string; dataplaneUrl: string; apiKey?: string };
  dtrUrl: string;
}

// The company's components in EMC (GET /company/emc-components): URLs to fill in, never the API key
export interface IEmcConnector {
  name: string;
  phase: string;
  healthy: boolean;
  managementUrl: string | null;
  dspUrl: string | null;
  dataplaneUrl: string | null;
}

export interface IEmcRegistry {
  name: string;
  phase: string;
  healthy: boolean;
  url: string | null;
}

export interface IEmcComponents {
  connectors: IEmcConnector[];
  registries: IEmcRegistry[];
}

// The checks: didDocument, dspEndpoint, edcManagement, dtr, dtrOffer → 'ok' or the reason
export interface IVerification {
  did: string;
  status: string;
  passed: boolean;
  checks: Record<string, string>;
}

// Where companies without a connector deploy one (window._env_.REACT_APP_EMC_URL)
export const emcUrl = (): string | undefined =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ((window as any)._env_?.REACT_APP_EMC_URL as string | undefined) || undefined;
