import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/site-header';
import './globals.css';

export const metadata: Metadata = {
  title: 'Mini Morning Brief',
  description: 'What changed in the stocks you follow, in facts only.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <SiteHeader />
        <main>{children}</main>
        <footer>Fictional sample data. Facts only, not investment advice.</footer>
      </body>
    </html>
  );
}
