import { parseAmount, type MethodId } from './validate';

export interface PageParams {
  amount: string | null; // normalised text, e.g. "250" or "250.50"
  method: MethodId | null;
  lang: 'ar' | 'en' | null;
}

/**
 * Reads ONLY amount, method and lang from the query string.
 * Everything else is ignored. Nothing from the URL is ever used as a redirect target.
 */
export function readParams(search: string, min = 1, max = 70000): PageParams {
  const p = new URLSearchParams(search);
  const a = parseAmount(p.get('amount'), min, max);
  const m = (p.get('method') ?? '').toLowerCase();
  const l = (p.get('lang') ?? '').toLowerCase();
  return {
    amount: a.ok ? a.text : null,
    method: m === 'instapay' || m === 'vodafone' ? m : null,
    lang: l === 'ar' || l === 'en' ? l : null,
  };
}

export function buildPayUrl(
  base: string,
  opts: { method?: MethodId | null; amount?: string | null; lang?: 'ar' | 'en' | null } = {},
): string {
  const url = new URL(base);
  url.hash = '';
  url.search = '';
  if (opts.method) url.searchParams.set('method', opts.method);
  if (opts.amount) url.searchParams.set('amount', opts.amount);
  if (opts.lang) url.searchParams.set('lang', opts.lang);
  return url.toString();
}
