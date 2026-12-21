// The self-hosted fonts are subsets: they hold only the characters the pages use.
// This reads each WOFF2's cmap and fails when a page has a character the font no longer covers,
// which happens when copy changes and scripts/subset-fonts.py was not rerun.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { join } from 'node:path';

const SITE = new URL('../site/', import.meta.url).pathname;
const FONTS = join(SITE, 'assets/fonts');
const SUBSETS = ['slip-sans-400', 'slip-sans-600', 'slip-mono-400'];
const KNOWN_TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca'];
const ARBITRARY_TAG = 63;
const WOFF2_HEADER_SIZE = 48;

function readBase128(bytes, at) {
  let value = 0;
  for (let i = 0; i < 5; i += 1) {
    const byte = bytes[at + i];
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) return [value, at + i + 1];
  }
  throw new Error('bad UIntBase128');
}

// Returns the uncompressed bytes of one table from a (non-collection) WOFF2 file.
function woff2Table(file, wanted) {
  const data = readFileSync(file);
  assert.equal(data.toString('latin1', 0, 4), 'wOF2', `${file} is not WOFF2`);
  const numTables = data.readUInt16BE(12);
  const compressedSize = data.readUInt32BE(20);
  let at = WOFF2_HEADER_SIZE;
  let offset = 0;
  let found = null;
  for (let i = 0; i < numTables; i += 1) {
    const flags = data[at];
    at += 1;
    let tag = KNOWN_TAGS[flags & 0x3f];
    if ((flags & 0x3f) === ARBITRARY_TAG) {
      tag = data.toString('latin1', at, at + 4);
      at += 4;
    }
    const version = flags >> 6;
    let length;
    [length, at] = readBase128(data, at);
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    if (transformed) [length, at] = readBase128(data, at);
    if (tag === wanted) found = { offset, length };
    offset += length;
  }
  assert.ok(found, `${file} has no ${wanted} table`);
  const stream = brotliDecompressSync(data.subarray(at, at + compressedSize));
  return stream.subarray(found.offset, found.offset + found.length);
}

// Every code point the font maps, from the cmap's format 4 and format 12 subtables.
function codePoints(cmap) {
  const covered = new Set();
  const count = cmap.readUInt16BE(2);
  for (let i = 0; i < count; i += 1) {
    const sub = cmap.readUInt32BE(4 + i * 8 + 4);
    const format = cmap.readUInt16BE(sub);
    if (format === 4) {
      const segments = cmap.readUInt16BE(sub + 6) / 2;
      const ends = sub + 14;
      const starts = ends + segments * 2 + 2;
      for (let s = 0; s < segments; s += 1) {
        const end = cmap.readUInt16BE(ends + s * 2);
        const start = cmap.readUInt16BE(starts + s * 2);
        if (start === 0xffff) continue;
        for (let c = start; c <= end; c += 1) covered.add(c);
      }
    } else if (format === 12) {
      const groups = cmap.readUInt32BE(sub + 12);
      for (let g = 0; g < groups; g += 1) {
        const start = cmap.readUInt32BE(sub + 16 + g * 12);
        const end = cmap.readUInt32BE(sub + 16 + g * 12 + 4);
        for (let c = start; c <= end; c += 1) covered.add(c);
      }
    }
  }
  return covered;
}

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

// Latin letters and punctuation beyond ASCII in the pages' text (curly quotes, dashes, accented letters).
// Other scripts and emoji inside code samples fall back to system fonts on purpose.
const LATIN_EXTRA = /[\u00a0-\u024f\u2010-\u2027\u2030-\u205e]/u;
function pageExtras() {
  const text = htmlFiles(SITE).map((f) => readFileSync(f, 'utf8').replace(/<[^>]*>/g, ' ')).join('');
  return new Set([...text].filter((ch) => LATIN_EXTRA.test(ch) && !/\s/u.test(ch)));
}

function covered(name) {
  return codePoints(woff2Table(join(FONTS, `${name}.woff2`), 'cmap'));
}

test('the sans subsets cover every Latin letter and punctuation mark on the pages', () => {
  const extras = pageExtras();
  for (const name of ['slip-sans-400', 'slip-sans-600']) {
    const map = covered(name);
    const missing = [...extras].filter((ch) => !map.has(ch.codePointAt(0)));
    assert.deepEqual(missing, [], `${name} lacks ${missing.join('')}: rerun scripts/subset-fonts.py`);
  }
});

test('every subset keeps all of printable ASCII', () => {
  for (const name of SUBSETS) {
    const map = covered(name);
    for (let c = 0x20; c <= 0x7e; c += 1) assert.ok(map.has(c), `${name} lacks ${String.fromCharCode(c)}`);
  }
});

test('the subsets do not use the reserved name "Plex" as their own name', () => {
  for (const name of SUBSETS) {
    const table = woff2Table(join(FONTS, `${name}.woff2`), 'name');
    const count = table.readUInt16BE(2);
    const strings = table.readUInt16BE(4);
    let checked = 0;
    for (let i = 0; i < count; i += 1) {
      const rec = 6 + i * 12;
      const platform = table.readUInt16BE(rec);
      const nameId = table.readUInt16BE(rec + 6);
      if (platform !== 3 || ![1, 3, 4, 6, 16].includes(nameId)) continue;
      const length = table.readUInt16BE(rec + 8);
      const start = strings + table.readUInt16BE(rec + 10);
      const value = Buffer.from(table.subarray(start, start + length)).swap16().toString('utf16le');
      assert.doesNotMatch(value, /Plex/, `${name} name ${nameId} is "${value}"`);
      checked += 1;
    }
    assert.ok(checked > 0, `${name}: no Windows name records found`);
  }
});
