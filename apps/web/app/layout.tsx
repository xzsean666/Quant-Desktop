import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Quant License Server',
  description: 'Control Plane for Quant Desktop',
};

import { ClientLayoutWrapper } from './components/ClientLayoutWrapper';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>
        <ClientLayoutWrapper>{children}</ClientLayoutWrapper>
      </body>
    </html>
  );
}
