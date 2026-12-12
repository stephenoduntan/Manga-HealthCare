import React from 'react';
import { LegalSheet } from '@manga/portal-core/components/ecosystem/LegalSheet';
import { LEGAL_DOCS } from '@manga/portal-core/components/ecosystem/ecosystemData';

export default function LegalClinicianCompliancePage() {
  return <LegalSheet doc={LEGAL_DOCS['clinician-compliance']} />;
}
