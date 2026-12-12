'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@manga/portal-core/lib/api-client';

export default function PatientOnboardingRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const session = getAuthSession();
    if (!session?.access_token) {
      router.replace('/patient/auth?mode=signup');
      return;
    }
    router.replace('/patient/profile');
  }, [router]);

  return (
    <div className="max-w-lg mx-auto py-16 text-center space-y-2">
      <h1 className="font-serif text-2xl text-[#080331]">Opening Patient Profile &amp; Intake...</h1>
      <p className="text-xs text-[#747679]">Redirecting you cleanly.</p>
    </div>
  );
}
