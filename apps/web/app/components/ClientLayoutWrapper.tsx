'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { DesktopProvider } from '../../lib/desktop-store';
import { DesktopShell } from './DesktopShell';

export function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith('/admin');

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <DesktopProvider>
      <DesktopShell>{children}</DesktopShell>
    </DesktopProvider>
  );
}
