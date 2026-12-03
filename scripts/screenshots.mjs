// Visual + responsive check. Usage: npm run build && node scripts/screenshots.mjs [outDir]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'screenshots';
mkdirSync(out, { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--port', '4174', '--host', '127.0.0.1'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const base = 'http://127.0.0.1:4174/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_BIN ?? '/usr/bin/google-chrome', args: ['--no-sandbox'], headless: 'new' });
let failed = false;
try {
  // 1. responsive: no horizontal overflow at common widths
  for (const w of [320, 360, 390, 768, 1024, 1440]) {
    const p = await browser.newPage();
    await p.setViewport({ width: w, height: 900, deviceScaleFactor: 1 });
    for (const url of [base, base + '#/owner']) {
      await p.goto(url, { waitUntil: 'networkidle0' });
      const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      console.log(`width ${w} ${url.endsWith('owner') ? 'owner' : 'pay  '} overflow=${o}px`);
      if (o > 1) failed = true;
    }
    await p.close();
  }
  const shot = async (name, url, vp, dark = false, full = true) => {
    const p = await browser.newPage();
    await p.setViewport({ ...vp, deviceScaleFactor: 2 });
    await p.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }]);
    await p.goto(url, { waitUntil: 'networkidle0' });
    await p.screenshot({ path: `${out}/${name}.png`, fullPage: full });
    await p.close();
  };
  await shot('pay-mobile', base + '?amount=250', { width: 390, height: 844 });
  await shot('pay-mobile-dark', base + '?amount=250', { width: 390, height: 844 }, true);
  await shot('pay-mobile-en', base + '?lang=en', { width: 390, height: 844 });
  await shot('pay-desktop', base, { width: 1280, height: 900 });
  await shot('owner-desktop', base + '#/owner', { width: 1280, height: 900 });
  // 2. posters: three templates, rendered at print size, plus PDF
  for (const [tpl, label] of [['minimal', 'minimal'], ['dark', 'dark'], ['branded', 'branded']]) {
    const p = await browser.newPage();
    await p.setViewport({ width: 900, height: 1200, deviceScaleFactor: 2 });
    await p.goto(base + '#/owner', { waitUntil: 'networkidle0' });
    await p.select('#tp', tpl);
    await p.click('input[type=checkbox]');
    await p.emulateMediaType('print');
    await p.pdf({ path: `${out}/poster-${label}-a4.pdf`, preferCSSPageSize: true, printBackground: true });
    await p.close();
  }
} finally {
  await browser.close();
  server.kill();
}
if (failed) { console.error('Horizontal overflow detected'); process.exit(1); }
