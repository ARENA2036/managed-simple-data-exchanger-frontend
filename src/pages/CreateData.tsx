/********************************************************************************
 * Copyright (c) 2021,2022 FEV Consulting GmbH
 * Copyright (c) 2021,2024 T-Systems International GmbH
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

import { CustomAccordion, Tab, TabPanel, Tabs, Typography } from '@arena2036/portal-shared-components-arena-x';
import { Alert, Box, Button, Grid, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { isEmpty } from 'lodash';
import { SyntheticEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import DownloadSamples from '../components/DownloadSamples';
import PublishFile from '../components/provider/PublishFile';
import SelectedUseCases from '../components/SelectedUseCases';
import SelectSubmodel from '../components/SelectSubmodel';
import SubmodelDataTable from '../components/SubmodelDataTable';
import SubmodelInfo from '../components/SubmodelInfo';
import UploadFile from '../components/UploadFile';
import { setSelectedSubmodelEnabled } from '../features/provider/submodels/slice';
import { useAppDispatch, useAppSelector } from '../features/store';
import { ROLES } from '../helpers/RoleHelper';
import ProviderService from '../services/ProviderService';

// Records can only be published for models enabled for the company; a tenant admin enables them.
function ModelNotEnabled() {
  const { selectedSubmodel } = useAppSelector(state => state.submodelSlice);
  const { roles } = useAppSelector(state => state.appSlice);
  const [enabling, setEnabling] = useState(false);
  const dispatch = useAppDispatch();
  const { t } = useTranslation();
  const isAdmin = roles.includes(ROLES.tenantAdmin);

  const enable = async () => {
    setEnabling(true);
    try {
      await ProviderService.getInstance().setModelEnabled(selectedSubmodel.value, true);
      dispatch(setSelectedSubmodelEnabled());
    } catch {
      // the error is shown by the HTTP service
    } finally {
      setEnabling(false);
    }
  };

  return (
    <Alert
      severity="warning"
      sx={{ mb: 3 }}
      data-testid="model-not-enabled"
      action={
        isAdmin ? (
          <Button color="inherit" size="small" disabled={enabling} onClick={enable}>
            {t('content.provider.enableModel')}
          </Button>
        ) : undefined
      }
    >
      {t(isAdmin ? 'content.provider.notEnabledAdmin' : 'content.provider.notEnabled')}
    </Alert>
  );
}

export default function CreateData() {
  const [activeTab, setActiveTab] = useState(0);
  const [mode, setMode] = useState<'records' | 'file'>('records');
  const { selectedSubmodel } = useAppSelector(state => state.submodelSlice);
  const { t } = useTranslation();

  const handleChange = (event: SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  return (
    <>
      <Typography variant="h3" mb={1}>
        {t('content.provider.heading')}
      </Typography>
      <SelectedUseCases />
      <ToggleButtonGroup
        exclusive
        size="small"
        color="primary"
        value={mode}
        onChange={(_, value) => value && setMode(value)}
        sx={{ mb: 3 }}
      >
        <ToggleButton value="records" data-testid="mode-records">
          {t('content.provider.fileMode.records')}
        </ToggleButton>
        <ToggleButton value="file" data-testid="mode-file">
          {t('content.provider.fileMode.file')}
        </ToggleButton>
      </ToggleButtonGroup>
      {mode === 'file' ? (
        <PublishFile />
      ) : (
        <>
          <Typography variant="body1">{t('content.provider.description_1')}</Typography>
          <Typography variant="body1">{t('content.provider.description_2')}</Typography>
          <ul style={{ margin: 0 }}>
            <li>
              <Typography variant="body1">{t('content.provider.description_2_1')}</Typography>
            </li>
            <li>
              <Typography variant="body1">{t('content.provider.description_2_2')}</Typography>
            </li>
          </ul>
          <Grid container spacing={2} mt={1} mb={3} display={'flex'} alignItems={'flex-end'}>
            <Grid item xs={3}>
              <SelectSubmodel />
            </Grid>
            {!isEmpty(selectedSubmodel) ? (
              <Grid item xs={6}>
                <DownloadSamples submodel={selectedSubmodel.value} name={selectedSubmodel.title} />
              </Grid>
            ) : null}
          </Grid>
          {!isEmpty(selectedSubmodel) && selectedSubmodel.enabled === false ? <ModelNotEnabled /> : null}
          {!isEmpty(selectedSubmodel) ? (
            <Box>
              <CustomAccordion
                items={[
                  {
                    children: <SubmodelInfo />,
                    color: 'background.background07',
                    expanded: false,
                    icon: null,
                    id: 'panel-1',
                    onChange: () => {},
                    title: t('content.provider.previewTableTitle'),
                    sx: {
                      marginTop: 30,
                    },
                  },
                ]}
              />
              <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tabs value={activeTab} onChange={handleChange} aria-label="upload types: tabs" sx={{ pt: 0 }}>
                  <Tab label={t('content.provider.uploadFile')} />
                  <Tab label={t('content.provider.table')} />
                </Tabs>
              </Box>
              <Box>
                <TabPanel value={activeTab} index={0}>
                  <UploadFile />
                </TabPanel>
                <TabPanel value={activeTab} index={1}>
                  <SubmodelDataTable />
                </TabPanel>
              </Box>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
              <Typography variant="body1">{t('content.provider.selectSubmodel')}</Typography>
            </Box>
          )}
        </>
      )}
    </>
  );
}
