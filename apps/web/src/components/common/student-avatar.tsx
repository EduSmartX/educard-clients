/**
 * StudentAvatar Component
 * Reusable avatar component for displaying student photos
 * Used across: Marks entry, Attendance marking, etc.
 *
 * Features:
 * - LRU cache for images (memory efficient)
 * - Gender-based avatar fallback (same as Student List)
 * - Automatic cache invalidation on updates
 * - Consistent font with the rest of the app (Inter)
 */

import { getInitials } from '@educard/shared';
import { useCachedImageUrl } from '@/hooks/use-cached-image-url';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getMediaUrl } from '@/lib/utils/media-utils';
import avatarMale from '@/assets/avatars/avatar-male.svg';
import avatarFemale from '@/assets/avatars/avatar-female.svg';
import avatarDefault from '@/assets/avatars/avatar-default.svg';

interface StudentAvatarProps {
  name: string;
  photoUrl?: string | null;
  gender?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeClasses = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

const textSizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-lg',
};

function getGenderAvatar(gender?: string | null): string {
  switch (gender?.toLowerCase()) {
    case 'male':
    case 'm':
      return avatarMale;
    case 'female':
    case 'f':
      return avatarFemale;
    default:
      return avatarDefault;
  }
}

/** Shows the cached copy of the photo once downloaded, the original meanwhile. */
export function StudentAvatar({
  name,
  photoUrl,
  gender,
  size = 'md',
  className = '',
}: Readonly<StudentAvatarProps>) {
  // Resolve URL (handles relative paths from backend)
  const resolvedUrl = getMediaUrl(photoUrl);
  const fallbackAvatar = getGenderAvatar(gender);

  const displayUrl = useCachedImageUrl(resolvedUrl);

  return (
    <Avatar className={`${sizeClasses[size]} ${className}`}>
      {displayUrl ? (
        <AvatarImage src={displayUrl} alt={name} className="object-cover" />
      ) : (
        <AvatarImage
          src={fallbackAvatar}
          alt={`${gender || 'default'} avatar`}
          className="object-contain p-1"
        />
      )}
      <AvatarFallback
        className={`bg-brand-100 text-brand-700 font-sans font-semibold ${textSizeClasses[size]}`}
      >
        {getInitials(name, { useLastWord: true, singleWordLetters: 2 })}
      </AvatarFallback>
    </Avatar>
  );
}
