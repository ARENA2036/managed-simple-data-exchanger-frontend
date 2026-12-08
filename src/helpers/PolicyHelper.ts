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

import { IConstraint, IPartner, IPolicy, IPolicyInput, PolicyType } from '../features/provider/policies/types';

// The policy dialog's state: partners keep their names for display, the backend takes their DIDs.
export interface IPolicyForm {
  name: string;
  type: PolicyType;
  partners: IPartner[];
  constraints: IConstraint[];
  prohibitions: IConstraint[];
  obligations: IConstraint[];
}

export const EMPTY_POLICY_FORM: IPolicyForm = {
  name: '',
  type: 'access',
  partners: [],
  constraints: [],
  prohibitions: [],
  obligations: [],
};

// Partners only for access policies, prohibitions and obligations only for usage policies.
export function toInput(form: IPolicyForm): IPolicyInput {
  return {
    name: form.name.trim(),
    type: form.type,
    partnerDids: form.type === 'access' ? form.partners.map(p => p.did) : [],
    constraints: form.constraints,
    prohibitions: form.type === 'usage' ? form.prohibitions : [],
    obligations: form.type === 'usage' ? form.obligations : [],
  };
}

export const constraintText = (c: IConstraint) =>
  `${c.leftOperand} ${c.operator} ${Array.isArray(c.rightOperand) ? c.rightOperand.join(', ') : c.rightOperand}`;

// One line for the policy table: the permission's constraints, then prohibitions and obligations.
export const policySummary = (policy: IPolicy) =>
  [
    ...policy.constraints.map(constraintText),
    ...policy.prohibitions.map(c => `not ${constraintText(c)}`),
    ...policy.obligations.map(c => `must ${constraintText(c)}`),
  ].join('; ');
