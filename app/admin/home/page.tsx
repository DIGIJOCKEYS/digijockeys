import HeroEditor from '@/components/admin/HeroEditor';

// Edited with the admin's session in the browser, like the rest of /admin.
export const instant = false;

export default function AdminHomePage() {
  return <HeroEditor />;
}
