import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import type { Entry, Realm, Relation } from '../src/atlas/types';
import { relationWords } from '../src/atlas/types';

const SITE = 'https://datareaper247.github.io/brahmanda/';

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function readAtlas(root: string) {
  const dir = join(root, 'src/atlas');
  const json = <T>(file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as T;
  return {
    realms: json<Realm[]>('realms.json'),
    relations: json<Relation[]>('relations.json'),
    entries: readdirSync(join(dir, 'entries'))
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => json<Entry[]>(`entries/${f}`)),
  };
}

type Atlas = ReturnType<typeof readAtlas>;

const css = `:root{color-scheme:dark}body{max-width:38rem;margin:0 auto;padding:2rem 1.25rem 4rem;background:#0b0a10;color:#f1e9da;font:1.125rem/1.6 Georgia,serif}a{color:#f2b632}h1{font-weight:400;font-size:2.4rem;line-height:1.15;margin:.3rem 0}h2{font-weight:400;margin-top:2rem}.sutra{font-size:1.4rem;line-height:1.4;color:#ffdf9c}.dim{color:#b9b1a8;font-size:1rem}blockquote{margin:0;font-size:1.25rem;white-space:pre-line}li{margin:.35rem 0}`;

function page(title: string, about: string, path: string, body: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · Brahmāṇḍa</title>
<meta name="description" content="${escape(about)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(about)}">
<meta property="og:image" content="${SITE}social.jpg">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<style>${css}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

function entryPage(entry: Entry, atlas: Atlas) {
  const name = (id: string) => atlas.entries.find((e) => e.id === id)!.name;
  const ties = atlas.relations.flatMap((r) => {
    if (r.from !== entry.id && r.to !== entry.id) return [];
    const outward = r.from === entry.id;
    const other = outward ? r.to : r.from;
    return `<li>${relationWords[r.type][outward ? 0 : 1]} <a href="./${other}.html">${escape(name(other))}</a>${r.note ? `. ${escape(r.note)}` : ''}</li>`;
  });
  const p = entry.passage;
  const passage = p
    ? `<h2>The passage</h2>${p.original ? `<blockquote lang="${p.lang ?? 'sa'}">${escape(p.original)}</blockquote>` : ''}${p.translit ? `<p lang="${p.lang ?? 'sa'}-Latn"><em>${escape(p.translit)}</em></p>` : ''}<p>${escape(p.english)}</p><p class="dim"><a href="${escape(p.url)}">${escape(p.locus)}</a>. ${p.translator === 'ours' ? 'Our translation' : `Translated by ${escape(p.translator)}`}.</p>`
    : '';
  const realm = atlas.realms.find((r) => r.id === entry.realm)!;
  const body = `<p class="dim"><a href="../#/e/${entry.id}">Open this in the 3D atlas</a> · <a href="./index.html">All entries</a></p>
<h1>${escape(entry.name)}</h1>
${entry.native ? `<p class="dim" lang="${entry.lang ?? 'sa'}">${escape(entry.native)}</p>` : ''}
<p class="dim">${[realm.name, entry.when]
    .filter(Boolean)
    .map((x) => escape(x!))
    .join(' · ')}</p>
<p class="sutra">${escape(entry.sutra)}</p>
<p class="dim">Our own line, not a quotation.</p>
${entry.gloss.map((g) => `<p>${escape(g)}</p>`).join('\n')}
${entry.dispute ? `<h2>In dispute</h2><p>${escape(entry.dispute)}</p>` : ''}
${passage}
<h2>Threads from here</h2><ul>${ties.join('')}</ul>
<h2>Read further</h2><ul>${entry.sources.map((s) => `<li><a href="${escape(s.url)}">${escape(s.label)}</a></li>`).join('')}</ul>`;
  return page(entry.name, entry.sutra, `read/${entry.id}.html`, body);
}

function indexPage(atlas: Atlas) {
  const body = atlas.realms
    .map((r) => {
      const here = atlas.entries.filter((e) => e.realm === r.id);
      return `<h2>${escape(r.name)}</h2><p class="dim">${escape(r.about)}</p><ul>${here.map((e) => `<li><a href="./${e.id}.html">${escape(e.name)}</a>. ${escape(e.sutra)}</li>`).join('')}</ul>`;
    })
    .join('\n');
  return page(
    'All entries',
    'Every entry in the atlas, as plain pages.',
    'read/index.html',
    `<p class="dim"><a href="../">Brahmāṇḍa, the 3D atlas</a></p><h1>All entries</h1>${body}`,
  );
}

/** Writes each entry as a plain page, for readers without WebGL and for search engines. */
export function plainPages(): Plugin {
  let root = '';
  return {
    name: 'plain-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root;
    },
    generateBundle() {
      const atlas = readAtlas(root);
      const emit = (fileName: string, source: string) =>
        this.emitFile({ type: 'asset', fileName, source });
      for (const e of atlas.entries) emit(`read/${e.id}.html`, entryPage(e, atlas));
      emit('read/index.html', indexPage(atlas));
      emit('atlas.json', JSON.stringify({ licence: 'CC BY-SA 4.0', ...atlas }));
      const urls = ['', 'read/index.html', ...atlas.entries.map((e) => `read/${e.id}.html`)];
      emit(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>\n`,
      );
    },
  };
}
