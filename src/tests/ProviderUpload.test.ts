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

import { toListItem } from '../features/provider/submodels/slice';
import { leafFields, toCsv } from '../helpers/SchemaFields';

// $ref, allOf, an array of objects, an enum and a recursive type: the backend's
// leaf_fields gives exactly these paths, types and required flags for this schema.
const schema = {
  type: 'object',
  required: ['catenaXId', 'localIdentifiers'],
  properties: {
    catenaXId: { type: 'string', description: 'Twin id', examples: ['urn:uuid:1'] },
    localIdentifiers: { type: 'array', minItems: 1, items: { $ref: '#/components/schemas/Key' } },
    site: {
      allOf: [
        { $ref: '#/components/schemas/Named' },
        { properties: { country: { type: 'string', enum: ['DEU', 'FRA'] } } },
      ],
    },
    children: { $ref: '#/components/schemas/Node' },
  },
  components: {
    schemas: {
      Key: {
        type: 'object',
        required: ['key'],
        properties: { key: { type: 'string' }, value: { type: ['string', 'null'] } },
      },
      Named: { type: 'object', properties: { name: { type: 'string' } } },
      Node: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          children: { type: 'array', items: { $ref: '#/components/schemas/Node' } },
        },
      },
    },
  },
};

describe('model columns (same as the backend template)', () => {
  it('lists every leaf as a dotted path', () => {
    expect(leafFields(schema).map(f => [f.path, f.type, f.required])).toEqual([
      ['catenaXId', 'string', true],
      ['localIdentifiers.0.key', 'string', true],
      ['localIdentifiers.0.value', 'string|null', false],
      ['site.name', 'string', false],
      ['site.country', 'string', false],
      ['children.id', 'integer', false],
      ['children.children.0', 'object', false],
    ]);
  });

  it('keeps description, example and enum for the table', () => {
    const [twin, , , , country] = leafFields(schema);
    expect(twin).toMatchObject({ description: 'Twin id', example: 'urn:uuid:1' });
    expect(country.enum).toEqual(['DEU', 'FRA']);
  });
});

describe('manual entry as CSV', () => {
  it('writes the columns and quotes where needed', () => {
    const csv = toCsv(
      ['catenaXId', 'name', 'children.children.0'],
      [
        { catenaXId: 'urn:uuid:1', name: 'Gear, "big"', 'children.children.0': { id: 2 } },
        { catenaXId: 'urn:uuid:2', name: null },
      ],
    );
    expect(csv).toBe('catenaXId,name,children.children.0\r\nurn:uuid:1,"Gear, ""big""","{""id"":2}"\r\nurn:uuid:2,,');
  });
});

describe('model list', () => {
  it('names the model with its version and keeps whether it is enabled', () => {
    const model = {
      id: 'm1',
      semanticId: 'urn:samm:io.catenax.serial_part:3.0.0#SerialPart',
      namespace: 'io.catenax.serial_part',
      name: 'SerialPart',
      version: '3.0.0',
      description: null as string | null,
      tags: ['traceability'],
      enabled: false,
    };
    expect(toListItem(model)).toEqual({
      id: 'm1',
      title: 'SerialPart 3.0.0',
      value: 'm1',
      semanticId: model.semanticId,
      enabled: false,
    });
  });
});
