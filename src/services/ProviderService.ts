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
import { ICompany, ICompanyConnectorInput, IEmcComponents, IVerification } from '../features/app/company';
import { IJobItem } from '../features/provider/history/types';
import { IPartner, IPolicy, IPolicyInput } from '../features/provider/policies/types';
import { ISemanticModel } from '../features/provider/submodels/types';
import {
  IDatasetAccepted,
  IJob,
  IPolicyRef,
  IPublishFileRequest,
  IPublishRequest,
} from '../features/provider/upload/types';
import HttpService from './HttpService';

const PAGE = 500; // the backend's largest page

class ProviderService extends HttpService {
  constructor() {
    super({});
  }

  private static classInstance?: ProviderService;

  public static getInstance() {
    if (!this.classInstance) {
      this.classInstance = new ProviderService();
    }
    return this.classInstance;
  }

  // Every semantic model, page by page; with tags only the models carrying one of them.
  public async getSemanticModels(tags: string[] = []): Promise<ISemanticModel[]> {
    const models: ISemanticModel[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const { data } = await this.instance.get<{ items: ISemanticModel[]; total: number }>('/semantic-models', {
        params: { limit: PAGE, offset },
      });
      models.push(...data.items);
      if (!data.items.length || models.length >= data.total) break;
    }
    const wanted = new Set(tags.map(tag => tag.toLowerCase()));
    return wanted.size ? models.filter(m => m.tags.some(tag => wanted.has(tag.toLowerCase()))) : models;
  }

  public async getSemanticModel(id: string): Promise<ISemanticModel> {
    const res = await this.instance.get<ISemanticModel>(`/semantic-models/${id}`);
    return res.data;
  }

  public async setModelEnabled(id: string, enabled: boolean) {
    return this.instance.put(`/semantic-models/${id}/enablement`, { enabled });
  }

  public async getTemplate(id: string, format: 'csv' | 'xlsx') {
    return this.instance.get<Blob>(`/semantic-models/${id}/template`, { params: { format }, responseType: 'blob' });
  }

  public async getPolicies(type: 'access' | 'usage'): Promise<IPolicyRef[]> {
    const res = await this.instance.get<{ items: IPolicyRef[] }>('/policies', { params: { type, limit: 500 } });
    return res.data.items;
  }

  // Records mode: CSV, Excel or JSON; the backend stores the file and publishes its rows in a job.
  public async uploadDataset(file: File, request: IPublishRequest): Promise<IDatasetAccepted> {
    const form = new FormData();
    form.append('file', file);
    form.append('mode', 'records');
    form.append('semanticModelId', request.semanticModelId);
    form.append('accessPolicyId', request.accessPolicyId);
    form.append('usagePolicyId', request.usagePolicyId);
    const res = await this.instance.post<IDatasetAccepted>('/datasets', form);
    return res.data;
  }

  // File mode: any file is offered as it is, under a title, without a semantic model
  public async publishFile(file: File, request: IPublishFileRequest): Promise<IDatasetAccepted> {
    const form = new FormData();
    form.append('file', file);
    form.append('mode', 'file');
    form.append('title', request.title);
    if (request.description) form.append('description', request.description);
    form.append('accessPolicyId', request.accessPolicyId);
    form.append('usagePolicyId', request.usagePolicyId);
    const res = await this.instance.post<IDatasetAccepted>('/datasets', form);
    return res.data;
  }

  // The manual-entry table as CSV; the backend checks every row before it answers.
  public async publishInline(csv: string, request: IPublishRequest): Promise<IDatasetAccepted> {
    const res = await this.instance.post<IDatasetAccepted>('/datasets/inline', {
      mode: 'records',
      format: 'csv',
      content: csv,
      ...request,
    });
    return res.data;
  }

  public async getJobItems(id: string, params: { status?: 'failed' | 'succeeded'; limit: number; offset: number }) {
    const res = await this.instance.get<{ items: IJobItem[]; total: number }>(`/jobs/${id}/items`, { params });
    return res.data;
  }

  // The uploaded file as it was received
  public async getDatasetContent(id: string) {
    return this.instance.get<Blob>(`/datasets/${id}/content`, { responseType: 'blob' });
  }

  public async savePolicy(input: IPolicyInput, id?: string): Promise<IPolicy> {
    const res = id
      ? await this.instance.put<IPolicy>(`/policies/${id}`, input)
      : await this.instance.post<IPolicy>('/policies', input);
    return res.data;
  }

  // Business partners by name, BPN or DID (portal registry and connector discovery)
  // registeredOnly: only companies that can exchange data on this SDE (policy partners)
  public async searchPartners(q: string, registeredOnly = false): Promise<IPartner[]> {
    const res = await this.instance.get<{ items: IPartner[] }>('/partners', { params: { q, registeredOnly } });
    return res.data.items;
  }

  // The own company (tenant admins): its connector and DTR, in any status
  public async getCompany(): Promise<ICompany> {
    const res = await this.instance.get<ICompany>('/company');
    return res.data;
  }

  // Set the company's connector and DTR; the backend verifies them and activates the company when all pass
  public async setCompanyConnector(body: ICompanyConnectorInput): Promise<IVerification> {
    const res = await this.instance.put<IVerification>('/company/connector', body);
    return res.data;
  }

  // The company's connectors and registries in EMC, to fill in the connector form
  public async getEmcComponents(): Promise<IEmcComponents> {
    const res = await this.instance.get<IEmcComponents>('/company/emc-components');
    return res.data;
  }

  public async getJob(id: string): Promise<IJob> {
    const res = await this.instance.get<IJob>(`/jobs/${id}`);
    return res.data;
  }
}

export default ProviderService;
