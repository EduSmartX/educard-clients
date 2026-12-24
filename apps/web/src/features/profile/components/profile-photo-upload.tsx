/**
 * Profile Photo Upload Component (your own picture; students do not get it).
 * Click the photo (or drop an image) to take or choose one: it only shows here. "Add
 * photo" / "Update photo" uploads it; nothing is uploaded before that. The photo rules
 * are listed (as in the mobile app) and the server checks every rule on upload.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, FolderOpen, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useMyProfilePhoto, useUserProfile } from '../hooks/queries';
import { useUploadProfilePhoto, useDeleteProfilePhoto } from '../hooks/mutations';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { compressImage } from '@/lib/utils/image-compression';
import { CameraCaptureDialog } from '@/components/form/camera-capture-dialog';
import { usePhotoCropper } from '@/components/form/photo-crop-dialog';
import { PhotoRules } from '@/components/form/photo-rules';

const MAX_FILE_SIZE_MB = 5;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function ProfilePhotoUpload() {
  const { data: profile } = useUserProfile();
  const { data: photo, isLoading } = useMyProfilePhoto();
  const uploadMutation = useUploadProfilePhoto();
  const deleteMutation = useDeleteProfilePhoto();
  const { requestCrop, preparing, cropDialog } = usePhotoCropper();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  // The chosen photo, shown until it is saved or cancelled.
  const [pending, setPending] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  // Counts picks and cancels: a pick still compressing only shows if nothing came after it.
  const selectionRef = useRef(0);
  // The photo shown right now, so a finished upload clears only the photo it saved.
  const pendingRef = useRef<File | null>(null);

  // Free the preview's object URL when it is replaced or the card goes away.
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const initials = profile
    ? `${profile.first_name?.charAt(0) || ''}${profile.last_name?.charAt(0) || ''}`.toUpperCase()
    : '?';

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

  /** Crop the chosen photo and show it; it is uploaded only by "Add / Update photo". */
  const choose = useCallback(
    async (file: File) => {
      const selection = ++selectionRef.current;
      // Compress large images client-side so they fit the size budget.
      let compressed = file;
      try {
        compressed = await compressImage(file, { maxSizeBytes: MAX_FILE_SIZE_BYTES });
      } catch {
        compressed = file;
      }
      if (selection !== selectionRef.current || !validateFile(compressed)) {
        return;
      }
      const processed = await requestCrop(compressed);
      if (!processed || selection !== selectionRef.current) {
        return;
      }
      pendingRef.current = processed;
      setPending(processed);
      setPreview(URL.createObjectURL(processed));
    },
    [validateFile, requestCrop]
  );

  const clearPending = useCallback(() => {
    pendingRef.current = null;
    setPending(null);
    setPreview(null);
  }, []);

  /** Cancel: also drops a pick still being compressed. */
  const discard = useCallback(() => {
    selectionRef.current += 1;
    clearPending();
  }, [clearPending]);

  const save = useCallback(() => {
    if (!pending) {
      return;
    }
    const saved = pending;
    // On failure the chosen photo stays, so another can be picked or this one retried.
    // On success only the photo that was saved is cleared; a pick made meanwhile (shown
    // or still compressing) stays.
    uploadMutation.mutate(saved, {
      onSuccess: () => {
        if (pendingRef.current === saved) {
          clearPending();
        }
      },
    });
  }, [pending, uploadMutation, clearPending]);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        void choose(file);
      }
      // Reset input so same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [choose]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        void choose(file);
      }
    },
    [choose]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const displayUrl = preview || getMediaUrl(photo?.url);
  const thumbnailUrl = getMediaUrl(photo?.thumbnail_url);
  const isUploading = uploadMutation.isPending;
  // Picking is paused while a photo uploads or the server frames a new one.
  const isBusy = isUploading || preparing;
  const isDeleting = deleteMutation.isPending;
  const hasPhoto = !!photo?.url;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">Profile Photo</CardTitle>
        <CardDescription>
          Click the photo to take or choose a picture, then save it. Max {MAX_FILE_SIZE_MB}MB,
          JPEG/PNG/WebP.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          {/* Avatar: click to take or choose a photo */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                disabled={isBusy}
                className="relative rounded-full disabled:opacity-70"
                title="Take or choose a photo"
              >
                <Avatar className="border-muted h-28 w-28 border-2">
                  {isLoading && (
                    <AvatarFallback>
                      <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
                    </AvatarFallback>
                  )}
                  {!isLoading && displayUrl && (
                    <AvatarImage src={displayUrl} alt="Profile photo" className="object-cover" />
                  )}
                  {!isLoading && !displayUrl && (
                    <AvatarFallback className="bg-brand/10 text-brand text-2xl font-semibold">
                      {initials}
                    </AvatarFallback>
                  )}
                </Avatar>
                <span className="bg-brand absolute right-0 bottom-0 rounded-full p-2 text-white shadow-md">
                  <Camera className="h-4 w-4" />
                </span>
                {isBusy && (
                  <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                    <Loader2 className="h-8 w-8 animate-spin text-white" />
                  </span>
                )}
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

          <div className="flex-1 space-y-4">
            <PhotoRules />

            {/* Drag & drop zone (only chooses the photo) */}
            <button
              type="button"
              disabled={isBusy}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`w-full cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                isDragging
                  ? 'border-brand bg-brand/5'
                  : 'border-muted-foreground/25 hover:border-brand/50 hover:bg-muted/50'
              }`}
            >
              <Upload className="text-muted-foreground mx-auto h-8 w-8" />
              <p className="text-foreground mt-2 text-sm font-medium">
                {isDragging ? 'Drop image here' : 'Click or drag an image here to choose it'}
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                JPEG, PNG, or WebP • Max {MAX_FILE_SIZE_MB}MB
              </p>
            </button>

            {/* Save the chosen photo */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="brand"
                onClick={save}
                disabled={!pending || isUploading}
              >
                {isUploading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                {hasPhoto ? 'Update photo' : 'Add photo'}
              </Button>
              {pending && !isUploading && (
                <Button type="button" variant="ghost" onClick={discard}>
                  Cancel
                </Button>
              )}
              {pending && !isUploading && (
                <span className="text-xs font-medium text-violet-700">
                  New photo chosen. Save it to update your profile.
                </span>
              )}
            </div>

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
              onCapture={choose}
            />
            {cropDialog}

            {/* Saved photo info + remove */}
            {hasPhoto && !pending && (
              <div className="flex items-center gap-3">
                {thumbnailUrl && (
                  <img
                    src={thumbnailUrl}
                    alt="Thumbnail preview"
                    className="h-10 w-10 rounded border object-cover"
                  />
                )}
                <div className="text-muted-foreground flex-1 text-xs">
                  {photo?.mime_type} •{' '}
                  {photo?.file_size ? `${(photo.file_size / 1024).toFixed(1)} KB` : ''}
                  {photo?.width && photo?.height ? ` • ${photo.width}×${photo.height}` : ''}
                </div>

                {/* Delete button with confirmation */}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={isDeleting}
                    >
                      {isDeleting ? (
                        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                      ) : (
                        <Trash2 className="mr-1 h-3 w-3" />
                      )}
                      Remove
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove profile photo?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Your profile photo will be permanently deleted. Your initials will be shown
                        instead.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteMutation.mutate()}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Remove
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
