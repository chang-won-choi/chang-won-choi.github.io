// Screenshots for review: node scripts/shoot.mjs <outDir>
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const out = process.argv[2] ?? 'shots';
const server = await startServer();
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const shots = [
  { name: 'desktop-en', viewport: { width: 1280, height: 900 }, locale: 'en-US', full: true },
  { name: 'desktop-ko', viewport: { width: 1280, height: 900 }, locale: 'ko-KR', full: true },
  { name: 'mobile-en', viewport: { width: 390, height: 844 }, locale: 'en-US', full: true },
];
for (const s of shots) {
  const page = await browser.newPage({ viewport: s.viewport, locale: s.locale, deviceScaleFactor: 1 });
  await page.goto(url);
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${out}/${s.name}.png`, fullPage: s.full });
  await page.close();
}
await browser.close();
server.close();
console.log('saved to', out);
