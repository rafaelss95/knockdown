import type { GroupBid } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { BadgeTone } from '#source/client/design-system/badge';
import { formatMoney } from '#source/client/format';
import { BidProgressStatus } from '#source/domain/bid';

export function bidTone(progressStatus: BidProgressStatus): BadgeTone {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
    case BidProgressStatus.WITHDRAWN:
      return BadgeTone.DANGER;
    case BidProgressStatus.PLANNED:
      return BadgeTone.WARNING;
    case BidProgressStatus.PLACED:
    case BidProgressStatus.WON:
      return BadgeTone.SUCCESS;
  }
}

export function myShareText(item: GroupBid): string {
  if (!item.isInDeal) {
    return copy.deal.outsideDeal;
  }
  return item.myShareInCents == null
    ? copy.verdict.calculationPending
    : formatMoney(item.myShareInCents);
}
