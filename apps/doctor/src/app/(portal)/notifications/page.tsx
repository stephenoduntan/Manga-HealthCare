'use client';

import { PortalNotificationsView } from '@manga/portal-core/components/PortalNotificationsView';

export default function DoctorNotificationsPage() {
  return (
    <PortalNotificationsView role="DOCTOR" backHref="/dashboard" backLabel="Back to Workspace" />
  );
}
