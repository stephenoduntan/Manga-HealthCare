import React from 'react';
import { LegalSheet } from '@manga/portal-core/components/ecosystem/LegalSheet';
import { LEGAL_DOCS } from '@manga/portal-core/components/ecosystem/ecosystemData';

export default function LegalEmergencyDisclaimerPage() {
  return <LegalSheet doc={LEGAL_DOCS['emergency-disclaimer']} />;
}
