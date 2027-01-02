import type { InferOutput } from 'valibot';
import { number, object, string } from 'valibot';
import type { LotJudgment } from '#source/application/lot-judgment';
import type {
  Digest,
  DigestAuction,
  DigestLot,
  Opportunity,
} from '#source/application/stored-records';
import { dayCountBetween } from '#source/domain/calendar';
import { isActiveColumn } from '#source/domain/funnel';
import { listSchema } from '#source/domain/list-schema';
import { AUCTION_WINDOW_DAY_COUNT } from '#source/domain/sale-terms';
import { Verdict } from '#source/domain/verdict';

export function buildDigest(entries: ReadonlyArray<DigestEntry>, today: string): Digest {
  const active = entries.filter((entry) => isActiveColumn(entry.opportunity.funnelColumn));
  const auctions = active.flatMap((entry) => upcomingAuctions(entry, today));
  const worthwhileLots = withVerdict(active, Verdict.WORTHWHILE).map((entry) => digestLot(entry));
  return {
    auctions: auctions.toSorted((one, other) =>
      auctionMoment(one).localeCompare(auctionMoment(other)),
    ),
    belowTargetCount: withVerdict(active, Verdict.BELOW_TARGET).length,
    worthwhileLots: worthwhileLots.toSorted(
      (one, other) =>
        (other.returnOnTotalCostInBasisPoints ?? 0) - (one.returnOnTotalCostInBasisPoints ?? 0),
    ),
  };
}

function withVerdict(
  entries: ReadonlyArray<DigestEntry>,
  verdict: Verdict,
): ReadonlyArray<DigestEntry> {
  return entries.filter((entry) => entry.analysis.judgment.verdict === verdict);
}

function digestLot({ analysis, opportunity }: DigestEntry): DigestLot {
  const { judgment } = analysis;
  return {
    address: opportunity.lot.address,
    bidInCents: judgment.bidInCents,
    city: opportunity.lot.city,
    laterStageNumber: analysis.stageWait?.worthwhileStageNumber ?? null,
    maximumBidInCents: judgment.maximumBidInCents,
    opportunityId: opportunity.id,
    returnOnTotalCostInBasisPoints: judgment.returnOnTotalCostInBasisPoints,
  };
}

function upcomingAuctions(
  { analysis, opportunity }: DigestEntry,
  today: string,
): ReadonlyArray<DigestAuction> {
  const auctions: DigestAuction[] = [];
  for (const stage of analysis.stageJudgments) {
    const dayCount = dayCountBetween(today, stage.startsOn);
    if (dayCount > AUCTION_WINDOW_DAY_COUNT || stage.judgment.verdict === Verdict.LOSS) {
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
  return auctions;
}

function auctionMoment(auction: DigestAuction): string {
  return `${auction.startsOn} ${auction.startsAt ?? ''}`;
}

export function todaySummary(digest: Digest): TodaySummary {
  const later = digest.worthwhileLots.filter((lot) => lot.laterStageNumber != null);
  return {
    auctions: digest.auctions.map((auction) => ({
      address: auction.address,
      opportunityId: auction.opportunityId,
      startsOn: auction.startsOn,
    })),
    belowTargetCount: digest.belowTargetCount,
    worthwhileCount: digest.worthwhileLots.length,
    worthwhileLaterCount: later.length,
  };
}

export function hasNews(digest: Digest): boolean {
  return digest.worthwhileLots.length > 0 || digest.auctions.length > 0;
}

const todayAuctionSchema = object({
  address: string(),
  opportunityId: string(),
  startsOn: string(),
});
export const todaySummarySchema = object({
  auctions: listSchema(todayAuctionSchema),
  belowTargetCount: number(),
  worthwhileCount: number(),
  worthwhileLaterCount: number(),
});

type DigestAnalysis = {
  judgment: LotJudgment['judgment'];
  stageJudgments: LotJudgment['stageJudgments'];
  stageWait: LotJudgment['stageWait'];
};

export type DigestEntry = { analysis: DigestAnalysis; opportunity: Opportunity };

export type TodaySummary = InferOutput<typeof todaySummarySchema>;
