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
    const stored = localStorage.getItem(key);
    return stored == null ? null : shapeFrom(JSON.parse(stored));
  } catch {
    return null;
  }
}

function shapeFrom(value: unknown): Partial<SkeletonShape> | null {
  if (typeof value !== 'object' || value == null) {
    return null;
  }
  const record: SavedRecord = Object.fromEntries(Object.entries(value));
  return {
    ...savedCounts(record),
    ...savedFlags(record),
    ...savedSections(record.sections),
    ...savedVariant(record.variant),
  };
}

function savedCounts(record: SavedRecord): Partial<SkeletonShape> {
  const shape: Partial<SkeletonShape> = {};
  for (const name of ['columnCount', 'rowCount'] as const) {
    const count = record[name];
    if (typeof count === 'number' && Number.isInteger(count) && count > 0) {
      shape[name] = count;
    }
  }
  return shape;
}

function savedFlags(record: SavedRecord): Partial<SkeletonShape> {
  const shape: Partial<SkeletonShape> = {};
  for (const name of ['hasActions', 'hasBreadcrumb', 'hasDetails', 'hasSubtitle'] as const) {
    const flag = record[name];
    if (typeof flag === 'boolean') {
      shape[name] = flag;
    }
  }
  return shape;
}

function savedVariant(variant: unknown): Partial<SkeletonShape> {
  const known = typeof variant === 'string' ? enumValue(skeletonVariants, variant) : null;
  return known == null ? {} : { variant: known };
}

function savedSections(sections: unknown): Partial<SkeletonShape> {
  if (!Array.isArray(sections)) {
    return {};
  }
  const items: ReadonlyArray<unknown> = sections;
  const known = items.flatMap((section) => {
    const found = typeof section === 'string' ? enumValue(skeletonSections, section) : null;
    return found == null ? [] : [found];
  });
  return known.length === items.length ? { sections: known } : {};
}

export type RouteShape = {
  listScreen?: ListScreen | undefined;
  path: string;
  shape: SkeletonShape;
};

type RouteListSkeletonProps = { view: ListView };

type SavedRecord = Readonly<Record<string, unknown>>;
