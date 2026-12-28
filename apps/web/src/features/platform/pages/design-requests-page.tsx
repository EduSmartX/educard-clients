/**
 * ID card artwork the agent's schools uploaded, view only. Admins see the same list as the
 * catalog's "School uploads" tab, where they also move each request on.
 */
import { Upload } from 'lucide-react';
import { ConsoleHeader } from '../components/console';
import { DesignRequestsPanel } from '../components/catalog/design-requests-panel';

export default function DesignRequestsPage() {
  return (
    <div className="flex flex-col">
      <div className="mb-[22px]">
        <ConsoleHeader
          title="ID Card Uploads"
          icon={Upload}
          description="Your schools' own ID card artwork and where EduCard's design work stands."
        />
      </div>
      <DesignRequestsPanel />
    </div>
  );
}
