import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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
    mount();
    expect(screen.getByRole('note')).toHaveTextContent('بيانات تجريبية');
  });
  it('shows both methods with the configured details', () => {
    mount();
    expect(screen.getByText(paymentConfig.instapay.paymentAddress)).toBeInTheDocument();
    expect(screen.getByText(paymentConfig.vodafoneCash.walletNumber)).toBeInTheDocument();
  });
  it('prefills a valid amount from the URL and ignores an invalid one', () => {
    mount('?amount=350');
    expect(screen.getByRole('textbox', { name: /المبلغ/ })).toHaveValue('350');
  });
  it('ignores an invalid amount in the URL', () => {
    mount('?amount=abc');
    expect(screen.getByRole('textbox', { name: /المبلغ/ })).toHaveValue('');
  });
  it('validates the typed amount and offers copy only when valid', async () => {
    mount();
    const input = screen.getByRole('textbox', { name: /المبلغ/ });
    await userEvent.type(input, '0');
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'انسخ المبلغ' })).toBeNull();
    await userEvent.clear(input);
    await userEvent.type(input, '٢٥٠');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'انسخ المبلغ' })).toBeInTheDocument();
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
  it('never claims a payment succeeded and says the app completes it', () => {
    mount();
    expect(screen.getByText(/مش بتتحقق من الدفع/)).toBeInTheDocument();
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
  it('renders a live QR preview and updates it when the amount changes', async () => {
    window.history.replaceState({}, '', '/');
    window.location.hash = '#/owner';
    render(<PrefsProvider><App /></PrefsProvider>);
    const preview = await screen.findByTestId('qr-preview');
    const before = preview.innerHTML;
    expect(before).toContain('<svg');
    await userEvent.type(screen.getByLabelText(/مبلغ محدد/), '100');
    expect(within(screen.getByTestId('qr-preview')).getByRole('img', { hidden: true })).toBeTruthy();
    expect(screen.getByTestId('qr-preview').innerHTML).not.toBe(before);
    expect(screen.getByText(/amount=100/)).toBeInTheDocument();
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
