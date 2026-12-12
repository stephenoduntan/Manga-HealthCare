'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PatientConsentForm } from '@manga/portal-core/components/patient/PatientConsentForm';

export default function PatientConsentPage() {
  const router = useRouter();

  return (
    <div className="w-full max-w-2xl mx-auto py-4 space-y-6">
      <div>
        <span className="eyebrow-label text-[#0f3e17] bg-[#e1f4df] px-3 py-1 rounded-full border border-[#b1dbb8]">
          Onboarding Step 1 • NDPR &amp; Telemedicine Consent
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl text-[#080331] font-normal mt-2">
          Telemedicine &amp; NDPR Consent
        </h1>
        <p className="text-xs sm:text-sm text-[#747679] mt-1">
          Required before completing a consultation booking. You may review and accept now, or skip
          and complete this later under <strong>My Health Profile &rarr; NDPR &amp; Telemedicine Consent</strong>.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#efeeeb] shadow-[0_8px_20px_rgba(75,68,57,0.06)] space-y-4">
        <PatientConsentForm
          agreeLabel="I Agree & Continue"
          showSkip={true}
          skipLabel="Complete Later (Go to Dashboard)"
          onConsented={() => router.push('/patient/onboarding/intake')}
          onSkip={() => router.push('/patient/home')}
        />

        <div className="pt-2 border-t border-[#efeeeb] flex items-center justify-between text-xs text-[#747679]">
          <Link href="/patient/auth" className="font-semibold hover:text-[#080331]">
            &larr; Back to Auth
          </Link>
          <span>You can revisit this statement anytime in your Health Profile.</span>
        </div>
      </div>
    </div>
  );
}
