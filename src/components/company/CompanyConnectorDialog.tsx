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
import { Alert, Grid, MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { emcUrl, IEmcComponents, IEmcConnector, IEmcRegistry, IVerification } from '../../features/app/company';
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
  const [emc, setEmc] = useState<IEmcComponents | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setEmc(null);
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

  // EMC hands out URLs only; the API key stays with the admin.
  const takeConnector = (c: IEmcConnector) =>
    setForm(current => ({
      ...current,
      managementUrl: c.managementUrl ?? current.managementUrl,
      dspUrl: c.dspUrl ?? current.dspUrl,
      dataplaneUrl: c.dataplaneUrl ?? current.dataplaneUrl,
    }));
  const takeRegistry = (r: IEmcRegistry) => setForm(current => ({ ...current, dtrUrl: r.url ?? current.dtrUrl }));

  const importFromEmc = async () => {
    setImporting(true);
    try {
      const found = await ProviderService.getInstance().getEmcComponents();
      setEmc(found);
      if (found.connectors.length === 1) takeConnector(found.connectors[0]);
      if (found.registries.length === 1) takeRegistry(found.registries[0]);
    } catch {
      // shown by the HTTP service (e.g. EMC not configured in SDE)
    } finally {
      setImporting(false);
    }
  };

  const picker = <T extends { name: string; phase: string }>(key: string, items: T[], onPick: (item: T) => void) => (
    <TextField
      select
      fullWidth
      size="small"
      label={t(`content.company.emc.${key}`)}
      defaultValue={items.length === 1 ? items[0].name : ''}
      onChange={e => {
        const item = items.find(i => i.name === e.target.value);
        if (item) onPick(item);
      }}
      inputProps={{ 'data-testid': `company-emc-${key}` }}
    >
      {items.map(item => (
        <MenuItem key={item.name} value={item.name}>
          {item.name} ({item.phase})
        </MenuItem>
      ))}
    </TextField>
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
        <Typography variant="body2" mb={2}>
          {t('content.company.description')}
        </Typography>
        {emcUrl() && (
          <Grid container spacing={2} mb={3} alignItems="center">
            <Grid item xs={12}>
              <Button
                variant="outlined"
                size="small"
                disabled={importing}
                onClick={importFromEmc}
                data-testid="company-emc-import"
              >
                {t('content.company.emc.import')}
              </Button>
            </Grid>
            {emc && emc.connectors.length + emc.registries.length === 0 && (
              <Grid item xs={12}>
                <Alert severity="info" sx={ALERT_SX}>
                  {t('content.company.emc.none')}
                </Alert>
              </Grid>
            )}
            {emc && emc.connectors.length > 0 && (
              <Grid item xs={6}>
                {picker('connector', emc.connectors, takeConnector)}
              </Grid>
            )}
            {emc && emc.registries.length > 0 && (
              <Grid item xs={6}>
                {picker('registry', emc.registries, takeRegistry)}
              </Grid>
            )}
            {emc && emc.connectors.length + emc.registries.length > 0 && (
              <Grid item xs={12}>
                <Typography variant="caption1" color="text.secondary">
                  {t('content.company.emc.keyHint')}
                </Typography>
              </Grid>
            )}
          </Grid>
        )}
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
