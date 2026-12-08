// The post builder: Markdown in posts/ becomes plain HTML pages in site/writing/, and the home page lists them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseFrontMatter, slugFromFile, publishable, renderPost, renderList, replaceList, build } from '../scripts/post.mjs';

const POST = `---
title: "Ink & paper: <one> test"
date: 2026-12-05
draft: false
tags: [web, testing]
summary: "A short line about it."
notes: >
  Folded text the builder ignores.
  Second line.
---

# Ink & paper

Body with \`code\`.

# Later section
`;

test('front matter: quoted title, date, booleans, tag list; folded values skipped; body kept', () => {
  // Act
  const { meta, body } = parseFrontMatter(POST);

  // Assert
  assert.equal(meta.title, 'Ink & paper: <one> test');
  assert.equal(meta.date, '2026-12-05');
  assert.equal(meta.draft, false);
  assert.deepEqual(meta.tags, ['web', 'testing']);
  assert.equal(meta.summary, 'A short line about it.');
  assert.equal(meta.notes, undefined);
  assert.match(body, /^# Ink & paper/m);
});

test('front matter: a file without it is refused with its reason', () => {
  assert.throws(() => parseFrontMatter('# No front matter'), /front matter/);
});

test('slug drops the month prefix and the extension', () => {
  assert.equal(slugFromFile('2026-12-receipt-to-video.md'), 'receipt-to-video');
  assert.equal(slugFromFile('plain-name.md'), 'plain-name');
});

test('only posts marked draft: false are published, newest first', () => {
  // Arrange
  const posts = [
    { slug: 'old', meta: { draft: false, date: '2026-12-01' } },
    { slug: 'draft', meta: { draft: true, date: '2026-12-09' } },
    { slug: 'unset', meta: { date: '2026-12-09' } },
    { slug: 'new', meta: { draft: false, date: '2026-12-08' } },
  ];

  // Act / Assert
  assert.deepEqual(publishable(posts).map((p) => p.slug), ['new', 'old']);
});

test('a post page escapes its title, links the shared stylesheet, and dates itself', () => {
  // Arrange
  const { meta } = parseFrontMatter(POST);

  // Act
  const html = renderPost({ slug: 'ink', meta, html: '<p>Body</p>' });

  // Assert
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<title>Ink &amp; paper: &lt;one&gt; test · Chang Won Choi<\/title>/);
  assert.match(html, /<h1>Ink &amp; paper: &lt;one&gt; test<\/h1>/);
  assert.match(html, /href="\.\.\/\.\.\/styles\.css"/);
  assert.match(html, /href="\.\.\/\.\.\/"/);
  assert.match(html, /<time datetime="2026-12-05">5 December 2026<\/time>/);
  assert.match(html, /<meta name="description" content="A short line about it\.">/);
  assert.match(html, /<p>Body<\/p>/);
  assert.doesNotMatch(html, /<script/);
});

test('the list has one item per post with a relative link and the date', () => {
  // Act
  const html = renderList([{ slug: 'ink', meta: { title: 'A & B', date: '2026-12-05' } }]);

  // Assert
  assert.match(html, /<a href="writing\/ink\/">A &amp; B<\/a>/);
  assert.match(html, /<time datetime="2026-12-05">5 Dec 2026<\/time>/);
});

test('the home page list is replaced between its markers, and missing markers are an error', () => {
  // Arrange
  const page = 'a<!-- writing:start -->old<!-- writing:end -->b';

  // Act / Assert
  assert.equal(replaceList(page, 'NEW'), 'a<!-- writing:start -->\nNEW\n<!-- writing:end -->b');
  assert.throws(() => replaceList('no markers', 'NEW'), /writing:start/);
});

test('build drops the body’s leading title heading, writes published posts with one h1, skips drafts, and refreshes the list', () => {
  // Arrange
  const root = mkdtempSync(join(tmpdir(), 'posts-'));
  const postsDir = join(root, 'posts');
  const siteDir = join(root, 'site');
  mkdirSync(postsDir);
  mkdirSync(siteDir);
  writeFileSync(join(postsDir, '2026-12-ink.md'), POST);
  writeFileSync(join(postsDir, '2026-12-secret.md'), POST.replace('draft: false', 'draft: true'));
  writeFileSync(join(postsDir, 'README.md'), '# Not a post');
  writeFileSync(join(siteDir, 'index.html'), '<ul><!-- writing:start --><!-- writing:end --></ul>');

  // Act
  const written = build({ postsDir, siteDir });

  // Assert
  assert.deepEqual(written, ['ink']);
  const page = readFileSync(join(siteDir, 'writing/ink/index.html'), 'utf8');
  assert.equal(page.match(/<h1\b/g).length, 1);
  assert.doesNotMatch(page, /<h2>Ink &amp; paper<\/h2>/);
  assert.match(page, /<h2>Later section<\/h2>/);
  assert.match(page, /<code>code<\/code>/);
  assert.equal(existsSync(join(siteDir, 'writing/secret')), false);
  assert.match(readFileSync(join(siteDir, 'index.html'), 'utf8'), /writing\/ink\//);
});
