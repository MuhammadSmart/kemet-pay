import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { InstapayView, VodafoneView } from '../lib/validate';
import { openExternal } from '../lib/clipboard';
import { logoSrc, usePrefs } from '../prefs';
import CopyButton from './CopyButton';

function Row({ label, value, copyLabel, ltr = false }: { label: string; value: string; copyLabel: string; ltr?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-canvas p-3 dark:bg-night">
      <div className="min-w-0">
        <p className="text-xs text-muted dark:text-night-muted">{label}</p>
        <p className="mt-0.5 break-all text-lg font-bold" dir={ltr ? 'ltr' : 'auto'} translate="no"><bdi>{value}</bdi></p>
      </div>
      <CopyButton value={value} label={copyLabel} />
    </div>
  );
}

function Badge({ name, color, logo }: { name: string; color: string; logo: string }) {
  // Official mark unaltered (on a white pad for clear space) with the text name beside it.
  // Without a logo file, or if it fails to load, the coloured text badge shows instead.
  const [failed, setFailed] = useState(false);
  if (!logo || failed) {
    return <span className="inline-flex h-10 items-center rounded-lg px-3 text-base font-bold text-white" style={{ background: color }}>{name}</span>;
  }
  return (
    <span className="inline-flex items-center gap-3">
      <span className="inline-flex h-11 items-center rounded-lg bg-white px-2.5 ring-1 ring-black/10">
        <img src={logoSrc(logo)} alt="" className="h-7 w-auto max-w-32 object-contain" onError={() => setFailed(true)} />
      </span>
      <span className="text-lg font-bold">{name}</span>
    </span>
  );
}

function Shell({ id, color, children, highlighted }: { id: string; color: string; children: React.ReactNode; highlighted: boolean }) {
  return (
    <article
      id={id}
      className={`rounded-2xl border bg-paper p-4 dark:bg-night-card ${highlighted ? 'border-2' : 'border-line dark:border-night-line'}`}
      style={highlighted ? { borderColor: color } : undefined}
    >
      {children}
    </article>
  );
}

export function InstapayCard({ v, highlighted }: { v: InstapayView; highlighted: boolean }) {
  const { t, lang } = usePrefs();
  const [opened, setOpened] = useState(false);
  const addr = v.address;
  const copyLabel = addr?.kind === 'mobile' ? t.instapayCopyMobile : t.instapayCopyAddress;
  return (
    <Shell id="instapay" color={v.brandColor} highlighted={highlighted}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="sr-only">{t.instapay}</h2>
        <Badge name={t.instapay} color={v.brandColor} logo={v.logo} />
      </div>
      <div className="space-y-2">
        {(lang === 'en' && v.recipientNameEn ? v.recipientNameEn : v.recipientName) && <Row label={t.recipient} value={lang === 'en' && v.recipientNameEn ? v.recipientNameEn : v.recipientName} copyLabel={t.copy} />}
        {addr && <Row label={addr.kind === 'mobile' ? t.instapayMobile : t.instapayAddress} value={addr.value} copyLabel={copyLabel} ltr />}
      </div>
      {v.link ? (
        <>
          <button
            type="button"
            onClick={() => { openExternal(v.link!); setOpened(true); }}
            className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-lg font-bold text-white transition-opacity hover:opacity-90"
            style={{ background: v.brandColor }}
          >
            <ExternalLink size={20} aria-hidden />
            {t.instapayPay}
          </button>
          {opened && <p role="status" className="mt-2 text-sm font-medium">{t.openedNote}</p>}
        </>
      ) : null}
    </Shell>
  );
}

export function VodafoneCard({ v, highlighted }: { v: VodafoneView; highlighted: boolean }) {
  const { t, lang } = usePrefs();
  const [opened, setOpened] = useState(false);
  return (
    <Shell id="vodafone" color={v.brandColor} highlighted={highlighted}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="sr-only">{t.vodafone}</h2>
        <Badge name={t.vodafone} color={v.brandColor} logo={v.logo} />
      </div>
      <div className="space-y-2">
        {(lang === 'en' && v.recipientNameEn ? v.recipientNameEn : v.recipientName) && <Row label={t.recipient} value={lang === 'en' && v.recipientNameEn ? v.recipientNameEn : v.recipientName} copyLabel={t.copy} />}
        {v.wallet && <Row label={t.vodafoneWallet} value={v.wallet} copyLabel={t.vodafoneCopyWallet} ltr />}
      </div>
      {v.link && (
        <>
          <button
            type="button"
            onClick={() => { openExternal(v.link!); setOpened(true); }}
            className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-lg font-bold text-white hover:opacity-90"
            style={{ background: v.brandColor }}
          >
            <ExternalLink size={20} aria-hidden />
            {t.vodafoneMerchantPay}
          </button>
          {opened && <p role="status" className="mt-2 text-sm font-medium">{t.openedNote}</p>}
        </>
      )}
    </Shell>
  );
}
