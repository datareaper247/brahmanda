import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import hymns from '../src/atlas/entries/vedic-hymns.json' with { type: 'json' };
import type { Entry, Realm, Relation } from '../src/atlas/types';
import { relationWords } from '../src/atlas/types';
import { reviewFor } from '../src/review';
import type { Family, Teacher, Tie, Tradition } from '../src/traditions/types';
import { questions, tieWords } from '../src/traditions/types';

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

function readTraditions(root: string) {
  const dir = join(root, 'src/traditions/data');
  const json = <T>(file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as T;
  const parts = readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== 'families.json')
    .map((f) => json<{ traditions: Tradition[]; ties: Tie[] }>(f));
  return {
    families: json<Family[]>('families.json'),
    questions,
    traditions: parts.flatMap((p) => p.traditions),
    ties: parts.flatMap((p) => p.ties),
  };
}

type Traditions = ReturnType<typeof readTraditions>;

const css = `:root{color-scheme:dark}body{max-width:38rem;margin:0 auto;padding:2rem 1.25rem 4rem;background:#0b0a10;color:#f1e9da;font:1.125rem/1.6 Georgia,serif}a{color:#f2b632}h1{font-weight:400;font-size:2.4rem;line-height:1.15;margin:.3rem 0}h2{font-weight:400;margin-top:2rem}.sutra{font-size:1.4rem;line-height:1.4;color:#ffdf9c}.dim{color:#b9b1a8;font-size:1rem}blockquote{margin:0;font-size:1.25rem;white-space:pre-line}li{margin:.35rem 0}`;

function review(path: string, context?: 'passage') {
  const { label, report, log } = reviewFor(path, context);
  return `<p class="dim"><span>${escape(label)}</span> · <a href="${escape(report)}" rel="noreferrer" aria-label="Something wrong? Report this ${context ?? 'page'}">Something wrong?</a> · <a href="${escape(log)}" rel="noreferrer">Correction log</a><br>Reports are public and require a GitHub account.</p>`;
}

function page(title: string, about: string, path: string, header: string, body: string) {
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
<link rel="icon" href="${'../'.repeat(path.split('/').length - 1)}icon.svg" type="image/svg+xml">
<style>${css}</style>
</head>
<body>
<header>
${header}
${review(path)}
</header>
${body}
</body>
</html>
`;
}

function entryPage(entry: Entry, atlas: Atlas, { traditions }: Traditions) {
  const path = `read/${entry.id}.html`;
  const name = (id: string) => atlas.entries.find((e) => e.id === id)!.name;
  const ties = atlas.relations.flatMap((r) => {
    if (r.from !== entry.id && r.to !== entry.id) return [];
    const outward = r.from === entry.id;
    const other = outward ? r.to : r.from;
    return `<li>${relationWords[r.type][outward ? 0 : 1]} <a href="./${other}.html">${escape(name(other))}</a>${r.note ? `. ${escape(r.note)}` : ''}</li>`;
  });
  const holders = traditions.filter((t) => t.entries.includes(entry.id));
  const p = entry.passage;
  const passage = p
    ? `<h2>The passage</h2>${p.original ? `<blockquote lang="${p.lang ?? 'sa'}">${escape(p.original)}</blockquote>` : ''}${p.translit ? `<p lang="${p.lang ?? 'sa'}-Latn"><em>${escape(p.translit)}</em></p>` : ''}<p>${escape(p.english)}</p><p class="dim"><a href="${escape(p.url)}">${escape(p.locus)}</a>. ${p.translator === 'ours' ? 'Our translation' : `Translated by ${escape(p.translator)}`}.</p>`
    : '';
  const realm = atlas.realms.find((r) => r.id === entry.realm)!;
  const header = `<p class="dim"><a href="../#/e/${entry.id}">Open this in the 3D atlas</a> · <a href="./index.html">All entries</a></p>
<h1>${escape(entry.name)}</h1>
${entry.native ? `<p class="dim" lang="${entry.lang ?? 'sa'}">${escape(entry.native)}</p>` : ''}
<p class="dim">${[realm.name, entry.when]
    .filter(Boolean)
    .map((x) => escape(x!))
    .join(' · ')}</p>`;
  const body = `<p class="sutra">${escape(entry.sutra)}</p>
<p class="dim">Our own line, not a quotation.</p>
${entry.gloss.map((g) => `<p>${escape(g)}</p>`).join('\n')}
${entry.dispute ? `<h2>In dispute</h2><p>${escape(entry.dispute)}</p>` : ''}
${passage}
${p ? review(path, 'passage') : ''}
<h2>Threads from here</h2><ul>${ties.join('')}</ul>
${holders.length ? `<h2>Traditions it belongs to</h2><ul>${holders.map((t) => `<li><a href="./traditions/${t.id}.html">${escape(t.name)}</a>. ${escape(t.line)}</li>`).join('')}</ul>` : ''}
<h2>Read further</h2><ul>${entry.sources.map((s) => `<li><a href="${escape(s.url)}">${escape(s.label)}</a></li>`).join('')}</ul>`;
  return page(entry.name, entry.sutra, path, header, body);
}

function indexPage(atlas: Atlas) {
  const hymnIds = new Set(hymns.map((e) => e.id));
  const list = (entries: Entry[]) =>
    `<ul>${entries.map((e) => `<li><a href="./${e.id}.html">${escape(e.name)}</a>. ${escape(e.sutra)}</li>`).join('')}</ul>`;
  const selected = atlas.entries.filter((e) => hymnIds.has(e.id));
  const heading = `<h2 id="vedic-hymns">${selected.length} Vedic hymns and passages</h2>`;
  const realms = atlas.realms
    .map((r) => {
      const here = atlas.entries.filter((e) => e.realm === r.id && !hymnIds.has(e.id));
      return `<h2>${escape(r.name)}</h2><p class="dim">${escape(r.about)}</p>${list(here)}`;
    })
    .join('\n');
  return page(
    'All entries',
    'Every entry in the atlas, as plain pages.',
    'read/index.html',
    `<p class="dim"><a href="../">Brahmāṇḍa, the 3D atlas</a> · <a href="./traditions/index.html">All traditions</a></p><h1>All entries</h1>`,
    `${heading}${list(selected)}\n${realms}`,
  );
}

function traditionPage(t: Tradition, all: Traditions, atlas: Atlas) {
  const link = (id: string) =>
    `<a href="./${id}.html">${escape(all.traditions.find((x) => x.id === id)!.name)}</a>`;
  const entryLink = (id: string, name = atlas.entries.find((e) => e.id === id)!.name) =>
    `<a href="../${id}.html">${escape(name)}</a>`;
  const outside = (s: { label: string; url: string }) =>
    `<a href="${escape(s.url)}">${escape(s.label)}</a>`;
  const people = (title: string, list: Teacher[]) =>
    list.length
      ? `<h2>${title}</h2><ul>${list.map((x) => `<li>${x.entry ? entryLink(x.entry, x.name) : escape(x.name)}${x.when ? `. ${escape(x.when)}` : ''}</li>`).join('')}</ul>`
      : '';
  const branches = all.traditions.filter((x) => x.within === t.id);
  const eight = (Object.keys(questions) as (keyof typeof questions)[]).map((q) => {
    const a = t.answers[q];
    const cited = a?.sources.map((i) => `<a href="#source-${i + 1}">[${i + 1}]</a>`).join(' ');
    return `<h3>${questions[q]}</h3><p>${a ? `${escape(a.text)} ${cited}` : 'The sources we read don’t say.'}</p>`;
  });
  const ties = all.ties.flatMap((tie) => {
    if (tie.from !== t.id && tie.to !== t.id) return [];
    const outward = tie.from === t.id;
    return `<li>${tieWords[tie.type][outward ? 0 : 1]} ${link(outward ? tie.to : tie.from)}. ${escape(tie.note)} <span class="dim">(${tie.sources.map(outside).join(', ')})</span></li>`;
  });
  const families = [t.family, ...(t.also ?? [])].map(
    (id) => all.families.find((f) => f.id === id)!.name,
  );
  const header = `<p class="dim"><a href="../../#/tradition/${t.id}">Open this in the 3D atlas</a> · <a href="./index.html">All traditions</a></p>
<h1>${escape(t.name)}</h1>
${t.native ? `<p class="dim" lang="${t.lang ?? 'sa'}">${escape(t.native)}</p>` : ''}
<p class="dim">${escape(families.join(', '))}</p>
<p class="dim">${escape(t.when)}<br>${escape(t.where)}</p>
${t.within ? `<p class="dim">A branch of ${link(t.within)}</p>` : ''}
${branches.length ? `<p class="dim">Its branches here: ${branches.map((x) => link(x.id)).join(', ')}</p>` : ''}`;
  const body = `<p class="sutra">${escape(t.line)}</p>
<p class="dim">Our own line, not a quotation.</p>
${t.account.map((p) => `<p>${escape(p)}</p>`).join('\n')}
${t.dispute ? `<h2>In dispute</h2><p>${escape(t.dispute)}</p>` : ''}
<h2>Eight questions</h2>${eight.join('\n')}
<h2>What its people do</h2><p>${escape(t.practice)}</p>
${people('Teachers', t.teachers)}
${people('Books', t.texts)}
${ties.length ? `<h2>Among the others</h2><ul>${ties.join('')}</ul>` : ''}
${t.entries.length ? `<h2>In the net</h2><ul>${t.entries.map((id) => `<li>${entryLink(id)}</li>`).join('')}</ul>` : ''}
<h2>Sources</h2><ol>${t.sources.map((s, i) => `<li id="source-${i + 1}">${outside(s)}</li>`).join('')}</ol>`;
  return page(t.name, t.line, `read/traditions/${t.id}.html`, header, body);
}

function traditionIndex({ families, traditions }: Traditions) {
  const body = families
    .map((f) => {
      const here = traditions.filter((t) => t.family === f.id);
      return `<h2>${escape(f.name)}</h2><p class="dim">${escape(f.about)}</p><ul>${here.map((t) => `<li><a href="./${t.id}.html">${escape(t.name)}</a>. ${escape(t.line)}</li>`).join('')}</ul>`;
    })
    .join('\n');
  return page(
    'All traditions',
    'Every tradition in the atlas, each asked the same eight questions, as plain pages.',
    'read/traditions/index.html',
    `<p class="dim"><a href="../../#/traditions">Brahmāṇḍa, the 3D atlas</a> · <a href="../index.html">All entries</a></p><h1>All traditions</h1>`,
    body,
  );
}

/** Writes each entry and tradition as a plain page, for readers without WebGL and for search engines. */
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
      const all = readTraditions(root);
      const emit = (fileName: string, source: string) =>
        this.emitFile({ type: 'asset', fileName, source });
      for (const e of atlas.entries) emit(`read/${e.id}.html`, entryPage(e, atlas, all));
      emit('read/index.html', indexPage(atlas));
      emit('atlas.json', JSON.stringify({ licence: 'CC BY-SA 4.0', ...atlas }));
      for (const t of all.traditions)
        emit(`read/traditions/${t.id}.html`, traditionPage(t, all, atlas));
      emit('read/traditions/index.html', traditionIndex(all));
      emit('traditions.json', JSON.stringify({ licence: 'CC BY-SA 4.0', ...all }));
      const urls = [
        '',
        'read/index.html',
        ...atlas.entries.map((e) => `read/${e.id}.html`),
        'read/traditions/index.html',
        ...all.traditions.map((t) => `read/traditions/${t.id}.html`),
      ];
      emit(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>\n`,
      );
    },
  };
}
