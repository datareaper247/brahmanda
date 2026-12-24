export type Route =
  | { page: 'home' }
  | { page: 'world'; id: string; params: Record<string, string> }
  | { page: 'journey'; stop: number };

export function parse(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [head, tail] = path.split('/');
  if (!head) return { page: 'home' };
  if (head === 'journey')
    return { page: 'journey', stop: Math.max(1, Math.floor(Number(tail)) || 1) };
  return { page: 'world', id: head, params: Object.fromEntries(new URLSearchParams(query)) };
}

export function format(route: Route): string {
  if (route.page === 'home') return '#/';
  if (route.page === 'journey') return `#/journey/${route.stop}`;
  const query = new URLSearchParams(route.params).toString();
  return `#/${route.id}${query ? `?${query}` : ''}`;
}
