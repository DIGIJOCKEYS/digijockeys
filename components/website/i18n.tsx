'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react';

export type SiteLanguage = 'id' | 'en';

export const LANG_STORAGE_KEY = 'digijockeys-lang';
const LANG_EVENT = 'digijockeys-lang-change';

function readLanguage(): SiteLanguage {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'id';
  } catch {
    return 'id';
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(LANG_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(LANG_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

type LangContext = {
  lang: SiteLanguage;
  setLang: (lang: SiteLanguage) => void;
  /** Pick the copy for the active language: Indonesian is the base, English the translation. */
  t: (id: string, en: string) => string;
};

const Context = createContext<LangContext>({ lang: 'id', setLang: () => {}, t: (id) => id });

export function SiteLanguageProvider({ children }: { children: ReactNode }) {
  // Server and first hydration render Indonesian; the stored choice applies right after hydration.
  const lang = useSyncExternalStore(subscribe, readLanguage, () => 'id' as const);

  const setLang = useCallback((next: SiteLanguage) => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* shortcut: storage blocked means the switch cannot stick; add in-memory state if that matters */
    }
    window.dispatchEvent(new Event(LANG_EVENT));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<LangContext>(() => ({ lang, setLang, t: (id, en) => (lang === 'en' ? en : id) }), [lang, setLang]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLang() {
  return useContext(Context);
}

/** Inline translation for server components: <T en="English">Indonesia</T>. */
export function T({ children, en }: { children: ReactNode; en: ReactNode }) {
  const { lang } = useLang();
  return <>{lang === 'en' ? en : children}</>;
}
