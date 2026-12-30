// The page in a real browser: languages, privacy, layout, contrast, motion.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from '../scripts/serve.mjs';

let server, browser, url;

before(async () => {
  server = await startServer();
  url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function open(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-US', ...options });
  const page = await context.newPage();
  const outside = [];
  const errors = [];
  page.on('request', (r) => { if (!r.url().startsWith(url)) outside.push(r.url()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  return { context, page, outside, errors };
}

test('loads with no outside requests and no errors', async () => {
  const { context, page, outside, errors } = await open();
  await page.mouse.wheel(0, 6000);
  await page.waitForTimeout(300);
  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
  await context.close();
});

test('the name, positioning and about text sit in the main landmark', async () => {
  const { context, page } = await open();
  for (const sel of ['h1', '.positioning', '.intro']) {
    assert.equal(await page.locator(`main ${sel}`).count(), 1, `${sel} is outside <main>`);
  }
  await context.close();
});

test('the page is in English only, with no language switch', async () => {
  const { context, page } = await open({ locale: 'ko-KR' });
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.equal(await page.locator('[lang]:not(html)').count(), 0);
  assert.equal(await page.locator('[data-lang], .lang-toggle').count(), 0);
  const hangul = await page.evaluate(() => /\p{Script=Hangul}/u.test(document.documentElement.outerHTML));
  assert.equal(hangul, false);
  await context.close();
});

test('one h1, every image has a name', async () => {
  const { context, page } = await open();
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.equal(await page.locator('h1').count(), 1);
  assert.equal(await page.locator('h1').innerText(), 'Chang Won Choi');
  const unnamed = await page.$$eval('[role="img"], img', (els) => els.filter((e) => !e.getAttribute('aria-label') && !e.getAttribute('alt')).length);
  assert.equal(unnamed, 0);
  await context.close();
});

test('the type is the site\'s own Plex subsets, in both weights, served from this site', async () => {
  const { context, page } = await open();
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/"/g, '')} ${f.weight}`));
  for (const face of ['Slip Sans 400', 'Slip Sans 600', 'Slip Mono 400']) {
    assert.ok(loaded.includes(face), `${face} not loaded: ${loaded.join(', ')}`);
  }
  await context.close();
});

test('no sideways scrolling at 320px with text enlarged to 200%', async () => {
  {
    const lang = 'en-US';
    const { context, page } = await open({ viewport: { width: 320, height: 640 } });
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `${lang} overflows by ${overflow}px`);
    await context.close();
  }
});

test('no sideways scrolling on a small phone', async () => {
  {
    const lang = 'en-US';
    const { context, page } = await open({ viewport: { width: 320, height: 640 } });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `${lang} overflows by ${overflow}px`);
    await context.close();
  }
});

function luminance([r, g, b]) {
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function ratio(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('posts: one h1, nothing from elsewhere, no errors, and AA contrast on the paper', async () => {
  const { context, page, outside, errors } = await open();
  const seen = new Set();
  for (const slug of ['data-that-cant-be-lost', 'accessibility-as-a-test']) {
    await page.goto(`${url}writing/${slug}/`);
    assert.equal(await page.locator('h1').count(), 1, slug);
    const pairs = await page.evaluate(() => {
      const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
      const bgOf = (el) => {
        for (let n = el; n; n = n.parentElement) {
          const c = getComputedStyle(n).backgroundColor;
          if (c && !c.endsWith(', 0)') && c !== 'transparent') return rgb(c);
        }
        return rgb(getComputedStyle(document.body).backgroundColor);
      };
      const pick = ['.post p', '.post-date', '.post h1', '.post h2', '.post pre code', '.post p code', '.post blockquote p', '.post td', '.post th', '.home-link', '.foot-small'];
      return pick
        .map((sel) => [sel, document.querySelector(sel)])
        .filter(([, el]) => el)
        .map(([sel, el]) => ({ sel, fg: rgb(getComputedStyle(el).color), bg: bgOf(el) }));
    });
    for (const { sel, fg, bg } of pairs) {
      seen.add(sel);
      const r = ratio(fg, bg);
      assert.ok(r >= 4.5, `${slug} ${sel} contrast ${r.toFixed(2)}`);
    }
  }
  assert.equal(seen.size, 11, `every post element was checked somewhere: ${[...seen].join(', ')}`);
  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
  await context.close();
});

test('text meets WCAG AA contrast', async () => {
  const { context, page } = await open();
  const pairs = await page.evaluate(() => {
    const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    const bgOf = (el) => {
      for (let n = el; n; n = n.parentElement) {
        const c = getComputedStyle(n).backgroundColor;
        if (c && !c.endsWith(', 0)') && c !== 'transparent') return rgb(c);
      }
      return rgb(getComputedStyle(document.body).backgroundColor);
    };
    document.querySelectorAll('details').forEach((d) => { d.open = true; });
    const pick = ['.slip h1', '.role', '.positioning', '.intro p', '.contact a', '.note', '.p-name', '.p-line', '.made .note', '.project summary', '.p-body p', '.project dt', '.project dd', '.oss a', '.oss p', '.r-sub', '.r-row span', '.writing-list a', '.writing-list time', '.when', '.timeline h3 + p', '.colophon p', '.colophon a', '.colophon-updated', '.made h2'];
    return pick.map((sel) => {
      const el = document.querySelector(sel);
      return { sel, fg: rgb(getComputedStyle(el).color), bg: bgOf(el) };
    });
  });
  for (const { sel, fg, bg } of pairs) {
    const r = ratio(fg, bg);
    assert.ok(r >= 4.5, `${sel} contrast ${r.toFixed(2)}`);
  }
  await context.close();
});

test('every project shows its object at once and opens to explain itself', async () => {
  const { context, page } = await open();
  assert.equal(await page.locator('.project .artifact:visible').count(), 4);
  const first = page.locator('.project').first();
  assert.equal(await first.locator('.p-body').isVisible(), false);
  await first.locator('summary').click();
  assert.equal(await first.locator('.p-body').isVisible(), true);
  await context.close();
});

test('each project button says which project it belongs to', async () => {
  const { context, page } = await open();
  const names = await page.locator('.project summary').allInnerTexts();
  assert.equal(new Set(names).size, 4, names.join(', '));
  await context.close();
});

test('the home page and the posts share the same mat and paper', async () => {
  const { context, page } = await open();
  const look = (sheet) => page.evaluate((s) => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector(s)).backgroundColor], sheet);
  const home = await look('.slip');
  await page.goto(`${url}writing/audit-scrolls-back/`);
  assert.deepEqual(await look('.post'), home);
  await context.close();
});
