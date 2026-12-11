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

test('the language switch sits at the top right, above the slip', async () => {
  for (const viewport of [{ width: 1280, height: 900 }, { width: 375, height: 760 }]) {
    const { context, page } = await open({ viewport });
    const toggle = await page.locator('header.topbar .lang-toggle').boundingBox();
    const slip = await page.locator('.slip').boundingBox();
    assert.ok(toggle.y + toggle.height <= slip.y, `${viewport.width}px: switch overlaps the slip`);
    assert.ok(toggle.y < 40, `${viewport.width}px: switch is ${Math.round(toggle.y)}px from the top`);
    assert.ok(Math.abs(toggle.x + toggle.width - (slip.x + slip.width)) <= 10, `${viewport.width}px: switch is not on the right edge`);
    await context.close();
  }
});

test('the name, positioning and about text sit in the main landmark', async () => {
  const { context, page } = await open();
  for (const sel of ['h1', '.positioning', '.intro']) {
    assert.equal(await page.locator(`main ${sel}`).count(), 1, `${sel} is outside <main>`);
  }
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
  await page.getByRole('button', { name: '한국어' }).click();
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
  assert.match(await page.title(), /소프트웨어 엔지니어/);
  assert.equal(await page.getByRole('heading', { name: '만든 것들' }).isVisible(), true);
  assert.equal(await page.getByRole('heading', { name: "Things I've made" }).isVisible(), false);
  await page.reload();
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
  await page.getByRole('button', { name: 'English' }).click();
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  await context.close();
});

test('the language switch says which language is on', async () => {
  const { context, page } = await open();
  const pressed = async (name) => page.getByRole('button', { name }).getAttribute('aria-pressed');
  assert.equal(await pressed('English'), 'true');
  assert.equal(await pressed('한국어'), 'false');
  await page.getByRole('button', { name: '한국어' }).click();
  assert.equal(await pressed('English'), 'false');
  assert.equal(await pressed('한국어'), 'true');
  await context.close();
});

test('the seal lands again on a language change, and stays still with reduced motion', async () => {
  const moving = await open();
  const seal = moving.page.locator('.seal');
  const stamps = () => moving.page.evaluate(() => window.__stamps);
  await moving.page.evaluate(() => {
    window.__stamps = 0;
    document.querySelector('.seal').addEventListener('animationstart', () => { window.__stamps += 1; });
  });
  assert.equal(await seal.evaluate((e) => getComputedStyle(e).animationName), 'none', 'still on load');
  await moving.page.getByRole('button', { name: 'English' }).click();
  await moving.page.waitForTimeout(100);
  assert.equal(await stamps(), 0, 'pressing the language already on does not restamp');
  await moving.page.getByRole('button', { name: '한국어' }).click();
  assert.notEqual(await seal.evaluate((e) => getComputedStyle(e).animationName), 'none');
  await moving.page.waitForTimeout(400);
  await moving.page.getByRole('button', { name: 'English' }).click();
  await moving.page.waitForTimeout(100);
  assert.equal(await stamps(), 2, 'switching back lands the seal again');
  await moving.context.close();
  const still = await open({ reducedMotion: 'reduce' });
  await still.page.getByRole('button', { name: '한국어' }).click();
  assert.equal(await still.page.locator('.seal').evaluate((e) => getComputedStyle(e).animationName), 'none');
  await still.context.close();
});

test('the type is the site\'s own Plex subsets, in both weights, served from this site', async () => {
  const { context, page } = await open({ locale: 'ko-KR' });
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family.replace(/"/g, '')} ${f.weight}`));
  for (const face of ['Slip Sans KR 400', 'Slip Sans KR 600', 'Slip Mono 400']) {
    assert.ok(loaded.includes(face), `${face} not loaded: ${loaded.join(', ')}`);
  }
  await context.close();
});

test('the colophon states what the page does and does not do', async () => {
  const { context, page } = await open();
  const facts = await page.locator('.colophon dl').innerText();
  assert.match(facts, /Trackers\s+0/);
  assert.match(facts, /Requests to other servers\s+0/);
  await context.close();
});

test('a Korean browser starts in Korean', async () => {
  const { context, page } = await open({ locale: 'ko-KR' });
  assert.equal(await page.getAttribute('html', 'lang'), 'ko');
  await context.close();
});

test('no sideways scrolling at 320px with text enlarged to 200%', async () => {
  for (const lang of ['en-US', 'ko-KR']) {
    const { context, page } = await open({ viewport: { width: 320, height: 640 }, locale: lang });
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `${lang} overflows by ${overflow}px`);
    const toggle = await page.locator('.lang-toggle').boundingBox();
    assert.ok(toggle.x + toggle.width <= 320.5, `${lang} language switch sticks out of the page`);
    await context.close();
  }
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
    document.querySelectorAll('details').forEach((d) => { d.open = true; });
    const pick = ['.slip h1', '.role span', '.lang-toggle [aria-pressed="true"]', '.lang-toggle [aria-pressed="false"]', '.positioning span', '.intro p', '.contact a', '.note span', '.p-object span', '.p-name', '.p-line span', '.project p', '.project dt span', '.r-sub', '.r-row span', '.writing-list a', '.writing-list time', '.when', '.timeline h3 + p', '.colophon dt span', '.colophon dd', '.colophon a', '.made h2 span'];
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

test('projects open to show what each app does and its object', async () => {
  const { context, page } = await open();
  const first = page.locator('.project').first();
  assert.equal(await first.locator('.p-body').isVisible(), false);
  await first.locator('summary').click();
  assert.equal(await first.locator('.p-body').isVisible(), true);
  assert.equal(await first.locator('.artifact').isVisible(), true);
  await context.close();
});

test('with reduced motion the opened object does not move', async () => {
  const { context, page } = await open({ reducedMotion: 'reduce' });
  await page.locator('.project summary').first().click();
  assert.equal(await page.locator('.project .artifact').first().evaluate((e) => getComputedStyle(e).animationName), 'none');
  await context.close();
});
