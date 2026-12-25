export type Route =
  | { page: 'home' }
  | { page: 'world'; id: string; params: Record<string, string> }
  | { page: 'journey'; stop: number }
  | { page: 'entry'; id: string }
  | { page: 'threads' }
  | { page: 'thread'; id: string; step: number }
  | { page: 'sayings' }
  | { page: 'library' }
  | { page: 'circle'; step: number };

const count = (raw: string | undefined) => Math.max(1, Math.floor(Number(raw)) || 1);

export function parse(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [head, tail, last] = path.split('/');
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
    default:
      return { page: 'world', id: head, params: Object.fromEntries(new URLSearchParams(query)) };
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
    case 'world': {
      const query = new URLSearchParams(route.params).toString();
      return `#/${route.id}${query ? `?${query}` : ''}`;
    }
  }
}
