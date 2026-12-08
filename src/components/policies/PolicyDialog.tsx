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

import { apiSlice } from '../../features/app/apiSlice';
import { setSnackbarMessage } from '../../features/notification/slice';
import { useGetPolicyTemplatesQuery } from '../../features/provider/policies/apiSlice';
import { ConstraintScope, IPolicy, PolicyType } from '../../features/provider/policies/types';
import { useAppDispatch } from '../../features/store';
import { EMPTY_POLICY_FORM as EMPTY, IPolicyForm as Form, toInput } from '../../helpers/PolicyHelper';
import ProviderService from '../../services/ProviderService';
import ConstraintEditor from './ConstraintEditor';
import PartnerPicker from './PartnerPicker';

// Partners are chosen by DID; the backend adds their BPNs as the BusinessPartnerNumber constraint.
const PARTNER_OPERAND = 'BusinessPartnerNumber';
// The shared Dialog sizes every Paper inside it like itself; an Alert is a Paper.
const ALERT_SX = { '&&.MuiPaper-root': { width: 'auto' } };

interface FieldError {
  path: string;
  message: string;
}

interface Props {
  open: boolean;
  policy: IPolicy | null; // null: a new policy
  onClose: () => void;
}

// Create or change an access or usage policy of the company (tenant admins).
export default function PolicyDialog({ open, policy, onClose }: Readonly<Props>) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { data: templates } = useGetPolicyTemplatesQuery(undefined, { skip: !open });
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors([]);
    setForm(
      policy
        ? {
            name: policy.name,
            type: policy.type,
            partners: policy.partners,
            constraints: policy.constraints,
            prohibitions: policy.prohibitions,
            obligations: policy.obligations,
          }
        : EMPTY,
    );
  }, [open, policy]);

  const allowed = (scope: ConstraintScope) =>
    (templates?.items ?? []).filter(tpl => tpl.scopes.includes(scope) && tpl.leftOperand !== PARTNER_OPERAND);
  const presets = (templates?.presets ?? []).filter(p => p.type === form.type);

  const applyPreset = (id: string) => {
    const preset = presets.find(p => p.id === id);
    setErrors([]);
    if (preset)
      setForm({
        ...form,
        constraints: preset.permission,
        prohibitions: preset.prohibition,
        obligations: preset.obligation,
      });
  };

  const save = async () => {
    setSaving(true);
    setErrors([]);
    try {
      await ProviderService.getInstance().savePolicy(toInput(form), policy?.id);
      dispatch(apiSlice.util.invalidateTags(['Policies']));
      dispatch(
        setSnackbarMessage({ type: 'success', message: policy ? 'alerts.policyUpdated' : 'alerts.policyCreated' }),
      );
      onClose();
    } catch (error: unknown) {
      // 422: the profile's problems per constraint; the message is shown already
      const problem = (error as { data?: { errors?: FieldError[] } } | undefined)?.data;
      setErrors(problem?.errors ?? []);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} additionalModalRootStyles={{ width: '70%' }}>
      <DialogHeader
        closeWithIcon
        onCloseWithIcon={onClose}
        title={t(policy ? 'content.policies.editPolicy' : 'content.policies.addPolicy')}
      />
      <DialogContent>
        <Typography variant="body2" mb={3}>
          {t(`content.policies.dialog.${form.type}`)}
        </Typography>
        <Grid container spacing={2} mb={3}>
          <Grid item xs={5}>
            <TextField
              fullWidth
              size="small"
              required
              label={t('content.policies.dialog.name')}
              value={form.name}
              inputProps={{ maxLength: 200, 'data-testid': 'policy-name' }}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />
          </Grid>
          <Grid item xs={3}>
            <TextField
              select
              fullWidth
              size="small"
              label={t('content.policies.dialog.type')}
              value={form.type}
              disabled={policy !== null}
              onChange={e => setForm({ ...EMPTY, name: form.name, type: e.target.value as PolicyType })}
            >
              <MenuItem value="access">{t('content.policies.types.access')}</MenuItem>
              <MenuItem value="usage">{t('content.policies.types.usage')}</MenuItem>
            </TextField>
          </Grid>
          {presets.length > 0 && (
            <Grid item xs={4}>
              <TextField
                select
                fullWidth
                size="small"
                label={t('content.policies.dialog.preset')}
                value=""
                onChange={e => applyPreset(e.target.value)}
              >
                {presets.map(p => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          )}
        </Grid>
        {form.type === 'access' && (
          <Grid container mb={3}>
            <Grid item xs={12}>
              <PartnerPicker value={form.partners} onChange={partners => setForm({ ...form, partners })} />
            </Grid>
          </Grid>
        )}
        {templates && form.type === 'access' && (
          <ConstraintEditor
            title="access"
            templates={allowed('access')}
            value={form.constraints}
            onChange={constraints => setForm({ ...form, constraints })}
          />
        )}
        {templates && form.type === 'usage' && (
          <>
            <ConstraintEditor
              title="permission"
              templates={allowed('usage.permission')}
              value={form.constraints}
              onChange={constraints => setForm({ ...form, constraints })}
            />
            <ConstraintEditor
              title="prohibition"
              templates={allowed('usage.prohibition')}
              value={form.prohibitions}
              onChange={prohibitions => setForm({ ...form, prohibitions })}
            />
            <ConstraintEditor
              title="obligation"
              templates={allowed('usage.obligation')}
              value={form.obligations}
              onChange={obligations => setForm({ ...form, obligations })}
              max={1}
            />
          </>
        )}
        {errors.length > 0 && (
          <Alert severity="error" sx={ALERT_SX} data-testid="policy-errors">
            {errors.map(e => (
              <div key={`${e.path}-${e.message}`}>
                {e.path}: {e.message}
              </div>
            ))}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>
          {t('button.cancel')}
        </Button>
        <LoadingButton
          variant="contained"
          label={t('button.save')}
          loadIndicator={t('content.common.loading')}
          loading={saving}
          disabled={!form.name.trim()}
          onButtonClick={save}
        />
      </DialogActions>
    </Dialog>
  );
}
