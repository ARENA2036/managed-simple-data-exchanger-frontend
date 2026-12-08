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

import { INegotiation, IPartnerCatalog, ITransfer } from '../features/consumer/catalog';
import HttpService from './HttpService';
class ConsumerService extends HttpService {
  public constructor() {
    super({});
  }

  private static classInstance?: ConsumerService;

  public static getInstance() {
    if (!this.classInstance) {
      this.classInstance = new ConsumerService();
    }
    return this.classInstance;
  }

  // SDE backend v1: the partner's catalog through the own connector (DSP 2025-1)
  public async getCatalog(partnerDid: string): Promise<IPartnerCatalog> {
    const res = await this.instance.get<IPartnerCatalog>(`/partners/${encodeURIComponent(partnerDid)}/catalog`);
    return res.data;
  }

  public async negotiate(partnerDid: string, assetId: string, offerId: string): Promise<INegotiation> {
    const res = await this.instance.post<INegotiation>('/negotiations', { partnerDid, assetId, offerId });
    return res.data;
  }

  public async getNegotiation(id: string): Promise<INegotiation> {
    const res = await this.instance.get<INegotiation>(`/negotiations/${id}`);
    return res.data;
  }

  public async startTransfer(agreementId: string): Promise<ITransfer> {
    const res = await this.instance.post<ITransfer>('/transfers', { agreementId });
    return res.data;
  }

  public async getTransfer(id: string): Promise<ITransfer> {
    const res = await this.instance.get<ITransfer>(`/transfers/${id}`);
    return res.data;
  }

  public async getTransferData(id: string) {
    return this.instance.get<Blob>(`/transfers/${id}/data`, { responseType: 'blob' });
  }

  public async fetchConsumerDataOffers(params: unknown) {
    const res = await this.instance({
      method: 'GET',
      url: '/query-data-offers',
      params,
    });
    return res;
  }

  public async subscribeToOffersAndDownload(offers: unknown) {
    const res = await this.instance({
      method: 'POST',
      url: '/subscribe-download-data-offers',
      responseType: 'blob',
      data: offers,
    });
    return res;
  }

  // Get company name by free text
  public async searchLegalEntities(searchStr: string) {
    const res = await this.instance({
      method: 'GET',
      url: `/legal-entities?searchText=${searchStr}&page=0&size=40`,
    });
    return res.data;
  }

  // Get connectors by bpn number
  public async searchConnectorByBPN(payload: string[]) {
    const res = await this.instance({
      method: 'POST',
      url: '/connectors-discovery',
      data: payload,
    });
    return res.data;
  }

  public async getContractAgreementsList(type: string, offSet: number, maxLimit: number) {
    const res = await this.instance({
      method: 'GET',
      url: `/contract-agreements?type=${type}&offset=${offSet}&limit=${maxLimit}`,
    });
    return res;
  }
}

export default ConsumerService;
