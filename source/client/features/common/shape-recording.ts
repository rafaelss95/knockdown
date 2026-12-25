import { useContext, useLayoutEffect } from 'react';
import { saveLocally } from '#source/client/design-system/save-locally';
import { measuredShape } from '#source/client/design-system/skeleton-measure';
import { isSmallScreen } from '#source/client/design-system/view-preference';
import {
  RouteShapeContext,
  shapeKey,
  storedShape,
} from '#source/client/features/common/route-skeleton';

const CONTENT_SELECTOR = '#content';

export function useShapeRecording(view: unknown): void {
  const route = useContext(RouteShapeContext);
  useLayoutEffect(() => {
    if (view == null || route == null) {
      return;
    }
    const record = (): void => {
      const page = document.querySelector(CONTENT_SELECTOR);
      const key = shapeKey(route, isSmallScreen());
      if (page != null) {
        const shape = measuredShape(page, { ...route.shape, ...storedShape(key) });
        saveLocally(key, JSON.stringify(shape));
      }
    };
    record();
    return record;
  }, [route, view]);
}
