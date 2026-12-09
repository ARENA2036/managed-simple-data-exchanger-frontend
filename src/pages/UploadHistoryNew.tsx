/********************************************************************************
 * Copyright (c) 2023,2024 T-Systems International GmbH
 * Copyright (c) 2025 ARENA2036 e.V.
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
import { IconButton, LoadingButton, theme, Tooltips, Typography } from '@arena2036/portal-shared-components-arena-x';
import { Refresh } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import { Box, Grid, LinearProgress } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import saveAs from 'file-saver';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import UploadHistoryErrorDialog from '../components/dialogs/UploadHistoryErrorDialog';
import NoDataPlaceholder from '../components/NoDataPlaceholder';
import { useDeleteDatasetMutation, useGetDatasetsQuery } from '../features/provider/history/apiSlice';
import { DatasetStatus, IDataset } from '../features/provider/history/types';
import { JOB_DONE } from '../features/provider/upload/types';
import { autoRowHeight, WRAP_CELLS_SX } from '../helpers/GridHelper';
import ProviderService from '../services/ProviderService';
import { formatDate } from '../utils/utils';

const POLL_MS = 3000; // while an upload is still being published or deleted
const DELETE_WAIT_POLLS = 40;

const STATUS_COLOR: Record<DatasetStatus, string> = {
  processing: theme.palette.info.main,
  published: theme.palette.success.main,
  partially_failed: theme.palette.warning.main,
  failed: theme.palette.error.main,
  deleted: theme.palette.text.secondary,
};

const sizeText = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1048576
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / 1048576).toFixed(1)} MB`;

// The company's uploads (datasets), newest first, with what their publish job did.
function UploadHistoryNew() {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [rowsOf, setRowsOf] = useState<IDataset | null>(null);
  const [models, setModels] = useState<Record<string, string>>({});
  const [polling, setPolling] = useState(0);
  const { t } = useTranslation();

  const { data, isFetching, refetch } = useGetDatasetsQuery(
    { limit: pageSize, offset: page * pageSize },
    { pollingInterval: polling },
  );
  const [deleteDataset] = useDeleteDatasetMutation();

  useEffect(() => {
    setPolling(data?.items.some(d => d.status === 'processing') ? POLL_MS : 0);
  }, [data]);

  useEffect(() => {
    ProviderService.getInstance()
      .getSemanticModels()
      .then(list => setModels(Object.fromEntries(list.map(m => [m.id, `${m.name} ${m.version}`]))))
      .catch(() => undefined);
  }, []);

  async function download(dataset: IDataset) {
    try {
      const { data: blob } = await ProviderService.getInstance().getDatasetContent(dataset.id);
      saveAs(blob, dataset.fileName);
    } catch {
      // the error is shown by the HTTP service
    }
  }

  // The delete runs as a job; the list is fetched again once the job is done.
  async function remove(dataset: IDataset) {
    const { data: accepted } = (await deleteDataset(dataset.id)) as { data?: { jobId: string } };
    if (!accepted?.jobId) return;
    const service = ProviderService.getInstance();
    for (let i = 0; i < DELETE_WAIT_POLLS; i++) {
      await new Promise(resolve => setTimeout(resolve, POLL_MS));
      const job = await service.getJob(accepted.jobId).catch(() => null);
      if (job && JOB_DONE.includes(job.status)) break;
    }
    refetch();
  }

  const renderStatusCell = (row: IDataset) => {
    const failed = row.counts?.failed ?? 0;
    const label = t(`content.uploadHistory.status.${row.status}`);
    if (failed > 0 && row.lastJobId) {
      return (
        <Typography
          color={STATUS_COLOR[row.status]}
          variant="body2"
          sx={{ cursor: 'pointer', textDecoration: 'underline' }}
          onClick={() => setRowsOf(row)}
          data-testid="view-errors"
        >
          {label}
        </Typography>
      );
    }
    return (
      <Typography color={STATUS_COLOR[row.status]} variant="body2">
        {label}
      </Typography>
    );
  };

  const columns: GridColDef[] = [
    {
      field: 'fileName',
      headerName: t('content.uploadHistory.columns.file'),
      minWidth: 180,
      flex: 2,
      sortable: false,
      renderCell: ({ row }) => (
        <Tooltips tooltipPlacement="top-start" tooltipText={`${row.id} · ${sizeText(row.sizeBytes)}`}>
          <span>{row.title ?? row.fileName}</span>
        </Tooltips>
      ),
    },
    {
      field: 'semanticModelId',
      headerName: t('content.uploadHistory.columns.model'),
      minWidth: 160,
      flex: 1.5,
      sortable: false,
      valueGetter: ({ row }) =>
        row.mode === 'file' ? t('content.uploadHistory.fileMode') : models[row.semanticModelId] ?? row.semanticModelId,
    },
    {
      field: 'succeeded',
      headerName: t('content.uploadHistory.columns.published'),
      minWidth: 140,
      flex: 1,
      sortable: false,
      valueGetter: ({ row }) => (row.counts ? `${row.counts.succeeded ?? 0} / ${row.counts.total ?? 0}` : ''),
    },
    {
      field: 'failed',
      headerName: t('content.uploadHistory.columns.failed'),
      minWidth: 120,
      flex: 0.7,
      sortable: false,
      valueGetter: ({ row }) => row.counts?.failed ?? '',
    },
    {
      field: 'status',
      headerName: t('content.uploadHistory.columns.status'),
      minWidth: 150,
      sortable: false,
      renderCell: ({ row }) => renderStatusCell(row),
    },
    {
      field: 'createdAt',
      headerName: t('content.uploadHistory.columns.startDate'),
      minWidth: 200,
      flex: 1,
      sortable: false,
      renderCell: ({ row }) => (
        <Tooltips tooltipPlacement="top" tooltipText={row.createdBy}>
          <span>{formatDate(row.createdAt)}</span>
        </Tooltips>
      ),
    },
    {
      field: 'actions',
      headerName: '',
      align: 'center',
      headerAlign: 'center',
      sortable: false,
      flex: 1,
      renderCell: ({ row }) =>
        row.status === 'deleted' ? null : (
          <>
            {row.status !== 'processing' && (
              <Tooltips tooltipPlacement="bottom" tooltipText={t('content.uploadHistory.delete')}>
                <span>
                  <IconButton aria-label="delete" size="small" onClick={() => remove(row)} sx={{ mr: 2 }}>
                    <DeleteIcon color="action" fontSize="small" />
                  </IconButton>
                </span>
              </Tooltips>
            )}
            <Tooltips tooltipPlacement="bottom" tooltipText={t('content.uploadHistory.download')}>
              <span>
                <IconButton aria-label="download" size="small" onClick={() => download(row)}>
                  <DownloadIcon color="primary" fontSize="small" />
                </IconButton>
              </span>
            </Tooltips>
          </>
        ),
    },
  ];

  return (
    <>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={9}>
          <Typography variant="h3" mb={1}>
            {t('pages.uploadHistory')}
          </Typography>
          <Typography variant="body1">{t('content.uploadHistory.description')}</Typography>
        </Grid>
        <Grid item xs={3} display={'flex'} justifyContent={'flex-end'}>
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
      <Box sx={{ mt: 4 }}>
        <DataGrid
          autoHeight
          loading={isFetching && !polling}
          rowCount={data?.total ?? 0}
          getRowId={row => row.id}
          disableColumnMenu
          disableColumnSelector
          disableDensitySelector
          disableSelectionOnClick
          columns={columns}
          rows={data?.items ?? []}
          paginationMode="server"
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          page={page}
          onPageChange={setPage}
          rowsPerPageOptions={[10, 15, 20, 100]}
          components={{
            LoadingOverlay: LinearProgress,
            NoRowsOverlay: () => NoDataPlaceholder('content.common.noData'),
            NoResultsOverlay: () => NoDataPlaceholder('content.common.noResults'),
          }}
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
        />
      </Box>
      <UploadHistoryErrorDialog dataset={rowsOf} onClose={() => setRowsOf(null)} />
    </>
  );
}

export default UploadHistoryNew;
