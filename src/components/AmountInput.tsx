import { useId } from 'react';
import { Info } from 'lucide-react';
import { paymentConfig } from '../config';
import { parseAmount } from '../lib/validate';
import { usePrefs } from '../prefs';
import CopyButton from './CopyButton';

export default function AmountInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = usePrefs();
  const id = useId();
  const { min, max } = paymentConfig.amount;
  const r = parseAmount(value, min, max);
  const showError = value.trim() !== '' && !r.ok;
  const errText = !r.ok && r.error !== 'empty' ? t.amountErrors[r.error] + (r.error === 'min' ? ` (${min})` : r.error === 'max' ? ` (${max})` : '') : '';
  return (
    <section className="rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night-card" aria-labelledby={id + 'l'}>
      <label id={id + 'l'} htmlFor={id} className="mb-2 block text-sm font-medium">{t.amountLabel}</label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, 12))}
            placeholder={t.amountPlaceholder}
            aria-invalid={showError}
            aria-describedby={id + 'h'}
            className={`h-12 w-full rounded-xl border bg-white ps-4 pe-16 text-lg tabular-nums text-ink placeholder:text-slate-500 dark:bg-night dark:text-white dark:placeholder:text-slate-400
              ${showError ? 'border-red-700' : 'border-line dark:border-night-line'}`}
          />
          <span className="pointer-events-none absolute inset-y-0 end-4 flex items-center text-sm text-muted dark:text-night-muted">{t.egp}</span>
        </div>
        {r.ok && <CopyButton value={r.text} label={t.copyAmount} />}
      </div>
      {showError && <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">{errText}</p>}
      <p id={id + 'h'} className="mt-3 flex gap-2 text-xs leading-relaxed text-muted dark:text-night-muted">
        <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
        <span>{t.amountHint}</span>
      </p>
    </section>
  );
}
