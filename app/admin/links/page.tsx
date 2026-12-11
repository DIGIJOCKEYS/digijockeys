import LinkAnalytics from '@/components/admin/LinkAnalytics';

// Analytics are read with the admin's session in the browser, like the rest of /admin.
export const instant = false;

export default function LinkAnalyticsPage() {
  return <LinkAnalytics />;
}
