import type { PaymentConfig } from '../config';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** Turns Arabic-Indic digits and Arabic separators into plain ASCII. */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/٫/g, '.')
    .replace(/[٬،\s]/g, '');
}

export type AmountError = 'empty' | 'invalid' | 'decimals' | 'min' | 'max';
export type AmountResult =
  | { ok: true; value: number; text: string }
  | { ok: false; error: AmountError };

/** Validates an amount typed by a customer or read from the URL. */
export function parseAmount(raw: string | null | undefined, min = 1, max = 70000): AmountResult {
  if (raw == null || raw.trim() === '') return { ok: false, error: 'empty' };
  const s = normalizeDigits(raw.trim()).replace(/,/g, '');
  if (!/^\d+(\.\d+)?$/.test(s)) return { ok: false, error: 'invalid' };
  if (s.includes('.') && s.split('.')[1].length > 2) return { ok: false, error: 'decimals' };
  const value = Number(s);
  if (!Number.isFinite(value)) return { ok: false, error: 'invalid' };
  if (value < min) return { ok: false, error: 'min' };
  if (value > max) return { ok: false, error: 'max' };
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return { ok: true, value, text };
}

/** Egyptian mobile number: 010 / 011 / 012 / 015 + 8 digits. Accepts +20 / 0020 / 20 prefixes. */
export function normalizeEgyptMobile(raw: string): string | null {
  let s = normalizeDigits(raw).replace(/[-().]/g, '');
  s = s.replace(/^(\+20|0020|20)(?=1)/, '0');
  return /^01[0125]\d{8}$/.test(s) ? s : null;
}

/** InstaPay address in name@handle form. */
export function isInstapayHandle(raw: string): boolean {
  return /^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9]{2,32}$/.test(raw.trim());
}

export type AddressKind = 'mobile' | 'ipa';

/**
 * An InstaPay address can be the registered mobile number or an InstaPay address (IPA).
 * Returns the cleaned value to display, or null when it is neither.
 */
export function parseInstapayAddress(raw: string): { kind: AddressKind; value: string } | null {
  const v = raw.trim();
  if (!v) return null;
  const mobile = normalizeEgyptMobile(v);
  if (mobile) return { kind: 'mobile', value: mobile };
  if (isInstapayHandle(v)) return { kind: 'ipa', value: v };
  return null;
}

/**
 * A payment link is accepted only when it is https, has no credentials,
 * and its host is on the owner's allow-list (exact match or subdomain).
 * Returns the normalised URL string or null.
 */
export function validatePaymentLink(raw: string, allowedHosts: string[]): string | null {
  const v = (raw ?? '').trim();
  if (!v) return null;
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  const ok = allowedHosts.some((h) => {
    const a = h.toLowerCase();
    return host === a || host.endsWith('.' + a);
  });
  return ok ? u.toString() : null;
}

export type MethodId = 'instapay' | 'vodafone';

export interface InstapayView {
  recipientName: string;
  recipientNameEn: string;
  address: { kind: AddressKind; value: string } | null;
  link: string | null;
  brandColor: string;
  logo: string;
}
export interface VodafoneView {
  recipientName: string;
  recipientNameEn: string;
  wallet: string | null;
  link: string | null;
  brandColor: string;
  logo: string;
}
export interface ResolvedConfig {
  instapay: InstapayView | null;
  vodafone: VodafoneView | null;
  /** Human-readable problems for the owner page; never shown to customers. */
  issues: string[];
}

/** Resolves raw config into what can safely be shown. Incomplete or invalid methods are dropped. */
export function resolveConfig(c: PaymentConfig): ResolvedConfig {
  const issues: string[] = [];
  let instapay: InstapayView | null = null;
  let vodafone: VodafoneView | null = null;

  if (c.instapay.enabled) {
    const address = parseInstapayAddress(c.instapay.paymentAddress);
    const link = validatePaymentLink(c.instapay.paymentLink, c.allowedLinkHosts.instapay);
    if (c.instapay.paymentAddress.trim() && !address) issues.push('instapay.paymentAddress');
    if (c.instapay.paymentLink.trim() && !link) issues.push('instapay.paymentLink');
    if (address || link) {
      instapay = {
        recipientName: c.instapay.recipientName.trim(),
        recipientNameEn: (c.instapay.recipientNameEn ?? '').trim(),
        address,
        link,
        brandColor: c.instapay.brandColor,
        logo: c.instapay.logo,
      };
    } else issues.push('instapay.incomplete');
  }

  if (c.vodafoneCash.enabled) {
    const wallet = normalizeEgyptMobile(c.vodafoneCash.walletNumber);
    const link = validatePaymentLink(c.vodafoneCash.merchantPaymentLink, c.allowedLinkHosts.vodafoneCash);
    if (c.vodafoneCash.walletNumber.trim() && !wallet) issues.push('vodafoneCash.walletNumber');
    if (c.vodafoneCash.merchantPaymentLink.trim() && !link) issues.push('vodafoneCash.merchantPaymentLink');
    if (wallet) {
      vodafone = {
        recipientName: c.vodafoneCash.recipientName.trim(),
        recipientNameEn: (c.vodafoneCash.recipientNameEn ?? '').trim(),
        wallet,
        link,
        brandColor: c.vodafoneCash.brandColor,
        logo: c.vodafoneCash.logo,
      };
    } else issues.push('vodafoneCash.incomplete');
  }
  return { instapay, vodafone, issues };
}
