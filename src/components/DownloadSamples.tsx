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
import { LoadingButton } from '@arena2036/portal-shared-components-arena-x';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { Stack } from '@mui/material';
import saveAs from 'file-saver';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import ProviderService from '../services/ProviderService';

type TemplateFormat = 'csv' | 'xlsx';

// The model's template: one column per field as a dotted path; the Excel file describes each column.
export default function DownloadSamples({ submodel, name }: Readonly<{ submodel: string; name: string }>) {
  const [downloading, setDownloading] = useState<TemplateFormat | null>(null);
  const { t } = useTranslation();

  async function download(format: TemplateFormat) {
    setDownloading(format);
    try {
      const { data } = await ProviderService.getInstance().getTemplate(submodel, format);
      saveAs(data, `${name.replace(/[^A-Za-z0-9._-]+/g, '-')}-template.${format}`);
    } catch {
      // the error is shown by the HTTP service
    } finally {
      setDownloading(null);
    }
  }

  return (
    <Stack direction={'row'} spacing={2}>
      {(['csv', 'xlsx'] as TemplateFormat[]).map(format => (
        <LoadingButton
          key={format}
          endIcon={<FileDownloadIcon />}
          label={t(`content.common.${format}Template`)}
          loadIndicator={t('content.common.downloading')}
          loading={downloading === format}
          onButtonClick={() => download(format)}
          size="small"
          variant="outlined"
        />
      ))}
    </Stack>
  );
}
