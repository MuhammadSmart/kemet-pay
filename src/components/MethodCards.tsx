import { useState } from 'react';
import { ChevronDown, ExternalLink, Smartphone, Wallet } from 'lucide-react';
import type { InstapayView, VodafoneView } from '../lib/validate';
import { openExternal } from '../lib/clipboard';
import { logoSrc, usePrefs } from '../prefs';
import CopyButton from './CopyButton';

function Row({ label, value, copyLabel }: { label: string; value: string; copyLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-canvas p-3 dark:bg-night">
      <div className="min-w-0">
        <p className="text-xs text-muted dark:text-night-muted">{label}</p>
        <p className="mt-0.5 break-all text-lg font-bold" dir="ltr" translate="no"><bdi>{value}</bdi></p>
      </div>
      <CopyButton value={value} label={copyLabel} />
    </div>
  );
}

function Badge({ name, color, logo }: { name: string; color: string; logo: string }) {
  return logo ? (
    <img src={logoSrc(logo)} alt={name} className="h-10 w-auto max-w-32 object-contain" />
  ) : (
    <span className="inline-flex h-10 items-center rounded-lg px-3 text-base font-bold text-white" style={{ background: color }}>{name}</span>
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

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm leading-relaxed">
      {items.map((s) => <li key={s}>{s}</li>)}
    </ol>
  );
}

export function InstapayCard({ v, highlighted }: { v: InstapayView; highlighted: boolean }) {
  const { t } = usePrefs();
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
        {v.recipientName && <Row label={t.recipient} value={v.recipientName} copyLabel={t.copy} />}
        {addr && <Row label={addr.kind === 'mobile' ? t.instapayMobile : t.instapayAddress} value={addr.value} copyLabel={copyLabel} />}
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
          <p className="mt-2 text-xs text-muted dark:text-night-muted">{t.instapayLinkNote}</p>
          {opened && <p role="status" className="mt-2 text-sm font-medium">{t.openedNote}</p>}
        </>
      ) : (
        addr && (
          <div className="mt-4">
            <CopyButton value={addr.value} label={copyLabel} alwaysLabel className="!min-h-14 w-full !text-lg !font-bold" />
          </div>
        )
      )}
      <Steps items={t.instapaySteps} />
      <details className="group mt-3 rounded-xl border border-line dark:border-night-line">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium">
          {t.instapayUnavailable}
          <ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <p className="px-3 pb-3 text-sm leading-relaxed text-muted dark:text-night-muted">{t.instapayUnavailableBody}</p>
      </details>
    </Shell>
  );
}

export function VodafoneCard({ v, highlighted }: { v: VodafoneView; highlighted: boolean }) {
  const { t } = usePrefs();
  const [opened, setOpened] = useState(false);
  return (
    <Shell id="vodafone" color={v.brandColor} highlighted={highlighted}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="sr-only">{t.vodafone}</h2>
        <Badge name={t.vodafone} color={v.brandColor} logo={v.logo} />
      </div>
      <div className="space-y-2">
        {v.recipientName && <Row label={t.recipient} value={v.recipientName} copyLabel={t.copy} />}
        {v.wallet && <Row label={t.vodafoneWallet} value={v.wallet} copyLabel={t.vodafoneCopyWallet} />}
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
          <p className="mt-2 text-xs text-muted dark:text-night-muted">{t.vodafoneMerchantNote}</p>
          {opened && <p role="status" className="mt-2 text-sm font-medium">{t.openedNote}</p>}
        </>
      )}
      <h3 className="mt-4 flex items-center gap-2 text-sm font-bold"><Smartphone size={16} aria-hidden />{t.vodafoneGuideTitle}</h3>
      <Steps items={t.vodafoneSteps} />
      {!v.link && (
        <p className="mt-3 flex gap-2 text-xs leading-relaxed text-muted dark:text-night-muted">
          <Wallet size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>{t.vodafoneNoDirect}</span>
        </p>
      )}
    </Shell>
  );
}
