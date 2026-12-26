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

const activityIcons: Readonly<Record<ActivityKind, IconComponent>> = {
  [ActivityKind.BID_EDITED]: HammerIcon,
  [ActivityKind.BID_RECORDED]: HammerIcon,
  [ActivityKind.BID_UNDONE]: HammerIcon,
  [ActivityKind.CARD_MOVED]: ArrowRightIcon,
  [ActivityKind.CHECKLIST_ANSWERED]: ListChecksIcon,
  [ActivityKind.COMPARABLE_ADDED]: MapIcon,
  [ActivityKind.COMPARABLE_REMOVED]: MapIcon,
  [ActivityKind.COST_LINE_REMOVED]: NumberIcon,
  [ActivityKind.COST_LINE_SAVED]: NumberIcon,
  [ActivityKind.DAILY_RUN]: FileUpIcon,
  [ActivityKind.DEAL_CHANGED]: UsersIcon,
  [ActivityKind.DEBT_RECORDED]: AlertIcon,
  [ActivityKind.DEBT_REMOVED]: AlertIcon,
  [ActivityKind.DOCUMENTS_CHANGED]: FileIcon,
  [ActivityKind.LIST_CHECKED]: FileUpIcon,
  [ActivityKind.LIST_IMPORTED]: FileUpIcon,
  [ActivityKind.LOT_ARCHIVED]: DownloadIcon,
  [ActivityKind.LOT_CHANGED]: PenIcon,
  [ActivityKind.LOT_CREATED]: PlusIcon,
  [ActivityKind.LOT_RESTORED]: ResetIcon,
  [ActivityKind.RECORD_READ]: FileIcon,
  [ActivityKind.REVIEW_RECORDED]: CheckIcon,
  [ActivityKind.SALE_TERMS_CHANGED]: HistoryIcon,
  [ActivityKind.SALE_TERMS_CHECKED]: HistoryIcon,
  [ActivityKind.SCENARIO_CHANGED]: DiscountIcon,
  [ActivityKind.SETTINGS_CHANGED]: UsersIcon,
  [ActivityKind.VOTE_CAST]: CheckIcon,
};

export function activityIcon(kind: ActivityKind): IconComponent {
  return activityIcons[kind];
}
