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

import { Button, DropArea, Typography } from '@arena2036/portal-shared-components-arena-x';
import { Box, Grid, TextField } from '@mui/material';
import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useTranslation } from 'react-i18next';

import { setSnackbarMessage } from '../../features/notification/slice';
import { useAppDispatch } from '../../features/store';
import { Config } from '../../utils/config';
import PublishDialog from './PublishDialog';

// File mode: any file (a PDF, a drawing, ...) is offered as it is, under a title, with an access and a
// usage policy; partners find it in the catalog and download the file unchanged.
export default function PublishFile() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [publishing, setPublishing] = useState(false);

  const { getRootProps, getInputProps } = useDropzone({
    maxFiles: 1,
    onDrop: ([dropped]) => {
      const maxFileSize = parseInt(Config.REACT_APP_FILESIZE);
      if (!dropped) return;
      if (maxFileSize && dropped.size >= maxFileSize) {
        dispatch(setSnackbarMessage({ type: 'error', message: 'alerts.largeFile' }));
        return;
      }
      setFile(dropped);
      if (!title) setTitle(dropped.name.replace(/\.[^.]+$/, ''));
    },
  });

  return (
    <Box data-testid="publish-file">
      <Typography variant="body1" mb={3}>
        {t('content.provider.fileMode.description')}
      </Typography>
      <Grid container spacing={2} mb={3}>
        <Grid item xs={5}>
          <TextField
            fullWidth
            required
            size="small"
            label={t('content.provider.fileMode.title')}
            value={title}
            inputProps={{ maxLength: 200, 'data-testid': 'file-title' }}
            onChange={e => setTitle(e.target.value)}
          />
        </Grid>
        <Grid item xs={7}>
          <TextField
            fullWidth
            size="small"
            label={t('content.provider.fileMode.descriptionField')}
            value={description}
            inputProps={{ maxLength: 2000 }}
            onChange={e => setDescription(e.target.value)}
          />
        </Grid>
      </Grid>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box {...getRootProps()}>
          <input {...getInputProps()} />
          <DropArea
            translations={{
              title: t('content.dropzone.title'),
              subTitle: t('content.dropzone.subTitle'),
              errorTitle: t('content.dropzone.errorTitle'),
            }}
          />
        </Box>
        {file && (
          <Typography variant="body2" mt={2} data-testid="file-chosen">
            {t('content.provider.fileMode.chosen', { name: file.name, size: Math.ceil(file.size / 1024) })}
          </Typography>
        )}
      </Box>
      <Box display="flex" justifyContent="flex-end" mt={3}>
        <Button size="small" variant="contained" disabled={!file || !title.trim()} onClick={() => setPublishing(true)}>
          {t('content.policies.configure')}
        </Button>
      </Box>
      <PublishDialog
        open={publishing}
        source={file ? { asIs: file, title: title.trim(), description: description.trim() || undefined } : null}
        onClose={published => {
          setPublishing(false);
          if (published) {
            setFile(null);
            setTitle('');
            setDescription('');
          }
        }}
      />
    </Box>
  );
}
