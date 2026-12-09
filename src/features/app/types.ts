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
import { IAlertColors } from '../notification/types';
export interface IUser {
  userName: string;
  name: string;
  email: string;
  company: string;
  bpn: string;
  tenant: string;
}
// GET /api/v1/me: the caller's company (tenant) in SDE and their roles.
export interface IMe {
  sub: string;
  did: string | null;
  bpn: string | null;
  name: string | null;
  roles: string[];
  tenantStatus: 'no_connector' | 'pending' | 'provisioning' | 'active' | 'suspended' | null;
}
export interface IAppSlice {
  pageLoading: boolean;
  loggedInUser: IUser;
  me: IMe | null; // null until GET /me answered
  roles: string[];
  useCases: IUseCase[];
  selectedUseCases: string[];
  selectedTags: string[]; // the checked use cases' model tags, to filter the semantic models
  useCaseNames: string[];
  sidebarExpanded: boolean;
}
export interface IUseCase {
  id: string;
  tag?: string;
  title: string;
  checked?: boolean;
}
export interface IExtraOptions {
  showNotification?: boolean;
  message?: string;
  type?: IAlertColors;
}

// Use cases are the tags of the semantic models (e.g. traceability, circular-economy).
export interface ISemanticModelTags {
  items?: { tags?: string[] }[];
}

const toTitle = (tag: string) =>
  tag
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export class UseCaseSelectionModel {
  // `id` is the tag without separators, as the use case images are named (images/circulareconomy.png).
  static fromSemanticModels(page: ISemanticModelTags | undefined | null): IUseCase[] {
    const tags = new Set<string>();
    page?.items?.forEach(model => model.tags?.forEach(tag => tags.add(tag.toLowerCase())));
    return [...tags]
      .sort()
      .map(tag => ({ id: tag.replace(/[^a-z0-9]/g, ''), tag, title: toTitle(tag), checked: false }));
  }
}
