import QRCode from 'qrcode';

export interface QrStyle {
  fg: string;
  bg: string;
  logo?: string | null; // data URI or same-origin URL
  logoScale?: number; // share of QR width, default 0.2
}

export interface QrMatrix {
  size: number;
  isDark: (r: number, c: number) => boolean;
}

export const QUIET_ZONE = 4; // modules, per the QR spec

/** Error correction H (30%) so a centred logo and print wear are survivable. */
export function createMatrix(text: string): QrMatrix {
  if (!text) throw new Error('QR text is empty');
  const qr = QRCode.create(text, { errorCorrectionLevel: 'H' });
  const size = qr.modules.size;
  const data = qr.modules.data;
  return { size, isDark: (r, c) => data[r * size + c] === 1 };
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lum([r, g, b]: [number, number, number]): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(a: string, b: string): number {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  if (!ra || !rb) return 0;
  const [hi, lo] = [lum(ra), lum(rb)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export interface QrCheck {
  ok: boolean;
  ratio: number;
  inverted: boolean;
  lowContrast: boolean;
}

/** Scanners need dark-on-light and strong contrast. 4.5:1 minimum here; we recommend 7+. */
export function checkQrColors(fg: string, bg: string): QrCheck {
  const rf = hexToRgb(fg);
  const rb = hexToRgb(bg);
  if (!rf || !rb) return { ok: false, ratio: 0, inverted: false, lowContrast: true };
  const ratio = contrastRatio(fg, bg);
  const inverted = lum(rf) > lum(rb);
  const lowContrast = ratio < 4.5;
  return { ok: !inverted && !lowContrast, ratio, inverted, lowContrast };
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Pure-vector SVG: one path for all dark modules, quiet zone included. */
export function qrToSvg(text: string, style: QrStyle, px?: number): string {
  const m = createMatrix(text);
  const total = m.size + QUIET_ZONE * 2;
  let d = '';
  for (let r = 0; r < m.size; r++) {
    let c = 0;
    while (c < m.size) {
      if (m.isDark(r, c)) {
        let run = 1;
        while (c + run < m.size && m.isDark(r, c + run)) run++;
        d += `M${c + QUIET_ZONE} ${r + QUIET_ZONE}h${run}v1h-${run}z`;
        c += run;
      } else c++;
    }
  }
  const dim = px ? ` width="${px}" height="${px}"` : '';
  let logo = '';
  if (style.logo) {
    const s = Math.min(style.logoScale ?? 0.2, 0.25) * total;
    const pad = s * 0.12;
    const x = (total - s) / 2;
    logo =
      `<rect x="${x - pad}" y="${x - pad}" width="${s + pad * 2}" height="${s + pad * 2}" rx="${s * 0.12}" fill="${esc(style.bg)}"/>` +
      `<image href="${esc(style.logo)}" x="${x}" y="${x}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${dim} shape-rendering="crispEdges" role="img" aria-label="QR code">` +
    `<rect width="${total}" height="${total}" fill="${esc(style.bg)}"/>` +
    `<path d="${d}" fill="${esc(style.fg)}"/>${logo}</svg>`
  );
}

/** Renders the SVG to a PNG blob at an exact pixel size (default 2048 for print). */
export async function qrToPngBlob(text: string, style: QrStyle, px = 2048): Promise<Blob> {
  const svg = qrToSvg(text, style, px);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('QR render failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, px, px);
    return await new Promise<Blob>((res, rej) =>
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Reads a user-picked logo file as a data URI (stays in the browser, never uploaded). */
export function fileToDataUri(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(file);
  });
}
