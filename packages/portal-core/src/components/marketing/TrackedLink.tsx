'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PortalSurface, resolvePortalHref } from '@manga/portal-core/lib/domains';
import { MarketingEventName, trackMarketingEvent } from '@manga/portal-core/lib/analytics';

export interface TrackedLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href?: string;
  portal?: PortalSurface;
  subPath?: string;
  currentSurface?: PortalSurface;
  eventName?: MarketingEventName;
  eventProps?: Record<string, string | number | boolean>;
  children: React.ReactNode;
}

export function TrackedLink({
  href,
  portal,
  subPath = '/',
  currentSurface,
  eventName = 'cta_click',
  eventProps,
  onClick,
  children,
  ...rest
}: TrackedLinkProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const resolvedHref = portal
    ? resolvePortalHref(portal, subPath, currentSurface, mounted)
    : href || '/';

  const isExternalOrTel =
    resolvedHref.startsWith('http://') ||
    resolvedHref.startsWith('https://') ||
    resolvedHref.startsWith('tel:') ||
    resolvedHref.startsWith('mailto:');

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackMarketingEvent(eventName, eventProps);
    onClick?.(e);
  };

  if (isExternalOrTel) {
    return (
      <a href={resolvedHref} onClick={handleClick} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link href={resolvedHref} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
