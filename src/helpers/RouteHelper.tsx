/********************************************************************************
 * Copyright (c) 2022,2024 T-Systems International GmbH
 * Copyright (c) 2022,2024 Contributors to the Eclipse Foundation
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

import { ReactElement } from 'react';

import About from '../pages/About';
import ConsumeData from '../pages/ConsumeData';
import ConsumerContracts from '../pages/ConsumerContracts';
import CreateData from '../pages/CreateData';
import Help from '../pages/Help';
import Home from '../pages/Home';
import Logout from '../pages/Logout';
import PageNotFound from '../pages/PageNotFound';
import Policies from '../pages/Policies';
import ProviderContracts from '../pages/ProviderContracts';
import UploadHistoryNew from '../pages/UploadHistoryNew';
import { POLICY_ROLES, Role, ROLES } from './RoleHelper';

export interface IRoutes {
  key?: string;
  path: string;
  element: ReactElement;
  roles?: Role[];
}
export const ROUTES: IRoutes[] = [
  // Common routes
  {
    path: '/',
    element: <Home />,
  },
  {
    path: '/about',
    element: <About />,
  },
  {
    path: '*',
    element: <PageNotFound />,
  },
  {
    path: '/logout',
    element: <Logout />,
  },
  // Provider routes
  {
    path: '/provider/manual-upload',
    element: <CreateData />,
    roles: [ROLES.provider],
  },
  {
    path: '/provider/policies',
    element: <Policies />,
    roles: POLICY_ROLES,
  },
  {
    path: 'provider/upload-history',
    element: <UploadHistoryNew />,
    roles: [ROLES.provider],
  },
  {
    path: '/provider/contracts',
    element: <ProviderContracts />,
    roles: [ROLES.provider],
  },
  {
    path: '/provider/help',
    element: <Help />,
  },
  // Consumer routes
  {
    path: '/consumer/consume-data',
    element: <ConsumeData />,
    roles: [ROLES.consumer],
  },
  {
    path: '/consumer/contracts',
    element: <ConsumerContracts />,
    roles: [ROLES.consumer],
  },
];
