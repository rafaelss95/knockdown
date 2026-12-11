import type { GroupBid } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { BadgeTone } from '#source/client/design-system/badge';
import { formatMoney } from '#source/client/format';
import { BidStatus } from '#source/domain/bid';

export function bidTone(status: BidStatus): BadgeTone {
  switch (status) {
    case BidStatus.LOST:
    case BidStatus.OUTBID:
    case BidStatus.WITHDRAWN:
      return BadgeTone.DANGER;
    case BidStatus.PLANNED:
      return BadgeTone.WARNING;
    case BidStatus.PLACED:
    case BidStatus.WON:
      return BadgeTone.SUCCESS;
  }
}

export function myShareText(item: GroupBid): string {
  if (!item.isInDeal) {
    return copy.outsideDeal;
  }
  return item.myShareInCents == null ? copy.calculationPending : formatMoney(item.myShareInCents);
}
