/* eslint-disable @typescript-eslint/no-explicit-any */
/********************************************************************************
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

import { Button, Typography } from '@arena2036/portal-shared-components-arena-x';
import { Autocomplete, Box, Grid, LinearProgress, TextField } from '@mui/material';
import { DataGrid, GridColDef, GridSelectionModel } from '@mui/x-data-grid';
import saveAs from 'file-saver';
import { debounce } from 'lodash';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import NoDataPlaceholder from '../components/NoDataPlaceholder';
import { ICatalogDataset, IFetchState, IPartnerCatalog } from '../features/consumer/catalog';
import { IPartner } from '../features/provider/policies/types';
import { dataFileName, semanticName, usageSummary } from '../helpers/ConsumerHelper';
import { autoRowHeight, WRAP_CELLS_SX } from '../helpers/GridHelper';
import ConsumerService from '../services/ConsumerService';
import ProviderService from '../services/ProviderService';

const POLL_MS = 2000;
const MAX_POLLS = 60; // two minutes per negotiation or transfer
const ENDED = ['TERMINATED', 'TERMINATING', 'DEPROVISIONED'];

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Consume data: find a partner, read its catalog through the own connector, and fetch offers.
// Per offer: negotiate the usage policy, start a transfer once the agreement exists, download the data.
export default function ConsumeData() {
  const { t } = useTranslation();
  const [options, setOptions] = useState<IPartner[]>([]);
  const [searching, setSearching] = useState(false);
  const [partner, setPartner] = useState<IPartner | null>(null);
  const [catalog, setCatalog] = useState<IPartnerCatalog | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [selection, setSelection] = useState<GridSelectionModel>([]);
  const [progress, setProgress] = useState<Record<string, IFetchState>>({});

  const search = useMemo(
    () =>
      debounce((q: string) => {
        if (q.trim().length < 3) return setOptions([]);
        setSearching(true);
        ProviderService.getInstance()
          .searchPartners(q.trim())
          .then(setOptions)
          .catch(() => setOptions([]))
          .finally(() => setSearching(false));
      }, 400),
    [],
  );

  const loadCatalog = async (chosen: IPartner | null) => {
    setPartner(chosen);
    setCatalog(null);
    setSelection([]);
    setProgress({});
    if (!chosen) return;
    setLoadingCatalog(true);
    try {
      setCatalog(await ConsumerService.getInstance().getCatalog(chosen.did));
    } catch {
      // the error is shown by the HTTP service
    } finally {
      setLoadingCatalog(false);
    }
  };

  const mark = (assetId: string, state: IFetchState) => setProgress(prev => ({ ...prev, [assetId]: state }));

  // negotiation -> agreement -> transfer -> EDR -> data, polling the backend in between
  const fetchData = async (dataset: ICatalogDataset) => {
    if (!partner) return;
    const service = ConsumerService.getInstance();
    try {
      mark(dataset.assetId, { step: 'negotiating' });
      let negotiation = await service.negotiate(partner.did, dataset.assetId, dataset.offers[0].offerId);
      for (let i = 0; !negotiation.agreementId && i < MAX_POLLS; i++) {
        if (ENDED.includes(negotiation.state)) throw new Error(negotiation.errorDetail ?? negotiation.state);
        await sleep(POLL_MS);
        negotiation = await service.getNegotiation(negotiation.id);
      }
      if (!negotiation.agreementId) throw new Error(t('content.consumeData.timeout'));
      mark(dataset.assetId, { step: 'transferring', detail: negotiation.agreementId });
      let transfer = await service.startTransfer(negotiation.agreementId);
      for (let i = 0; !transfer.edrAvailable && i < MAX_POLLS; i++) {
        if (ENDED.includes(transfer.state)) throw new Error(transfer.errorDetail ?? transfer.state);
        await sleep(POLL_MS);
        transfer = await service.getTransfer(transfer.id);
      }
      if (!transfer.edrAvailable) throw new Error(t('content.consumeData.timeout'));
      mark(dataset.assetId, { step: 'downloading' });
      const { data, headers } = await service.getTransferData(transfer.id);
      saveAs(data, dataFileName(dataset, headers['content-type']));
      mark(dataset.assetId, { step: 'done', detail: negotiation.agreementId });
    } catch (error) {
      const detail = error instanceof Error ? error.message : (error as { data?: { detail?: string } })?.data?.detail;
      mark(dataset.assetId, { step: 'failed', detail });
    }
  };

  const fetchSelected = () =>
    Promise.all((catalog?.datasets ?? []).filter(d => selection.includes(d.assetId) && d.offers.length).map(fetchData));

  const columns: GridColDef[] = [
    {
      field: 'title',
      headerName: t('content.consumeData.columns.title'),
      minWidth: 180,
      flex: 1.2,
      sortable: false,
      valueGetter: ({ row }) => row.title ?? semanticName(row.semanticId),
    },
    {
      field: 'assetId',
      headerName: t('content.consumeData.columns.assetId'),
      minWidth: 200,
      flex: 1.5,
      sortable: false,
    },
    {
      field: 'usage',
      headerName: t('content.consumeData.columns.usagePolicy'),
      minWidth: 260,
      flex: 2.5,
      sortable: false,
      valueGetter: ({ row }) => usageSummary(row.offers[0]?.usagePolicy),
    },
    {
      field: 'state',
      headerName: t('content.consumeData.columns.state'),
      minWidth: 170,
      flex: 1,
      sortable: false,
      valueGetter: ({ row }) => {
        const state = progress[row.assetId];
        if (!state) return '';
        const label = t(`content.consumeData.steps.${state.step}`);
        return state.step === 'failed' && state.detail ? `${label}: ${state.detail}` : label;
      },
    },
  ];

  const busy = Object.values(progress).some(p => !['done', 'failed'].includes(p.step));

  return (
    <>
      <Typography variant="h3" mb={1}>
        {t('pages.consumeData')}
      </Typography>
      <Typography variant="body1" mb={3}>
        {t('content.consumeData.description')}
      </Typography>
      <Grid container spacing={2} alignItems="center" mb={3}>
        <Grid item xs={6}>
          <Autocomplete
            options={options}
            value={partner}
            loading={searching}
            filterOptions={x => x}
            isOptionEqualToValue={(a, b) => a.did === b.did}
            getOptionLabel={p => (p.name ? `${p.name} (${p.bpn})` : p.bpn)}
            onInputChange={(_, q, reason) => reason === 'input' && search(q)}
            onChange={(_, chosen) => loadCatalog(chosen)}
            noOptionsText={t('content.consumeData.noCompany')}
            renderOption={(props, p) => (
              <Box
                component="li"
                {...props}
                key={p.did}
                sx={{ flexDirection: 'column', alignItems: 'flex-start !important' }}
              >
                <Typography variant="body2">{p.name ?? p.bpn}</Typography>
                <Typography variant="caption1" color="text.secondary">
                  {p.bpn} · {p.did}
                </Typography>
              </Box>
            )}
            renderInput={params => (
              <TextField
                {...params}
                label={t('content.consumeData.searchCompany')}
                placeholder={t('content.consumeData.searchPlaceholder')}
                inputProps={{ ...params.inputProps, 'data-testid': 'consumer-partner-search' }}
              />
            )}
          />
        </Grid>
        <Grid item xs={6} display="flex" justifyContent="flex-end">
          <Button variant="contained" size="small" disabled={!selection.length || busy} onClick={fetchSelected}>
            {t('content.consumeData.fetchSelected')}
          </Button>
        </Grid>
      </Grid>
      {catalog && (
        <Typography variant="body2" mb={1} color="text.secondary">
          {t('content.consumeData.catalogOf', { did: catalog.partnerDid, endpoint: catalog.dspEndpoint })}
        </Typography>
      )}
      {(catalog || loadingCatalog) && (
        <DataGrid
          autoHeight
          loading={loadingCatalog}
          rows={catalog?.datasets ?? []}
          getRowId={row => row.assetId}
          columns={columns}
          checkboxSelection
          getRowHeight={autoRowHeight}
          sx={WRAP_CELLS_SX}
          isRowSelectable={({ row }) => row.offers.length > 0}
          selectionModel={selection}
          onSelectionModelChange={setSelection}
          disableColumnMenu
          disableSelectionOnClick
          rowsPerPageOptions={[10, 25, 50]}
          initialState={{ pagination: { pageSize: 10 } }}
          components={{
            LoadingOverlay: LinearProgress,
            NoRowsOverlay: () => NoDataPlaceholder('content.consumeData.noOffers'),
          }}
        />
      )}
    </>
  );
}
