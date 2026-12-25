import { safeExternalUrl } from '@educard/shared';
import { toast } from 'sonner';
import { ErrorMessages } from '@/constants';

/**
 * Open a link from the server in a new tab that gets no handle on this one; a link that is
 * not a web, phone or email link is refused with a message.
 */
export function openExternalLink(url: string | null | undefined): void {
  const safe = safeExternalUrl(url);
  if (!safe) {
    toast.error(ErrorMessages.UNSAFE_LINK);
    return;
  }
  window.open(safe, '_blank', 'noopener,noreferrer');
}
