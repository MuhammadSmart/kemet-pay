import { logoSrc } from '../prefs';
import { paymentConfig } from '../config';
import type { ResolvedConfig } from '../lib/validate';

export type PosterTemplate = 'minimal' | 'dark' | 'branded';
export type PosterSize = 'a4' | 'a5' | 'card';

export const POSTER_SIZES: Record<PosterSize, { w: number; h: number }> = {
  a4: { w: 210, h: 297 },
  a5: { w: 148, h: 210 },
  card: { w: 100, h: 140 }, // countertop card
};

interface Props {
  template: PosterTemplate;
  size: PosterSize;
  qrSvg: string;
  logoUrl: string;
  resolved: ResolvedConfig;
  showDetails: boolean;
  amountText?: string | null;
  lang: 'ar' | 'en';
}

const THEMES = {
  minimal: { bg: '#ffffff', fg: '#0f172a', sub: '#475569', band: '#ffffff', bandFg: '#0f172a', rule: '#dfe3ea', accent: '#12275e' },
  dark: { bg: '#0b1220', fg: '#f4f6fb', sub: '#b6c0d6', band: '#0b1220', bandFg: '#e3c67a', rule: '#26314a', accent: '#e3c67a' },
  branded: { bg: '#ffffff', fg: '#0f172a', sub: '#334155', band: '#12275e', bandFg: '#ffffff', rule: '#e3c67a', accent: '#12275e' },
} as const;

const T = {
  ar: {
    scan: 'امسح الكود وادفع',
    how: ['افتح كاميرا الموبايل ووجهها على الكود', 'اختار إنستاباي أو فودافون كاش', 'كمّل التحويل جوه التطبيق الرسمي'],
    instapay: 'إنستاباي',
    vodafone: 'فودافون كاش',
    amount: 'المبلغ',
    egp: 'جنيه',
    or: 'أو حوّل مباشرة',
  },
  en: {
    scan: 'Scan to pay',
    how: ['Open your phone camera and point it at the code', 'Choose InstaPay or Vodafone Cash', 'Finish the transfer in the official app'],
    instapay: 'InstaPay',
    vodafone: 'Vodafone Cash',
    amount: 'Amount',
    egp: 'EGP',
    or: 'Or transfer directly',
  },
} as const;

/** Fixed physical size (mm). All inner sizes scale from the poster width, so every format lays out the same. */
export default function Poster({ template, size, qrSvg, logoUrl, resolved, showDetails, amountText, lang }: Props) {
  const logos = { instapay: resolved.instapay?.logo ? logoSrc(resolved.instapay.logo) : '', vodafone: resolved.vodafone?.logo ? logoSrc(resolved.vodafone.logo) : '' };
  const { w, h } = POSTER_SIZES[size];
  const u = w / 100; // 1 unit = 1% of width
  const mm = (n: number) => `${(n * u).toFixed(2)}mm`;
  const th = THEMES[template];
  const t = T[lang];
  const name = lang === 'ar' ? paymentConfig.businessName : paymentConfig.businessNameEn;
  const margin = 7; // >= 7mm print-safe margin on every format
  const qrTile = template === 'dark';
  const qrWidth = 52;

  return (
    <div
      className="poster"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang}
      style={{
        width: `${w}mm`, height: `${h}mm`, background: th.bg, color: th.fg, boxSizing: 'border-box',
        display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'var(--font-sans)',
        transformOrigin: 'top left',
      }}
    >
      <div style={{ background: th.band, color: th.bandFg, padding: `${mm(7)} ${mm(margin)} ${mm(3)}`, display: 'flex', alignItems: 'center', gap: mm(3), borderBottom: template === 'branded' ? `${mm(1.2)} solid ${th.rule}` : `${mm(0.3)} solid ${th.rule}` }}>
 {logoUrl && <img src={logoUrl} alt="" style={{ width: mm(10), height: mm(10), borderRadius: mm(2) }} />}
        <div style={{ lineHeight: 1.15 }}>
          <div style={{ fontSize: mm(6.2), fontWeight: 700 }}>{name}</div>
          <div style={{ fontSize: mm(3), opacity: 0.8 }}>{lang === 'ar' ? paymentConfig.businessNameEn : paymentConfig.businessName}</div>
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: mm(2.6), padding: `${mm(2)} ${mm(margin)}` }}>
        <div style={{ fontSize: mm(8.4), fontWeight: 700, color: template === 'dark' ? th.accent : th.fg }}>{t.scan}</div>
        {amountText && (
          <div style={{ fontSize: mm(4.6), color: th.sub }}>
            {t.amount}: <b style={{ color: th.fg }}>{amountText} {t.egp}</b>
          </div>
        )}
        <div
          style={{ width: mm(qrWidth), height: mm(qrWidth), padding: qrTile ? mm(2) : 0, background: qrTile ? '#fff' : 'transparent', borderRadius: mm(2.5), boxSizing: 'border-box', border: template === 'branded' ? `${mm(0.8)} solid ${th.accent}` : undefined }}
          dangerouslySetInnerHTML={{ __html: qrSvg.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ') }}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: mm(2.5) }}>
          {resolved.instapay && <span style={{ display: 'inline-flex', alignItems: 'center', gap: mm(2), whiteSpace: 'nowrap', background: '#fff', color: '#111', fontWeight: 700, fontSize: mm(4.2), padding: `${mm(1.2)} ${mm(3)}`, borderRadius: mm(2), border: `${mm(0.3)} solid rgba(0,0,0,0.15)` }}>{logos.instapay && <img src={logos.instapay} alt="" style={{ height: mm(3.8), width: 'auto' }} />}{t.instapay}</span>}
          {resolved.vodafone && <span style={{ display: 'inline-flex', alignItems: 'center', gap: mm(2), whiteSpace: 'nowrap', background: '#fff', color: '#111', fontWeight: 700, fontSize: mm(4.2), padding: `${mm(1.2)} ${mm(3)}`, borderRadius: mm(2), border: `${mm(0.3)} solid rgba(0,0,0,0.15)` }}>{logos.vodafone && <img src={logos.vodafone} alt="" style={{ height: mm(5.5), width: 'auto' }} />}{t.vodafone}</span>}
        </div>
        <ol style={{ margin: 0, paddingInlineStart: mm(5), fontSize: mm(3.3), lineHeight: 1.5, color: th.sub, maxWidth: mm(82) }}>
          {t.how.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </div>

      {showDetails && (resolved.instapay?.address || resolved.vodafone?.wallet) && (
        <div style={{ borderTop: `${mm(0.3)} solid ${th.rule}`, padding: `${mm(2.2)} ${mm(margin)} ${mm(margin)}`, fontSize: mm(3.4), color: th.sub, textAlign: 'center', lineHeight: 1.5 }}>
          <div style={{ fontSize: mm(3.2) }}>{t.or}</div>
          {resolved.instapay?.address && <div>{t.instapay}: <b dir="ltr" style={{ color: th.fg, unicodeBidi: 'isolate' }}>{resolved.instapay.address.value}</b></div>}
          {resolved.vodafone?.wallet && <div>{t.vodafone}: <b dir="ltr" style={{ color: th.fg, unicodeBidi: 'isolate' }}>{resolved.vodafone.wallet}</b></div>}
        </div>
      )}
      {!(showDetails && (resolved.instapay?.address || resolved.vodafone?.wallet)) && <div style={{ height: mm(margin) }} />}
    </div>
  );
}
