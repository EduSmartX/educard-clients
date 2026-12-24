/**
 * Homework Edit Page (/homework/:id/edit). New homework is created on the
 * multi-subject Create Homework page.
 */

import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { DateFormats, HOMEWORK_UI, parseDate } from '@educard/shared';
import {
  Link as LinkIcon,
  Loader2,
  CalendarDays,
  Paperclip,
  Trash2,
  FileText,
  Image as ImageIcon,
  Video,
  File,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { FormError } from '@/components/ui/form-error';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { FileUpload, type UploadedFile } from '@/components/ui/file-upload';
import { openExternalLink } from '@/lib/open-link';
import { cn, formatFileSize } from '@/lib/utils';
import { applyFieldErrors } from '@/lib/utils/error-handler';
import { PageHeader } from '@/components/common';

import {
  useHomeworkDetail,
  useUpdateHomework,
  useUploadAttachment,
  useDeleteAttachment,
} from '../hooks';
import { HomeworkOptionSelect } from '../components/homework-option-select';
import type { HomeworkAttachment } from '../types';

// Allowed attachment file types
const ACCEPTED_FILE_TYPES = {
  'image/*': ['.jpeg', '.jpg', '.png', '.gif', '.webp'],
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.ms-powerpoint': ['.ppt'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FILES = 5;

// Validation schema
const homeworkSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().optional(),
  instructions: z.string().optional(),
  assigned_date: z.date({ required_error: 'Assignment date is required' }),
  due_datetime: z.date({ required_error: 'Due date and time is required' }),
  status: z.enum(['draft', 'published']),
  priority: z.enum(['low', 'medium', 'high']),
  submission_type: z.enum(['online', 'offline', 'both']),
  reference_link: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  chapter: z.string().max(255).optional().or(z.literal('')),
});

type HomeworkFormData = z.infer<typeof homeworkSchema>;

export default function HomeworkFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: existingHomework, isLoading } = useHomeworkDetail(id);

  const updateMutation = useUpdateHomework();
  const uploadAttachmentMutation = useUploadAttachment();
  const deleteAttachmentMutation = useDeleteAttachment();

  // Attachment state
  const [newAttachments, setNewAttachments] = useState<UploadedFile[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<HomeworkAttachment[]>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<HomeworkFormData>({
    resolver: zodResolver(homeworkSchema),
    defaultValues: {
      title: '',
      description: '',
      instructions: '',
      assigned_date: new Date(),
      due_datetime: new Date(),
      status: 'published',
      priority: 'medium',
      submission_type: 'offline',
      reference_link: '',
      chapter: '',
    },
  });

  const watchedAssignedDate = watch('assigned_date');

  // Populate the form once the homework loads
  useEffect(() => {
    if (existingHomework) {
      reset({
        title: existingHomework.title,
        description: existingHomework.description || '',
        instructions: existingHomework.instructions || '',
        assigned_date:
          parseDate(existingHomework.assigned_date) ?? new Date(existingHomework.due_datetime),
        due_datetime: new Date(existingHomework.due_datetime),
        status: existingHomework.status as 'draft' | 'published',
        priority: existingHomework.priority,
        submission_type: existingHomework.submission_type,
        reference_link: existingHomework.reference_link || '',
        chapter: existingHomework.chapter || '',
      });
      if (existingHomework.attachments) {
        setExistingAttachments(existingHomework.attachments);
      }
    }
  }, [existingHomework, reset]);

  const handleBack = () => navigate(-1);

  // Handle deleting existing attachment
  const handleDeleteExistingAttachment = useCallback(
    async (attachmentId: string) => {
      if (!id) {
        return;
      }
      try {
        await deleteAttachmentMutation.mutateAsync({
          homeworkPublicId: id,
          attachmentId,
        });
        setExistingAttachments((prev) => prev.filter((a) => a.public_id !== attachmentId));
      } catch {
        // Error is handled by mutation
      }
    },
    [id, deleteAttachmentMutation]
  );

  // Upload attachments for a homework; keeps only failed files and returns how many failed.
  const uploadAttachments = async (homeworkPublicId: string): Promise<number> => {
    if (newAttachments.length === 0) {
      return 0;
    }

    setIsUploadingAttachments(true);
    try {
      const results = await Promise.allSettled(
        newAttachments.map((attachment) =>
          uploadAttachmentMutation.mutateAsync({
            homeworkPublicId,
            file: attachment.file,
            fileName: attachment.name,
          })
        )
      );
      const failed = newAttachments.filter((_, index) => results[index].status === 'rejected');
      setNewAttachments(failed);
      return failed.length;
    } finally {
      setIsUploadingAttachments(false);
    }
  };

  // Helper to get file icon for existing attachments
  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image')) {
      return ImageIcon;
    }
    if (fileType === 'pdf' || fileType === 'document') {
      return FileText;
    }
    if (fileType === 'video') {
      return Video;
    }
    return File;
  };

  const onSubmit = async (data: HomeworkFormData) => {
    if (!id) {
      return;
    }
    try {
      // assigned_date is not editable, so it is not sent. Empty chapter clears it.
      await updateMutation.mutateAsync({
        publicId: id,
        data: {
          title: data.title,
          description: data.description,
          instructions: data.instructions,
          chapter: data.chapter ?? '',
          due_datetime: data.due_datetime.toISOString(),
          status: data.status,
          priority: data.priority,
          submission_type: data.submission_type,
          reference_link: data.reference_link || undefined,
        },
      });
    } catch (error) {
      // Field errors go on their fields; anything else gets a toast.
      const result = applyFieldErrors(error, setError);
      if (!result.hasFieldErrors) {
        toast.error('Failed to update homework');
      }
      return;
    }

    // Attachment upload failures do not undo the save: stay here so they can be retried.
    const failedUploads = await uploadAttachments(id);
    if (failedUploads > 0) {
      toast.warning(HOMEWORK_UI.ATTACHMENTS_FAILED);
      navigate(`/homework/${id}/edit`);
      return;
    }
    toast.success(HOMEWORK_UI.HOMEWORK_UPDATED);
    navigate(`/homework/${id}`);
  };

  const isSaving = updateMutation.isPending || isSubmitting || isUploadingAttachments;

  if (isLoading) {
    return <HomeworkFormSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Homework"
        description="Update the homework assignment details"
        actions={[
          {
            label: 'Cancel',
            onClick: handleBack,
            variant: 'outline' as const,
          },
        ]}
      />

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Content */}
          <div className="space-y-6 lg:col-span-2">
            {/* Basic Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Chapter / Unit */}
                <div className="space-y-2">
                  <Label htmlFor="chapter">Chapter / Unit</Label>
                  <Input
                    id="chapter"
                    placeholder="e.g., Chapter 5 - Photosynthesis"
                    {...register('chapter')}
                    className={cn(errors.chapter && 'border-red-500')}
                  />
                  <FormError message={errors.chapter?.message} compact />
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="Enter homework title"
                    {...register('title')}
                    className={cn(errors.title && 'border-red-500')}
                  />
                  <FormError message={errors.title?.message} compact />
                </div>

                {/* Class & Subject cannot change after creation */}
                {!!existingHomework && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Class</Label>
                      <Input value={existingHomework.class_name} disabled className="bg-slate-50" />
                    </div>
                    <div className="space-y-2">
                      <Label>Subject</Label>
                      <Input
                        value={existingHomework.subject_name}
                        disabled
                        className="bg-slate-50"
                      />
                    </div>
                  </div>
                )}

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Brief description of the homework"
                    rows={3}
                    {...register('description')}
                  />
                </div>

                {/* Instructions */}
                <div className="space-y-2">
                  <Label htmlFor="instructions">Instructions</Label>
                  <Textarea
                    id="instructions"
                    placeholder="Detailed instructions for students"
                    rows={4}
                    {...register('instructions')}
                  />
                </div>

                {/* Reference Link */}
                <div className="space-y-2">
                  <Label htmlFor="reference_link" className="flex items-center gap-2">
                    <LinkIcon className="h-4 w-4" />
                    Reference Link
                  </Label>
                  <Input
                    id="reference_link"
                    type="url"
                    placeholder="https://example.com/resource"
                    {...register('reference_link')}
                    className={cn(errors.reference_link && 'border-red-500')}
                  />
                  <FormError message={errors.reference_link?.message} compact />
                </div>
              </CardContent>
            </Card>

            {/* Attachments */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Paperclip className="h-4 w-4" />
                  Attachments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Existing Attachments */}
                {existingAttachments.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-muted-foreground text-sm">Current Attachments</Label>
                    <div className="space-y-2">
                      {existingAttachments.map((attachment) => {
                        const FileIcon = getFileIcon(attachment.file_type);
                        return (
                          <div
                            key={attachment.public_id}
                            className="flex items-center justify-between rounded-lg border bg-slate-50 p-3 dark:bg-slate-800"
                          >
                            <div className="flex items-center gap-3">
                              <FileIcon className="h-5 w-5 text-slate-500" />
                              <div>
                                <p className="text-sm font-medium">{attachment.file_name}</p>
                                <p className="text-muted-foreground text-xs">
                                  {formatFileSize(attachment.file_size)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => openExternalLink(attachment.url)}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive h-8 w-8"
                                onClick={() => handleDeleteExistingAttachment(attachment.public_id)}
                                disabled={deleteAttachmentMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Upload New Attachments */}
                <div className="space-y-2">
                  {existingAttachments.length > 0 && (
                    <Label className="text-muted-foreground text-sm">Add New Attachments</Label>
                  )}
                  <FileUpload
                    files={newAttachments}
                    onFilesChange={setNewAttachments}
                    maxSize={MAX_FILE_SIZE}
                    maxFiles={MAX_FILES - existingAttachments.length}
                    accept={ACCEPTED_FILE_TYPES}
                    multiple
                    placeholder="Drag & drop files here, or click to select"
                    helperText={`Max ${MAX_FILES} files, up to 10MB each. Images, PDFs, and documents allowed.`}
                    showPreview
                    allowReorder
                    compact
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Assigned Date - shown, not editable */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    Homework For Date *
                  </Label>
                  <Controller
                    name="assigned_date"
                    control={control}
                    render={({ field }) => (
                      <DateTimePicker
                        value={field.value}
                        onChange={field.onChange}
                        showTimeSelect={false}
                        dateFormat={DateFormats.WEEKDAY_SHORT_DATE}
                        error={!!errors.assigned_date}
                        disabled
                      />
                    )}
                  />
                  <p className="text-muted-foreground text-xs">
                    The date for which homework is assigned
                  </p>
                  <FormError message={errors.assigned_date?.message} compact />
                </div>

                {/* Due Date & Time */}
                <div className="space-y-2">
                  <Label>Due Date & Time *</Label>
                  <Controller
                    name="due_datetime"
                    control={control}
                    render={({ field }) => (
                      <DateTimePicker
                        value={field.value}
                        onChange={field.onChange}
                        showTimeSelect
                        timeIntervals={15}
                        minDate={watchedAssignedDate || new Date()}
                        error={!!errors.due_datetime}
                      />
                    )}
                  />
                  <FormError message={errors.due_datetime?.message} compact />
                </div>

                <HomeworkOptionSelect control={control} name="priority" kind="priority" />
                <HomeworkOptionSelect
                  control={control}
                  name="submission_type"
                  kind="submission_type"
                />

                {/* Status */}
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <SearchableSelect
                        options={[
                          { value: 'draft', label: 'Draft' },
                          { value: 'published', label: 'Published' },
                        ]}
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select status"
                      />
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-3">
                  <Button type="submit" variant="brand" disabled={isSaving} className="w-full">
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                  <Button type="button" variant="outline" onClick={handleBack} className="w-full">
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}

function HomeworkFormSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
