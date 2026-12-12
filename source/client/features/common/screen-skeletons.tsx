import type { ReactNode } from 'react';
import {
  ListSkeleton,
  ScreenSkeleton,
  SkeletonSection,
  SkeletonVariant,
} from '#source/client/design-system/skeleton';
import { ListView, storedListView } from '#source/client/design-system/view-preference';

export const LOTS_SCREEN = 'lots';
const LOTS_COLUMN_COUNT = 5;
const LOTS_ROW_COUNT = 6;
const lotsSections = [SkeletonSection.PANEL, SkeletonSection.TOOLBAR] as const;
const lotSections = [SkeletonSection.TABS] as const;

export function BidsSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={6} rowCount={5} variant={SkeletonVariant.TABLE} />;
}

export function DossierSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={2} rowCount={6} variant={SkeletonVariant.FORM} />;
}

export function GroupSimulationSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={2} rowCount={4} variant={SkeletonVariant.FORM} />;
}

export function GroupsSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={1} rowCount={3} variant={SkeletonVariant.TABLE} />;
}

export function HomeSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={4} rowCount={5} variant={SkeletonVariant.TABLE} />;
}

export function ImportsSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={4} rowCount={4} variant={SkeletonVariant.TABLE} />;
}

export function LotSkeleton(): ReactNode {
  return (
    <ScreenSkeleton
      columnCount={3}
      hasActions
      hasBreadcrumb
      hasDetails
      hasSubtitle={false}
      rowCount={4}
      sections={lotSections}
      variant={SkeletonVariant.COLUMNS}
    />
  );
}

export function LotsListSkeleton(props: LotsListSkeletonProps): ReactNode {
  return (
    <ListSkeleton
      columnCount={LOTS_COLUMN_COUNT}
      rowCount={LOTS_ROW_COUNT}
      variant={listSkeletonVariant(props.view)}
    />
  );
}

export function LotsSkeleton(): ReactNode {
  return (
    <ScreenSkeleton
      columnCount={LOTS_COLUMN_COUNT}
      rowCount={LOTS_ROW_COUNT}
      sections={lotsSections}
      variant={listSkeletonVariant(storedListView(LOTS_SCREEN))}
    />
  );
}

export function NewLotSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={2} rowCount={6} variant={SkeletonVariant.FORM} />;
}

export function ReadingSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={1} rowCount={6} variant={SkeletonVariant.FORM} />;
}

export function MembersSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={2} rowCount={6} variant={SkeletonVariant.FORM} />;
}

export function OnboardingSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={3} rowCount={3} variant={SkeletonVariant.FORM} />;
}

export function PipelineSkeleton(): ReactNode {
  return <ScreenSkeleton columnCount={4} rowCount={4} variant={SkeletonVariant.TABLE} />;
}

function listSkeletonVariant(view: ListView): SkeletonVariant {
  switch (view) {
    case ListView.CARDS:
      return SkeletonVariant.CARDS;
    case ListView.TABLE:
      return SkeletonVariant.TABLE;
  }
}

type LotsListSkeletonProps = {
  view: ListView;
};
