import { Languages, Moon, Sun } from 'lucide-react';
import { paymentConfig } from '../config';
import { logoSrc, usePrefs } from '../prefs';

export default function TopBar() {
  const { t, lang, setLang, theme, toggleTheme } = usePrefs();
  const btn =
    'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-paper px-3 text-sm font-medium text-ink hover:bg-canvas dark:border-night-line dark:bg-night-card dark:text-white dark:hover:bg-night';
  return (
    <header className="flex items-center justify-between gap-3 py-4 no-print">
      <div className="flex min-w-0 items-center gap-3">
        {paymentConfig.logo && <img src={logoSrc(paymentConfig.logo)} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />}
        <div className="min-w-0 leading-tight">
          <p className="truncate text-lg font-bold">{lang === 'ar' ? paymentConfig.businessName : paymentConfig.businessNameEn}</p>
          <p className="truncate text-xs text-muted dark:text-night-muted">{lang === 'ar' ? paymentConfig.businessNameEn : paymentConfig.businessName}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <button type="button" className={btn} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} lang={lang === 'ar' ? 'en' : 'ar'}>
          <Languages size={18} aria-hidden />
          <span className="max-sm:hidden">{t.language}</span>
          <span className="sm:hidden">{lang === 'ar' ? 'EN' : 'ع'}</span>
        </button>
        <button type="button" className={btn} onClick={toggleTheme} aria-label={theme === 'dark' ? t.themeLight : t.themeDark}>
          {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
        </button>
      </div>
    </header>
  );
}
