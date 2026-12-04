'use client';

import { PortalSettingsView } from '@/components/PortalSettingsView';

export default function PatientSettingsPage() {
  return (
    <PortalSettingsView
      portalLabel="Patient Portal"
      profileHref="/patient/profile"
      profileCtaLabel="Edit Medical Bio-Data"
      loginHref="/patient/auth"
    />
  );
}
