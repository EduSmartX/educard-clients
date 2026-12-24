/**
 * Bulk Upload Classes Dialog
 * Uses the reusable BulkUploadDialog component
 */

import {
  BulkUploadDialog as BaseBulkUploadDialog,
  type RawBulkUploadResponse,
} from '@/components/common/bulk-upload-dialog';
import { QueryKeys } from '@/constants';
import { classesApi } from '../api/classes-api';

// Download template function
async function downloadClassesTemplate(): Promise<Blob> {
  return classesApi.template();
}

// Upload file function
async function uploadClassesFile(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  return classesApi.bulkUpload<RawBulkUploadResponse>(formData);
}

export function BulkUploadDialog() {
  return (
    <BaseBulkUploadDialog
      title="Bulk Upload Classes"
      description="Upload multiple classes at once using an Excel template"
      triggerLabel="Bulk Upload"
      triggerVariant="outline"
      triggerClassName="border-2 border-blue-500 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
      downloadTemplate={downloadClassesTemplate}
      uploadFile={uploadClassesFile}
      invalidateQueryKeys={[QueryKeys.CLASSES.ALL]}
      templateFileName="classes_template.xlsx"
      acceptedFileTypes=".xlsx,.xls,.numbers"
      criticalOperationOptions={{
        title: 'Uploading classes',
        description: 'Please keep this page open until the class import completes.',
      }}
    />
  );
}
