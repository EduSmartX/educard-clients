/**
 * Bulk Upload Subjects Dialog
 * Uses the reusable BulkUploadDialog component
 */

import {
  BulkUploadDialog,
  type RawBulkUploadResponse,
} from '@/components/common/bulk-upload-dialog';
import { useAuth } from '@/hooks/use-auth';
import { USER_ROLES, InfoMessages, QueryKeys } from '@/constants';
import { subjectsApi } from '../api/subjects-api';

// Download template function
async function downloadSubjectsTemplate(): Promise<Blob> {
  return subjectsApi.template();
}

// Upload file function
async function uploadSubjectsFile(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  return subjectsApi.bulkUpload<RawBulkUploadResponse>(formData);
}

interface BulkUploadSubjectsDialogProps {
  triggerDisabled?: boolean;
}

export function BulkUploadSubjectsDialog({
  triggerDisabled = false,
}: Readonly<BulkUploadSubjectsDialogProps>) {
  const { user } = useAuth();
  const isTeacher = user?.role === USER_ROLES.TEACHER;

  return (
    <BulkUploadDialog
      title="Bulk Upload Subjects"
      description="Upload multiple subjects at once using an Excel template"
      triggerLabel="Bulk Upload"
      triggerVariant="outline"
      triggerDisabled={triggerDisabled}
      downloadTemplate={downloadSubjectsTemplate}
      uploadFile={uploadSubjectsFile}
      invalidateQueryKeys={[QueryKeys.SUBJECTS.ALL]}
      templateFileName="subjects_template.xlsx"
      acceptedFileTypes=".xlsx,.xls,.numbers"
      customInfoMessage={isTeacher ? InfoMessages.CLASS_TEACHER.BULK_UPLOAD_SUBJECTS : undefined}
    />
  );
}
