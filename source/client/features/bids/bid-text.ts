import type { GroupBid } from '#source/contract/shared';
import { copy } from '#source/client/copy';
import { Tone } from '#source/client/design-system/tone';
import { formatMoney } from '#source/client/format';
import { BidProgressStatus } from '#source/domain/bid';

export function bidTone(progressStatus: BidProgressStatus): Tone {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
    case BidProgressStatus.WITHDRAWN:
      return Tone.DANGER;
    case BidProgressStatus.PLANNED:
      return Tone.WARNING;
    case BidProgressStatus.PLACED:
    case BidProgressStatus.WON:
      return Tone.SUCCESS;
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
