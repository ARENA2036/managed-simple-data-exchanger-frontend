/********************************************************************************
 * Copyright (c) 2026 ARENA2036 e.V.
 * Copyright (c) 2026 Contributors to the Eclipse Foundation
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
  LoadingButton,
  SelectList,
  Typography,
} from '@arena2036/portal-shared-components-arena-x';
import { Alert, Box, Grid, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { IDatasetAccepted, IJob, IPolicyRef, IRowError, JOB_DONE } from '../../features/provider/upload/types';
import { useAppSelector } from '../../features/store';
import ProviderService from '../../services/ProviderService';

const POLL_MS = 2000;
// The shared Dialog sizes every Paper inside it like itself; an Alert is a Paper.
const ALERT_SX = { '&&.MuiPaper-root': { width: 'auto' } };

interface Option {
  id: string;
  title: string;
  value: string;
  [key: string]: string;
}

const toOption = (policy: IPolicyRef): Option => ({ id: policy.id, title: policy.name, value: policy.id });

// What to publish: an uploaded file (CSV, Excel, JSON), the manual-entry table as CSV, or (file mode)
// any file as it is, with a title.
export type PublishSource = { file: File } | { csv: string } | { asIs: File; title: string; description?: string };

interface Props {
  open: boolean;
  source: PublishSource | null;
  onClose: (published: boolean) => void;
}

// Records are published with an access and a usage policy of the company (created under Policies).
// The backend answers 202 with a job; the dialog follows the job until it is done.
export default function PublishDialog({ open, source, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const { selectedSubmodel } = useAppSelector(state => state.submodelSlice);
  const [policies, setPolicies] = useState<{ access: Option[]; usage: Option[] } | null>(null);
  const [access, setAccess] = useState<Option | null>(null);
  const [usage, setUsage] = useState<Option | null>(null);
  const [sending, setSending] = useState(false);
  const [rowErrors, setRowErrors] = useState<IRowError[]>([]);
  const [accepted, setAccepted] = useState<IDatasetAccepted | null>(null);
  const [job, setJob] = useState<IJob | null>(null);

  useEffect(() => {
    if (!open) return;
    setRowErrors([]);
    setAccepted(null);
    setJob(null);
    const service = ProviderService.getInstance();
    Promise.all([service.getPolicies('access'), service.getPolicies('usage')])
      .then(([a, u]) => setPolicies({ access: a.map(toOption), usage: u.map(toOption) }))
      .catch(() => setPolicies({ access: [], usage: [] }));
  }, [open]);

  useEffect(() => {
    if (!accepted || (job && JOB_DONE.includes(job.status))) return;
    const timer = setTimeout(
      () =>
        ProviderService.getInstance()
          .getJob(accepted.jobId)
          .then(setJob)
          .catch(() => undefined),
      job ? POLL_MS : 0,
    );
    return () => clearTimeout(timer);
  }, [accepted, job]);

  const publish = async () => {
    if (!source || !access || !usage) return;
    const request = {
      semanticModelId: selectedSubmodel.value,
      accessPolicyId: access.value,
      usagePolicyId: usage.value,
    };
    setSending(true);
    setRowErrors([]);
    try {
      const service = ProviderService.getInstance();
      if ('asIs' in source) {
        const { title, description } = source;
        const policies = { accessPolicyId: access.value, usagePolicyId: usage.value };
        setAccepted(await service.publishFile(source.asIs, { title, description, ...policies }));
      } else {
        setAccepted(
          'file' in source
            ? await service.uploadDataset(source.file, request)
            : await service.publishInline(source.csv, request),
        );
      }
    } catch (error: unknown) {
      // 422 invalid-records lists the rows that do not match the model; the message is shown already
      const problem = (error as { data?: { errors?: IRowError[] } } | undefined)?.data;
      setRowErrors(problem?.errors?.filter(e => 'row' in e) ?? []);
    } finally {
      setSending(false);
    }
  };

  const done = job !== null && JOB_DONE.includes(job.status);
  // The backend counts rows as lines of the CSV (header = 1); the table's first row is row 1.
  const rowShift = source && 'csv' in source ? 1 : 0;
  const asIs = source !== null && 'asIs' in source;
  const statusKey = asIs ? 'content.provider.publish.fileStatus' : 'content.provider.publish.status';
  const noPolicies = policies !== null && (!policies.access.length || !policies.usage.length);

  return (
    <Dialog open={open}>
      <DialogHeader
        closeWithIcon
        onCloseWithIcon={() => onClose(done)}
        title={t('content.provider.publish.title', {
          model: source && 'asIs' in source ? source.title : selectedSubmodel.title,
        })}
      />
      <DialogContent>
        {accepted ? (
          <Box data-testid="publish-job">
            <Typography variant="body1" mb={2}>
              {t('content.provider.publish.accepted')}
            </Typography>
            <Alert
              sx={ALERT_SX}
              severity={
                !done ? 'info' : job.status === 'succeeded' ? 'success' : job.status === 'failed' ? 'error' : 'warning'
              }
            >
              {t(`${statusKey}.${job?.status ?? 'queued'}`, {
                total: job?.counts.total ?? 0,
                succeeded: job?.counts.succeeded ?? 0,
                failed: job?.counts.failed ?? 0,
              })}
              {job?.error ? ` ${job.error}` : ''}
            </Alert>
            {job?.errors?.length ? <RowErrors errors={job.errors} shift={rowShift} /> : null}
          </Box>
        ) : (
          <>
            <Typography variant="body2" mb={3}>
              {t('content.provider.publish.description')}
            </Typography>
            {noPolicies && (
              <Alert severity="warning" sx={{ ...ALERT_SX, mb: 3 }}>
                {t('content.provider.publish.noPolicies')}
              </Alert>
            )}
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <SelectList
                  keyTitle="title"
                  label={t('content.provider.publish.accessPolicy')}
                  placeholder={t('content.provider.publish.accessPolicy')}
                  items={policies?.access ?? []}
                  onChangeItem={item => setAccess(item as Option)}
                  disableClearable
                />
              </Grid>
              <Grid item xs={6}>
                <SelectList
                  keyTitle="title"
                  label={t('content.provider.publish.usagePolicy')}
                  placeholder={t('content.provider.publish.usagePolicy')}
                  items={policies?.usage ?? []}
                  onChangeItem={item => setUsage(item as Option)}
                  disableClearable
                />
              </Grid>
            </Grid>
            {rowErrors.length ? <RowErrors errors={rowErrors} shift={rowShift} /> : null}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={() => onClose(done)}>
          {t(accepted ? 'button.close' : 'button.cancel')}
        </Button>
        {!accepted && (
          <LoadingButton
            variant="contained"
            label={t('content.provider.publish.submit')}
            loadIndicator={t('content.common.loading')}
            loading={sending}
            disabled={!source || !access || !usage}
            onButtonClick={publish}
          />
        )}
      </DialogActions>
    </Dialog>
  );
}

interface RowErrorsProps {
  errors: { row: number; path: string | null; message: string | null }[];
  shift: number;
}

function RowErrors({ errors, shift }: Readonly<RowErrorsProps>) {
  const { t } = useTranslation();
  return (
    <Table size="small" sx={{ mt: 3 }} data-testid="row-errors">
      <TableHead>
        <TableRow>
          <TableCell>{t('content.provider.publish.row')}</TableCell>
          <TableCell>{t('content.provider.publish.field')}</TableCell>
          <TableCell>{t('content.provider.publish.problem')}</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {errors.map(e => (
          <TableRow key={`${e.row}-${e.path}-${e.message}`}>
            <TableCell>{e.row - shift}</TableCell>
            <TableCell>{e.path}</TableCell>
            <TableCell>{e.message}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
