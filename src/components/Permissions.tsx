/********************************************************************************
 * Copyright (c) 2022,2024 T-Systems International GmbH
 * Copyright (c) 2025 ARENA2036 e.V.
 * Copyright (c) 2022,2024 Contributors to the Eclipse Foundation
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

import { ErrorPage } from '@arena2036/portal-shared-components-arena-x';
import { ReactElement } from 'react';

import { useAppSelector } from '../features/store';
import { hasAnyRole } from '../helpers/RoleHelper';

// Shows the children when the user has one of the roles in `values` (from GET /me); no `values` = everyone.
export default function Permissions(
  props: Readonly<{ values?: string[]; children: ReactElement; fullPage?: boolean }>,
) {
  const { me, roles } = useAppSelector(state => state.appSlice);
  if (hasAnyRole(roles, props.values)) return props.children;
  if (me && props.fullPage) {
    return (
      <ErrorPage title="You have no permission to view this content" description="Please contact your administrator" />
    );
  }
  return null; // roles not loaded yet, or a menu entry to hide
}
