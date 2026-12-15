'use client';

import { PortalNotificationsView } from '@manga/portal-core/components/PortalNotificationsView';

export default function PatientNotificationsPage() {
  return <PortalNotificationsView role="PATIENT" backHref="/home" backLabel="Back to Dashboard" />;
}
