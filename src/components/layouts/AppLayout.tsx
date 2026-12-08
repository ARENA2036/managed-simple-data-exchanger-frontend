/********************************************************************************
 * Copyright (c) 2022,2024 T-Systems International GmbH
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
import { Alert, Box } from '@mui/material';
import { useTranslation } from 'react-i18next';

import { useGetMeQuery, useGetUseCasesQuery } from '../../features/app/apiSlice';
import { useAppSelector } from '../../features/store';
import Nav from '../Nav';
import Sidebar from '../sidebar';

// Why the SDE APIs answer 403 for this user's company, if they do: not registered, being set up, suspended.
function TenantNotice() {
  const { t } = useTranslation();
  const { me } = useAppSelector(state => state.appSlice);
  if (!me || me.tenantStatus === 'active') return null;
  // No bpn claim: a user of no company (e.g. a platform admin), so no company APIs either
  const status = me.bpn ? me.tenantStatus ?? 'unregistered' : 'noBpn';
  return (
    <Alert severity={status === 'suspended' ? 'error' : 'info'} sx={{ mb: 3 }} data-testid="tenant-notice">
      {t(`content.tenant.${status}`, { bpn: me.bpn ?? '-' })}
    </Alert>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function AppLayout(props: any) {
  useGetUseCasesQuery({});
  useGetMeQuery({});

  return (
    <Box sx={{ my: 0, mx: 'auto', overflowY: 'auto', overflowX: 'hidden', height: '100vh' }}>
      <Box>
        <Nav />
        <Box sx={{ display: 'flex', mt: 8, height: 'calc(100vh - 64px)', overflow: 'hidden' }}>
          <Sidebar />
          <Box sx={{ width: '100%', height: '100%', overflowY: 'scroll' }}>
            <Box sx={{ flex: 1, p: 4 }}>
              <TenantNotice />
              {props.children}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
