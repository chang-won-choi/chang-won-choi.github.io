// Renders the 1200x630 share image from the live hero: node scripts/og.mjs
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const server = await startServer();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, locale: 'en-US' });
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.addStyleTag({
  content: `.bar,.intro,.made,.history,.foot{display:none!important}
  body{display:grid;place-items:center;min-height:630px}
  main{width:1080px;padding:0}.hero{padding:0}.ticket-stub{transform:none!important}`,
});
await page.screenshot({ path: new URL('../site/assets/og.png', import.meta.url).pathname });
await browser.close();
server.close();
console.log('wrote site/assets/og.png');
