/********************************************************************************
 * Copyright (c) 2022,2024 T-Systems International GmbH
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
import { Button, DropArea, DropPreview, UploadStatus } from '@arena2036/portal-shared-components-arena-x';
import { Box } from '@mui/material';
import { useState } from 'react';
import { FileRejection, useDropzone } from 'react-dropzone';
import { useTranslation } from 'react-i18next';

import { FileSize } from '../enums';
import { setSnackbarMessage } from '../features/notification/slice';
import { removeSelectedFiles, setSelectedFiles, setUploadStatus } from '../features/provider/upload/slice';
import { useAppDispatch, useAppSelector } from '../features/store';
import { Config } from '../utils/config';
import { trimText } from '../utils/utils';
import PublishDialog from './provider/PublishDialog';
import UploadInfo from './provider/UploadInfo';

// Records files: the backend reads CSV (',' or ';'), Excel (first sheet) and JSON and checks every row.
const RECORD_FILES = {
  'text/csv': ['.csv'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/json': ['.json'],
};

export default function UploadFile() {
  const { selectedFiles, uploadStatus } = useAppSelector(state => state.uploadFileSlice);
  const [publishing, setPublishing] = useState(false);
  const dispatch = useAppDispatch();
  const { t } = useTranslation();

  const handleFiles = (file: File) => {
    dispatch(setUploadStatus(false));
    const maxFileSize = parseInt(Config.REACT_APP_FILESIZE);
    if (!maxFileSize || file.size < maxFileSize) {
      dispatch(setSelectedFiles(file));
    } else {
      dispatch(
        setSnackbarMessage({
          message: 'alerts.largeFile',
          type: 'error',
        }),
      );
    }
  };

  const onDrop = (acceptedFiles: File[], fileRejections: FileRejection[]) => {
    if (fileRejections.length) dispatch(setSnackbarMessage({ type: 'error', message: 'alerts.invalidFile' }));
    else handleFiles(acceptedFiles[0]);
  };

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    maxFiles: 1,
    accept: RECORD_FILES,
  });

  const fileSize = (size: number) => {
    if (size === 0) return '0 Bytes';
    const k = 1024;
    const sizes: string[] = Object.keys(FileSize);
    const i = Math.floor(Math.log(size) / Math.log(k));
    return `${parseFloat((size / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
          width: '100%',
          height: '100%',
        }}
      >
        <Button disabled={!selectedFiles.length} size="small" variant="contained" onClick={() => setPublishing(true)}>
          {t('content.policies.configure')}
        </Button>
      </Box>
      <Box sx={{ mt: 3, mb: 4, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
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
          {selectedFiles.length && !uploadStatus ? (
            <Box sx={{ display: 'flex', mt: 2, flexDirection: 'column' }}>
              <DropPreview
                onDelete={() => dispatch(removeSelectedFiles())}
                translations={{
                  placeholder: '',
                  uploadError: '',
                  uploadProgress: t('content.provider.uploadedFile'),
                  uploadSuccess: '',
                }}
                uploadFiles={[
                  {
                    name: trimText(selectedFiles[0].name, 20),
                    size: parseInt(fileSize(selectedFiles[0].size), 10),
                    status: UploadStatus.NEW,
                  },
                ]}
              />
            </Box>
          ) : (
            ''
          )}
        </Box>
      </Box>
      <UploadInfo />
      <PublishDialog
        open={publishing}
        source={selectedFiles.length ? { file: selectedFiles[0] } : null}
        onClose={published => {
          setPublishing(false);
          if (published) dispatch(removeSelectedFiles());
        }}
      />
    </>
  );
}
