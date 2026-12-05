// Static checks on the page source: studio rules (no selling, stay out of the employer's field),
// no outside resources, and every local file the page points to exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SITE = new URL('../site/', import.meta.url).pathname;
const html = readFileSync(join(SITE, 'index.html'), 'utf8');
const css = readFileSync(join(SITE, 'styles.css'), 'utf8');
const js = readFileSync(join(SITE, 'main.js'), 'utf8');
const text = html.replace(/<[^>]+>/g, ' ');

test('copy has no prices, paid tiers or upsells (G1)', () => {
  assert.doesNotMatch(text, /\b(pro|premium|subscribe|subscription|pricing|price|upgrade|free trial)\b|\$\d|프리미엄|구독|요금/i);
});

test("copy stays out of the employer's field (G4)", () => {
  assert.doesNotMatch(text, /logistic|warehouse|supply chain|inventory|\bSAP\b|\bERP\b|freight|shipping|물류|창고|재고/i);
});

test('page loads no scripts, styles, fonts or images from other servers', () => {
  const loads = [...html.matchAll(/<(?:script|link|img|source|iframe)\b[^>]*\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(loads.length > 0);
  for (const url of loads) assert.doesNotMatch(url, /^(https?:)?\/\//, `outside resource: ${url}`);
  assert.doesNotMatch(css, /@import|url\(\s*['"]?(https?:)?\/\//, 'CSS must not pull outside files');
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon|WebSocket/, 'script must not talk to a server');
});

test('no trackers or analytics', () => {
  assert.doesNotMatch(html + js, /gtag|google-analytics|googletagmanager|plausible|umami|segment|mixpanel|amplitude|hotjar/i);
});

test('every local file the page references exists', () => {
  const refs = [...html.matchAll(/\b(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]);
  for (const ref of refs) assert.ok(existsSync(join(SITE, ref)), `missing ${ref}`);
});

test('outbound links go only to the owner’s own profiles and mail', () => {
  const links = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('#'));
  const allowed = [/^mailto:cchang0705@gmail\.com$/, /^https:\/\/github\.com\/chang-won-choi$/, /^https:\/\/www\.linkedin\.com\/in\/changwon-choi$/];
  for (const url of links) assert.ok(allowed.some((r) => r.test(url)), `unexpected link: ${url}`);
});

test('open graph image and favicon are present', () => {
  assert.match(html, /property="og:image" content="https:\/\/chang-won-choi\.github\.io\/assets\/og\.png"/);
  assert.ok(existsSync(join(SITE, 'assets/og.png')), 'run npm run og');
  assert.ok(existsSync(join(SITE, 'assets/favicon.svg')));
  assert.ok(existsSync(join(SITE, '.nojekyll')));
});
