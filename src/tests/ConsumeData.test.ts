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

import { dataFileName, semanticName, usageSummary } from '../helpers/ConsumerHelper';

describe('consumer catalog', () => {
  it('summarises an offer usage policy, and/or groups flattened', () => {
    const policy = {
      permission: [
        {
          action: 'use',
          constraint: [
            {
              and: [
                { leftOperand: 'FrameworkAgreement', operator: 'eq', rightOperand: 'DataExchangeGovernance:1.0' },
                { leftOperand: 'UsagePurpose', operator: 'isAnyOf', rightOperand: ['cx.core.industrycore:1'] },
              ],
            },
          ],
        },
      ],
    };
    expect(usageSummary(policy)).toBe(
      'FrameworkAgreement eq DataExchangeGovernance:1.0; UsagePurpose isAnyOf cx.core.industrycore:1',
    );
    expect(usageSummary(undefined)).toBe('');
  });

  it('names assets and downloaded files', () => {
    expect(semanticName('urn:samm:io.catenax.serial_part:3.0.0#SerialPart')).toBe('SerialPart 3.0.0');
    const dataset = { assetId: 'urn:uuid:1', title: null } as never;
    expect(dataFileName(dataset, 'application/json')).toBe('urn-uuid-1.json');
  });
});
