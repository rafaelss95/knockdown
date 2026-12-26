import type { InferOutput } from 'valibot';
import { enum_, nullable, number, object, pick, string } from 'valibot';
import type { OpportunityListItem } from '#source/application/opportunities';
import { stageWaitSchema } from '#source/application/lot-judgment';
import { archiveNoteSchema } from '#source/application/opportunities';
import { tallySchema } from '#source/domain/decision';
import { FunnelColumn } from '#source/domain/funnel';
import { lotSchema } from '#source/domain/lot';
import { upcomingStageSchema } from '#source/domain/sale-terms';
import { scenarioResultSchema } from '#source/domain/scenario';
import { judgmentSchema } from '#source/domain/verdict';

export function listedLot(item: OpportunityListItem): ListedLot {
  const { analysis, opportunity } = item;
  const { lot } = opportunity;
  const { result } = analysis.evaluation;
  return {
    analysis: {
      evaluation: {
        result:
          result == null
            ? null
            : {
                bidInCents: result.bidInCents,
                profitInCents: result.profitInCents,
                salePriceInCents: result.salePriceInCents,
                totalCostInCents: result.totalCostInCents,
              },
      },
      judgment: analysis.judgment,
      stageWait: analysis.stageWait,
      upcomingStage: analysis.upcomingStage,
    },
    archive: item.archive,
    confirmedFieldCount: item.confirmedFieldCount,
    opportunity: {
      funnelColumn: opportunity.funnelColumn,
      id: opportunity.id,
      lot: {
        address: lot.address,
        city: lot.city,
        kind: lot.kind,
        neighborhood: lot.neighborhood,
        photoLink: lot.photoLink,
        priceInCents: lot.priceInCents,
        privateAreaInSquareDecimeters: lot.privateAreaInSquareDecimeters,
        sourceIdentifier: lot.sourceIdentifier,
        state: lot.state,
      },
    },
    triage: { outcome: item.triage.outcome },
  };
}

export function funnelLot(item: OpportunityListItem): FunnelLot {
  const { analysis, opportunity } = item;
  const { lot } = opportunity;
  return {
    analysis: {
      judgment: { verdict: analysis.judgment.verdict },
      upcomingStage: analysis.upcomingStage,
    },
    opportunity: {
      funnelColumn: opportunity.funnelColumn,
      id: opportunity.id,
      lot: {
        address: lot.address,
        kind: lot.kind,
        photoLink: lot.photoLink,
        priceInCents: lot.priceInCents,
        sourceIdentifier: lot.sourceIdentifier,
      },
    },
  };
}

const listedResultSchema = pick(scenarioResultSchema, [
  'bidInCents',
  'profitInCents',
  'salePriceInCents',
  'totalCostInCents',
]);
const listedFactsSchema = pick(lotSchema, [
  'address',
  'city',
  'kind',
  'neighborhood',
  'photoLink',
  'priceInCents',
  'privateAreaInSquareDecimeters',
  'sourceIdentifier',
  'state',
]);
const listedEvaluationSchema = object({ result: nullable(listedResultSchema) });
export const listedLotSchema = object({
  analysis: object({
    evaluation: listedEvaluationSchema,
    judgment: judgmentSchema,
    stageWait: nullable(stageWaitSchema),
    upcomingStage: nullable(upcomingStageSchema),
  }),
  archive: nullable(archiveNoteSchema),
  confirmedFieldCount: number(),
  opportunity: object({ funnelColumn: enum_(FunnelColumn), id: string(), lot: listedFactsSchema }),
  triage: pick(tallySchema, ['outcome']),
});
export const funnelLotSchema = object({
  analysis: object({
    judgment: pick(judgmentSchema, ['verdict']),
    upcomingStage: nullable(upcomingStageSchema),
  }),
  opportunity: object({
    funnelColumn: enum_(FunnelColumn),
    id: string(),
    lot: pick(lotSchema, ['address', 'kind', 'photoLink', 'priceInCents', 'sourceIdentifier']),
  }),
});

export type FunnelLot = InferOutput<typeof funnelLotSchema>;

export type ListedLot = InferOutput<typeof listedLotSchema>;
