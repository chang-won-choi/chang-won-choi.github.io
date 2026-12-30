// Turns posts/*.md into plain HTML pages in site/writing/<slug>/ and lists them on the home page.
// The site still ships no framework and no build step: run `npm run post`, commit the HTML, deploy.
// Only posts whose front matter says `draft: false` are written. Everything else stays in posts/.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Marked } from 'marked';

const SITE_URL = 'https://chang-won-choi.github.io';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const START = '<!-- writing:start -->';
const END = '<!-- writing:end -->';
const MARKERS = /<!-- writing:start -->[\s\S]*?<!-- writing:end -->/;

/** HTML-escapes text for element content and double-quoted attributes. */
export function escape(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function parseValue(raw) {
  const value = raw.trim();
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value.startsWith('[') && value.endsWith(']')) {
    return value.slice(1, -1).split(',').map((item) => item.trim()).filter(Boolean);
  }
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1).replace(/\\"/g, '"');
  return value;
}

/** Splits a post into its front matter (a small YAML subset) and its Markdown body. Folded values are skipped. */
export function parseFrontMatter(source) {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source);
  if (!match) throw new Error('Post has no front matter (--- block at the top).');
  const meta = {};
  const lines = match[1].split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const pair = /^([A-Za-z_]+):\s*(.*)$/.exec(lines[i]);
    if (!pair) continue;
    const [, key, raw] = pair;
    if (raw.trim() === '>' || raw.trim() === '|') {
      while (i + 1 < lines.length && /^\s+/.test(lines[i + 1])) i += 1; // notes for the author, not for the page
      continue;
    }
    meta[key] = parseValue(raw);
  }
  return { meta, body: source.slice(match[0].length) };
}

/** "2026-12-receipt-to-video.md" -> "receipt-to-video". */
export function slugFromFile(file) {
  return file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-/, '');
}

/** Posts marked `draft: false`, newest first. A post with no draft line is not published. */
export function publishable(posts) {
  return posts.filter((post) => post.meta.draft === false).sort((a, b) => String(b.meta.date).localeCompare(String(a.meta.date)));
}

function formatDate(day, short = false) {
  const [year, month, date] = String(day).split('-').map(Number);
  const name = MONTHS[month - 1];
  return `${date} ${short ? name.slice(0, 3) : name} ${year}`;
}

/** Markdown to HTML. Any h1 left in the body becomes an h2, so the post title stays the page's only h1. */
function toHtml(markdown) {
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const level = Math.max(depth, 2);
        return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`;
      },
    },
  });
  return marked.parse(markdown);
}

/** The full page for one post. Plain HTML, the shared stylesheet, no scripts. */
export function renderPost({ slug, meta, html }) {
  const title = escape(meta.title);
  const description = escape(meta.summary ?? meta.title);
  const date = escape(meta.date);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Chang Won Choi</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#1f5548">
  <link rel="icon" href="../../assets/favicon.svg" type="image/svg+xml">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${SITE_URL}/writing/${escape(slug)}/">
  <meta property="og:image" content="${SITE_URL}/assets/og.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="../../styles.css">
</head>
<body class="post-page">
  <a class="skip" href="#post">Skip to the post</a>

  <div class="page">
  <header class="post-bar">
    <a class="home-link" href="../../">Chang Won Choi</a>
  </header>

  <main id="post">
    <article class="post">
      <header class="post-head">
        <p class="post-date"><time datetime="${date}">${formatDate(meta.date)}</time></p>
        <h1>${title}</h1>
      </header>
${html}
    </article>
  </main>

  <footer class="foot">
    <p class="foot-mail"><a href="mailto:cchang0705@gmail.com">cchang0705@gmail.com</a></p>
    <ul class="foot-links">
      <li><a href="https://github.com/chang-won-choi">GitHub</a></li>
      <li><a href="https://www.linkedin.com/in/changwon-choi">LinkedIn</a></li>
    </ul>
    <p class="foot-small">This page has no trackers and loads nothing from other servers.</p>
  </footer>
  </div>
</body>
</html>
`;
}

/** One list item per post for the home page. */
export function renderList(posts) {
  return posts
    .map((post) => `        <li><a href="writing/${escape(post.slug)}/">${escape(post.meta.title)}</a> <time datetime="${escape(post.meta.date)}">${formatDate(post.meta.date, true)}</time></li>`)
    .join('\n');
}

/** Puts the list between the markers on the home page. */
export function replaceList(page, list) {
  if (!MARKERS.test(page)) throw new Error(`Home page is missing the ${START} … ${END} markers.`);
  return page.replace(MARKERS, `${START}\n${list}\n${END}`);
}

/** Writes every published post and refreshes the home page list. Returns the slugs written. */
export function build({ postsDir, siteDir }) {
  const posts = readdirSync(postsDir)
    .filter((file) => file.endsWith('.md') && file !== 'README.md')
    .map((file) => ({ slug: slugFromFile(file), ...parseFrontMatter(readFileSync(join(postsDir, file), 'utf8')) }));
  const published = publishable(posts);
  for (const post of published) {
    const dir = join(siteDir, 'writing', post.slug);
    mkdirSync(dir, { recursive: true });
    // The page header already shows the title, so a leading "# Title" line in the body is dropped.
    const body = post.body.replace(/^\s*# [^\n]*\n/, '');
    writeFileSync(join(dir, 'index.html'), renderPost({ slug: post.slug, meta: post.meta, html: toHtml(body) }));
  }
  const indexPath = join(siteDir, 'index.html');
  writeFileSync(indexPath, replaceList(readFileSync(indexPath, 'utf8'), renderList(published)));
  return published.map((post) => post.slug);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const written = build({ postsDir: join(root, 'posts'), siteDir: join(root, 'site') });
  process.stdout.write(`Wrote ${written.length} post(s): ${written.join(', ') || 'none'}\n`);
}
