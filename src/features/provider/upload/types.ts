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

export interface IUploadFileSlice {
  selectedFiles: File[];
  uploadStatus: boolean;
}

// GET /api/v1/policies (only what the upload needs)
export interface IPolicyRef {
  id: string;
  name: string;
  type: 'access' | 'usage';
}

export interface IPublishRequest {
  semanticModelId: string;
  accessPolicyId: string;
  usagePolicyId: string;
}

export interface IPublishFileRequest {
  title: string;
  description?: string;
  accessPolicyId: string;
  usagePolicyId: string;
}

// 202 of POST /datasets and /datasets/inline: the rows are published by a job
export interface IDatasetAccepted {
  datasetId: string;
  jobId: string;
  mediaType: string;
  sizeBytes: number;
}

// 422 invalid-records: the rows that do not match the model
export interface IRowError {
  row: number;
  path: string;
  message: string;
}

export interface IJob {
  id: string;
  type: string;
  status: 'queued' | 'running' | 'succeeded' | 'partially_failed' | 'failed';
  datasetId: string | null;
  counts: Record<string, number>;
  error: string | null;
  errors?: { row: number; status: string; path: string | null; message: string | null }[] | null;
}

export const JOB_DONE = ['succeeded', 'partially_failed', 'failed'];
