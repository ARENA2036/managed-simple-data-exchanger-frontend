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

import { Autocomplete, Box, Chip, TextField, Typography } from '@mui/material';
import { debounce } from 'lodash';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { IPartner } from '../../features/provider/policies/types';
import ProviderService from '../../services/ProviderService';

const MIN_QUERY = 3;

interface Props {
  value: IPartner[];
  onChange: (partners: IPartner[]) => void;
}

// Partners of an access policy, found by name, BPN or DID among the companies active on this SDE
// (GET /partners?registeredOnly=true); the policy keeps their DIDs.
export default function PartnerPicker({ value, onChange }: Readonly<Props>) {
  const { t } = useTranslation();
  const [options, setOptions] = useState<IPartner[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useMemo(
    () =>
      debounce((q: string) => {
        if (q.trim().length < MIN_QUERY) {
          setOptions([]);
          return;
        }
        setLoading(true);
        ProviderService.getInstance()
          .searchPartners(q.trim(), true)
          .then(setOptions)
          .catch(() => setOptions([]))
          .finally(() => setLoading(false));
      }, 400),
    [],
  );

  return (
    <Autocomplete
      multiple
      filterSelectedOptions
      options={options}
      value={value}
      loading={loading}
      filterOptions={x => x}
      isOptionEqualToValue={(a, b) => a.did === b.did}
      getOptionLabel={p => p.name ?? p.bpn}
      onInputChange={(_, q, reason) => reason === 'input' && search(q)}
      onChange={(_, partners) => onChange(partners)}
      noOptionsText={t('content.policies.partners.noneFound')}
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
      renderTags={(partners, getTagProps) =>
        partners.map((p, index) => (
          <Chip {...getTagProps({ index })} key={p.did} label={p.name ? `${p.name} (${p.bpn})` : p.bpn} size="small" />
        ))
      }
      renderInput={params => (
        <TextField
          {...params}
          label={t('content.policies.partners.label')}
          placeholder={t('content.policies.partners.placeholder')}
          helperText={t('content.policies.partners.help')}
          inputProps={{ ...params.inputProps, 'data-testid': 'partner-search' }}
        />
      )}
    />
  );
}
