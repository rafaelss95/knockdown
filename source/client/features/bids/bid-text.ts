import type { GroupBid } from '#source/contract/shared';
import { Tone } from '#source/client/design-system/tone';
import { formatMoney } from '#source/client/format';
import { screenCopy } from '#source/client/texts/screen-copy';
import { BidProgressStatus } from '#source/domain/bid';

export function bidTone(progressStatus: BidProgressStatus): Tone {
  switch (progressStatus) {
    case BidProgressStatus.LOST:
    case BidProgressStatus.OUTBID:
      return Tone.DANGER;
    case BidProgressStatus.PLACED:
      return Tone.SUCCESS;
    case BidProgressStatus.PLANNED:
      return Tone.WARNING;
    case BidProgressStatus.WITHDRAWN:
      return Tone.DANGER;
    case BidProgressStatus.WON:
      return Tone.SUCCESS;
  }
}

export function myShareText(item: GroupBid): string {
  if (!item.isInDeal) {
    return screenCopy.deal.outsideDeal;
  }
  return item.myShareInCents == null
    ? screenCopy.verdict.calculationPending
    : formatMoney(item.myShareInCents);
}
