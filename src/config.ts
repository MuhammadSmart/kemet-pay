/**
 * THE ONLY FILE THE OWNER EDITS.
 * Every payment detail, name, colour and limit used by the app comes from here.
 * See docs/SETUP-AR.md (Arabic) or README.md (English).
 */
export interface PaymentConfig {
  businessName: string;
  businessNameEn: string;
  /** Path under /public (e.g. "logo.svg") or a data: URI. */
  logo: string;
  currency: 'EGP';
  defaultLanguage: 'ar' | 'en';
  /**
   * Permanent public address of this page, used when generating QR codes.
   * Leave empty to use the address the owner page is opened from.
   */
  siteUrl: string;
  /** While true a visible "test details" banner is shown. Set false once real details are in. */
  demoMode: boolean;
  instapay: {
    enabled: boolean;
    recipientName: string;
    /** Optional English spelling, shown on the English page. */
    recipientNameEn?: string;
    /** Registered mobile number (01xxxxxxxxx) OR an InstaPay address (name@instapay). */
    paymentAddress: string;
    /** Official payment link copied from the InstaPay app (https://ipn.eg/S/...). Optional. */
    paymentLink: string;
    /** Optional official logo file under /public. Leave empty to show a text badge. */
    logo: string;
    brandColor: string;
  };
  vodafoneCash: {
    enabled: boolean;
    recipientName: string;
    /** Optional English spelling, shown on the English page. */
    recipientNameEn?: string;
    /** Egyptian mobile number of the Vodafone Cash wallet (010xxxxxxxx). */
    walletNumber: string;
    /** Official merchant link, only if Vodafone gave you one. Optional. */
    merchantPaymentLink: string;
    logo: string;
    brandColor: string;
  };
  amount: { min: number; max: number };
  /** Hosts a payment link is allowed to point at (https only; subdomains included). */
  allowedLinkHosts: { instapay: string[]; vodafoneCash: string[] };
  theme: { primaryColor: string; accentColor: string };
}

export const paymentConfig: PaymentConfig = {
  businessName: 'كيميت',
  businessNameEn: 'KEMET',
  logo: '', // optional brand mark under /public (e.g. 'logo.svg'); empty = text-only header
  currency: 'EGP',
  defaultLanguage: 'ar',
  siteUrl: 'https://muhammadsmart.github.io/kemet-pay/',
  demoMode: false,

  instapay: {
    enabled: true,
    recipientName: 'باسم علي',
    recipientNameEn: 'Ali',
    paymentAddress: '01036870525',
    paymentLink: '',
    logo: 'brands/instapay.png',
    brandColor: '#6d28d9',
  },

  vodafoneCash: {
    enabled: true,
    recipientName: 'باسم علي',
    recipientNameEn: 'Ali',
    walletNumber: '01036870525',
    merchantPaymentLink: '',
    logo: 'brands/vodafone.svg',
    brandColor: '#d40000',
  },

  amount: { min: 1, max: 70000 },

  allowedLinkHosts: {
    instapay: ['ipn.eg', 'instapay.eg'],
    vodafoneCash: ['vodafone.com.eg'],
  },

  theme: { primaryColor: '#12275e', accentColor: '#e3c67a' },
};
