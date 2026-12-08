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

// The columns of a semantic model: every leaf field as a dotted path, array elements with index 0
// (`localIdentifiers.0.value`). Same walk as the backend's app/domain/models/paths.py, so the
// manual-entry table has exactly the columns of GET /semantic-models/{id}/template.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Schema = Record<string, any>;

export interface SchemaField {
  path: string;
  type: string;
  required: boolean;
  description?: string;
  enum?: unknown[];
  example?: unknown;
}

const MAX_DEPTH = 32;
const MAX_REF_HOPS = 32;
const RECURSIVE_NOTE = 'Recursive structure: give the whole value as nested JSON.';

function pointer(root: Schema, ref: string): Schema {
  if (!ref.startsWith('#/')) throw new Error(`only local $ref is supported, got ${ref}`);
  let target: any = root;
  for (const raw of ref.slice(2).split('/')) {
    const part = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    if (target === null || typeof target !== 'object' || !(part in target)) throw new Error(`unresolvable $ref ${ref}`);
    target = target[part];
  }
  return target;
}

function deref(node: Schema, root: Schema): [Schema, Set<string>] {
  const refs = new Set<string>();
  while ('$ref' in node) {
    if (refs.size >= MAX_REF_HOPS) throw new Error('$ref chain too long');
    const { $ref, ...siblings } = node;
    refs.add($ref);
    node = { ...pointer(root, $ref), ...siblings };
  }
  if ('allOf' in node) {
    const { allOf, ...merged } = node;
    const properties = { ...(merged.properties ?? {}) };
    for (const raw of allOf as Schema[]) {
      const [part, partRefs] = deref(raw, root);
      partRefs.forEach(r => refs.add(r));
      Object.assign(properties, part.properties ?? {});
      for (const key of ['type', 'items', 'required']) if (key in part && !(key in merged)) merged[key] = part[key];
    }
    if (Object.keys(properties).length) merged.properties = properties;
    node = merged;
  }
  return [node, refs];
}

function typeOf(node: Schema): string {
  const kind = node.type;
  if (Array.isArray(kind)) return kind.join('|');
  if (kind) return String(kind);
  const options: Schema[] = [...(node.oneOf ?? []), ...(node.anyOf ?? [])];
  return options.map(o => String(o.type ?? 'any')).join('|') || 'any';
}

function leaf(path: string, node: Schema, required: boolean, description?: string): SchemaField {
  return {
    path,
    type: typeOf(node),
    required,
    description: description ?? node.description,
    enum: Array.isArray(node.enum) ? node.enum : undefined,
    example: Array.isArray(node.examples) ? node.examples[0] : node.example,
  };
}

function walk(
  raw: Schema,
  root: Schema,
  prefix: string,
  required: boolean,
  ancestors: Set<string>,
  depth: number,
  out: SchemaField[],
) {
  if (depth > MAX_DEPTH) throw new Error(`nesting deeper than ${MAX_DEPTH} levels at ${prefix}`);
  const [node, refs] = deref(raw, root);
  if ([...refs].some(r => ancestors.has(r))) {
    // A type that contains itself: one JSON-valued column.
    if (prefix)
      out.push({
        ...leaf(prefix, node, required, [node.description, RECURSIVE_NOTE].filter(Boolean).join(' ')),
        type: 'object',
      });
    return;
  }
  const seen = new Set([...ancestors, ...refs]);
  const options: Schema[] = [...(node.oneOf ?? []), ...(node.anyOf ?? [])];
  if (node.properties && typeof node.properties === 'object' && Object.keys(node.properties).length) {
    const needed = new Set<string>(node.required ?? []);
    for (const [name, child] of Object.entries<Schema>(node.properties)) {
      const path = prefix ? `${prefix}.${name}` : name;
      walk(child, root, path, required && needed.has(name), seen, depth + 1, out);
    }
  } else if (node.items && typeof node.items === 'object' && !Array.isArray(node.items)) {
    const needsOne = required && (node.minItems ?? 0) > 0;
    walk(node.items, root, prefix ? `${prefix}.0` : '0', needsOne, seen, depth + 1, out);
  } else if (options.length && options.some(o => 'properties' in deref(o, root)[0])) {
    out.push(leaf(prefix, node, required));
    for (const option of options) walk(option, root, prefix, false, seen, depth + 1, out);
  } else if (prefix) {
    out.push(leaf(prefix, node, required));
  }
}

export function leafFields(schema: Schema): SchemaField[] {
  const out: SchemaField[] = [];
  walk(schema, schema, '', true, new Set(), 0, out);
  const unique = new Map<string, SchemaField>();
  out.forEach(field => {
    if (!unique.has(field.path)) unique.set(field.path, field);
  });
  return [...unique.values()];
}

// The rows of the manual-entry table as CSV for POST /datasets/inline; the backend turns the
// dotted columns back into records and converts the values to the schema's types.
export function toCsv(paths: string[], rows: Record<string, unknown>[]): string {
  const cell = (value: unknown) => {
    if (value === null || value === undefined) return '';
    const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [paths.map(cell).join(','), ...rows.map(row => paths.map(path => cell(row[path])).join(','))].join('\r\n');
}
