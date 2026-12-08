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

import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { Autocomplete, Box, Button, Grid, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

import { IConstraint, IConstraintTemplate } from '../../features/provider/policies/types';

interface Props {
  title: string;
  templates: IConstraintTemplate[]; // the profile's constraints allowed here
  value: IConstraint[];
  onChange: (constraints: IConstraint[]) => void;
  max?: number;
}

// A new constraint on a template: its first operator and an empty value of the right kind.
export function emptyConstraint(template: IConstraintTemplate): IConstraint {
  const rightOperand: IConstraint['rightOperand'] = template.rightOperandType === 'array' ? [] : '';
  return { leftOperand: template.leftOperand, operator: template.operators[0], rightOperand };
}

// Edits a list of constraints of the Catena-X policy profile: left operand, operator and value,
// where the value is a choice of the profile's values, free text, or a number, as the template says.
export default function ConstraintEditor({ title, templates, value, onChange, max }: Readonly<Props>) {
  const { t } = useTranslation();
  const byOperand = Object.fromEntries(templates.map(tpl => [tpl.leftOperand, tpl]));
  const unused = templates.filter(tpl => !value.some(c => c.leftOperand === tpl.leftOperand));

  const update = (index: number, constraint: IConstraint) =>
    onChange(value.map((c, i) => (i === index ? constraint : c)));

  const valueInput = (constraint: IConstraint, index: number) => {
    const template = byOperand[constraint.leftOperand];
    const label = t('content.policies.constraints.value');
    if (!template)
      return <TextField fullWidth size="small" label={label} value={String(constraint.rightOperand)} disabled />;
    const choices = template.values.map(v => v.value);
    if (template.rightOperandType === 'array') {
      return (
        <Autocomplete
          multiple
          freeSolo={template.freeInput}
          size="small"
          options={choices}
          value={Array.isArray(constraint.rightOperand) ? constraint.rightOperand : []}
          onChange={(_, values) => update(index, { ...constraint, rightOperand: values as string[] })}
          renderInput={params => (
            <TextField
              {...params}
              label={label}
              helperText={template.freeInput ? t('content.policies.constraints.enterToAdd') : ''}
            />
          )}
        />
      );
    }
    if (template.rightOperandType === 'integer') {
      return (
        <TextField
          fullWidth
          size="small"
          type="number"
          label={label}
          value={constraint.rightOperand}
          onChange={e =>
            update(index, { ...constraint, rightOperand: e.target.value === '' ? '' : Number(e.target.value) })
          }
        />
      );
    }
    if (choices.length && !template.freeInput) {
      return (
        <TextField
          select
          fullWidth
          size="small"
          label={label}
          value={constraint.rightOperand}
          onChange={e => update(index, { ...constraint, rightOperand: e.target.value })}
        >
          {choices.map(choice => (
            <MenuItem key={choice} value={choice}>
              {choice}
            </MenuItem>
          ))}
        </TextField>
      );
    }
    return (
      <TextField
        fullWidth
        size="small"
        label={label}
        value={constraint.rightOperand}
        placeholder={template.pattern ?? ''}
        onChange={e => update(index, { ...constraint, rightOperand: e.target.value })}
      />
    );
  };

  return (
    <Box mb={3} data-testid={`constraints-${title}`}>
      <Typography variant="body1" fontWeight={600} mb={1}>
        {t(`content.policies.constraints.${title}`)}
      </Typography>
      {value.map((constraint, index) => {
        const template = byOperand[constraint.leftOperand];
        return (
          <Grid container spacing={2} key={constraint.leftOperand} mb={1} alignItems="flex-start">
            <Grid item xs={4}>
              <TextField
                select
                fullWidth
                size="small"
                label={t('content.policies.constraints.constraint')}
                value={constraint.leftOperand}
                onChange={e => update(index, emptyConstraint(byOperand[e.target.value]))}
              >
                {[template, ...unused].filter(Boolean).map(tpl => (
                  <MenuItem key={tpl.leftOperand} value={tpl.leftOperand}>
                    {tpl.title}
                  </MenuItem>
                ))}
                {!template && <MenuItem value={constraint.leftOperand}>{constraint.leftOperand}</MenuItem>}
              </TextField>
            </Grid>
            <Grid item xs={3}>
              <TextField
                select
                fullWidth
                size="small"
                label={t('content.policies.constraints.operator')}
                value={constraint.operator}
                onChange={e => update(index, { ...constraint, operator: e.target.value })}
              >
                {(template?.operators ?? [constraint.operator]).map(op => (
                  <MenuItem key={op} value={op}>
                    {op}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={4}>
              {valueInput(constraint, index)}
            </Grid>
            <Grid item xs={1}>
              <IconButton
                aria-label={t('content.policies.constraints.remove')}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Grid>
          </Grid>
        );
      })}
      <Button
        size="small"
        startIcon={<AddIcon />}
        disabled={!unused.length || (max !== undefined && value.length >= max)}
        onClick={() => onChange([...value, emptyConstraint(unused[0])])}
      >
        {t('content.policies.constraints.add')}
      </Button>
    </Box>
  );
}
