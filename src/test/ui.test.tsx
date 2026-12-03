import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import Pay from '../pages/Pay';
import { PrefsProvider } from '../prefs';
import { paymentConfig } from '../config';

function mount(search = '') {
  window.history.replaceState({}, '', '/' + search);
  return render(<PrefsProvider><App /></PrefsProvider>);
}

describe('customer page', () => {
  it('is Arabic-first and RTL, with the required copy', () => {
    mount();
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ادفع بسهولة وأمان');
    expect(screen.getByText('اختار طريقة الدفع المناسبة ليك')).toBeInTheDocument();
  });
  it('switches to English and LTR', async () => {
    mount();
    await userEvent.click(screen.getByRole('button', { name: /English|EN/ }));
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Pay easily and safely');
  });
  it('supports ?lang=en', () => {
    mount('?lang=en');
    expect(document.documentElement.dir).toBe('ltr');
  });
  it('shows the demo banner while demoMode is on', () => {
    paymentConfig.demoMode = true;
    try {
      mount();
      expect(screen.getByRole('note')).toHaveTextContent('بيانات تجريبية');
    } finally {
      paymentConfig.demoMode = false;
    }
  });
  it('has no demo banner when demoMode is off (live details)', () => {
    expect(paymentConfig.demoMode).toBe(false);
    mount();
    expect(screen.queryByRole('note')).toBeNull();
  });
  it('shows the recipient name: Arabic on the Arabic page, English spelling on the English page', async () => {
    mount();
    expect(screen.getAllByText('باسم علي')).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: /English|EN/ }));
    expect(screen.getAllByText('Ali')).toHaveLength(2);
  });
  it('shows both methods with the configured details', () => {
    mount();
    expect(screen.getAllByText(paymentConfig.instapay.paymentAddress).length).toBeGreaterThan(0);
    expect(screen.getAllByText(paymentConfig.vodafoneCash.walletNumber).length).toBeGreaterThan(0);
  });
  it('shows a mobile-number InstaPay address left-to-right, unbroken, and copies it exactly', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    mount();
    expect(paymentConfig.instapay.paymentAddress).toBe('01036870525');
    const el = document.querySelector('#instapay [dir="ltr"]')!;
    expect(el.textContent).toBe('01036870525');
    expect(el.getAttribute('dir')).toBe('ltr');
    await userEvent.click(screen.getByRole('button', { name: 'انسخ رقم إنستاباي' }));
    expect(writeText).toHaveBeenCalledWith('01036870525');
  });
  it('shows no amount anywhere, even when ?amount= is in the URL', () => {
    mount('?amount=350');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText(/350/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'انسخ المبلغ' })).toBeNull();
  });
  it('ships with a text-only header (no logo image) and shows one only if a logo is configured', () => {
    mount();
    expect(document.querySelector('header img')).toBeNull();
    expect(paymentConfig.logo).toBe('');
  });
  it('shows each official mark with the text name beside it, and falls back to a text badge if the image fails', () => {
    mount();
    const imgs = [...document.querySelectorAll('article img')] as HTMLImageElement[];
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual([expect.stringMatching(/brands\/instapay\.png$/), expect.stringMatching(/brands\/vodafone\.svg$/)]);
    expect(screen.getAllByText('إنستاباي').length).toBeGreaterThan(0);
    expect(screen.getAllByText('فودافون كاش').length).toBeGreaterThan(0);
    fireEvent.error(imgs[0]);
    expect(document.querySelectorAll('article img')).toHaveLength(1);
    expect(screen.getAllByText('إنستاباي').length).toBeGreaterThan(0);
  });
  it('every copy button copies exactly the value shown next to it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    mount();
    const rows = [...document.querySelectorAll('article p[translate="no"]')];
    expect(rows.map((r) => r.textContent)).toEqual(['باسم علي', '01036870525', 'باسم علي', '01036870525']);
    const buttons = screen.getAllByRole('button', { name: /^(نسخ|انسخ)/ });
    expect(buttons).toHaveLength(4);
    for (let i = 0; i < 4; i++) {
      await userEvent.click(buttons[i]);
      expect(writeText).toHaveBeenLastCalledWith(rows[i].textContent);
    }
  });
  it('copies the wallet number', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    mount();
    await userEvent.click(screen.getByRole('button', { name: 'انسخ رقم المحفظة' }));
    expect(writeText).toHaveBeenCalledWith(paymentConfig.vodafoneCash.walletNumber);
    expect(await screen.findAllByText('تم النسخ')).not.toHaveLength(0);
  });
  it('never claims a payment succeeded, says the app completes it, and carries no step lists or long notes', () => {
    mount();
    expect(screen.getByText('الدفع بيتم عبر التطبيقات الرسمية')).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(document.querySelector('details')).toBeNull();
    expect(screen.queryByText(/أمانك/)).toBeNull();
    expect(screen.queryByText(/تم الدفع|payment (was )?successful/i)).toBeNull();
  });
  it('highlights and lists first the method chosen by the QR code', () => {
    mount('?method=vodafone');
    const arts = screen.getAllByRole('article');
    expect(arts[0].id).toBe('vodafone');
  });
  it('uses responsive, touch-sized controls (min 48px) and a single-column mobile layout', () => {
    mount();
    const root = document.querySelector('main')!.parentElement!;
    expect(root.className).toMatch(/max-w-xl/);
    const copy = screen.getByRole('button', { name: 'انسخ رقم المحفظة' });
    expect(copy.className).toMatch(/min-h-12/);
  });
});

describe('external payment navigation (with an official link configured)', () => {
  it('opens only the validated link, without opener/referrer, and never appends the amount', async () => {
    const cfg = paymentConfig.instapay;
    const old = cfg.paymentLink;
    cfg.paymentLink = 'https://ipn.eg/S/kemet/instapay/test';
    const open = vi.spyOn(window, 'open').mockReturnValue({} as Window);
    window.history.replaceState({}, '', '/?amount=500');
    render(<PrefsProvider><Pay /></PrefsProvider>);
    await userEvent.click(screen.getByRole('button', { name: 'ادفع عبر إنستاباي' }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('https://ipn.eg/S/kemet/instapay/test', '_blank', 'noopener,noreferrer');
    expect(screen.getByText(/الصفحة دي مش بتأكد إن الدفع تم/)).toBeInTheDocument();
    cfg.paymentLink = old;
  });
  it('shows no pay button and no navigation for a rejected link', async () => {
    const cfg = paymentConfig.instapay;
    const old = cfg.paymentLink;
    cfg.paymentLink = 'https://evil.example/steal';
    render(<PrefsProvider><Pay /></PrefsProvider>);
    expect(screen.queryByRole('button', { name: 'ادفع عبر إنستاباي' })).toBeNull();
    cfg.paymentLink = old;
  });
});

describe('missing configuration', () => {
  it('shows a graceful message when every method is hidden', async () => {
    const i = paymentConfig.instapay.enabled, v = paymentConfig.vodafoneCash.enabled;
    paymentConfig.instapay.enabled = false; paymentConfig.vodafoneCash.enabled = false;
    render(<PrefsProvider><Pay /></PrefsProvider>);
    expect(screen.getByRole('alert')).toHaveTextContent('طرق الدفع مش متاحة دلوقتي');
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    paymentConfig.instapay.enabled = i; paymentConfig.vodafoneCash.enabled = v;
  });
});

describe('owner page', () => {
  it('renders a live QR preview and updates it when the page address changes', async () => {
    window.history.replaceState({}, '', '/');
    window.location.hash = '#/owner';
    render(<PrefsProvider><App /></PrefsProvider>);
    const preview = await screen.findByTestId('qr-preview');
    const before = preview.innerHTML;
    expect(before).toContain('<svg');
    const base = screen.getByLabelText(/عنوان الصفحة/);
    await userEvent.clear(base);
    await userEvent.type(base, 'https://other.example/pay/');
    expect(within(screen.getByTestId('qr-preview')).getByRole('img', { hidden: true })).toBeTruthy();
    expect(screen.getByTestId('qr-preview').innerHTML).not.toBe(before);
    expect(screen.getAllByText(/other\.example/).length).toBeGreaterThan(0);
  });
  it('warns on low-contrast colours', async () => {
    window.location.hash = '#/owner';
    render(<PrefsProvider><App /></PrefsProvider>);
    await screen.findByTestId('qr-preview');
    const fg = screen.getByLabelText('لون الكود') as HTMLInputElement;
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(fg, { target: { value: '#eeeeee' } });
    expect(screen.getByText(/التباين ضعيف|الكود فاتح/)).toBeInTheDocument();
  });
});
