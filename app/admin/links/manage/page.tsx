import LinkManager from '@/components/admin/LinkManager';

// Links are edited with the admin's session in the browser, like the rest of /admin.
export const instant = false;

export default function ManageLinksPage() {
  return <LinkManager />;
}
