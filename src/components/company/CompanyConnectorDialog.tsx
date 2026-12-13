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
  Typography,
} from '@arena2036/portal-shared-components-arena-x';
import { Alert, Grid, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { IVerification } from '../../features/app/company';
import ProviderService from '../../services/ProviderService';

// The shared Dialog sizes every Paper inside it like itself; an Alert is a Paper.
const ALERT_SX = { '&&.MuiPaper-root': { width: 'auto' } };

interface Props {
  open: boolean;
  onClose: (activated: boolean) => void;
}

interface Form {
  name: string;
  did: string;
  managementUrl: string;
  dspUrl: string;
  dataplaneUrl: string;
  apiKey: string;
  dtrUrl: string;
}

const EMPTY: Form = { name: '', did: '', managementUrl: '', dspUrl: '', dataplaneUrl: '', apiKey: '', dtrUrl: '' };

// SDE creates a company's DID from its BPN; until the company is active its admin can replace it with the
// DID its wallet really uses (the backend refuses a change later).
const DID_EDITABLE = ['no_connector', 'pending'];

// The company's own connector (EDC) and Digital Twin Registry, for its tenant admin. SDE stores the API key
// encrypted, checks DID document, DSP endpoint, EDC and DTR, and activates the company when all pass.
export default function CompanyConnectorDialog({ open, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const [form, setForm] = useState<Form>(EMPTY);
  const [hasKey, setHasKey] = useState(false);
  const [savedDid, setSavedDid] = useState('');
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<IVerification | null>(null);

  useEffect(() => {
    if (!open) return;
    setResult(null);
    ProviderService.getInstance()
      .getCompany()
      .then(company => {
        setSavedDid(company.did);
        setStatus(company.status);
        setHasKey(Boolean(company.connector.apiKeySecretRef));
        setForm({
          name: company.name,
          did: company.did,
          managementUrl: company.connector.managementUrl ?? '',
          dspUrl: company.connector.dspUrl ?? '',
          dataplaneUrl: company.connector.dataplaneUrl ?? '',
          apiKey: '',
          dtrUrl: company.dtr.url ?? '',
        });
      })
      .catch(() => setForm(EMPTY));
  }, [open]);

  const field = (key: keyof Form, props: Record<string, unknown> = {}) => (
    <TextField
      fullWidth
      size="small"
      label={t(`content.company.fields.${key}`)}
      value={form[key]}
      onChange={e => setForm({ ...form, [key]: e.target.value })}
      inputProps={{ 'data-testid': `company-${key}` }}
      {...props}
    />
  );

  const didEditable = DID_EDITABLE.includes(status);
  const ready =
    form.did.trim() &&
    form.managementUrl &&
    form.dspUrl &&
    form.dataplaneUrl &&
    form.dtrUrl &&
    (form.apiKey || hasKey) &&
    !saving;

  const save = async () => {
    setSaving(true);
    try {
      const verification = await ProviderService.getInstance().setCompanyConnector({
        name: form.name.trim() || undefined,
        did: didEditable && form.did.trim() !== savedDid ? form.did.trim() : undefined,
        connector: {
          managementUrl: form.managementUrl.trim(),
          dspUrl: form.dspUrl.trim(),
          dataplaneUrl: form.dataplaneUrl.trim(),
          apiKey: form.apiKey || undefined,
        },
        dtrUrl: form.dtrUrl.trim(),
      });
      setResult(verification);
      setSavedDid(verification.did);
      setStatus(verification.status);
      setForm(current => ({ ...current, did: verification.did }));
      if (form.apiKey) setHasKey(true);
    } catch {
      // validation and server errors are shown by the HTTP service
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} additionalModalRootStyles={{ width: '60%' }}>
      <DialogHeader
        closeWithIcon
        onCloseWithIcon={() => onClose(result?.passed ?? false)}
        title={t('content.company.title')}
      />
      <DialogContent>
        <Typography variant="body2" mb={3}>
          {t('content.company.description')}
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            {field('name')}
          </Grid>
          <Grid item xs={12}>
            {field('did', {
              disabled: !didEditable,
              placeholder: 'did:web:<wallet host>:<BPN>',
              helperText: t(didEditable ? 'content.company.didEditable' : 'content.company.didLocked'),
            })}
          </Grid>
          <Grid item xs={12}>
            {field('managementUrl', { placeholder: 'https://<connector>-controlplane.<host>/management' })}
          </Grid>
          <Grid item xs={6}>
            {field('dspUrl', { placeholder: 'https://<connector>-controlplane.<host>/api/v1/dsp' })}
          </Grid>
          <Grid item xs={6}>
            {field('dataplaneUrl', { placeholder: 'https://<connector>-dataplane.<host>/api/public' })}
          </Grid>
          <Grid item xs={12}>
            {field('apiKey', {
              type: 'password',
              helperText: t(hasKey ? 'content.company.keyStored' : 'content.company.keyNeeded'),
            })}
          </Grid>
          <Grid item xs={12}>
            {field('dtrUrl', { placeholder: 'https://<registry>.<host>/semantics/registry/api/v3' })}
          </Grid>
        </Grid>
        {result && (
          <Alert
            severity={result.passed ? 'success' : 'warning'}
            sx={{ ...ALERT_SX, mt: 3 }}
            data-testid="company-checks"
          >
            <div>{t(result.passed ? 'content.company.passed' : 'content.company.failed')}</div>
            {Object.entries(result.checks).map(([check, outcome]) => (
              <div key={check}>
                {t(`content.company.checks.${check}`, { defaultValue: check })}: {outcome}
              </div>
            ))}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={() => onClose(result?.passed ?? false)}>
          {t('button.close')}
        </Button>
        <LoadingButton
          variant="contained"
          label={t('content.company.save')}
          loadIndicator={t('content.common.loading')}
          loading={saving}
          disabled={!ready}
          onButtonClick={save}
        />
      </DialogActions>
    </Dialog>
  );
}
