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

import { apiSlice } from '../../app/apiSlice';
import { IPolicyPage, IPolicyTemplates } from './types';

// Creating and changing a policy goes through ProviderService, so the dialog gets the profile's errors.
export const policiesApiSlice = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getPolicies: builder.query<IPolicyPage, { limit: number; offset: number }>({
      query: params => ({ url: '/policies', params }),
      providesTags: ['Policies'],
    }),
    getPolicyTemplates: builder.query<IPolicyTemplates, void>({
      query: () => ({ url: '/policy-templates' }),
    }),
    deletePolicy: builder.mutation<void, string>({
      query: id => ({ url: `/policies/${id}`, method: 'DELETE' }),
      extraOptions: { showNotification: true, message: 'alerts.policyDeleted', type: 'success' },
      invalidatesTags: ['Policies'],
    }),
  }),
});

export const { useGetPoliciesQuery, useGetPolicyTemplatesQuery, useDeletePolicyMutation } = policiesApiSlice;
