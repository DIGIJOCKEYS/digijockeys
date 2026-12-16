import FinancePageClient from '@/components/admin/finance/FinancePageClient';

// Private, like the invoices: read with the admin's session in the browser.
export const instant = false;

export default function FinancePage() {
  return <FinancePageClient />;
}
