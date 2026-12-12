import PriceEditor from '@/components/admin/PriceEditor';

// Prices are edited with the admin's session in the browser, like the rest of /admin.
export const instant = false;

export default function AdminPricesPage() {
  return <PriceEditor />;
}
