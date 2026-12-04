'use client';

import { PortalSettingsView } from '@/components/PortalSettingsView';

export default function DoctorSettingsPage() {
  return (
    <PortalSettingsView
      portalLabel="Clinician Portal"
      profileHref="/doctor/onboarding"
      profileCtaLabel="View Credentials & Bio"
      loginHref="/doctor/auth"
    />
  );
}
