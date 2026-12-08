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

test('English by default, one h1, every image has a name', async () => {
  const { context, page } = await open();
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.equal(await page.locator('h1').count(), 1);
  assert.equal(await page.locator('h1').innerText(), 'Chang Won Choi');
  const unnamed = await page.$$eval('[role="img"], img', (els) => els.filter((e) => !e.getAttribute('aria-label') && !e.getAttribute('alt')).length);
  assert.equal(unnamed, 0);
  await context.close();
});

test('every English line has a Korean twin', async () => {
  const { context, page } = await open();
  const orphans = await page.$$eval('body [lang="en"]', (els) =>
    els.filter((e) => e.nextElementSibling?.getAttribute('lang') !== 'ko').map((e) => e.textContent.trim().slice(0, 40)),
  );
  assert.deepEqual(orphans, []);
  await context.close();
});

test('toggle switches to Korean and remembers it', async () => {
  const { context, page } = await open();
  await page.getByRole('button', { name: '한국어로 보기' }).click();
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
  assert.match(await page.title(), /소프트웨어 엔지니어/);
  assert.equal(await page.getByText('개인 시간에 만든 것들').isVisible(), true);
  assert.equal(await page.getByText("What I've made on my own time").isVisible(), false);
  await page.reload();
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
  await page.getByRole('button', { name: 'View in English' }).click();
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  await context.close();
});

test('a Korean browser starts in Korean', async () => {
  const { context, page } = await open({ locale: 'ko-KR' });
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
  await context.close();
});

test('no sideways scrolling on a small phone', async () => {
  for (const lang of ['en-US', 'ko-KR']) {
    const { context, page } = await open({ viewport: { width: 320, height: 640 }, locale: lang });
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
    const pick = ['.intro p', '.intro p + p', '.made-note span', '.project dt span', '.when', '.foot-mail a', '.ticket h1', '.tagline span', '.admit span', '.serial', '.ticket-stub a', '.r-sub', '.r-row span', '.writing-note span', '.writing-list a', '.writing-list time'];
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

test('the passport stamp lands once it scrolls into view', async () => {
  const { context, page } = await open();
  const stamp = page.locator('.stamp:not(.stamp-old)');
  assert.equal(await stamp.evaluate((e) => e.classList.contains('is-down')), false);
  await stamp.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.stamp:not(.stamp-old)').classList.contains('is-down'));
  await context.close();
});

test('with reduced motion the stamp is already down', async () => {
  const { context, page } = await open({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('.stamp:not(.stamp-old)').evaluate((e) => e.classList.contains('is-down')), true);
  await context.close();
});
