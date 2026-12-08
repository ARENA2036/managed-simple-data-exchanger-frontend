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

import { ICatalogDataset } from '../features/consumer/catalog';

interface OdrlConstraint {
  leftOperand?: unknown;
  operator?: unknown;
  rightOperand?: unknown;
  and?: OdrlConstraint[];
  or?: OdrlConstraint[];
}

const operand = (value: unknown) =>
  typeof value === 'object' && value !== null ? (value as { '@id'?: string })['@id'] : value;

function flatten(constraints: OdrlConstraint[] | OdrlConstraint | undefined): string[] {
  if (!constraints) return [];
  const list = Array.isArray(constraints) ? constraints : [constraints];
  return list.flatMap(c => {
    if (c.and || c.or) return flatten(c.and ?? c.or);
    const right = Array.isArray(c.rightOperand) ? c.rightOperand.map(operand).join(', ') : operand(c.rightOperand);
    return [`${operand(c.leftOperand)} ${operand(c.operator)} ${right}`];
  });
}

// The usage policy of an offer in one line: the permission's constraints (and/or groups flattened).
export function usageSummary(policy: Record<string, unknown> | undefined): string {
  const permissions = (policy?.permission ?? policy?.['odrl:permission'] ?? []) as
    | { constraint?: OdrlConstraint[] }[]
    | { constraint?: OdrlConstraint[] };
  const list = Array.isArray(permissions) ? permissions : [permissions];
  return list.flatMap(p => flatten(p.constraint)).join('; ');
}

// The aspect name of a semantic ID: urn:samm:io.catenax.serial_part:3.0.0#SerialPart -> SerialPart 3.0.0
export function semanticName(semanticId: string | null): string {
  const match = semanticId?.match(/^urn:samm:[^:]+:([^#]+)#(.+)$/);
  return match ? `${match[2]} ${match[1]}` : semanticId ?? '';
}

// A file name for downloaded data, from its media type
export function dataFileName(dataset: ICatalogDataset, mediaType: string | undefined): string {
  const base = (dataset.title ?? dataset.assetId).replace(/[^A-Za-z0-9._-]+/g, '-');
  const ext = mediaType?.includes('json')
    ? 'json'
    : mediaType?.includes('csv')
      ? 'csv'
      : mediaType?.includes('pdf')
        ? 'pdf'
        : 'bin';
  return `${base}.${ext}`;
}
