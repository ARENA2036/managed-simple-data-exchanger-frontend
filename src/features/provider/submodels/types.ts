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

import { GridColDef, GridSelectionModel, GridValidRowModel } from '@mui/x-data-grid';

import { SchemaField } from '../../../helpers/SchemaFields';

interface Option {
  [key: string]: any;
}

export interface ISubmodelList extends Option {
  id: string | number;
  title: string;
  value: string; // the semantic model's id
  semanticId?: string;
  enabled?: boolean | null; // enabled for the user's company; records can only be published for enabled models
}

// GET /api/v1/semantic-models and /semantic-models/{id}
export interface ISemanticModel {
  id: string;
  semanticId: string;
  namespace: string;
  name: string;
  version: string;
  description: string | null;
  tags: string[];
  jsonSchema?: Record<string, unknown> | null;
  enabled: boolean | null;
}
export interface ISubmodelsSlice {
  selectedSubmodel: ISubmodelList;
  submodelList: ISubmodelList[];
  submodelDetails: ISemanticModel | null;
  fields: SchemaField[]; // the model's columns (dotted paths), as in its CSV template
  columns: GridColDef[];
  rows: GridValidRowModel[];
  row: GridValidRowModel;
  selectionModel: GridSelectionModel;
  selectedRows: GridValidRowModel[];
  jsonInputData: string;
  previewTableHeadings: string[];
  previewTableDescriptions: string[];
  previewTableData: string[][];
}

export interface HelpPageData {
  name: string;
  description: string;
  id: string;
  rows: {
    name: string;
    mandatory: string;
    order: number;
    description: string;
  }[];
}
