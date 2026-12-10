import { useEffect } from 'react';
import { useNavigate } from 'react-router';

const PRIMARY_BUTTON = 0;
const serverPrefixes = ['/api/', '/cdn-cgi/'] as const;

export function useLinkNavigation(): void {
  const navigate = useNavigate();
  useEffect(() => {
    const follow = (event: MouseEvent): void => {
      const target = routedPath(event);
      if (target == null) {
        return;
      }
      event.preventDefault();
      void navigate(target);
    };
    document.addEventListener('click', follow);
    return () => {
      document.removeEventListener('click', follow);
    };
  }, [navigate]);
}

function routedPath(event: MouseEvent): string | null {
  if (
    event.defaultPrevented ||
    event.button !== PRIMARY_BUTTON ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  ) {
    return null;
  }
  const link = event.target.closest('a[href]');
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute('download')) {
    return null;
  }
  if (link.target.length > 0 && link.target !== '_self') {
    return null;
  }
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) {
    return null;
  }
  if (serverPrefixes.some((prefix) => url.pathname.startsWith(prefix))) {
    return null;
  }
  if (
    url.pathname === window.location.pathname &&
    url.search === window.location.search &&
    url.hash.length > 0
  ) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
