import InvoicesPageClient from '@/components/admin/invoices/InvoicesPageClient';

// Invoices are private: they are read with the admin's session in the browser, like the rest of /admin.
export const instant = false;

export default function InvoicesPage() {
  return <InvoicesPageClient />;
}
