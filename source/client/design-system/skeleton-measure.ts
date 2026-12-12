import type { SkeletonShape } from '#source/client/design-system/skeleton';
import { SkeletonVariant } from '#source/client/design-system/skeleton';

const MAXIMUM_SHOWN_COUNT = 8;

export function measuredShape(page: ParentNode, fallback: SkeletonShape): SkeletonShape {
  const [header] = shownElements(page, '.page-header');
  const list = isListVariant(fallback.variant) ? measuredList(page) : null;
  return { ...fallback, ...list, ...(header == null ? null : measuredHeader(header)) };
}

function measuredHeader(header: Element): HeaderShape {
  return {
    hasActions: header.querySelector('.page-actions') != null,
    hasBreadcrumb: header.querySelector('.breadcrumb') != null,
    hasDetails: header.querySelector('.page-details') != null,
    hasSubtitle: header.querySelector('.page-subtitle') != null,
  };
}

function measuredList(page: ParentNode): ListShape | null {
  const rowCount = shownElements(page, '.sheet-row').length;
  if (rowCount > 0) {
    return {
      columnCount: shownCount(shownElements(page, '.sheet-column-head').length),
      rowCount: shownCount(rowCount),
      variant: SkeletonVariant.TABLE,
    };
  }
  const cardCount = shownElements(page, '.data-card').length;
  if (cardCount > 0) {
    return { rowCount: shownCount(cardCount), variant: SkeletonVariant.CARDS };
  }
  return null;
}

function shownElements(page: ParentNode, selector: string): readonly Element[] {
  return [...page.querySelectorAll(selector)].filter(
    (element) => element.closest('.skeleton') == null,
  );
}

function shownCount(count: number): number {
  return Math.min(Math.max(count, 1), MAXIMUM_SHOWN_COUNT);
}

function isListVariant(variant: SkeletonVariant): boolean {
  switch (variant) {
    case SkeletonVariant.CARDS:
    case SkeletonVariant.TABLE:
      return true;
    case SkeletonVariant.COLUMNS:
    case SkeletonVariant.FORM:
      return false;
  }
}

type HeaderShape = {
  readonly hasActions: boolean;
  readonly hasBreadcrumb: boolean;
  readonly hasDetails: boolean;
  readonly hasSubtitle: boolean;
};

type ListShape = {
  readonly columnCount?: number;
  readonly rowCount: number;
  readonly variant: SkeletonVariant;
};
