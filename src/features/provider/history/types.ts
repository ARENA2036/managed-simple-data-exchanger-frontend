/********************************************************************************
 * Copyright (c) 2021,2022 T-Systems International GmbH
 * Copyright (c) 2022 Contributors to the Eclipse Foundation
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

// GET /api/v1/datasets: one upload (file or manual entry) and what it published
export type DatasetStatus = 'processing' | 'published' | 'partially_failed' | 'failed' | 'deleted';

export interface IDataset {
  id: string;
  mode: 'records' | 'file';
  title: string | null;
  fileName: string;
  mediaType: string;
  sizeBytes: number;
  status: DatasetStatus;
  semanticModelId: string | null;
  counts: { total?: number; succeeded?: number; failed?: number } | null; // records: rows of the last publish job
  lastJobId: string | null;
  createdBy: string;
  createdAt: string;
}

export interface IDatasetPage {
  items: IDataset[];
  total: number;
}

// GET /api/v1/jobs/{id}/items: the result of one row
export interface IJobItem {
  row: number;
  status: 'succeeded' | 'failed';
  path: string | null;
  message: string | null;
  recordId: string | null;
}
