import type { Metadata } from 'next';
import { DM_Sans } from 'next/font/google';
import { GeistSerif } from 'geist/font/serif';
import { AppProviders } from '@manga/portal-core/components/AppProviders';
import './globals.css';

const dmSans = DM_Sans({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Manga Healthcare — Clinical Telemedicine & Emergency Triage',
  description:
    'Connect with licensed doctors and therapists remotely with clinical emergency triage, e-prescriptions, and continuous care.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${GeistSerif.variable} ${dmSans.variable}`}
      suppressHydrationWarning
    >
      <body
        className="antialiased min-h-screen bg-[#f8f3eb] text-[#222326] font-sans"
        suppressHydrationWarning
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
