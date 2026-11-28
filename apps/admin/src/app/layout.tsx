import type { Metadata } from 'next';
import './globals.css';
import { AdminProviders } from '@/components/AdminProviders';
import { AdminShell } from '@/components/AdminShell';
import { ErrorBoundary, SplashScreen } from '@av/ui';

export const metadata: Metadata = {
  title: 'AV Brothers — Enterprise Control Center',
  description: 'Business Operations, Catalog, Inventory & Analytics Control Center for AV Brothers',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <SplashScreen
          storageKey="av_brothers_admin_splash_seen"
          subtitle="ENTERPRISE CONTROL CENTER"
          durationMs={950}
        />
        <AdminProviders>
          <AdminShell>
            <ErrorBoundary fallbackTitle="Control Center View Error">
              {children}
            </ErrorBoundary>
          </AdminShell>
        </AdminProviders>
      </body>
    </html>
  );
}
