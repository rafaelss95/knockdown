import type { LotAnalysis } from '#source/application/analysis';
import type { Digest, DigestAuction, DigestLot, Opportunity } from '#source/application/ports';
import { shiftedDate } from '#source/domain/calendar';
import { isActiveColumn } from '#source/domain/funnel';
import { AUCTION_WINDOW_DAY_COUNT } from '#source/domain/sale-terms';
import { Verdict } from '#source/domain/verdict';

export function buildDigest(entries: readonly DigestEntry[], today: string): Digest {
  const lastDay = shiftedDate(today, AUCTION_WINDOW_DAY_COUNT);
  const worthwhile: DigestLot[] = [];
  const auctions: DigestAuction[] = [];
  let belowTargetCount = 0;
  for (const { analysis, opportunity } of entries) {
    if (!isActiveColumn(opportunity.funnelColumn)) {
      continue;
    }
    const { judgment } = analysis;
    switch (judgment.verdict) {
      case Verdict.AT_RISK:
      case Verdict.INCOMPLETE:
      case Verdict.LOSS:
        break;
      case Verdict.BELOW_TARGET:
        belowTargetCount += 1;
        break;
      case Verdict.WORTHWHILE:
        worthwhile.push({
          address: opportunity.lot.address,
          bidInCents: judgment.bidInCents,
          city: opportunity.lot.city,
          laterStageNumber: analysis.stageWait?.worthwhileStageNumber ?? null,
          maximumBidInCents: judgment.maximumBidInCents,
          opportunityId: opportunity.id,
          returnOnTotalCostInBasisPoints: judgment.returnOnTotalCostInBasisPoints,
        });
        break;
    }
    for (const stage of analysis.stageJudgments) {
      if (stage.startsOn > lastDay || stage.judgment.verdict === Verdict.LOSS) {
        continue;
      }
      auctions.push({
        address: opportunity.lot.address,
        bidInCents: stage.judgment.bidInCents,
        opportunityId: opportunity.id,
        startsAt: stage.startsAt,
        startsOn: stage.startsOn,
        verdict: stage.judgment.verdict,
      });
    }
  }
  return {
    auctions: auctions.toSorted((one, other) =>
      auctionMoment(one).localeCompare(auctionMoment(other)),
    ),
    belowTargetCount,
    worthwhile: worthwhile.toSorted(
      (one, other) =>
        (other.returnOnTotalCostInBasisPoints ?? 0) - (one.returnOnTotalCostInBasisPoints ?? 0),
    ),
  };
}

function auctionMoment(auction: DigestAuction): string {
  return `${auction.startsOn} ${auction.startsAt ?? ''}`;
}

export function hasNews(digest: Digest): boolean {
  return digest.worthwhile.length > 0 || digest.auctions.length > 0;
}

export type DigestEntry = { analysis: LotAnalysis; opportunity: Opportunity };
