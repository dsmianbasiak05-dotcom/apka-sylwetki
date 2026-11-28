import { useCallback, useEffect, useState } from 'react';

export type Route =
  | { name: 'home'; tab: 'trening' | 'historia' }
  | { name: 'workout'; sessionId: string }
  | { name: 'session'; sessionId: string };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'trening' && parts[1]) return { name: 'workout', sessionId: decodeURIComponent(parts[1]) };
  if (parts[0] === 'sesja' && parts[1]) return { name: 'session', sessionId: decodeURIComponent(parts[1]) };
  if (parts[0] === 'historia') return { name: 'home', tab: 'historia' };
  return { name: 'home', tab: 'trening' };
}

export function routeToHash(r: Route): string {
  switch (r.name) {
    case 'home':
      return r.tab === 'historia' ? '#/historia' : '#/';
    case 'workout':
      return `#/trening/${encodeURIComponent(r.sessionId)}`;
    case 'session':
      return `#/sesja/${encodeURIComponent(r.sessionId)}`;
  }
}

/** Prosty router oparty o hash – trasa przetrwa odświeżenie strony. */
export function useHashRoute() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = useCallback((r: Route, replace = false) => {
    const hash = routeToHash(r);
    if (replace) {
      window.history.replaceState(null, '', hash);
      setRoute(parseHash(hash));
    } else window.location.hash = hash;
  }, []);
  return { route, navigate };
}
