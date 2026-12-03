import { describe, expect, it, vi, beforeEach } from 'vitest';
import { normalizeEgyptMobile, parseAmount, parseInstapayAddress, resolveConfig, validatePaymentLink } from '../lib/validate';
import { buildPayUrl, readParams } from '../lib/params';
import { copyText, openExternal } from '../lib/clipboard';
import { checkQrColors, createMatrix, qrToSvg } from '../lib/qr';
import { paymentConfig, type PaymentConfig } from '../config';

const hosts = ['ipn.eg', 'instapay.eg'];

describe('payment link validation', () => {
  it('accepts https links on allowed hosts and subdomains', () => {
    expect(validatePaymentLink('https://ipn.eg/S/kemet/instapay/abc123', hosts)).toBe('https://ipn.eg/S/kemet/instapay/abc123');
    expect(validatePaymentLink('https://pay.instapay.eg/x', hosts)).not.toBeNull();
  });
  it.each([
    ['http (not https)', 'http://ipn.eg/S/x'],
    ['other host', 'https://evil.example/S/x'],
    ['look-alike host', 'https://ipn.eg.evil.example/S/x'],
    ['suffix trick', 'https://notipn.eg/S/x'],
    ['javascript scheme', 'javascript:alert(1)'],
    ['data scheme', 'data:text/html,hi'],
    ['credentials in URL', 'https://ipn.eg@evil.example/S/x'],
    ['user:pass', 'https://user:pw@ipn.eg/S/x'],
    ['garbage', 'not a url'],
    ['empty', ''],
  ])('rejects %s', (_n, link) => {
    expect(validatePaymentLink(link, hosts)).toBeNull();
  });
});

describe('amount validation', () => {
  it('accepts plain, decimal, Arabic-digit and separator input', () => {
    expect(parseAmount('250')).toMatchObject({ ok: true, value: 250, text: '250' });
    expect(parseAmount('99.5')).toMatchObject({ ok: true, text: '99.50' });
    expect(parseAmount('٢٥٠')).toMatchObject({ ok: true, value: 250 });
    expect(parseAmount('١٬٢٥٠٫٥٠')).toMatchObject({ ok: true, value: 1250.5 });
    expect(parseAmount('1,250')).toMatchObject({ ok: true, value: 1250 });
  });
  it('rejects bad input with a reason', () => {
    expect(parseAmount('')).toEqual({ ok: false, error: 'empty' });
    expect(parseAmount('abc')).toEqual({ ok: false, error: 'invalid' });
    expect(parseAmount('-5')).toEqual({ ok: false, error: 'invalid' });
    expect(parseAmount('1e3')).toEqual({ ok: false, error: 'invalid' });
    expect(parseAmount('1.234')).toEqual({ ok: false, error: 'decimals' });
    expect(parseAmount('0')).toEqual({ ok: false, error: 'min' });
    expect(parseAmount('70001')).toEqual({ ok: false, error: 'max' });
  });
});

describe('addresses', () => {
  it('InstaPay address can be a mobile number or name@instapay', () => {
    expect(parseInstapayAddress('01012345678')).toEqual({ kind: 'mobile', value: '01012345678' });
    expect(parseInstapayAddress('+201012345678')).toEqual({ kind: 'mobile', value: '01012345678' });
    expect(parseInstapayAddress('٠١٠١٢٣٤٥٦٧٨')).toEqual({ kind: 'mobile', value: '01012345678' });
    expect(parseInstapayAddress('kemet@instapay')).toEqual({ kind: 'ipa', value: 'kemet@instapay' });
    expect(parseInstapayAddress('12345')).toBeNull();
    expect(parseInstapayAddress('a b@instapay')).toBeNull();
  });
  it('normalises Egyptian mobiles', () => {
    expect(normalizeEgyptMobile('0020 101 234 5678')).toBe('01012345678');
    expect(normalizeEgyptMobile('01312345678')).toBeNull();
  });
});

describe('URL parameter handling', () => {
  it('reads only amount, method and lang', () => {
    expect(readParams('?amount=250&method=instapay&lang=en&redirect=https://evil.example')).toEqual({ amount: '250', method: 'instapay', lang: 'en' });
  });
  it('drops invalid values instead of passing them on', () => {
    expect(readParams('?amount=<script>&method=paypal&lang=fr')).toEqual({ amount: null, method: null, lang: null });
    expect(readParams('?amount=9999999')).toEqual({ amount: null, method: null, lang: null });
  });
  it('builds QR urls with only whitelisted params', () => {
    expect(buildPayUrl('https://x.github.io/kemet-pay/#/owner', { method: 'vodafone', amount: '100' })).toBe('https://x.github.io/kemet-pay/?method=vodafone&amount=100');
    expect(buildPayUrl('https://x.github.io/kemet-pay/')).toBe('https://x.github.io/kemet-pay/');
  });
});

describe('missing configuration', () => {
  const base: PaymentConfig = structuredClone(paymentConfig);
  it('hides incomplete or disabled methods', () => {
    const c = structuredClone(base);
    c.instapay.paymentAddress = ''; c.instapay.paymentLink = '';
    c.vodafoneCash.enabled = false;
    const r = resolveConfig(c);
    expect(r.instapay).toBeNull();
    expect(r.vodafone).toBeNull();
    expect(r.issues).toContain('instapay.incomplete');
  });
  it('drops a rejected link but keeps the method when an address exists', () => {
    const c = structuredClone(base);
    c.instapay.paymentLink = 'https://evil.example/pay';
    const r = resolveConfig(c);
    expect(r.instapay?.link).toBeNull();
    expect(r.instapay?.address?.value).toBe(base.instapay.paymentAddress);
    expect(r.issues).toContain('instapay.paymentLink');
  });
});

describe('clipboard', () => {
  beforeEach(() => vi.restoreAllMocks());
  it('uses the async clipboard API when available', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    expect(await copyText('01012345678')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('01012345678');
  });
  it('falls back to execCommand when the API fails', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    document.execCommand = vi.fn().mockReturnValue(true);
    expect(await copyText('abc')).toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith('copy');
  });
  it('reports failure when both paths fail', async () => {
    Object.assign(navigator, { clipboard: undefined });
    document.execCommand = vi.fn().mockReturnValue(false);
    expect(await copyText('abc')).toBe(false);
  });
  it('opens external links with noopener,noreferrer', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue({} as Window);
    openExternal('https://ipn.eg/S/x');
    expect(open).toHaveBeenCalledWith('https://ipn.eg/S/x', '_blank', 'noopener,noreferrer');
  });
});

describe('QR code generation', () => {
  it('encodes with error correction H and a 4-module quiet zone', () => {
    const m = createMatrix('https://example.com/?method=instapay');
    const svg = qrToSvg('https://example.com/?method=instapay', { fg: '#000000', bg: '#ffffff' });
    expect(svg).toContain(`viewBox="0 0 ${m.size + 8} ${m.size + 8}"`);
    expect(svg).toContain('fill="#000000"');
    expect(svg).not.toContain('<image');
  });
  it('adds a centred logo when given', () => {
    const svg = qrToSvg('https://example.com', { fg: '#000', bg: '#fff', logo: 'data:image/png;base64,AAAA' });
    expect(svg).toContain('<image');
  });
  it('is deterministic and rejects empty text', () => {
    expect(qrToSvg('abc', { fg: '#000', bg: '#fff' })).toBe(qrToSvg('abc', { fg: '#000', bg: '#fff' }));
    expect(() => qrToSvg('', { fg: '#000', bg: '#fff' })).toThrow();
  });
  it('flags low-contrast and inverted colours', () => {
    expect(checkQrColors('#000000', '#ffffff').ok).toBe(true);
    expect(checkQrColors('#777777', '#888888').lowContrast).toBe(true);
    expect(checkQrColors('#ffffff', '#000000').inverted).toBe(true);
  });
});
