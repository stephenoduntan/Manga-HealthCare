'use client';

import { PortalSettingsView } from '@/components/PortalSettingsView';

export default function PartnerSettingsPage() {
  return (
    <PortalSettingsView
      portalLabel="Partner Portal"
      profileHref="/partner/onboarding"
      profileCtaLabel="Facility Credentials"
      loginHref="/partner/auth"
    />
  );
}
