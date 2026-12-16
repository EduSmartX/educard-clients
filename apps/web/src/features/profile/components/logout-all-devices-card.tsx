/**
 * Log Out of All Devices
 * Ends every session of this user: every browser, Chrome profile, phone and tablet,
 * this one included. Asks for confirmation first.
 */

import { useState } from 'react';
import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WarningConfirmationDialog } from '@/components/common/warning-confirmation-dialog';
import { SessionSecurityText } from '@/constants';
import { useLogoutAllDevices } from '../hooks/mutations';

export function LogoutAllDevicesCard() {
  const logoutAllMutation = useLogoutAllDevices();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-medium">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          {SessionSecurityText.TITLE}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">{SessionSecurityText.DESCRIPTION}</p>
        <Button
          type="button"
          variant="destructive"
          className="shrink-0"
          disabled={logoutAllMutation.isPending}
          onClick={() => setConfirmOpen(true)}
        >
          {logoutAllMutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="mr-2 h-4 w-4" />
          )}
          {SessionSecurityText.BUTTON}
        </Button>
      </CardContent>

      <WarningConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={() => logoutAllMutation.mutate()}
        title={SessionSecurityText.CONFIRM_TITLE}
        description={SessionSecurityText.CONFIRM_DESCRIPTION}
        confirmButtonText={SessionSecurityText.CONFIRM_BUTTON}
        cancelButtonText={SessionSecurityText.CANCEL_BUTTON}
        isLoading={logoutAllMutation.isPending}
      />
    </Card>
  );
}
