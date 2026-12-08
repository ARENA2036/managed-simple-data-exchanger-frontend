/* eslint-disable @typescript-eslint/no-explicit-any */
/********************************************************************************
 * Copyright (c) 2024 T-Systems International GmbH
 * Copyright (c) 2025 ARENA2036 e.V.
 * Copyright (c) 2024 Contributors to the Eclipse Foundation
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
import { createAsyncThunk } from '@reduxjs/toolkit';

import { PolicyHubModel } from '../../../models/Polices.models';
import { RootState } from '../../store';
import { setPolicyFormData } from './slice';
import { PolicyHubResponse } from './types';

const prepareFormData = createAsyncThunk(
  'transform-policy-hub-data',
  ({ data, edit }: { data: PolicyHubResponse[]; edit?: boolean }, { getState, dispatch }) => {
    const state = getState() as RootState;
    const { selectedUseCases } = state.appSlice;
    const { policyData, policyDialogType } = state.policySlice;
    const isEdit = policyDialogType === 'Edit';
    if (isEdit || edit) {
      dispatch(setPolicyFormData(PolicyHubModel.prepareEditData(policyData, data)));
    } else {
      dispatch(setPolicyFormData(PolicyHubModel.usecaseFilter(data, selectedUseCases)));
    }
  },
);

export { prepareFormData };
