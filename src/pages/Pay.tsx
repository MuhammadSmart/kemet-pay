import { useMemo, useState } from 'react';
import { ShieldCheck, TriangleAlert } from 'lucide-react';
import { paymentConfig } from '../config';
import { readParams } from '../lib/params';
import { resolveConfig } from '../lib/validate';
import { usePrefs } from '../prefs';
import TopBar from '../components/TopBar';
import AmountInput from '../components/AmountInput';
import { InstapayCard, VodafoneCard } from '../components/MethodCards';

export default function Pay() {
  const { t } = usePrefs();
  const resolved = useMemo(() => resolveConfig(paymentConfig), []);
  const params = useMemo(() => readParams(window.location.search, paymentConfig.amount.min, paymentConfig.amount.max), []);
  const [amount, setAmount] = useState(params.amount ?? '');
  const none = !resolved.instapay && !resolved.vodafone;

  // The method chosen by the QR code goes first and is outlined.
  const cards = [
    resolved.instapay && { key: 'instapay' as const, el: <InstapayCard key="i" v={resolved.instapay} highlighted={params.method === 'instapay'} /> },
    resolved.vodafone && { key: 'vodafone' as const, el: <VodafoneCard key="v" v={resolved.vodafone} highlighted={params.method === 'vodafone'} /> },
  ].filter(Boolean) as { key: 'instapay' | 'vodafone'; el: React.ReactNode }[];
  if (params.method) cards.sort((a) => (a.key === params.method ? -1 : 1));

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-10">
      <TopBar />
      <main>
        {paymentConfig.demoMode && (
          <div role="note" className="mb-4 flex gap-2 rounded-xl border border-amber-700 bg-amber-50 p-3 text-sm font-medium text-amber-950 dark:border-amber-500 dark:bg-amber-950 dark:text-amber-100">
            <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
            {t.demoBanner}
          </div>
        )}
        <div className="mb-5 mt-2">
          <h1 className="text-2xl font-bold sm:text-3xl">{t.heading}</h1>
          <p className="mt-1 text-base text-muted dark:text-night-muted">{t.subtitle}</p>
        </div>
        {none ? (
          <section role="alert" className="rounded-2xl border border-line bg-paper p-5 text-center dark:border-night-line dark:bg-night-card">
            <h2 className="text-lg font-bold">{t.noMethodsTitle}</h2>
            <p className="mt-1 text-muted dark:text-night-muted">{t.noMethodsBody}</p>
          </section>
        ) : (
          <div className="space-y-4">
            <AmountInput value={amount} onChange={setAmount} />
            <div className="grid gap-4 md:grid-cols-1">{cards.map((c) => c.el)}</div>
          </div>
        )}
        <section className="mt-6 rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night-card" aria-labelledby="sec">
          <h2 id="sec" className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={18} aria-hidden />{t.security}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted dark:text-night-muted">{t.securityBody}</p>
        </section>
      </main>
      <footer className="mt-6 text-center text-xs text-muted dark:text-night-muted">{t.poweredBy}</footer>
    </div>
  );
}
