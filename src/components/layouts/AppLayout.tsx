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
import { Alert, Box, Button, Stack } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

import { useGetMeQuery, useGetUseCasesQuery } from '../../features/app/apiSlice';
import { emcUrl } from '../../features/app/company';
import { useAppSelector } from '../../features/store';
import { ROLES } from '../../helpers/RoleHelper';
import CompanyConnectorDialog from '../company/CompanyConnectorDialog';
import Nav from '../Nav';
import Sidebar from '../sidebar';

// Why the SDE APIs answer 403 for this user's company, if they do: not registered, no connector yet,
// being set up, suspended. A company without a connector is pointed to EMC; its tenant admin enters it here.
function TenantNotice({ recheck }: Readonly<{ recheck: () => void }>) {
  const { t } = useTranslation();
  const { me, roles } = useAppSelector(state => state.appSlice);
  const [settingUp, setSettingUp] = useState(false);
  if (!me || me.tenantStatus === 'active') return null;
  // No bpn claim: a user of no company (e.g. a platform admin), so no company APIs either
  const status = me.bpn ? me.tenantStatus ?? 'unregistered' : 'noBpn';
  const isAdmin = roles.includes(ROLES.tenantAdmin);
  const emc = emcUrl();
  const actions = status === 'no_connector' || status === 'pending';
  return (
    <Alert
      severity={status === 'suspended' ? 'error' : 'info'}
      sx={{ mb: 3 }}
      data-testid="tenant-notice"
      action={
        actions ? (
          <Stack direction="row" spacing={1}>
            {emc && status === 'no_connector' && (
              <Button color="inherit" size="small" href={emc} target="_blank" rel="noopener">
                {t('content.tenant.openEmc')}
              </Button>
            )}
            {isAdmin && (
              <Button color="inherit" size="small" onClick={() => setSettingUp(true)} data-testid="setup-connector">
                {t('content.tenant.setUpConnector')}
              </Button>
            )}
            <Button color="inherit" size="small" onClick={recheck}>
              {t('content.tenant.checkAgain')}
            </Button>
          </Stack>
        ) : undefined
      }
    >
      {t(`content.tenant.${status}`, { bpn: me.bpn ?? '-' })}
      {actions && (
        <Box component="span" display="block" mt={1}>
          {t(isAdmin ? 'content.tenant.adminHint' : 'content.tenant.userHint')}
        </Box>
      )}
      <CompanyConnectorDialog
        open={settingUp}
        onClose={activated => {
          setSettingUp(false);
          if (activated) recheck();
        }}
      />
    </Alert>
  );
}

// Data exchange pages need an active company; until then the notice above is all they show.
const EXCHANGE_PAGES = /^\/?(provider|consumer)\//;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function AppLayout(props: any) {
  useGetUseCasesQuery({});
  const { refetch } = useGetMeQuery({});
  const { me } = useAppSelector(state => state.appSlice);
  const { pathname } = useLocation();
  const blocked = Boolean(me?.bpn) && me?.tenantStatus !== 'active' && EXCHANGE_PAGES.test(pathname);

  return (
    <Box sx={{ my: 0, mx: 'auto', overflowY: 'auto', overflowX: 'hidden', height: '100vh' }}>
      <Box>
        <Nav />
        <Box sx={{ display: 'flex', mt: 8, height: 'calc(100vh - 64px)', overflow: 'hidden' }}>
          <Sidebar />
          <Box sx={{ width: '100%', height: '100%', overflowY: 'scroll' }}>
            <Box sx={{ flex: 1, p: 4 }}>
              <TenantNotice recheck={refetch} />
              {blocked ? null : props.children}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
