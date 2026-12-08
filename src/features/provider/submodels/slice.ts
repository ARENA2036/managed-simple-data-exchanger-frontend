/********************************************************************************
 * Copyright (c) 2022,2024 T-Systems International GmbH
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
import { GridSelectionModel, GridValidRowModel } from '@mui/x-data-grid';
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { v4 as uuidv4 } from 'uuid';

import { leafFields, SchemaField } from '../../../helpers/SchemaFields';
import { fetchSubmodelDetails, fetchSubmodelList } from './actions';
import { ISemanticModel, ISubmodelList, ISubmodelsSlice } from './types';

const initialState: ISubmodelsSlice = {
  selectedSubmodel: {} as ISubmodelList,
  submodelList: [],
  submodelDetails: null,
  fields: [],
  columns: [],
  rows: [],
  row: {},
  selectionModel: [],
  selectedRows: [],
  jsonInputData: '',
  previewTableHeadings: [],
  previewTableData: [],
  previewTableDescriptions: [],
};

// Twins are identified by catenaXId; a new row gets a fresh one (the user may overwrite it).
const TWIN_ID = 'catenaXId';

const columnType = (field: SchemaField) => {
  if (field.enum?.length) return 'singleSelect';
  return /number|integer/.test(field.type) ? 'number' : 'string';
};

const display = (value: unknown) =>
  value === undefined || value === null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);

export const toListItem = (model: ISemanticModel): ISubmodelList => ({
  id: model.id,
  title: `${model.name} ${model.version}`,
  value: model.id,
  semanticId: model.semanticId,
  enabled: model.enabled,
});

export const submodelSlice = createSlice({
  name: 'submodelSlice',
  initialState,
  reducers: {
    setSelectedSubmodel: (state, action: PayloadAction<ISubmodelList>) => {
      state.selectedSubmodel = action.payload;
    },
    setSelectedSubmodelEnabled: state => {
      state.selectedSubmodel = { ...state.selectedSubmodel, enabled: true };
      state.submodelList = state.submodelList.map(item =>
        item.value === state.selectedSubmodel.value ? state.selectedSubmodel : item,
      );
    },
    addRows: state => {
      const twinId = TWIN_ID in state.row ? { [TWIN_ID]: `urn:uuid:${uuidv4()}` } : {};
      const rowId = state.rows.reduce((max, row) => Math.max(max, row.rowId + 1), 0);
      state.rows = state.rows.concat({ rowId, ...state.row, ...twinId });
    },
    deleteRows: state => {
      const selectedIDs = new Set(state.selectionModel);
      state.rows = state.rows.filter(x => !selectedIDs.has(x.rowId));
    },
    setRows: (state, action: PayloadAction<GridValidRowModel>) => {
      const { id, field, value } = action.payload;
      const row = state.rows.find(r => r.rowId === id);
      if (row) row[field] = value === '' ? null : value;
    },
    setSelectionModel: (state, action: PayloadAction<GridSelectionModel>) => {
      state.selectionModel = action.payload;
      const selectedIDs = new Set(state.selectionModel);
      state.selectedRows = state.rows.filter(row => selectedIDs.has(row.rowId));
    },
    setJsonInputData: (state, action: PayloadAction<string>) => {
      state.jsonInputData = action.payload;
    },
    clearRows: state => {
      state.rows = [];
      state.jsonInputData = '';
    },
  },
  extraReducers: builder => {
    builder.addCase(fetchSubmodelList.fulfilled, (state, { payload }) => {
      const sorted = [...payload].sort(
        (a, b) => Number(b.enabled === true) - Number(a.enabled === true) || a.name.localeCompare(b.name),
      );
      state.submodelList = sorted.map(toListItem);
    });
    builder.addCase(fetchSubmodelDetails.pending, state => {
      state.row = {};
      state.rows = [];
      state.fields = [];
      state.columns = [];
    });
    builder.addCase(fetchSubmodelDetails.fulfilled, (state, { payload }) => {
      const fields = leafFields(payload.jsonSchema ?? {});
      state.submodelDetails = { ...payload, jsonSchema: null }; // the schema is only needed for the fields
      state.fields = fields;
      state.columns = fields.map(field => ({
        field: field.path,
        headerName: `${field.path}${field.required ? '*' : ''}`,
        description: field.description,
        editable: true,
        sortable: false,
        flex: 1,
        headerAlign: 'left',
        type: columnType(field),
        valueOptions: field.enum as string[] | undefined,
        minWidth: 200,
      }));
      state.row = Object.fromEntries(fields.map(field => [field.path, field.enum?.length ? '' : null]));
      // for the model description table
      state.previewTableHeadings = ['Field name', ...fields.map(field => field.path)];
      state.previewTableDescriptions = fields.map(field => field.description ?? '');
      state.previewTableData = [
        ['Example entries', ...fields.map(field => display(field.example))],
        ['Mandatory', ...fields.map(field => String(field.required))],
      ];
    });
  },
});
export const {
  setSelectedSubmodel,
  setSelectedSubmodelEnabled,
  addRows,
  setRows,
  setSelectionModel,
  deleteRows,
  clearRows,
  setJsonInputData,
} = submodelSlice.actions;
export default submodelSlice.reducer;
