import PageEditor from '@/components/admin/PageEditor';

// Texts are edited with the admin's session in the browser, like the rest of /admin.
export const instant = false;

export default function AdminPagesPage() {
  return <PageEditor />;
}
