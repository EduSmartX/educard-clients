/**
 * Form Profile Photo Upload Component
 *
 * Reusable profile photo uploader for teacher/student create & edit forms.
 *
 * - In EDIT mode: a chosen photo only shows; "Save photo" uploads it via the
 *   managed-user attachment endpoint (nothing is uploaded on pick).
 * - In CREATE mode: holds the file and exposes it via `onFileSelected` so the
 *   parent can upload after the entity is created.
 * - In VIEW mode: displays the current photo (read-only).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, FolderOpen, Loader2, Trash2, Upload, User } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PhotoRules } from '@/components/form/photo-rules';
import api from '@/lib/api';
import { API_ENDPOINTS } from '@/constants';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { compressImage } from '@/lib/utils/image-compression';
import { getErrorMessage } from '@/lib/utils/error-handler';
import { postProfilePhoto, validateProfilePhoto } from '@/lib/utils/upload-profile-photo';
import { CameraCaptureDialog } from '@/components/form/camera-capture-dialog';
import { usePhotoCropper } from '@/components/form/photo-crop-dialog';
import type { ProfileImage } from '@/features/profile/types/profile.types';

const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

/** Compress large images client-side so they fit the size budget; keep the original on failure. */
async function compressOrOriginal(file: File): Promise<File> {
  try {
    return await compressImage(file, { maxSizeBytes: MAX_FILE_SIZE_BYTES });
  } catch {
    return file;
  }
}

/**
 * Server-side photo check for create mode (the record does not exist yet, so a bad photo
 * would otherwise only be rejected after it was created). Only a pick that is still the
 * newest one shows the error or clears the busy state.
 */
async function isUsableProfilePhoto(
  file: File,
  isCurrent: () => boolean,
  setBusy: (busy: boolean) => void
): Promise<boolean> {
  setBusy(true);
  try {
    await validateProfilePhoto(file);
    return true;
  } catch (error) {
    if (isCurrent()) {
      toast.error(getErrorMessage(error, 'This photo cannot be used. Please try another.'));
    }
    return false;
  } finally {
    if (isCurrent()) {
      setBusy(false);
    }
  }
}

/** What to show: the chosen photo, else the one just uploaded, else the saved one. */
function resolvePhotoUrl({
  preview,
  uploadedUrl,
  deleted,
  fetchedThumbnail,
  currentThumbnailUrl,
}: {
  preview: string | null;
  uploadedUrl: string | null;
  deleted: boolean;
  fetchedThumbnail: string | null;
  currentThumbnailUrl?: string | null;
}): string | null {
  if (preview) {
    return preview;
  }
  if (uploadedUrl) {
    return getMediaUrl(uploadedUrl);
  }
  if (deleted) {
    return null;
  }
  const saved = fetchedThumbnail || currentThumbnailUrl;
  return saved ? getMediaUrl(saved) : null;
}

const ACTION_BUTTON = 'h-8 text-xs';
const ACTION_ICON = 'mr-1.5 h-3.5 w-3.5';

/** A photo was chosen in edit mode: save it or drop it. */
function PendingPhotoActions({
  busy,
  uploading,
  onSave,
  onCancel,
}: Readonly<{ busy: boolean; uploading: boolean; onSave: () => void; onCancel: () => void }>) {
  return (
    <>
      <Button type="button" size="sm" onClick={onSave} disabled={busy} className={ACTION_BUTTON}>
        {uploading ? (
          <Loader2 className={`${ACTION_ICON} animate-spin`} />
        ) : (
          <Upload className={ACTION_ICON} />
        )}
        Save photo
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onCancel}
        disabled={busy}
        className={ACTION_BUTTON}
      >
        Cancel
      </Button>
    </>
  );
}

/** Nothing chosen: pick a photo, or remove the saved one. */
function PhotoActions({
  busy,
  deleting,
  hasPhoto,
  onChoose,
  onRemove,
}: Readonly<{
  busy: boolean;
  deleting: boolean;
  hasPhoto: boolean;
  onChoose: () => void;
  onRemove: () => void;
}>) {
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onChoose}
        disabled={busy}
        className={ACTION_BUTTON}
      >
        <Upload className={ACTION_ICON} />
        {hasPhoto ? 'Change Photo' : 'Upload Photo'}
      </Button>
      {hasPhoto && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={busy}
          className={`text-destructive hover:text-destructive ${ACTION_BUTTON}`}
        >
          {deleting ? (
            <Loader2 className={`${ACTION_ICON} animate-spin`} />
          ) : (
            <Trash2 className={ACTION_ICON} />
          )}
          Remove
        </Button>
      )}
    </>
  );
}

interface FormProfilePhotoProps {
  /** Current mode */
  mode: 'create' | 'edit' | 'view';
  /** User's public_id — required in edit/view mode to fetch/upload */
  userPublicId?: string;
  /** Current thumbnail URL (from list data or detail data) */
  currentThumbnailUrl?: string | null;
  /** Name for initials fallback */
  name?: string;
  /** Gender for avatar fallback */
  gender?: string;
  /** Called when a file is selected in create mode (parent stores it for post-create upload) */
  onFileSelected?: (file: File | null) => void;
  /**
   * Create mode: true while a picked photo is still being checked. The parent waits for
   * it before creating the record, so the accepted photo is never left out.
   */
  onCheckingChange?: (checking: boolean) => void;
  /** Whether the form is submitting */
  disabled?: boolean;
}

export function FormProfilePhoto({
  mode,
  userPublicId,
  currentThumbnailUrl,
  name,
  gender: _gender,
  onFileSelected,
  onCheckingChange,
  disabled = false,
}: Readonly<FormProfilePhotoProps>) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Counts photo picks; an async check only applies if it is still the newest pick.
  const selectionRef = useRef(0);
  // True while an edit-mode upload is in flight (kept apart from create-mode checks).
  const editUploadRef = useRef(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  // Edit mode: the chosen photo, uploaded only by "Save photo".
  const [pending, setPending] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [fetchedThumbnail, setFetchedThumbnail] = useState<string | null>(null);
  const { requestCrop, preparing, cropDialog } = usePhotoCropper();

  const isViewMode = mode === 'view';

  // Create mode: tell the form while a picked photo is still being framed or checked.
  useEffect(() => {
    if (mode === 'create') {
      onCheckingChange?.(isUploading || preparing);
    }
  }, [mode, isUploading, preparing, onCheckingChange]);

  // Auto-fetch current photo for edit/view mode
  useEffect(() => {
    if (!userPublicId || mode === 'create') {
      return;
    }
    let cancelled = false;
    api
      .get<ApiResponse<ProfileImage | null>>(API_ENDPOINTS.ATTACHMENTS.USER_PHOTO(userPublicId))
      .then((res) => {
        if (!cancelled && res.data?.data?.thumbnail_url) {
          setFetchedThumbnail(res.data.data.thumbnail_url);
        }
      })
      .catch(() => {
        // Silently ignore — no photo is fine
      });
    return () => {
      cancelled = true;
    };
  }, [userPublicId, mode]);

  const validateFile = useCallback((file: File): boolean => {
    if (!ALLOWED_TYPES.has(file.type)) {
      toast.error('Please upload a JPEG, PNG, or WebP image.');
      return false;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error(`File size must be under ${MAX_FILE_SIZE_MB}MB.`);
      return false;
    }
    return true;
  }, []);

  const uploadForUser = useCallback(
    async (file: File) => {
      if (!userPublicId) {
        return;
      }
      editUploadRef.current = true;
      setIsUploading(true);
      try {
        const response = await postProfilePhoto<ApiResponse<ProfileImage>>(
          API_ENDPOINTS.ATTACHMENTS.USER_PHOTO_UPLOAD(userPublicId),
          file
        );

        const thumbUrl = response?.data?.thumbnail_url;
        if (thumbUrl) {
          setUploadedUrl(thumbUrl);
        }
        setDeleted(false);
        setPending(null);
        setPreview(null);
        toast.success('Profile photo uploaded.');
      } catch (error) {
        // Show the server's reason (blurry, no face, ID card, too small...). The chosen
        // photo stays, so another can be picked or this one tried again.
        toast.error(getErrorMessage(error, 'Failed to upload photo.'));
      } finally {
        editUploadRef.current = false;
        setIsUploading(false);
      }
    },
    [userPublicId]
  );

  const deleteForUser = useCallback(async () => {
    if (!userPublicId) {
      return;
    }
    setIsDeleting(true);
    try {
      await api.delete(API_ENDPOINTS.ATTACHMENTS.USER_PHOTO(userPublicId));
      setUploadedUrl(null);
      setDeleted(true);
      toast.success('Profile photo deleted.');
    } catch {
      toast.error('Failed to delete photo.');
    } finally {
      setIsDeleting(false);
    }
  }, [userPublicId]);

  const handleFile = useCallback(
    async (file: File) => {
      // Edit mode: no new pick while "Save photo" is uploading, so an older response can
      // never replace a newer photo.
      if (mode === 'edit' && editUploadRef.current) {
        toast.info('Please wait for the current photo to finish uploading.');
        return;
      }
      // Picking again while the last pick is still being compressed or checked makes that
      // one stale: only the newest pick may set the preview or reach the parent.
      const selection = ++selectionRef.current;
      const isCurrent = () => selection === selectionRef.current;
      if (mode === 'create') {
        // An earlier pick still being checked will not clear the busy state (it is stale
        // now), so this pick starts from "not busy" itself. (Edit uploads clear their own.)
        setIsUploading(false);
      }

      // Compress large images client-side so they fit the size budget before any upload,
      // then crop to the ID card frame (null: the crop was cancelled).
      const compressed = await compressOrOriginal(file);
      if (!isCurrent() || !validateFile(compressed)) {
        return;
      }
      const processed = await requestCrop(compressed);
      if (!processed || !isCurrent()) {
        return;
      }

      if (mode === 'create') {
        const usable = await isUsableProfilePhoto(processed, isCurrent, setIsUploading);
        if (!usable || !isCurrent()) {
          return;
        }
        // Valid: show preview and pass file to parent
        const objectUrl = URL.createObjectURL(processed);
        setPreview(objectUrl);
        onFileSelected?.(processed);
      } else if (mode === 'edit' && userPublicId) {
        // A pick made while this one was compressing may have started an upload meanwhile.
        if (editUploadRef.current) {
          return;
        }
        // In edit mode: show it; "Save photo" uploads it.
        setPending(processed);
        setPreview(URL.createObjectURL(processed));
      }
    },
    [mode, userPublicId, validateFile, onFileSelected, requestCrop]
  );

  const discardPending = useCallback(() => {
    // A pick still being compressed is dropped too, so it cannot bring a preview back.
    selectionRef.current += 1;
    setPending(null);
    setPreview(null);
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        void handleFile(file);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [handleFile]
  );

  const handleRemove = useCallback(() => {
    if (mode === 'create') {
      setPreview(null);
      onFileSelected?.(null);
    } else if (mode === 'edit') {
      deleteForUser();
    }
  }, [mode, onFileSelected, deleteForUser]);

  const resolvedUrl = resolvePhotoUrl({
    preview,
    uploadedUrl,
    deleted,
    fetchedThumbnail,
    currentThumbnailUrl,
  });
  const hasPhoto = !!resolvedUrl;
  const initials = name?.charAt(0)?.toUpperCase() || '';
  const isBusy = isUploading || isDeleting || preparing || disabled;

  const avatar = (
    <Avatar className="border-muted h-20 w-20 border-2">
      {resolvedUrl ? (
        <AvatarImage src={resolvedUrl} alt={name || 'Photo'} className="object-cover" />
      ) : (
        <AvatarFallback className="bg-muted text-muted-foreground text-lg font-semibold">
          {initials || <User className="h-8 w-8" />}
        </AvatarFallback>
      )}
    </Avatar>
  );

  if (isViewMode) {
    return avatar;
  }

  // Edit mode with a chosen photo: it is saved by "Save photo" (or dropped by Cancel).
  const hasPending = mode === 'edit' && pending !== null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        {/* Avatar: click to take or choose a photo */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={isBusy}
              className="relative rounded-full disabled:opacity-70"
              title="Take or choose a photo"
            >
              {avatar}
              <span className="bg-primary text-primary-foreground absolute -right-1 -bottom-1 rounded-full p-1.5 shadow-md">
                {isUploading || preparing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => setCameraOpen(true)}>
              <Camera className="mr-2 h-4 w-4" /> Take photo
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}>
              <FolderOpen className="mr-2 h-4 w-4" /> Choose a file
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="flex flex-col gap-1.5">
          {hasPending ? (
            <PendingPhotoActions
              busy={isBusy}
              uploading={isUploading}
              onSave={() => pending && uploadForUser(pending)}
              onCancel={discardPending}
            />
          ) : (
            <PhotoActions
              busy={isBusy}
              deleting={isDeleting}
              hasPhoto={hasPhoto}
              onChoose={() => fileInputRef.current?.click()}
              onRemove={handleRemove}
            />
          )}
        </div>
      </div>

      <p className="text-muted-foreground text-xs">
        {hasPending
          ? 'New photo chosen. Click "Save photo" to update it.'
          : 'Click the photo to take or choose one.'}
        {mode === 'create' && ' It is saved with the form.'}
      </p>
      <PhotoRules />

      {/* Hidden file input for gallery/files */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Live camera capture (desktop webcam / tablet / mobile) */}
      <CameraCaptureDialog
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleFile}
      />
      {cropDialog}
    </div>
  );
}
