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

import { UseCaseSelectionModel } from '../features/app/types';
import { problemMessage, problemMessageAsync } from '../helpers/ProblemHelper';
import { hasAnyRole, POLICY_ROLES, ROLES } from '../helpers/RoleHelper';

describe('roles from GET /me', () => {
  it('grants a route when the user has one of its roles', () => {
    expect(hasAnyRole(['provider', 'consumer'], [ROLES.consumer])).toBe(true);
    expect(hasAnyRole(['tenant_admin'], POLICY_ROLES)).toBe(true);
    expect(hasAnyRole(['consumer'], [ROLES.provider])).toBe(false);
    expect(hasAnyRole([], undefined)).toBe(true); // routes without roles are for everyone
  });
});

describe('problem details', () => {
  it('shows detail, then title, then the old msg', () => {
    expect(problemMessage({ title: 'Record not found', detail: 'No record 42' })).toBe('No record 42');
    expect(problemMessage({ title: 'Forbidden' })).toBe('Forbidden');
    expect(problemMessage({ msg: 'old backend' })).toBe('old backend');
    expect(problemMessage('text')).toBeUndefined();
  });

  it('reads error bodies of downloads', async () => {
    const blob = new Blob([JSON.stringify({ title: 'Gone', detail: 'Dataset deleted' })], { type: 'application/json' });
    expect(await problemMessageAsync(blob)).toBe('Dataset deleted');
    expect(await problemMessageAsync(new Blob(['not json']))).toBeUndefined();
  });
});

describe('use cases from semantic model tags', () => {
  it('collects distinct tags, sorted, named like the tile images', () => {
    const page = { items: [{ tags: ['traceability', 'circular-economy'] }, { tags: ['Traceability'] }, {}] };
    expect(UseCaseSelectionModel.fromSemanticModels(page)).toEqual([
      { id: 'circulareconomy', tag: 'circular-economy', title: 'Circular Economy', checked: false },
      { id: 'traceability', tag: 'traceability', title: 'Traceability', checked: false },
    ]);
    expect(UseCaseSelectionModel.fromSemanticModels(undefined)).toEqual([]);
  });
});
