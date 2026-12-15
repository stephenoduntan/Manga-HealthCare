'use client';

import { PortalNotificationsView } from '@manga/portal-core/components/PortalNotificationsView';

export default function PartnerNotificationsPage() {
  return <PortalNotificationsView role="PARTNER" backHref="/lookup" backLabel="Back to Lookup" />;
}
