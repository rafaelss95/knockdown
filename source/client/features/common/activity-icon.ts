import type { IconComponent } from '#source/client/design-system/icon';
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  DiscountIcon,
  DownloadIcon,
  FileIcon,
  FileUpIcon,
  HammerIcon,
  HistoryIcon,
  ListChecksIcon,
  MapIcon,
  NumberIcon,
  PenIcon,
  PlusIcon,
  ResetIcon,
  UsersIcon,
} from '#source/client/design-system/icon';
import { ActivityKind } from '#source/contract/shared';

export function activityIcon(kind: ActivityKind): IconComponent {
  switch (kind) {
    case ActivityKind.BID_EDITED:
    case ActivityKind.BID_RECORDED:
    case ActivityKind.BID_UNDONE:
      return HammerIcon;
    case ActivityKind.CARD_MOVED:
      return ArrowRightIcon;
    case ActivityKind.CHECKLIST_ANSWERED:
      return ListChecksIcon;
    case ActivityKind.COMPARABLE_ADDED:
    case ActivityKind.COMPARABLE_REMOVED:
      return MapIcon;
    case ActivityKind.COST_LINE_REMOVED:
    case ActivityKind.COST_LINE_SAVED:
      return NumberIcon;
    case ActivityKind.DAILY_RUN:
    case ActivityKind.LIST_CHECKED:
    case ActivityKind.LIST_IMPORTED:
      return FileUpIcon;
    case ActivityKind.DEAL_CHANGED:
    case ActivityKind.SETTINGS_CHANGED:
      return UsersIcon;
    case ActivityKind.DEBT_RECORDED:
    case ActivityKind.DEBT_REMOVED:
      return AlertIcon;
    case ActivityKind.DOCUMENTS_CHANGED:
    case ActivityKind.RECORD_READ:
      return FileIcon;
    case ActivityKind.LOT_ARCHIVED:
      return DownloadIcon;
    case ActivityKind.LOT_CHANGED:
      return PenIcon;
    case ActivityKind.LOT_CREATED:
      return PlusIcon;
    case ActivityKind.LOT_RESTORED:
      return ResetIcon;
    case ActivityKind.REVIEW_RECORDED:
    case ActivityKind.VOTE_CAST:
      return CheckIcon;
    case ActivityKind.SALE_TERMS_CHANGED:
    case ActivityKind.SALE_TERMS_CHECKED:
      return HistoryIcon;
    case ActivityKind.SCENARIO_CHANGED:
      return DiscountIcon;
  }
}
