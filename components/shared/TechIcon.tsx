import { Code2 } from 'lucide-react';
import { findTechnology } from '@/lib/tech';

/** A technology's logo, decorative: always show its name beside it. */
export default function TechIcon({ name, className = 'size-5' }: { name: string; className?: string }) {
  const tech = findTechnology(name);
  if (!tech) return <Code2 className={`${className} shrink-0`} aria-hidden="true" />;
  const mask = `url(/icon/tech/${tech.file}.svg) center / contain no-repeat`;
  return <span aria-hidden="true" className={`${className} shrink-0`} style={{ background: tech.color ?? 'currentColor', mask, WebkitMask: mask }} />;
}
