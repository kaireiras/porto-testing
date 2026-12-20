import type { Metadata } from 'next';
import AdminDashboard from '@/components/AdminDashboard';
import { isAdminConfigured, isAuthenticatedRequest } from '@/lib/auth';
import { readPortfolioContent } from '@/lib/content';
import './admin.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin CMS — Rakai Portfolio',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const configured = await isAdminConfigured();
  const authenticated = configured ? await isAuthenticatedRequest() : false;
  const initialContent = authenticated ? await readPortfolioContent() : null;

  return (
    <AdminDashboard
      initialConfigured={configured}
      initialAuthenticated={authenticated}
      initialContent={initialContent}
    />
  );
}
