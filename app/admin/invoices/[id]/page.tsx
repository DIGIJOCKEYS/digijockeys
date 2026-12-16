import InvoiceDetail from '@/components/admin/invoices/InvoiceDetail';

export const instant = false;

export default async function InvoicePage({ params }: PageProps<'/admin/invoices/[id]'>) {
  const { id } = await params;
  return <InvoiceDetail id={id} />;
}
