'use client';

import React, { useEffect, useState } from 'react';
import Link, { LinkProps } from 'next/link';
import { PortalSurface, resolvePortalHref } from '@manga/portal-core/lib/domains';

export interface PortalLinkProps extends Omit<LinkProps, 'href'> {
  portal: PortalSurface;
  path?: string;
  currentSurface?: PortalSurface;
  className?: string;
  children: React.ReactNode;
  target?: string;
  rel?: string;
}

export function PortalLink({
  portal,
  path = '/',
  currentSurface,
  children,
  ...rest
}: PortalLinkProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const href = resolvePortalHref(portal, path, currentSurface, mounted);

  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
