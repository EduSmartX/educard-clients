/**
 * Bulk Upload Teachers Dialog
 * Uses the reusable BulkUploadDialog component
 */

import { useState } from 'react';
import {
  BulkUploadDialog,
  type RawBulkUploadResponse,
} from '@/components/common/bulk-upload-dialog';
import { QueryKeys } from '@/constants';
import { teachersApi } from '../api/teachers-api';

// Download template function with minimal fields option
async function downloadTeachersTemplate(minimalFields: boolean = false): Promise<Blob> {
  const params = minimalFields ? { is_limited_fields_only: 'true' } : {};
  return teachersApi.template(params);
}

// Upload file function with minimal fields option
async function uploadTeachersFile(file: File, minimalFields: boolean = false) {
  const formData = new FormData();
  formData.append('file', file);

  const params = minimalFields ? { is_limited_fields_only: 'true' } : {};
  return teachersApi.bulkUpload<RawBulkUploadResponse>(formData, { params });
}

export function BulkUploadTeachersDialog() {
  const [isMinimalFields, setIsMinimalFields] = useState(false);

  return (
    <BulkUploadDialog
      title="Bulk Upload Teachers"
      description="Upload multiple teachers at once using an Excel template"
      triggerLabel="Bulk Upload"
      triggerVariant="outline"
      triggerClassName="border-2 border-blue-500 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
      downloadTemplate={() => downloadTeachersTemplate(isMinimalFields)}
      uploadFile={(file) => uploadTeachersFile(file, isMinimalFields)}
      invalidateQueryKeys={[QueryKeys.TEACHERS.ALL]}
      templateFileName={
        isMinimalFields ? 'teachers_template_minimal.xlsx' : 'teachers_template_full.xlsx'
      }
      acceptedFileTypes=".xlsx,.xls,.numbers"
      showMinimalFieldsCheckbox={true}
      isMinimalFields={isMinimalFields}
      onMinimalFieldsChange={setIsMinimalFields}
      minimalFieldsLabel="Only Required Fields (Employee ID, Name, Email, Gender, Role)"
      criticalOperationOptions={{
        title: 'Uploading teachers',
        description: 'Please keep this page open until the teacher import completes.',
      }}
    />
  );
}
