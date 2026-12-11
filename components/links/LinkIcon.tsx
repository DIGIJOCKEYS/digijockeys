import Image from 'next/image';
import { CalendarDays, FileText, Globe, Link2, MapPin, Phone, ShoppingBag, type LucideIcon } from 'lucide-react';
import { LINK_ICONS } from '@/lib/links';

const drawn: Record<string, LucideIcon> = { globe: Globe, shop: ShoppingBag, phone: Phone, location: MapPin, file: FileText, calendar: CalendarDays, link: Link2 };

/** A link's icon: the brand file when there is one, else a lucide icon; unknown values fall back to the globe. */
export default function LinkIcon({ icon, className = 'size-6' }: { icon: string; className?: string }) {
  const file = LINK_ICONS.find((item) => item.value === icon)?.file;
  if (file) return <Image src={file} alt="" width={24} height={24} className={className} />;
  const Icon = drawn[icon] ?? Globe;
  return <Icon className={`${className} p-0.5 text-foreground`} aria-hidden="true" />;
}
