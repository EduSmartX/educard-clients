import { useState } from 'react';
import { getMediaUrl } from '@/lib/utils/media-utils';
import { cn } from '@/lib/utils';
import { SchoolAvatar } from '../organization/school-badges';

interface StaffAvatarProps {
  name: string;
  photoUrl?: string | null;
  className?: string;
}

/** Profile picture, or coloured initials when there is none (or it fails to load). */
export function StaffAvatar({ name, photoUrl, className }: Readonly<StaffAvatarProps>) {
  const [failed, setFailed] = useState(false);
  if (!photoUrl || failed) {
    return <SchoolAvatar name={name} className={className} />;
  }
  return (
    <img
      src={getMediaUrl(photoUrl)}
      alt=""
      onError={() => setFailed(true)}
      className={cn('h-8 w-8 flex-shrink-0 rounded-full object-cover ring-1 ring-white', className)}
    />
  );
}
