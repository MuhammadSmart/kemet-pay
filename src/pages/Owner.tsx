import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Download, Printer, Upload } from 'lucide-react';
import { paymentConfig } from '../config';
import { buildPayUrl } from '../lib/params';
import { checkQrColors, downloadBlob, fileToDataUri, qrToPngBlob, qrToSvg } from '../lib/qr';
import { parseAmount, resolveConfig, type MethodId } from '../lib/validate';
import { logoSrc, usePrefs } from '../prefs';
import TopBar from '../components/TopBar';
import Poster, { POSTER_SIZES, type PosterSize, type PosterTemplate } from '../components/Poster';

type Target = 'landing' | MethodId | 'instapay-link';

const L = {
  ar: {
    title: 'أدوات المالك: أكواد QR وبوسترات',
    note: 'الصفحة دي للمالك بس ومفيهاش أسرار. كل الإعدادات من ملف src/config.ts.',
    back: 'رجوع لصفحة الدفع',
    qr: 'كود QR', target: 'الكود يفتح', landing: 'صفحة الدفع (الاختيار للعميل)', instapay: 'إنستاباي مباشرة', vodafone: 'فودافون كاش مباشرة', direct: 'رابط إنستاباي الرسمي',
    base: 'عنوان الصفحة الدائم', amount: 'مبلغ محدد مسبقاً (اختياري)',
    fg: 'لون الكود', bg: 'لون الخلفية', logo: 'لوجو في المنتصف', logoNone: 'بدون', logoBrand: 'لوجو البراند', logoUpload: 'ارفع لوجو',
    lowContrast: 'التباين ضعيف: الكود ممكن ميتقراش. استخدم لون غامق على خلفية فاتحة.',
    inverted: 'الكود فاتح على خلفية غامقة: بعض الكاميرات مش بتقراه. الأفضل غامق على فاتح.',
    ratio: 'نسبة التباين',
    png: 'تحميل PNG (2048px)', svg: 'تحميل SVG', url: 'العنوان داخل الكود',
    poster: 'بوستر للطباعة', template: 'الشكل', tMinimal: 'أبيض بسيط', tDark: 'داكن فاخر', tBranded: 'بألوان البراند',
    size: 'المقاس', sA4: 'A4', sA5: 'A5', sCard: 'كارت ترابيزة (10×14 سم)', details: 'اطبع بيانات الدفع كبديل', lang: 'لغة البوستر',
    print: 'اطبع / احفظ PDF', printHint: 'في نافذة الطباعة: الهوامش "بدون"، والمقاس نفس البوستر، وفعّل "رسومات الخلفية".',
    check: 'فحص الإعدادات', demo: 'وضع التجربة شغال: غيّر demoMode إلى false بعد إدخال بياناتك الحقيقية.',
    okAll: 'كل الإعدادات صالحة.',
    issues: {
      'instapay.paymentAddress': 'عنوان إنستاباي مش بالشكل الصحيح (رقم موبايل أو name@instapay).',
      'instapay.paymentLink': 'رابط إنستاباي مرفوض (لازم https ومن نطاق رسمي مسموح في الإعدادات).',
      'instapay.incomplete': 'إنستاباي مخفي: مفيش عنوان ولا رابط صالح.',
      'vodafoneCash.walletNumber': 'رقم محفظة فودافون كاش مش صحيح.',
      'vodafoneCash.merchantPaymentLink': 'رابط التاجر مرفوض (https ونطاق مسموح).',
      'vodafoneCash.incomplete': 'فودافون كاش مخفي: مفيش رقم محفظة صالح.',
    } as Record<string, string>,
    exportFail: 'فشل التصدير',
  },
  en: {
    title: 'Owner tools: QR codes and posters',
    note: 'This page is for the owner and holds no secrets. All settings live in src/config.ts.',
    back: 'Back to payment page',
    qr: 'QR code', target: 'The code opens', landing: 'Payment page (customer chooses)', instapay: 'InstaPay directly', vodafone: 'Vodafone Cash directly', direct: 'Official InstaPay link',
    base: 'Permanent page address', amount: 'Preset amount (optional)',
    fg: 'Code colour', bg: 'Background colour', logo: 'Centre logo', logoNone: 'None', logoBrand: 'Brand logo', logoUpload: 'Upload logo',
    lowContrast: 'Low contrast: the code may not scan. Use dark on light.',
    inverted: 'Light code on dark background: some cameras cannot read this. Dark on light is safest.',
    ratio: 'Contrast ratio',
    png: 'Download PNG (2048px)', svg: 'Download SVG', url: 'Address inside the code',
    poster: 'Printable poster', template: 'Style', tMinimal: 'Minimal white', tDark: 'Premium dark', tBranded: 'Brand colours',
    size: 'Size', sA4: 'A4', sA5: 'A5', sCard: 'Countertop card (10×14 cm)', details: 'Print payment details as a fallback', lang: 'Poster language',
    print: 'Print / save as PDF', printHint: 'In the print dialog: margins "None", paper size matching the poster, and enable "Background graphics".',
    check: 'Config check', demo: 'Demo mode is on: set demoMode to false once your real details are in.',
    okAll: 'All settings are valid.',
    issues: {
      'instapay.paymentAddress': 'InstaPay address is not valid (mobile number or name@instapay).',
      'instapay.paymentLink': 'InstaPay link rejected (must be https on an allowed official host).',
      'instapay.incomplete': 'InstaPay is hidden: no valid address or link.',
      'vodafoneCash.walletNumber': 'Vodafone Cash wallet number is not valid.',
      'vodafoneCash.merchantPaymentLink': 'Merchant link rejected (https on an allowed host).',
      'vodafoneCash.incomplete': 'Vodafone Cash is hidden: no valid wallet number.',
    } as Record<string, string>,
    exportFail: 'Export failed',
  },
};

async function toDataUri(url: string): Promise<string> {
  const res = await fetch(url);
  const blob = await res.blob();
  return fileToDataUri(new File([blob], 'logo', { type: blob.type }));
}

function defaultBase(): string {
  if (paymentConfig.siteUrl) return paymentConfig.siteUrl;
  const u = new URL(window.location.href);
  u.hash = '';
  u.search = '';
  return u.toString();
}

export default function Owner() {
  const { lang } = usePrefs();
  const s = L[lang];
  const resolved = useMemo(() => resolveConfig(paymentConfig), []);
  const [base, setBase] = useState(defaultBase);
  const [target, setTarget] = useState<Target>('landing');
  const [amount, setAmount] = useState('');
  const [fg, setFg] = useState('#0b1220');
  const [bg, setBg] = useState('#ffffff');
  const [logoMode, setLogoMode] = useState<'none' | 'brand' | 'upload'>('brand');
  const [brandData, setBrandData] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [tpl, setTpl] = useState<PosterTemplate>('minimal');
  const [size, setSize] = useState<PosterSize>('a4');
  const [details, setDetails] = useState(false);
  const [pLang, setPLang] = useState<'ar' | 'en'>('ar');
  const [err, setErr] = useState('');
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    toDataUri(logoSrc(paymentConfig.logo)).then(setBrandData).catch(() => setBrandData(null));
  }, []);

  const amt = parseAmount(amount, paymentConfig.amount.min, paymentConfig.amount.max);
  const amountText = amt.ok ? amt.text : null;
  let text = '';
  let baseError = false;
  try {
    if (target === 'instapay-link') text = resolved.instapay?.link ?? '';
    else text = buildPayUrl(base, { method: target === 'landing' ? null : target, amount: amountText });
  } catch {
    baseError = true;
  }
  const logo = logoMode === 'brand' ? brandData : logoMode === 'upload' ? uploaded : null;
  const colors = checkQrColors(fg, bg);
  const svg = useMemo(() => (text ? qrToSvg(text, { fg, bg, logo }) : ''), [text, fg, bg, logo]);

  useEffect(() => {
    const f = () => setScale(Math.min(1, (Math.min(window.innerWidth, 640) - 32) / (POSTER_SIZES[size].w * 3.7795)));
    f();
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, [size]);
  useEffect(() => {
    const st = document.createElement('style');
    st.textContent = `@page { size: ${POSTER_SIZES[size].w}mm ${POSTER_SIZES[size].h}mm; margin: 0 }
      @media print { html,body{height:${POSTER_SIZES[size].h}mm!important;min-height:0!important;overflow:hidden!important} #root,#root>div{padding:0!important;margin:0!important;max-width:none!important} .print-host{margin:0!important;display:block!important} .poster-wrap{width:auto!important;height:auto!important;overflow:visible!important} .poster-inner{transform:none!important} }`;
    document.head.appendChild(st);
    return () => st.remove();
  }, [size]);

  async function exportPng() {
    try { downloadBlob(await qrToPngBlob(text, { fg, bg, logo }, 2048), 'kemet-pay-qr.png'); setErr(''); } catch { setErr(s.exportFail); }
  }
  function exportSvg() {
    downloadBlob(new Blob([qrToSvg(text, { fg, bg, logo })], { type: 'image/svg+xml' }), 'kemet-pay-qr.svg');
  }
  async function onLogo(f: File | undefined) {
    if (!f) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(f.type) || f.size > 1_500_000) return setErr(s.exportFail);
    setUploaded(await fileToDataUri(f));
    setLogoMode('upload');
  }

  const field = 'h-12 w-full rounded-xl border border-line bg-white px-3 text-ink dark:border-night-line dark:bg-night dark:text-white';
  const card = 'rounded-2xl border border-line bg-paper p-4 dark:border-night-line dark:bg-night-card';
  const lbl = 'mb-1 block text-sm font-medium';
  const btn = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold';
  const primary = `${btn} bg-[var(--brand)] text-white hover:opacity-90 dark:bg-[var(--accent)] dark:text-[#12275e]`;
  const secondary = `${btn} border border-line bg-paper hover:bg-canvas dark:border-night-line dark:bg-night-card dark:hover:bg-night`;
  const { w, h } = POSTER_SIZES[size];

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-12">
      <TopBar />
      <div className="no-print">
        <a href="#/" className="mb-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium underline"><ArrowRight size={16} className="rtl:rotate-0 ltr:rotate-180" aria-hidden />{s.back}</a>
        <h1 className="text-2xl font-bold">{s.title}</h1>
        <p className="mt-1 text-sm text-muted dark:text-night-muted">{s.note}</p>

        <section className={`${card} mt-4`} aria-labelledby="chk">
          <h2 id="chk" className="font-bold">{s.check}</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {paymentConfig.demoMode && <li className="flex gap-2 text-amber-900 dark:text-amber-200"><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />{s.demo}</li>}
            {resolved.issues.map((i) => <li key={i} className="flex gap-2 text-red-800 dark:text-red-300"><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />{s.issues[i] ?? i}</li>)}
            {!paymentConfig.demoMode && resolved.issues.length === 0 && <li>{s.okAll}</li>}
          </ul>
        </section>

        <section className={`${card} mt-4`} aria-labelledby="qrh">
          <h2 id="qrh" className="mb-3 font-bold">{s.qr}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div>
                <label className={lbl} htmlFor="tg">{s.target}</label>
                <select id="tg" className={field} value={target} onChange={(e) => setTarget(e.target.value as Target)}>
                  <option value="landing">{s.landing}</option>
                  {resolved.instapay && <option value="instapay">{s.instapay}</option>}
                  {resolved.vodafone && <option value="vodafone">{s.vodafone}</option>}
                  {resolved.instapay?.link && <option value="instapay-link">{s.direct}</option>}
                </select>
              </div>
              <div>
                <label className={lbl} htmlFor="bs">{s.base}</label>
                <input id="bs" dir="ltr" className={field} value={base} onChange={(e) => setBase(e.target.value)} aria-invalid={baseError} />
              </div>
              <div>
                <label className={lbl} htmlFor="am">{s.amount}</label>
                <input id="am" inputMode="decimal" className={field} value={amount} onChange={(e) => setAmount(e.target.value)} disabled={target === 'instapay-link'} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl} htmlFor="fg">{s.fg}</label><input id="fg" type="color" className={`${field} p-1`} value={fg} onChange={(e) => setFg(e.target.value)} /></div>
                <div><label className={lbl} htmlFor="bg">{s.bg}</label><input id="bg" type="color" className={`${field} p-1`} value={bg} onChange={(e) => setBg(e.target.value)} /></div>
              </div>
              {(colors.lowContrast || colors.inverted) && (
                <p role="alert" className="flex gap-2 text-sm font-medium text-red-800 dark:text-red-300"><AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />{colors.inverted ? s.inverted : s.lowContrast}</p>
              )}
              <p className="text-xs text-muted dark:text-night-muted">{s.ratio}: <span className="num">{colors.ratio.toFixed(1)}:1</span></p>
              <div>
                <label className={lbl} htmlFor="lg">{s.logo}</label>
                <select id="lg" className={field} value={logoMode} onChange={(e) => setLogoMode(e.target.value as typeof logoMode)}>
                  <option value="none">{s.logoNone}</option>
                  <option value="brand">{s.logoBrand}</option>
                  {uploaded && <option value="upload">{s.logoUpload}</option>}
                </select>
                <label className={`${secondary} mt-2 w-full cursor-pointer`}>
                  <Upload size={16} aria-hidden />{s.logoUpload}
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} />
                </label>
              </div>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="w-full max-w-72 overflow-hidden rounded-xl border border-line dark:border-night-line" data-testid="qr-preview" dangerouslySetInnerHTML={{ __html: svg }} />
              <div className="flex w-full max-w-72 flex-col gap-2">
                <button type="button" className={primary} onClick={exportPng} disabled={!svg}><Download size={16} aria-hidden />{s.png}</button>
                <button type="button" className={secondary} onClick={exportSvg} disabled={!svg}><Download size={16} aria-hidden />{s.svg}</button>
              </div>
              <p className="w-full max-w-72 break-all text-xs text-muted dark:text-night-muted" dir="ltr">{s.url}: {text}</p>
              {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
            </div>
          </div>
        </section>

        <section className={`${card} mt-4`} aria-labelledby="ph">
          <h2 id="ph" className="mb-3 font-bold">{s.poster}</h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <div><label className={lbl} htmlFor="tp">{s.template}</label>
              <select id="tp" className={field} value={tpl} onChange={(e) => setTpl(e.target.value as PosterTemplate)}>
                <option value="minimal">{s.tMinimal}</option><option value="dark">{s.tDark}</option><option value="branded">{s.tBranded}</option>
              </select></div>
            <div><label className={lbl} htmlFor="sz">{s.size}</label>
              <select id="sz" className={field} value={size} onChange={(e) => setSize(e.target.value as PosterSize)}>
                <option value="a4">{s.sA4}</option><option value="a5">{s.sA5}</option><option value="card">{s.sCard}</option>
              </select></div>
            <div><label className={lbl} htmlFor="pl">{s.lang}</label>
              <select id="pl" className={field} value={pLang} onChange={(e) => setPLang(e.target.value as 'ar' | 'en')}>
                <option value="ar">العربية</option><option value="en">English</option>
              </select></div>
            <label className="flex min-h-12 items-center gap-2 self-end text-sm"><input type="checkbox" className="h-5 w-5" checked={details} onChange={(e) => setDetails(e.target.checked)} />{s.details}</label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className={primary} onClick={() => window.print()} disabled={!svg}><Printer size={16} aria-hidden />{s.print}</button>
            <p className="text-xs text-muted dark:text-night-muted">{s.printHint}</p>
          </div>
        </section>
      </div>

      <div className="print-host mt-4 flex justify-center">
        <div className="poster-wrap print-area overflow-hidden rounded-lg border border-line shadow-sm" dir="ltr" style={{ width: w * 3.7795 * scale, height: h * 3.7795 * scale }}>
          {svg && <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: `${w}mm`, height: `${h}mm` }} className="poster-inner"><Poster template={tpl} size={size} qrSvg={svg} logoUrl={brandData ?? ''} resolved={resolved} showDetails={details} amountText={amountText} lang={pLang} /></div>}
        </div>
      </div>
    </div>
  );
}
