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
import { createAsyncThunk } from '@reduxjs/toolkit';

import ProviderService from '../../../services/ProviderService';
import { setPageLoading } from '../../app/slice';

// The semantic models of the selected use cases (their tags), enabled ones first.
const fetchSubmodelList = createAsyncThunk('/submodel/list', async (tags: string[], { dispatch }) => {
  try {
    dispatch(setPageLoading(true));
    return await ProviderService.getInstance().getSemanticModels(tags);
  } finally {
    dispatch(setPageLoading(false));
  }
});
const fetchSubmodelDetails = createAsyncThunk('/submodel/details', async (id: string, { dispatch }) => {
  try {
    dispatch(setPageLoading(true));
    return await ProviderService.getInstance().getSemanticModel(id);
  } finally {
    dispatch(setPageLoading(false));
  }
});
export { fetchSubmodelDetails, fetchSubmodelList };
