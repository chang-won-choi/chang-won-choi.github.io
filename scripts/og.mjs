// Renders the 1200x630 share image from the live hero: node scripts/og.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const server = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, locale: 'en-US' });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.addStyleTag({
  content: `.made,.writing,.history,.colophon,.note,.lang-toggle,.intro,.contact{display:none!important}
  body{display:grid;place-items:center;min-height:630px}.page{padding:0;width:1000px;max-width:none}
  .slip h1{font-size:2.75rem}.role{font-size:1.375rem}.positioning{font-size:2rem;max-width:none;margin-top:2.25rem}
  .slip-body{padding:3rem 3.5rem 2.5rem}.slip-stub{justify-content:flex-end;padding:1.25rem 3.5rem}.seal{width:9rem}`,
});
await page.evaluate(() => document.fonts.ready); // Shoot in the site's own type, not a fallback.
await page.screenshot({ path: new URL('../site/assets/og.png', import.meta.url).pathname });
await browser.close();
server.close();
console.log('wrote site/assets/og.png');
