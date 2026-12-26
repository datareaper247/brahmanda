#!/usr/bin/env python3
"""Builds public/rigveda/*.json for the Ṛgveda reader.

Usage: python3 -I tools/import-rigveda.py DIR   (needs openpyxl)

DIR holds these downloads (see docs/sources.md for licences):
  zurich.xlsx     https://zenodo.org/records/21527084  (accented pāda text)
  sa_hymns.json   {page title: wikitext} for the 1,028 sa.wikisource hymn pages
  griffith.json   {page title: wikitext} for en.wikisource "The Hymns of the Rigveda/Book n/Hymn m"
  pages.json      {page title: wikitext} for the DjVu pages those hymns transclude
  vw/             unzipped https://zenodo.org/records/4601264  (hymn addressees)
"""
import collections, glob, html, json, os, re, sys
import openpyxl

src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'rigveda')
os.makedirs(out, exist_ok=True)
load = lambda n: json.load(open(os.path.join(src, n), encoding='utf-8'))
sa, griffith, pages = load('sa_hymns.json'), load('griffith.json'), load('pages.json')

# Accented pādas, the reference for what verses exist.
hymns = collections.defaultdict(lambda: collections.defaultdict(dict))
sheet = openpyxl.load_workbook(os.path.join(src, 'zurich.xlsx'), read_only=True).active
for row in sheet.iter_rows(min_row=2, values_only=True):
    if row[0]:
        b, h, v = map(int, row[0].split('.'))
        hymns[b, h][v].setdefault(row[1], row[2])

deity = {}
for path in sorted(glob.glob(os.path.join(src, 'vw', '*', 'rv_book_*.tei'))):
    text = open(path, encoding='utf-8').read()
    for b, h, block in re.findall(r'xml:id="b(\d+)_h(\d+)"[^>]*type="hymn">(.*?)type="stanza"', text, re.S):
        m = re.search(r'type="addressee">.*?<p xml:lang="eng">(.*?)</p>', block, re.S)
        deity[int(b), int(h)] = html.unescape(m.group(1).strip()) if m else ''

# Verses whose number is missing in the transcription, so they run into the one before.
SWALLOWED = {(5, 55): 8, (9, 7): 9, (10, 48): 7, (10, 132): 5}

DIGITS = str.maketrans('०१२३४५६७८९', '0123456789')
NATIVE = str.maketrans('0123456789', '०१२३४५६७८९')

def clean(t):
    t = html.unescape(t)
    t = re.sub(r'<ref[^>]*/>|<ref[^>]*>.*?</ref>', '', t, flags=re.S)
    t = re.sub(r'<[^>]+>', '', t)
    t = re.sub(r'\{\{(?:sc|larger|gap)\|([^{}]*)\}\}', r'\1', t)
    t = re.sub(r'\{\{[^{}]*\}\}', '', t)
    t = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', t)
    return t.replace("''", '')

def devanagari(title):
    page = sa.get(title, '')
    verses = {}
    # Some pages add a later story in a second poem; the hymn is the first.
    for poem in re.findall(r'<poem>(.*?)</poem>', page, re.S):
        parts = re.split(r'(?:॥|।।)\s*([०-९0-9]+)\s*(?:॥|।।)', clean(poem))
        for a, n in zip(parts[::2], parts[1::2]):
            # Drop editors' links and stray marks left in the wikitext.
            a = re.sub(r'\[https?://[^\]]*\]|\(\.\.\.\)|[*$!]', '', a)
            verses.setdefault(int(n.translate(DIGITS)), re.sub(r'^ॐ\s*', '', a.strip()))
    note = re.search(r'\|\s*notes\s*=(.*?)\n(?:\}\}|\|)', page, re.S)
    note = re.sub(r'\s+', ' ', clean(note.group(1))).strip(' .।') if note else ''
    return verses, note

def transcluded(page):
    m = re.search(r'<pages index="([^"]+)" include="(\d+)(?:-(\d+))?"[^>]*?(?:from|to)section="([^"]+)"', page)
    if not m:
        return None
    name, a, b, section = m.group(1), int(m.group(2)), int(m.group(3) or m.group(2)), m.group(4)
    # A hymn's section is tagged "HYMN 1" on one page and "hymn1" on the next.
    # A page with no tags belongs to the hymn whole.
    tag = rf'"?(?:HYMN |hymn){section.replace("hymn", "")}"?'
    parts = []
    for n in range(a, b + 1):
        page = re.sub(r'<noinclude>.*?</noinclude>', '', pages[f'Page:{name}/{n}'], flags=re.S)
        if '<section' in page:
            parts += re.findall(rf'<section begin={tag} ?/>(.*?)(?:<section end={tag} ?/>|$)', page, re.S)
        else:
            parts.append(page)
    text = '\n'.join(parts)
    text = re.sub(r'<ref[^>]*/>|<ref[^>]*>.*?</ref>', '', text, flags=re.S)
    lines = []
    for poem in re.findall(r'\{\{ppoem\|[^\n]*\n(.*?)\n?\}\}[ \t]*(?=\n|$)', text, re.S):
        for line in poem.split('\n'):
            line = line.strip()
            number = re.match(r'(\d+) <<<\s*', line)
            if number:
                lines.append(f'{number.group(1)}. {line[number.end():]}')
            elif line:
                lines.append('     ' + line)
    text = '\n'.join(lines)
    return text

def english(b, h, count):
    # Griffith prints the eleven Vālakhilya hymns (8.49–59) after the rest of book 8.
    n = h - 11 if b == 8 and h >= 60 else h + 44 if b == 8 and h >= 49 else h
    page = html.unescape(griffith.get(f'The Hymns of the Rigveda/Book {b}/Hymn {n}', ''))
    body = transcluded(page)
    if body is None:
        body = re.sub(r'\{\{header.*?\n\}\}', '', page, flags=re.S)
    body = clean(body).replace('}}', '')
    # Scanning slips in the transcription: a digit for "I", a bracket for "l".
    body = re.sub(r'(?<=[ ,])1 (?=[a-z])', 'I ', body).replace(']owing', 'lowing')
    chunks, preamble = [], []
    for line in body.split('\n'):
        m = re.match(r'^\s*[:*]*\s*(\d+)(?:\s*[.,]|§)?\s+(.*)', line)
        if m:
            chunks.append((int(m.group(1)), [m.group(2).strip()]))
        elif line.strip() and line.strip() not in ('{{', '}}'):
            (chunks[-1][1] if chunks else preamble).append(line.strip().lstrip(':* '))
    # A note in brackets is the transcriber's, not a verse.
    preamble = [line for line in preamble if not line.startswith('(')]
    if preamble and (not chunks or chunks[0][0] != 1):
        chunks.insert(0, (1, preamble))
    if (b, h) in SWALLOWED:
        v = SWALLOWED[b, h]
        at = next(i for i, c in enumerate(chunks) if c[0] == v - 1)
        lines = chunks[at][1]
        chunks[at : at + 1] = [(v - 1, lines[: len(lines) // 2]), (v, lines[len(lines) // 2 :])]
    # When every verse is there, order is more reliable than the transcribed numbers.
    if len(chunks) == count:
        chunks = [(i + 1, lines) for i, (_, lines) in enumerate(chunks)]
    return {k: re.sub(r'\s+', ' ', ' '.join(v)).strip(" '") for k, v in chunks}

index, missing = [], []
books = collections.defaultdict(list)
for (b, h) in sorted(hymns):
    padas = hymns[b, h]
    title = f'ऋग्वेदः सूक्तं {str(b).translate(NATIVE)}.{str(h).translate(NATIVE)}'
    deva, heading = devanagari(title)
    n = len(padas)
    eng = english(b, h, n)
    paired = n > 1 and len(eng) == (n + 1) // 2 and b == 1 and 65 <= h <= 70
    verses = []
    for v in range(1, n + 1):
        e = (eng.get((v + 1) // 2) if v % 2 else None) if paired else eng.get(v)
        verse = {'d': deva[v], 'p': [padas[v][k] for k in sorted(padas[v])]}
        if e:
            verse['e'] = e
        elif not paired:
            missing.append(f'{b}.{h}.{v}')
        verses.append(verse)
    hymn = {'h': h, 'deity': deity.get((b, h), ''), 'heading': heading, 'v': verses}
    if paired:
        hymn['paired'] = True
    books[b].append(hymn)
    index.append([b, h, n, hymn['deity'], heading, verses[0]['p'][0]])

def dump(name, data):
    with open(os.path.join(out, name), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))

for b, data in books.items():
    dump(f'book-{b}.json', data)
dump('index.json', index)
print(len(index), 'hymns,', sum(r[2] for r in index), 'verses;', len(missing), 'without English:', ' '.join(missing))
