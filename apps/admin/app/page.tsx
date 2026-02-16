import { redirect } from 'next/navigation';

/**
 * Admin Root Page
 * Server-side redirect to /dashboard
 */
export default function AdminRootPage() {
  redirect('/dashboard');
}

