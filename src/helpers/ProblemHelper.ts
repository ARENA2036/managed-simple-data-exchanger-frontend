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

// The SDE backend answers errors as RFC 9457 problem details: {type, title, status, detail, ...}.
// The old backend sent {msg}; both are read so a message is shown either way.
interface IProblem {
  title?: string;
  detail?: string;
  msg?: string;
}

export const problemMessage = (data: unknown): string | undefined => {
  if (!data || typeof data !== 'object') return undefined;
  const problem = data as IProblem;
  return problem.detail || problem.title || problem.msg || undefined;
};

// Error bodies of blob or arraybuffer requests (downloads) arrive unparsed.
export const problemMessageAsync = async (data: unknown): Promise<string | undefined> => {
  if (data instanceof Blob) {
    try {
      return problemMessage(JSON.parse(await data.text()));
    } catch {
      return undefined;
    }
  }
  return problemMessage(data);
};
