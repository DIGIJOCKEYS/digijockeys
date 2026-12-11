type LinkEvent = { event_type: 'visit' } | { event_type: 'click'; link_key: string };

const VISIT_KEY = 'digijockeys-links-visit';
const SESSION_KEY = 'digijockeys-links-session';

/** A random id per browser tab, so the dashboard can count unique visitors. It says nothing about who the visitor is. */
function sessionId(): string | null {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return null; // storage blocked or an old browser: the event is still counted, just not as a unique visitor
  }
}

function device(): 'mobile' | 'tablet' | 'desktop' {
  const width = window.innerWidth;
  return width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
}

/** Only the referring site's host is kept (no paths, no query strings). */
function referrerHost(): string | null {
  try {
    const host = document.referrer ? new URL(document.referrer).hostname : '';
    return host && host !== window.location.hostname ? host.slice(0, 200) : null;
  } catch {
    return null;
  }
}

/**
 * Records one anonymous link-hub event in Supabase (table public.link_events, insert-only for visitors).
 * Fire-and-forget: `keepalive` lets the request finish while the browser opens the clicked link.
 */
export function trackLinkEvent(event: LinkEvent) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return;
  void fetch(`${url}/rest/v1/link_events`, {
    method: 'POST',
    keepalive: true,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ ...event, device: device(), referrer: referrerHost(), session_id: sessionId() }),
  }).catch(() => {
    /* analytics must never break the page */
  });
}

/** One visit per browser tab session, so reloads are not counted twice. */
export function trackLinkVisit() {
  try {
    if (sessionStorage.getItem(VISIT_KEY)) return;
    sessionStorage.setItem(VISIT_KEY, '1');
  } catch {
    /* storage blocked: count the visit anyway */
  }
  trackLinkEvent({ event_type: 'visit' });
}
