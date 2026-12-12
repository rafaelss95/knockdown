import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import type { SkeletonShape } from '#source/client/design-system/skeleton';
import type { ListScreen } from '#source/client/features/common/list-screen';
import {
  ListSkeleton,
  ScreenSkeleton,
  SkeletonSection,
  SkeletonVariant,
} from '#source/client/design-system/skeleton';
import {
  ListView,
  storedListView,
  useSmallScreen,
} from '#source/client/design-system/view-preference';
import { enumValue } from '#source/client/enums';

const SHAPE_STORAGE_PREFIX = 'skeleton:';
const SMALL_SCREEN_KEY = 'small';
const WIDE_SCREEN_KEY = 'wide';
const readingShape: SkeletonShape = { columnCount: 1, rowCount: 6, variant: SkeletonVariant.FORM };
const skeletonSections = Object.values(SkeletonSection);
const skeletonVariants = Object.values(SkeletonVariant);
export const RouteShapeContext = createContext<RouteShape | null>(null);

export function RouteSkeleton(): ReactNode {
  const shape = useRememberedShape();
  return (
    <ScreenSkeleton
      columnCount={shape.columnCount}
      hasActions={shape.hasActions}
      hasBreadcrumb={shape.hasBreadcrumb}
      hasDetails={shape.hasDetails}
      hasSubtitle={shape.hasSubtitle}
      rowCount={shape.rowCount}
      sections={shape.sections}
      variant={shape.variant}
    />
  );
}

export function RouteListSkeleton(props: RouteListSkeletonProps): ReactNode {
  const shape = useRememberedShape();
  return (
    <ListSkeleton
      columnCount={shape.columnCount}
      rowCount={shape.rowCount}
      variant={listVariant(props.view)}
    />
  );
}

function useRememberedShape(): SkeletonShape {
  const route = useContext(RouteShapeContext);
  const key = shapeKey(route, useSmallScreen());
  const fallback = route?.shape ?? readingShape;
  const remembered = { ...fallback, ...storedShape(key) };
  if (route?.listScreen == null) {
    return remembered;
  }
  return { ...remembered, variant: listVariant(storedListView(route.listScreen)) };
}

export function shapeKey(route: RouteShape | null, isSmall: boolean): string {
  const size = isSmall ? SMALL_SCREEN_KEY : WIDE_SCREEN_KEY;
  return `${SHAPE_STORAGE_PREFIX}${size}:${route?.path ?? ''}`;
}

function listVariant(view: ListView): SkeletonVariant {
  switch (view) {
    case ListView.CARDS:
      return SkeletonVariant.CARDS;
    case ListView.TABLE:
      return SkeletonVariant.TABLE;
  }
}

export function storedShape(key: string): Partial<SkeletonShape> | null {
  try {
    const stored = window.localStorage.getItem(key);
    return stored == null ? null : shapeFrom(JSON.parse(stored));
  } catch {
    return null;
  }
}

function shapeFrom(value: unknown): Partial<SkeletonShape> | null {
  if (typeof value !== 'object' || value == null) {
    return null;
  }
  const record: Readonly<Record<string, unknown>> = Object.fromEntries(Object.entries(value));
  const shape: Partial<SkeletonShape> = {};
  for (const name of ['columnCount', 'rowCount'] as const) {
    const count = record[name];
    if (typeof count === 'number' && Number.isInteger(count) && count > 0) {
      shape[name] = count;
    }
  }
  for (const name of ['hasActions', 'hasBreadcrumb', 'hasDetails', 'hasSubtitle'] as const) {
    const flag = record[name];
    if (typeof flag === 'boolean') {
      shape[name] = flag;
    }
  }
  const { sections, variant } = record;
  const knownVariant = typeof variant === 'string' ? enumValue(skeletonVariants, variant) : null;
  if (knownVariant != null) {
    shape.variant = knownVariant;
  }
  if (Array.isArray(sections)) {
    const items: readonly unknown[] = sections;
    const knownSections = items.flatMap((section) => {
      const known = typeof section === 'string' ? enumValue(skeletonSections, section) : null;
      return known == null ? [] : [known];
    });
    if (knownSections.length === items.length) {
      shape.sections = knownSections;
    }
  }
  return shape;
}

export type RouteShape = {
  listScreen?: ListScreen | undefined;
  path: string;
  shape: SkeletonShape;
};

type RouteListSkeletonProps = { view: ListView };
