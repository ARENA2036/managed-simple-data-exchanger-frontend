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

import { describe, expect, it } from 'vitest';

import { IPolicy } from '../features/provider/policies/types';
import { EMPTY_POLICY_FORM, policySummary, toInput } from '../helpers/PolicyHelper';

const partner = { did: 'did:web:connector-stub:consumer', bpn: 'BPNL000000000002', name: 'Consumer Test GmbH' };
const membership = { leftOperand: 'Membership', operator: 'eq', rightOperand: 'active' };
const purpose = { leftOperand: 'UsagePurpose', operator: 'isAnyOf', rightOperand: ['cx.core.industrycore:1'] };

describe('policy dialog to POST /policies', () => {
  it('sends partners as DIDs for access policies', () => {
    const form = { ...EMPTY_POLICY_FORM, name: ' Partners only ', partners: [partner], constraints: [membership] };
    expect(toInput(form)).toEqual({
      name: 'Partners only',
      type: 'access',
      partnerDids: [partner.did],
      constraints: [membership],
      prohibitions: [],
      obligations: [],
    });
  });

  it('drops partners from usage policies and keeps prohibitions and obligations', () => {
    const restriction = {
      leftOperand: 'UsageRestriction',
      operator: 'isAllOf',
      rightOperand: ['cx.thirdParty.forbidden:1'],
    };
    const form = {
      ...EMPTY_POLICY_FORM,
      name: 'Usage',
      type: 'usage' as const,
      partners: [partner],
      prohibitions: [restriction],
    };
    expect(toInput(form)).toMatchObject({ partnerDids: [], prohibitions: [restriction], obligations: [] });
  });
});

describe('policy table', () => {
  it('summarises the conditions in one line', () => {
    const policy = {
      constraints: [membership, purpose],
      prohibitions: [{ leftOperand: 'AffiliatesRegion', operator: 'isAnyOf', rightOperand: ['cx.region.all:1'] }],
      obligations: [{ leftOperand: 'DataProvisioningEndDurationDays', operator: 'eq', rightOperand: 30 }],
    } as unknown as IPolicy;
    expect(policySummary(policy)).toBe(
      'Membership eq active; UsagePurpose isAnyOf cx.core.industrycore:1; ' +
        'not AffiliatesRegion isAnyOf cx.region.all:1; must DataProvisioningEndDurationDays eq 30',
    );
  });
});
