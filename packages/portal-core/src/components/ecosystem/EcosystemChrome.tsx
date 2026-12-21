'use client';

import React from 'react';
import { PersistentEmergencyBar } from '@manga/design-system';
import {
  //SubdomainMarketingTopBar,
  SubdomainMarketingNavbar,
  type MarketingSurface,
} from '../marketing/SubdomainMarketingNavbar';
import { ComplianceFooter } from '../marketing/ComplianceFooter';

export interface EcosystemChromeProps {
  activeSurface: MarketingSurface;
  children: React.ReactNode;
}

// export function EcosystemTopBar({ activeSurface }: { activeSurface: MarketingSurface }) {
//   return <SubdomainMarketingTopBar activeSurface={activeSurface} />;
// }

export function EcosystemCapsuleNav({ activeSurface }: { activeSurface: MarketingSurface }) {
  return <SubdomainMarketingNavbar activeSurface={activeSurface} />;
}

export function EcosystemFooter({ activeSurface = 'marketing' }: { activeSurface?: MarketingSurface }) {
  return <ComplianceFooter activeSurface={activeSurface} />;
}

export function MarketingPageShell({ activeSurface, children }: EcosystemChromeProps) {
  return (
    <div className="flex flex-col min-h-screen bg-[#f8f3eb] text-[#222326]">
      {/* <SubdomainMarketingTopBar activeSurface={activeSurface} /> */}
      <SubdomainMarketingNavbar activeSurface={activeSurface} />
      <main className="flex-1 w-full">{children}</main>
      <ComplianceFooter activeSurface={activeSurface} />
      {/* <PersistentEmergencyBar
        position="bottom"
        message="Manga Telehealth is for non-emergencies. In crisis, trauma, or acute chest pain, tap to call emergency ambulance:"
        ambulanceNumber="112"
        lagosEmergencyNumber="767"
      /> */}
    </div>
  );
}
