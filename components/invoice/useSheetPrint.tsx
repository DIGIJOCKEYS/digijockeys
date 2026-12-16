'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal, flushSync } from 'react-dom';

/**
 * Prints one sheet instead of the page; the browser saves it as a PDF named after `title`.
 * Render the returned `sheet` somewhere in the page.
 * shortcut: opens the print window, build the file on the server if clients need a one-tap download.
 */
export function useSheetPrint() {
  const [content, setContent] = useState<ReactNode>(null);
  // A page that is left stays in memory; its sheet must not be printed by the next page.
  useEffect(() => () => setContent(null), []);

  const print = async (title: string, node: ReactNode) => {
    flushSync(() => setContent(node));
    const before = document.title;
    document.title = title;
    window.addEventListener('afterprint', () => { document.title = before; }, { once: true });
    const images = [...document.querySelectorAll<HTMLImageElement>('.inv-print img')];
    await Promise.all([document.fonts.ready, ...images.map((image) => image.decode().catch(() => undefined))]);
    window.print();
  };

  return { print, sheet: content && createPortal(<div className="inv-print">{content}</div>, document.body) };
}
