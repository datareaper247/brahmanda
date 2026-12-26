export type Route =
  | { page: 'home' }
  | { page: 'world'; id: string; params: Record<string, string> }
  | { page: 'journey'; stop: number }
  | { page: 'entry'; id: string }
  | { page: 'threads' }
  | { page: 'thread'; id: string; step: number }
  | { page: 'sayings' }
  | { page: 'library' }
  | { page: 'circle'; step: number }
  | { page: 'traditions'; params: Record<string, string> }
  | { page: 'tradition'; id: string }
  | { page: 'compare'; ids: string[]; params: Record<string, string> };

const count = (raw: string | undefined) => Math.max(1, Math.floor(Number(raw)) || 1);
/** `?q=self`, or nothing when there is nothing to say. */
const asQuery = (params: Record<string, string>) => {
  const query = new URLSearchParams(params).toString();
  return query && `?${query}`;
};

export function parse(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [head, tail, last] = path.split('/');
  const params = Object.fromEntries(new URLSearchParams(query));
  switch (head) {
    case '':
    case undefined:
      return { page: 'home' };
    case 'journey':
      return { page: 'journey', stop: count(tail) };
    case 'circle':
      return { page: 'circle', step: count(tail) };
    case 'e':
      return { page: 'entry', id: tail ?? '' };
    case 'thread':
      return tail ? { page: 'thread', id: tail, step: count(last) } : { page: 'threads' };
    case 'sayings':
      return { page: 'sayings' };
    case 'library':
      return { page: 'library' };
    case 'traditions':
      return { page: 'traditions', params };
    case 'tradition':
      return tail ? { page: 'tradition', id: tail } : { page: 'traditions', params: {} };
    case 'compare': {
      // Some apps rewrite the plus signs in a shared link.
      const ids = (tail ?? '').split(/\+|%2B|%20|\s/i).filter(Boolean);
      return { page: 'compare', ids: [...new Set(ids)].slice(0, 4), params };
    }
    default:
      return { page: 'world', id: head, params };
  }
}

export function format(route: Route): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'journey':
      return `#/journey/${route.stop}`;
    case 'entry':
      return `#/e/${route.id}`;
    case 'threads':
      return '#/thread';
    case 'thread':
      return `#/thread/${route.id}/${route.step}`;
    case 'sayings':
      return '#/sayings';
    case 'library':
      return '#/library';
    case 'circle':
      return route.step === 1 ? '#/circle' : `#/circle/${route.step}`;
    case 'traditions':
      return `#/traditions${asQuery(route.params)}`;
    case 'tradition':
      return `#/tradition/${route.id}`;
    case 'compare':
      return `#/compare${route.ids.length ? `/${route.ids.join('+')}` : ''}${asQuery(route.params)}`;
    case 'world':
      return `#/${route.id}${asQuery(route.params)}`;
  }
}
