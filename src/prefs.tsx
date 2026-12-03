import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dictionaries, type Dict, type Lang } from './i18n';
import { paymentConfig } from './config';
import { readParams } from './lib/params';

type Theme = 'light' | 'dark';
interface Prefs {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
}
const Ctx = createContext<Prefs | null>(null);

function initialLang(): Lang {
  const fromUrl = readParams(window.location.search).lang;
  if (fromUrl) return fromUrl;
  try {
    const s = localStorage.getItem('kemet-lang');
    if (s === 'ar' || s === 'en') return s;
  } catch {
    /* storage may be blocked */
  }
  return paymentConfig.defaultLanguage;
}
function initialTheme(): Theme {
  try {
    const s = localStorage.getItem('kemet-theme');
    if (s === 'light' || s === 'dark') return s;
  } catch {
    /* ignore */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = `${dictionaries[lang].appTitle} | ${paymentConfig.businessNameEn}`;
  }, [lang]);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const value = useMemo<Prefs>(
    () => ({
      lang,
      t: dictionaries[lang],
      setLang: (l) => {
        setLangState(l);
        try { localStorage.setItem('kemet-lang', l); } catch { /* ignore */ }
      },
      theme,
      toggleTheme: () =>
        setTheme((c) => {
          const n = c === 'dark' ? 'light' : 'dark';
          try { localStorage.setItem('kemet-theme', n); } catch { /* ignore */ }
          return n;
        }),
    }),
    [lang, theme],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): Prefs {
  const v = useContext(Ctx);
  if (!v) throw new Error('PrefsProvider missing');
  return v;
}

export function logoSrc(path: string): string {
  if (!path) return '';
  if (path.startsWith('data:')) return path;
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '');
}
