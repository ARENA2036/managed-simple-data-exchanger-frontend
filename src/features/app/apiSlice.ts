/* eslint-disable @typescript-eslint/no-explicit-any */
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
import { BaseQueryFn, createApi, FetchArgs, fetchBaseQuery, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';

import { problemMessage } from '../../helpers/ProblemHelper';
import { apiBaseQuery } from '../../services/RequestService';
import { setSnackbarMessage } from '../notification/slice';
import { setMe, setPageLoading, setUseCases } from './slice';
import { IExtraOptions, IMe, UseCaseSelectionModel } from './types';

const baseQuery = fetchBaseQuery(apiBaseQuery());
const baseQueryInterceptor: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError, IExtraOptions> = async (
  args,
  api,
  extraOptions,
) => {
  const { error, data }: any = await baseQuery(args, api, extraOptions);
  // Common error handling for all the rtk queries
  if (error) {
    api.dispatch(
      setSnackbarMessage({
        message: problemMessage(error.data) ?? 'alerts.somethingWrong',
        type: 'error',
      }),
    );
  } else if (extraOptions?.showNotification) {
    // Backend should send/handle success messages, which isnt done
    api.dispatch(
      setSnackbarMessage({
        message: extraOptions.message,
        type: extraOptions.type,
      }),
    );
  }
  return { data };
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryInterceptor,
  endpoints: builder => ({
    getUseCases: builder.query({
      query: () => {
        return {
          url: '/semantic-models',
          params: { limit: 500 }, // the backend's largest page
        };
      },
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(setPageLoading(true));
          const data = UseCaseSelectionModel.fromSemanticModels((await queryFulfilled).data);
          dispatch(setUseCases(data));
        } finally {
          dispatch(setPageLoading(false));
        }
      },
    }),
    getMe: builder.query({
      query: () => {
        return {
          url: '/me',
        };
      },
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(setPageLoading(true));
          const { data } = await queryFulfilled;
          if (data) dispatch(setMe(data as IMe));
        } finally {
          dispatch(setPageLoading(false));
        }
      },
    }),
  }),
  tagTypes: ['UploadHistory', 'DeleteContract', 'Policies'],
});

export const { useGetUseCasesQuery, useGetMeQuery } = apiSlice;
