'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

/** Lenis smooth scroll for the public site; in-page #anchor links glide too. */
export default function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.1,
      anchors: { offset: -88 },
      autoRaf: true,
      // Dialogs, menus and lightboxes scroll natively inside themselves.
      prevent: (node) => !!node.closest('[role="dialog"], [role="menu"], [role="listbox"], [data-lenis-prevent]'),
    });
    return () => lenis.destroy();
  }, []);

  return null;
}
