import { flushSync } from 'react-dom';

/** Changes the theme inside a view transition, so the whole page cross-fades (timing in globals.css). Older browsers switch at once. */
export function switchTheme(setTheme: (theme: string) => void, next: 'light' | 'dark') {
  if (!document.startViewTransition) {
    setTheme(next);
    return;
  }
  document.startViewTransition(() => flushSync(() => setTheme(next)));
}
