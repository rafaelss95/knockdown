import { useEffect } from 'react';
import { pageTitle } from '#source/client/copy.ts';

export function usePageTitle(title: string | null): void {
  useEffect(() => {
    if (title != null) {
      document.title = pageTitle(title);
    }
  }, [title]);
}
