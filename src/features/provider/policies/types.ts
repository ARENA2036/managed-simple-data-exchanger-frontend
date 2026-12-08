/********************************************************************************
 * Copyright (c) 2026 ARENA2036 e.V.
 * Copyright (c) 2026 Contributors to the Eclipse Foundation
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

// Policies of the SDE backend: access and usage policies are separate, constraints follow the
// Catena-X 2025/9 policy profile (GET /api/v1/policy-templates), access partners are DIDs.

export type PolicyType = 'access' | 'usage';

export interface IConstraint {
  leftOperand: string;
  operator: string;
  rightOperand: string | number | string[];
}

export interface IPartner {
  did: string;
  bpn: string;
  name?: string | null;
}

export interface IPolicy {
  id: string;
  name: string;
  type: PolicyType;
  partners: IPartner[];
  constraints: IConstraint[];
  prohibitions: IConstraint[];
  obligations: IConstraint[];
  edcPolicyId: string | null;
  createdBy: string;
  createdAt: string;
}

export interface IPolicyPage {
  items: IPolicy[];
  total: number;
}

// POST /policies and PUT /policies/{id}
export interface IPolicyInput {
  name: string;
  type: PolicyType;
  partnerDids: string[];
  constraints: IConstraint[];
  prohibitions: IConstraint[];
  obligations: IConstraint[];
}

export type ConstraintScope = 'access' | 'usage.permission' | 'usage.prohibition' | 'usage.obligation';

export interface IConstraintTemplate {
  leftOperand: string;
  title: string;
  operators: string[];
  rightOperandType: 'array' | 'string' | 'integer';
  values: { value: string; legalText: Record<string, string> }[];
  freeInput: boolean;
  pattern: string | null;
  legalText: Record<string, string>;
  scopes: ConstraintScope[];
}

export interface IPreset {
  id: string;
  name: string;
  type: PolicyType;
  description: string;
  permission: IConstraint[];
  prohibition: IConstraint[];
  obligation: IConstraint[];
}

export interface IPolicyTemplates {
  profile: string;
  items: IConstraintTemplate[];
  presets: IPreset[];
}
