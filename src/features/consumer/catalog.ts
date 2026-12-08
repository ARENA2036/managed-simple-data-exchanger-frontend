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

// The consumer side of the SDE backend: a partner's catalog over DSP 2025-1, then per offer a
// negotiation, a transfer and the data (GET /partners/{did}/catalog, /negotiations, /transfers).

export interface ICatalogOffer {
  offerId: string;
  usagePolicy: Record<string, unknown>;
}

export interface ICatalogDataset {
  assetId: string;
  type: string | null;
  semanticId: string | null;
  title: string | null;
  description: string | null;
  format: string | null;
  offers: ICatalogOffer[];
}

export interface IPartnerCatalog {
  partnerDid: string;
  participantId: string | null;
  dspEndpoint: string;
  protocol: string;
  datasets: ICatalogDataset[];
}

export interface INegotiation {
  id: string;
  partnerDid: string;
  partnerBpn: string | null;
  assetId: string;
  state: string; // EDC states, FINALIZED with an agreementId or TERMINATED
  agreementId: string | null;
  errorDetail: string | null;
  createdAt: string;
}

export interface ITransfer {
  id: string;
  agreementId: string;
  state: string;
  edrAvailable: boolean | null;
  errorDetail: string | null;
}

// What the page shows per dataset while its data is fetched
export type FetchStep = 'negotiating' | 'transferring' | 'downloading' | 'done' | 'failed';

export interface IFetchState {
  step: FetchStep;
  detail?: string;
}
