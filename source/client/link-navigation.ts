import { useEffect } from 'react';
import { useNavigate } from '#source/client/navigate';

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
      navigate(target);
    };
    document.addEventListener('click', follow);
    return (): void => {
      document.removeEventListener('click', follow);
    };
  }, [navigate]);
}

function routedPath(event: MouseEvent): string | null {
  const link = isPlainClick(event) ? pressedLink(event.target) : null;
  if (link == null) {
    return null;
  }
  const url = new URL(link.href, location.href);
  return url.origin !== location.origin || isServerPath(url) || isJumpInPage(url)
    ? null
    : `${url.pathname}${url.search}${url.hash}`;
}

function isPlainClick(event: MouseEvent): boolean {
  const hasModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  return !event.defaultPrevented && event.button === PRIMARY_BUTTON && !hasModifier;
}

function pressedLink(target: EventTarget | null): HTMLAnchorElement | null {
  const link = target instanceof Element ? target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute('download')) {
    return null;
  }
  return link.target.length === 0 || link.target === '_self' ? link : null;
}

function isServerPath(url: URL): boolean {
  return serverPrefixes.some((prefix) => url.pathname.startsWith(prefix));
}

function isJumpInPage(url: URL): boolean {
  const isSamePage = url.pathname === location.pathname && url.search === location.search;
  return isSamePage && url.hash.length > 0;
}
