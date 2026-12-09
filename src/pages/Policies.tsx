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

import { Button, IconButton, Tooltips, Typography } from '@arena2036/portal-shared-components-arena-x';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import { Box, Grid, LinearProgress } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import NoDataPlaceholder from '../components/NoDataPlaceholder';
import PolicyDialog from '../components/policies/PolicyDialog';
import { useDeletePolicyMutation, useGetPoliciesQuery } from '../features/provider/policies/apiSlice';
import { IPolicy } from '../features/provider/policies/types';
import { useAppSelector } from '../features/store';
import { autoRowHeight, WRAP_CELLS_SX } from '../helpers/GridHelper';
import { policySummary } from '../helpers/PolicyHelper';
import { ROLES } from '../helpers/RoleHelper';
import { formatDate } from '../utils/utils';

// The company's access and usage policies; uploads choose one of each. Tenant admins manage them.
function Policies() {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [editing, setEditing] = useState<IPolicy | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { roles } = useAppSelector(state => state.appSlice);
  const isAdmin = roles.includes(ROLES.tenantAdmin);
  const { t } = useTranslation();

  const { data, isFetching } = useGetPoliciesQuery({ limit: pageSize, offset: page * pageSize });
  const [deletePolicy] = useDeletePolicyMutation();

  const open = (policy: IPolicy | null) => {
    setEditing(policy);
    setDialogOpen(true);
  };

  const columns: GridColDef[] = [
    { field: 'name', headerName: t('content.policies.columns.name'), minWidth: 200, flex: 1.2, sortable: false },
    {
      field: 'type',
      headerName: t('content.policies.columns.type'),
      minWidth: 120,
      flex: 0.6,
      sortable: false,
      valueGetter: ({ row }) => t(`content.policies.types.${row.type}`),
    },
    {
      field: 'partners',
      headerName: t('content.policies.columns.partners'),
      minWidth: 170,
      flex: 1.2,
      sortable: false,
      valueGetter: ({ row }) =>
        row.type === 'access'
          ? row.partners.map((p: { bpn: string }) => p.bpn).join(', ') || t('content.policies.allMembers')
          : '',
    },
    {
      field: 'constraints',
      headerName: t('content.policies.columns.constraints'),
      minWidth: 250,
      flex: 2.5,
      sortable: false,
      renderCell: ({ row }) => (
        <Tooltips tooltipPlacement="bottom-start" tooltipText={policySummary(row)}>
          <span>{policySummary(row)}</span>
        </Tooltips>
      ),
    },
    {
      field: 'createdAt',
      headerName: t('content.policies.columns.created'),
      minWidth: 190,
      flex: 0.8,
      sortable: false,
      valueGetter: ({ row }) => formatDate(row.createdAt),
    },
  ];
  if (isAdmin)
    columns.push({
      field: 'actions',
      headerName: '',
      align: 'right',
      sortable: false,
      minWidth: 110,
      flex: 0.6,
      renderCell: ({ row }) => (
        <>
          <Tooltips tooltipPlacement="bottom" tooltipText={t('content.policies.editPolicy')}>
            <span>
              <IconButton aria-label="edit" size="small" sx={{ mr: 2 }} onClick={() => open(row)}>
                <EditIcon color="action" fontSize="small" />
              </IconButton>
            </span>
          </Tooltips>
          <Tooltips tooltipPlacement="bottom" tooltipText={t('content.policies.deletePolicy')}>
            <span>
              <IconButton aria-label="delete" size="small" onClick={() => deletePolicy(row.id)}>
                <DeleteIcon color="action" fontSize="small" />
              </IconButton>
            </span>
          </Tooltips>
        </>
      ),
    });

  return (
    <>
      <Grid container spacing={2} alignItems="center" mb={4}>
        <Grid item xs={10}>
          <Typography variant="h3" mb={1}>
            {t('content.policies.title')}
          </Typography>
          <Typography variant="body1">{t('content.policies.subtitle')}</Typography>
          <ul style={{ margin: 0, marginTop: '10px' }}>
            {[1, 2, 3].map(e => (
              <li key={e}>
                <Typography variant="body2">{t(`content.policies.page_description_${e}`)}</Typography>
              </li>
            ))}
          </ul>
          {!isAdmin && (
            <Typography variant="body2" mt={1} color="text.secondary">
              {t('content.policies.readOnly')}
            </Typography>
          )}
        </Grid>
        <Grid item xs={2} display={'flex'} justifyContent={'flex-end'}>
          {isAdmin && (
            <Button color="primary" variant="contained" size="small" onClick={() => open(null)}>
              {t('content.policies.addPolicy')}
            </Button>
          )}
        </Grid>
      </Grid>
      <Box>
        <DataGrid
          autoHeight
          loading={isFetching}
          rowCount={data?.total ?? 0}
          getRowId={row => row.id}
          disableColumnMenu
          disableColumnSelector
          disableDensitySelector
          disableSelectionOnClick
          columns={columns}
          paginationMode="server"
          rows={data?.items ?? []}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          page={page}
          onPageChange={setPage}
          rowsPerPageOptions={[10, 15, 20, 100]}
          getRowHeight={autoRowHeight}
          sx={{
            ...WRAP_CELLS_SX,
            '& .MuiDataGrid-columnHeaderTitle': {
              textOverflow: 'clip',
              whiteSpace: 'break-spaces !important',
              maxHeight: 'none !important',
              lineHeight: 1.4,
            },
            '& .MuiBox-root': { display: 'none' },
          }}
          components={{
            LoadingOverlay: LinearProgress,
            NoRowsOverlay: () => NoDataPlaceholder('content.common.noData'),
            NoResultsOverlay: () => NoDataPlaceholder('content.common.noResults'),
          }}
        />
      </Box>
      <PolicyDialog open={dialogOpen} policy={editing} onClose={() => setDialogOpen(false)} />
    </>
  );
}

export default Policies;
