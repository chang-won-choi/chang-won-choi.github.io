// Static checks on the page source: studio rules (no selling, stay out of the employer's field),
// no outside resources, and every local file the page points to exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SITE = new URL('../site/', import.meta.url).pathname;
const html = readFileSync(join(SITE, 'index.html'), 'utf8');
const css = readFileSync(join(SITE, 'styles.css'), 'utf8');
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
  assert.doesNotMatch(html, /<script/i, 'the page has no scripts');
});

test('no trackers or analytics', () => {
  assert.doesNotMatch(html, /gtag|google-analytics|googletagmanager|plausible|umami|segment|mixpanel|amplitude|hotjar/i);
});

test('every local file the page references exists', () => {
  const refs = [...html.matchAll(/\b(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]);
  for (const ref of refs) assert.ok(existsSync(join(SITE, ref)), `missing ${ref}`);
});

test('outbound links go only to the owner’s own profiles, open-source work and mail', () => {
  // Local links (the writing list) are checked by the "every local file" test above.
  const links = [...html.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1]).filter((u) => /^(mailto:|https?:|\/\/)/.test(u));
  const allowed = [/^mailto:cchang0705@gmail\.com$/, /^https:\/\/github\.com\/chang-won-choi$/, /^https:\/\/www\.linkedin\.com\/in\/changwon-choi$/,
    /^https:\/\/www\.npmjs\.com\/package\/eslint-plugin-pressable-a11y$/, /^https:\/\/github\.com\/a-ghorbani\/pocketpal-ai\/pull\/1180$/];
  for (const url of links) assert.ok(allowed.some((r) => r.test(url)), `unexpected link: ${url}`);
});

// ---------- Posts: site/writing/<slug>/index.html, built from posts/*.md by `npm run post` ----------

const WRITING = join(SITE, 'writing');
const POSTS_SRC = new URL('../posts/', import.meta.url).pathname;
const posts = existsSync(WRITING)
  ? readdirSync(WRITING).map((slug) => ({ slug, page: readFileSync(join(WRITING, slug, 'index.html'), 'utf8') }))
  : [];
const ALLOWED_LINKS = [/^mailto:cchang0705@gmail\.com$/, /^https:\/\/github\.com\/chang-won-choi$/, /^https:\/\/www\.linkedin\.com\/in\/changwon-choi$/];
/** Posts that must show where their facts come from may link to those sources, and to nothing else. */
const SOURCE_LINKS = { 'lint-rules-on-thirteen-apps': [/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+/, /^https:\/\/reactnative\.dev\/docs\//] };
/** Prose only: code blocks quote code, which may name anything. */
const prose = (page) => page.replace(/<pre[\s\S]*?<\/pre>/g, ' ').replace(/<code>[\s\S]*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ');

test('every post page follows the home page rules: no selling, not the employer field, nothing from elsewhere', () => {
  assert.ok(posts.length > 0, 'run npm run post');
  for (const { slug, page } of posts) {
    assert.doesNotMatch(prose(page), /\b(pro|premium|subscribe|subscription|pricing|price|upgrade|free trial)\b|\$\d/i, `${slug}: G1`);
    assert.doesNotMatch(prose(page), /logistic|warehouse|supply chain|inventory|\bSAP\b|\bERP\b|freight/i, `${slug}: G4`);
    const loads = [...page.matchAll(/<(?:script|link|img|source|iframe)\b[^>]*\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    for (const load of loads) assert.doesNotMatch(load, /^(https?:)?\/\//, `${slug}: outside resource ${load}`);
    assert.doesNotMatch(page, /<script/, `${slug}: posts ship no script`);
  }
});

test('post links go only to the owner’s profiles and mail, and every local file exists', () => {
  for (const { slug, page } of posts) {
    const links = [...page.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((m) => m[1]);
    for (const link of links) {
      if (link.startsWith('#')) continue;
      if (/^(mailto:|https?:)/.test(link)) {
        assert.ok([...ALLOWED_LINKS, ...(SOURCE_LINKS[slug] ?? [])].some((r) => r.test(link)), `${slug}: unexpected link ${link}`);
        continue;
      }
      const target = join(WRITING, slug, link, link.endsWith('/') ? 'index.html' : '');
      assert.ok(existsSync(target), `${slug}: missing ${link}`);
    }
    for (const [, ref] of page.matchAll(/<link\b[^>]*href="([^"#:]+)"/g)) assert.ok(existsSync(join(WRITING, slug, ref)), `${slug}: missing ${ref}`);
  }
});

test('the home page lists exactly the post pages that exist', () => {
  const listed = [...html.matchAll(/href="writing\/([^/"]+)\/"/g)].map((m) => m[1]).sort();
  assert.deepEqual(listed, posts.map((p) => p.slug).sort());
});

test('published post sources carry no notes to the author and no working app names', () => {
  const sources = readdirSync(POSTS_SRC).filter((f) => f.endsWith('.md') && f !== 'README.md');
  for (const file of sources) {
    const source = readFileSync(join(POSTS_SRC, file), 'utf8');
    if (!/^draft: false$/m.test(source)) continue;
    assert.doesNotMatch(source, /notes_for_the_owner|unlisted:/, `${file}: author notes`);
    assert.doesNotMatch(source.replace(/`[^`]*`/g, ''), /Showkeep|Strikebook/, `${file}: working name`);
  }
});

test('open graph image and favicon are present', () => {
  assert.match(html, /property="og:image" content="https:\/\/chang-won-choi\.github\.io\/assets\/og\.png"/);
  assert.ok(existsSync(join(SITE, 'assets/og.png')), 'run npm run og');
  assert.ok(existsSync(join(SITE, 'assets/favicon.svg')));
  assert.ok(existsSync(join(SITE, '.nojekyll')));
});
