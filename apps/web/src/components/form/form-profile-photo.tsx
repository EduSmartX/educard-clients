/**
 * Form Profile Photo Upload Component
 *
 * Reusable profile photo uploader for teacher/student create & edit forms.
 *
 * - In EDIT mode: uploads directly via the managed-user attachment endpoint.
 * - In CREATE mode: holds the file and exposes it via `onFileSelected` so the
 *   parent can upload after the entity is created.
 * - In VIEW mode: displays the current photo (read-only).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Loader2, Trash2, Upload, User } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';
import { API_ENDPOINTS } from '@/constants';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { compressImage } from '@/lib/utils/image-compression';
import { getErrorMessage } from '@/lib/utils/error-handler';
import { validateProfilePhoto } from '@/lib/utils/upload-profile-photo';
import { CameraCaptureDialog } from '@/components/form/camera-capture-dialog';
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
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [fetchedThumbnail, setFetchedThumbnail] = useState<string | null>(null);

  const isViewMode = mode === 'view';

  // Create mode: tell the form while a picked photo is still being checked.
  useEffect(() => {
    if (mode === 'create') {
      onCheckingChange?.(isUploading);
    }
  }, [mode, isUploading, onCheckingChange]);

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
        const formData = new FormData();
        formData.append('file', file);
        formData.append('image_type', 'profile_photo');

        const response = await api.post<ApiResponse<ProfileImage>>(
          API_ENDPOINTS.ATTACHMENTS.USER_PHOTO_UPLOAD(userPublicId),
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        );

        const thumbUrl = response.data?.data?.thumbnail_url;
        if (thumbUrl) {
          setUploadedUrl(thumbUrl);
        }
        setDeleted(false);
        toast.success('Profile photo uploaded.');
      } catch (error) {
        // Show the server's reason (blurry, no face, ID card, too small...).
        toast.error(getErrorMessage(error, 'Failed to upload photo.'));
      } finally {
        editUploadRef.current = false;
        setIsUploading(false);
        setPreview(null);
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
      // Edit mode uploads straight away: one upload at a time, so an older response can
      // never replace a newer photo (also for a picker opened while one was uploading).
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

      // Compress large images client-side so they fit the size budget before any upload.
      const processed = await compressOrOriginal(file);

      if (!isCurrent() || !validateFile(processed)) {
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
        // In edit mode: upload directly
        const objectUrl = URL.createObjectURL(processed);
        setPreview(objectUrl);
        uploadForUser(processed);
      }
    },
    [mode, userPublicId, validateFile, onFileSelected, uploadForUser]
  );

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

  // Determine what to display
  const resolvedUrl =
    preview ||
    (uploadedUrl ? getMediaUrl(uploadedUrl) : null) ||
    (!deleted && fetchedThumbnail ? getMediaUrl(fetchedThumbnail) : null) ||
    (!deleted && currentThumbnailUrl ? getMediaUrl(currentThumbnailUrl) : null);

  const hasPhoto = !!resolvedUrl;
  const initials = name?.charAt(0)?.toUpperCase() || '';
  const isBusy = isUploading || isDeleting || disabled;

  return (
    <div className="flex items-center gap-4">
      {/* Avatar */}
      <div className="relative">
        <Avatar className="border-muted h-20 w-20 border-2">
          {resolvedUrl ? (
            <AvatarImage src={resolvedUrl} alt={name || 'Photo'} className="object-cover" />
          ) : (
            <AvatarFallback className="bg-muted text-muted-foreground text-lg font-semibold">
              {initials || <User className="h-8 w-8" />}
            </AvatarFallback>
          )}
        </Avatar>

        {/* Camera button overlay */}
        {!isViewMode && (
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            disabled={isBusy}
            className="bg-primary text-primary-foreground hover:bg-primary/90 absolute -right-1 -bottom-1 rounded-full p-1.5 shadow-md transition-colors disabled:opacity-50"
            title="Take photo"
          >
            {isUploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Upload / Delete buttons */}
      {!isViewMode && (
        <div className="flex flex-col gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
            className="h-8 text-xs"
          >
            <Upload className="mr-1.5 h-3.5 w-3.5" />
            {hasPhoto ? 'Change Photo' : 'Upload Photo'}
          </Button>

          {hasPhoto && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              disabled={isBusy}
              className="text-destructive hover:text-destructive h-8 text-xs"
            >
              {isDeleting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              )}
              Remove
            </Button>
          )}
        </div>
      )}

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
    </div>
  );
}
