/********************************************************************************
 * Copyright (c) 2021,2022,2023 T-Systems International GmbH
 * Copyright (c) 2025 ARENA2036 e.V.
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
import { apiSlice } from '../../app/apiSlice';
import { INegotiation } from '../../consumer/catalog';

export type AgreementRole = 'provider' | 'consumer';

// GET /api/v1/agreements: contract agreements of the own connector, on either side
export interface IAgreement {
  agreementId: string;
  assetId: string | null;
  role: AgreementRole;
  partner: { did: string | null; bpn: string | null; name: string | null };
  signedAt: string | null;
  retired: boolean;
  retireReason: string | null;
  policy: Record<string, unknown>;
}

export const contractsSlice = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getAgreements: builder.query<{ items: IAgreement[] }, AgreementRole>({
      query: role => ({ url: '/agreements', params: { role, limit: 500 } }),
      providesTags: ['DeleteContract'],
    }),
    // Provider: stop the use of an agreement on the company's data (replaces cancel)
    retireAgreement: builder.mutation<IAgreement, string>({
      query: id => ({ url: `/agreements/${encodeURIComponent(id)}/retire`, method: 'POST', body: {} }),
      extraOptions: { showNotification: true, message: 'alerts.contractRetired', type: 'success' },
      invalidatesTags: ['DeleteContract'],
    }),
    // Consumer: negotiations still running (replaces decline)
    getNegotiations: builder.query<{ items: INegotiation[]; total: number }, void>({
      query: () => ({ url: '/negotiations', params: { limit: 100 } }),
      providesTags: ['DeleteContract'],
    }),
    terminateNegotiation: builder.mutation<INegotiation, string>({
      query: id => ({ url: `/negotiations/${id}/terminate`, method: 'POST', body: {} }),
      extraOptions: { showNotification: true, message: 'alerts.negotiationTerminated', type: 'success' },
      invalidatesTags: ['DeleteContract'],
    }),
  }),
});

export const {
  useGetAgreementsQuery,
  useRetireAgreementMutation,
  useGetNegotiationsQuery,
  useTerminateNegotiationMutation,
} = contractsSlice;
