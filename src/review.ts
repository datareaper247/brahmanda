/** Public source checks, shared by the atlas, readers and static HTML build. */
export type Review =
  | { status: 'unreviewed' }
  | { status: 'reader-checked'; readers: number; date: string; issue: number }
  | { status: 'disputed' | 'corrected'; issue: number };

const site = 'https://datareaper247.github.io/brahmanda/';
const issues = 'https://github.com/datareaper247/brahmanda/issues';

// Keys are content paths, not page visits. Remove the record after a material edit.
const records: ReadonlyMap<string, Review> = new Map();

function contentKey(path: string) {
  return path
    .replace(/^read\/traditions\/index\.html$/, '#/traditions')
    .replace(/^read\/traditions\/([\w-]+)\.html$/, '#/tradition/$1')
    .replace(/^read\/(?!index\.html$)([\w-]+)\.html$/, '#/e/$1');
}

function labelFor(record: Review | undefined) {
  if (!record || record.status === 'unreviewed') return 'Not yet reviewed';
  if (!Number.isSafeInteger(record.issue) || record.issue < 1) return 'Not yet reviewed';
  if (record.status === 'reader-checked') {
    const { readers, date } = record;
    if (!Number.isInteger(readers) || readers < 3 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return 'Not yet reviewed';
    }
    const timestamp = Date.parse(date);
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
      return 'Not yet reviewed';
    }
    return `Reader checked · ${readers} readers · ${date}`;
  }
  return record.status === 'corrected' ? 'Corrected' : 'Disputed';
}

/** Pass a path from validated content, never a browser location or a search field. */
export function reviewFor(path: string, context?: string, review?: Review) {
  // Only the comparison controls have useful public query parameters.
  const [base = '', query] = path.split('?');
  const params = new URLSearchParams();
  if (base.startsWith('#/compare')) {
    const values = new URLSearchParams(query);
    for (const key of ['q', 'family']) {
      const value = values.get(key);
      if (value && /^[a-z-]+$/.test(value)) params.set(key, value);
    }
  }
  const link = base + (params.size ? `?${params}` : '');
  const where = site + link + (context ? ` · ${context}` : '');
  const key = contentKey(link) + (context ? ` · ${context}` : '');
  const record = review ?? records.get(key);
  const label = labelFor(record);
  const issue = record && 'issue' in record && label !== 'Not yet reviewed' && record.issue;
  return {
    label,
    report: `${issues}/new?template=correction.yml&where=${encodeURIComponent(where)}`,
    log: issue ? `${issues}/${issue}` : `${issues}?q=label%3Acorrection`,
  };
}
