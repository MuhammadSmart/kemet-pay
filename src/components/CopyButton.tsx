import { useEffect, useRef, useState } from 'react';
import { Check, Copy, TriangleAlert } from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { usePrefs } from '../prefs';

export default function CopyButton({ value, label, className = "", alwaysLabel = false }: { value: string; label?: string; className?: string; alwaysLabel?: boolean }) {
  const { t } = usePrefs();
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function onClick() {
    const ok = await copyText(value);
    setState(ok ? 'ok' : 'fail');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2200);
  }
  const text = state === 'ok' ? t.copied : state === 'fail' ? t.copyFailed : (label ?? t.copy);
  const Icon = state === 'ok' ? Check : state === 'fail' ? TriangleAlert : Copy;
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label={label ?? t.copy}
        className={`inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors
          border-line bg-paper text-ink hover:bg-canvas dark:border-night-line dark:bg-night-card dark:text-white dark:hover:bg-night
          ${state === 'ok' ? 'pop !border-emerald-600 !text-emerald-800 dark:!text-emerald-300' : ''}
          ${state === 'fail' ? '!border-amber-600' : ''} ${className}`}
      >
        <Icon size={18} aria-hidden />
        <span className={alwaysLabel ? "" : "max-sm:hidden"}>{state === 'idle' ? (label ?? t.copy) : text}</span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">{state === 'idle' ? '' : text}</span>
    </>
  );
}
