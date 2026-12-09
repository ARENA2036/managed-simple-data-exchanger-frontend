/********************************************************************************
 * Copyright (c) 2023,2024 T-Systems International GmbH
 * Copyright (c) 2023,2024 Contributors to the Eclipse Foundation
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
import { IconButton, LoadingButton, Tooltips, Typography } from '@arena2036/portal-shared-components-arena-x';
import { Refresh } from '@mui/icons-material';
import CancelIcon from '@mui/icons-material/Cancel';
import { Box, Grid, LinearProgress } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { useTranslation } from 'react-i18next';

import {
  AgreementRole,
  useGetAgreementsQuery,
  useGetNegotiationsQuery,
  useRetireAgreementMutation,
  useTerminateNegotiationMutation,
} from '../features/provider/contracts/apiSlice';
import { usageSummary } from '../helpers/ConsumerHelper';
import { autoRowHeight, WRAP_CELLS_SX } from '../helpers/GridHelper';
import { formatDate } from '../utils/utils';
import NoDataPlaceholder from './NoDataPlaceholder';

const FINAL = ['FINALIZED', 'TERMINATED'];

const gridSx = { ...WRAP_CELLS_SX, '& .MuiBox-root': { display: 'none' } };

interface Props {
  type: AgreementRole;
  title: string;
  subtitle: string;
}

// Contract agreements of the company's connector on one side (GET /agreements?role=). Providers retire
// agreements on their data; consumers see their running negotiations and can terminate them.
export default function ContractsTable({ type, title, subtitle }: Readonly<Props>) {
  const { t } = useTranslation();
  const { data, isFetching, refetch } = useGetAgreementsQuery(type);
  const { data: negotiations, isFetching: loadingNegotiations } = useGetNegotiationsQuery(undefined, {
    skip: type !== 'consumer',
  });
  const [retire] = useRetireAgreementMutation();
  const [terminate] = useTerminateNegotiationMutation();
  const running = (negotiations?.items ?? []).filter(n => !FINAL.includes(n.state));

  const columns: GridColDef[] = [
    { field: 'agreementId', headerName: t('content.contracts.agreementId'), minWidth: 220, flex: 1.5, sortable: false },
    { field: 'assetId', headerName: t('content.contracts.assetId'), minWidth: 200, flex: 1.3, sortable: false },
    {
      field: 'partner',
      headerName: t(`content.contracts.partner.${type}`),
      minWidth: 180,
      flex: 1.2,
      sortable: false,
      valueGetter: ({ row }) => row.partner.name ?? row.partner.bpn ?? row.partner.did ?? '',
    },
    {
      field: 'policy',
      headerName: t('content.contracts.usagePolicy'),
      minWidth: 220,
      flex: 2,
      sortable: false,
      renderCell: ({ row }) => (
        <Tooltips tooltipPlacement="bottom-start" tooltipText={usageSummary(row.policy)}>
          <span>{usageSummary(row.policy)}</span>
        </Tooltips>
      ),
    },
    {
      field: 'signedAt',
      headerName: t('content.contracts.signedAt'),
      minWidth: 180,
      flex: 1,
      sortable: false,
      valueGetter: ({ row }) => (row.signedAt ? formatDate(row.signedAt) : ''),
    },
    {
      field: 'retired',
      headerName: t('content.contracts.state'),
      minWidth: 120,
      sortable: false,
      renderCell: ({ row }) => (
        <Tooltips tooltipPlacement="bottom" tooltipText={row.retireReason ?? ''}>
          <Typography variant="body2" color={row.retired ? 'error.main' : 'success.main'}>
            {t(row.retired ? 'content.contracts.retired' : 'content.contracts.active')}
          </Typography>
        </Tooltips>
      ),
    },
  ];
  if (type === 'provider')
    columns.push({
      field: 'actions',
      headerName: '',
      minWidth: 80,
      sortable: false,
      align: 'center',
      renderCell: ({ row }) =>
        row.retired ? null : (
          <Tooltips tooltipPlacement="bottom" tooltipText={t('content.contracts.retire')}>
            <span>
              <IconButton aria-label="retire" size="small" onClick={() => retire(row.agreementId)}>
                <CancelIcon color="error" fontSize="small" />
              </IconButton>
            </span>
          </Tooltips>
        ),
    });

  const negotiationColumns: GridColDef[] = [
    { field: 'assetId', headerName: t('content.contracts.assetId'), minWidth: 220, flex: 1.5, sortable: false },
    {
      field: 'partnerBpn',
      headerName: t('content.contracts.partner.consumer'),
      minWidth: 160,
      flex: 1,
      sortable: false,
    },
    { field: 'state', headerName: t('content.contracts.state'), minWidth: 140, flex: 1, sortable: false },
    {
      field: 'createdAt',
      headerName: t('content.contracts.startedAt'),
      minWidth: 180,
      flex: 1,
      sortable: false,
      valueGetter: ({ row }) => formatDate(row.createdAt),
    },
    {
      field: 'actions',
      headerName: '',
      minWidth: 80,
      sortable: false,
      align: 'center',
      renderCell: ({ row }) => (
        <Tooltips tooltipPlacement="bottom" tooltipText={t('content.contracts.terminate')}>
          <span>
            <IconButton aria-label="terminate" size="small" onClick={() => terminate(row.id)}>
              <CancelIcon color="error" fontSize="small" />
            </IconButton>
          </span>
        </Tooltips>
      ),
    },
  ];

  return (
    <>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={9}>
          <Typography variant="h3" mb={1}>
            {title}
          </Typography>
          <Typography variant="body1">{subtitle}</Typography>
        </Grid>
        <Grid item xs={3} display="flex" justifyContent="flex-end">
          <LoadingButton
            size="small"
            variant="contained"
            label={t('button.refresh')}
            onButtonClick={refetch}
            startIcon={<Refresh />}
            loadIndicator={t('content.common.loading')}
            loading={isFetching}
          />
        </Grid>
      </Grid>
      <Box sx={{ mt: 4 }} data-testid="agreements">
        <DataGrid
          autoHeight
          loading={isFetching}
          rows={data?.items ?? []}
          getRowId={row => row.agreementId}
          columns={columns}
          disableColumnMenu
          disableSelectionOnClick
          rowsPerPageOptions={[10, 25, 50, 100]}
          initialState={{ pagination: { pageSize: 10 } }}
          components={{
            LoadingOverlay: LinearProgress,
            NoRowsOverlay: () => NoDataPlaceholder('content.common.noData'),
          }}
          getRowHeight={autoRowHeight}
          sx={gridSx}
        />
      </Box>
      {type === 'consumer' && (
        <Box sx={{ mt: 5 }} data-testid="negotiations">
          <Typography variant="h5" mb={2}>
            {t('content.contracts.runningNegotiations')}
          </Typography>
          <DataGrid
            autoHeight
            loading={loadingNegotiations}
            rows={running}
            getRowId={row => row.id}
            columns={negotiationColumns}
            disableColumnMenu
            disableSelectionOnClick
            hideFooter={running.length <= 10}
            components={{
              LoadingOverlay: LinearProgress,
              NoRowsOverlay: () => NoDataPlaceholder('content.contracts.noRunning'),
            }}
            getRowHeight={autoRowHeight}
            sx={gridSx}
          />
        </Box>
      )}
    </>
  );
}
