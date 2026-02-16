import { redirect } from 'next/navigation';

/**
 * Customer Root Page
 * Server-side redirect to /discover
 */
export default function CustomerPage() {
  redirect('/discover');
}

