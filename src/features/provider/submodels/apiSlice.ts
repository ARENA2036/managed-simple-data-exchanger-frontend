/********************************************************************************
 * Copyright (c) 2022,2024 T-Systems International GmbH
 * Copyright (c) 2025 ARENA2036 e.V.
 * Copyright (c) 2022,2024 Contributors to the Eclipse Foundation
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

import { leafFields } from '../../../helpers/SchemaFields';
import ProviderService from '../../../services/ProviderService';
import { apiSlice } from '../../app/apiSlice';
import { setPageLoading } from '../../app/slice';
import { HelpPageData } from './types';

// The field reference of the models the company can publish (enabled ones of the selected use cases).
export const helpApiSlice = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getHelpPageData: builder.query<HelpPageData[], { tags: string[] }>({
      async queryFn({ tags }, { dispatch }) {
        dispatch(setPageLoading(true));
        try {
          const service = ProviderService.getInstance();
          const models = (await service.getSemanticModels(tags)).filter(m => m.enabled !== false);
          const data = await Promise.all(
            models.map(async ({ id }) => {
              const model = await service.getSemanticModel(id);
              return {
                id: model.id,
                name: `${model.name} ${model.version}`,
                description: model.description ?? '',
                rows: leafFields(model.jsonSchema ?? {}).map((field, index) => ({
                  id: index,
                  name: field.path,
                  mandatory: String(field.required),
                  order: index + 1,
                  description: field.description ?? '',
                })),
              };
            }),
          );
          return { data };
        } catch {
          return { error: { status: 'FETCH_ERROR', error: 'semantic models' } };
        } finally {
          dispatch(setPageLoading(false));
        }
      },
    }),
  }),
});

export const { useGetHelpPageDataQuery } = helpApiSlice;
