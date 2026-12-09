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

// Data grids show long values (IDs, DIDs, policy conditions, file names) in full: cells wrap and rows grow,
// instead of the grid's default single line cut off with an ellipsis.
export const WRAP_CELLS_SX = {
  '& .MuiDataGrid-cell': {
    whiteSpace: 'normal !important',
    wordBreak: 'break-word',
    lineHeight: 1.4,
    py: 1,
  },
  '& .MuiDataGrid-cellContent': { whiteSpace: 'normal', overflow: 'visible' },
  '& .MuiDataGrid-columnHeaderTitle': {
    textOverflow: 'clip',
    whiteSpace: 'break-spaces !important',
    lineHeight: 1.4,
  },
};

export const autoRowHeight = () => 'auto' as const;
