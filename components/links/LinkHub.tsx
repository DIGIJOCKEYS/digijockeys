'use client';

import { useEffect, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useLang } from '@/components/website/i18n';
import LinkIcon from '@/components/links/LinkIcon';
import type { HubLink } from '@/lib/links';
import { trackLinkEvent, trackLinkVisit } from '@/lib/analytics';

/** The link list on /links. Counts one visit per session and every link click. */
export default function LinkHub({ links }: { links: HubLink[] }) {
  const { t } = useLang();

  useEffect(() => {
    trackLinkVisit();
  }, []);

  return (
    <ul className="grid grid-cols-1 gap-3">
      {links.map((link, index) => {
        const external = /^https?:/i.test(link.url);
        const detail = t(link.detail_id ?? '', link.detail_en || link.detail_id || '');
        return (
          <li key={link.key} className="enter" style={{ '--enter-delay': `${0.12 + index * 0.05}s` } as CSSProperties}>
            <a
              href={link.url}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              onClick={() => trackLinkEvent({ event_type: 'click', link_key: link.key })}
              className="card-hover-border group flex min-h-[4.5rem] items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3 sm:px-5"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                <LinkIcon icon={link.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-foreground">{link.label}</span>
                {detail && <span className="block truncate text-sm text-muted-foreground">{detail}</span>}
              </span>
              <ArrowUpRight className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
