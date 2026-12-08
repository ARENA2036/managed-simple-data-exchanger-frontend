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

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogHeader,
  Typography,
} from '@arena2036/portal-shared-components-arena-x';
import { Box, LinearProgress } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { IDataset, IJobItem } from '../../features/provider/history/types';
import ProviderService from '../../services/ProviderService';

interface Props {
  dataset: IDataset | null; // the dataset whose last publish job is shown; null = closed
  onClose: () => void;
}

// The rows of a dataset's publish job that failed, with the field and the problem (GET /jobs/{id}/items).
export default function UploadHistoryErrorDialog({ dataset, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [rows, setRows] = useState<IJobItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const jobId = dataset?.lastJobId;

  useEffect(() => setPage(0), [jobId]);

  useEffect(() => {
    if (!jobId) return;
    setLoading(true);
    ProviderService.getInstance()
      .getJobItems(jobId, { status: 'failed', limit: pageSize, offset: page * pageSize })
      .then(data => {
        setRows(data.items);
        setTotal(data.total);
      })
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [jobId, page, pageSize]);

  const columns: GridColDef[] = [
    { field: 'row', headerName: t('content.provider.publish.row'), minWidth: 90, flex: 0.5, sortable: false },
    { field: 'path', headerName: t('content.provider.publish.field'), flex: 1.5, sortable: false },
    { field: 'message', headerName: t('content.provider.publish.problem'), flex: 4, sortable: false },
  ];

  return (
    <Dialog open={dataset !== null} additionalModalRootStyles={{ width: '75%', maxHeight: '90%' }}>
      <DialogHeader closeWithIcon onCloseWithIcon={onClose} title={t('content.uploadHistory.errorLogs')} />
      <DialogContent dividers sx={{ py: 3 }}>
        <Typography variant="subtitle1">{dataset?.title ?? dataset?.fileName}</Typography>
        <Box sx={{ mt: 2 }}>
          <DataGrid
            autoHeight
            loading={loading}
            getRowId={row => `${row.row}-${row.path}-${row.message}`}
            disableColumnMenu
            disableColumnSelector
            disableDensitySelector
            disableSelectionOnClick
            columns={columns}
            rows={rows}
            rowCount={total}
            paginationMode="server"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            page={page}
            onPageChange={setPage}
            getRowHeight={() => 'auto'}
            rowsPerPageOptions={[10, 20, 50, 100]}
            components={{ LoadingOverlay: LinearProgress }}
            sx={{
              '& .MuiDataGrid-cell': { whiteSpace: 'break-spaces !important', lineHeight: 1.4, py: 1 },
            }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose}>
          {t('button.close')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
