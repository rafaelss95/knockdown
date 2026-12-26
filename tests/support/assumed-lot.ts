import type { TemplateItem } from '#source/application/cost-template';
import type { Ports } from '#source/application/ports';
import type { GroupAssumptions, Person, StoredCostLine } from '#source/application/stored-records';
import type { Lot } from '#source/domain/lot';
import type { AuctionStage } from '#source/domain/sale-terms';
import { costTemplate } from '#source/application/cost-template';
import { saveAssumptions } from '#source/application/people';
import { saveSaleTerms } from '#source/application/sale-terms';
import { emptySaleTerms } from '#source/domain/sale-terms';
import { groupAssumptions } from '#tests/support/assumption-setup';
import { importedSampleLot, ownerGroup } from '#tests/support/lot-setup';

export const LOW_TARGET_IN_BASIS_POINTS = 1000;
export async function importedLot(
  assumptions: GroupAssumptions,
  overrides: Partial<Lot> = {},
): Promise<ImportedLot> {
  const { group, owner, ports } = await ownerGroup();
  await saveAssumptions(ports, owner, group.id, assumptions);
  const opportunity = await importedSampleLot(ports, owner, group.id, overrides);
  return { groupId: group.id, opportunityId: opportunity.id, owner, ports };
}

export async function lotWithStages(stages: ReadonlyArray<AuctionStage>): Promise<ImportedLot> {
  const lot = await importedLot(
    groupAssumptions({ targetReturnInBasisPoints: LOW_TARGET_IN_BASIS_POINTS }),
  );
  await saveSaleTerms(lot.ports, lot.owner, lot.opportunityId, {
    ...emptySaleTerms(),
    source: 'Auction notice',
    stages,
  });
  return lot;
}

export function lineOf(
  lines: ReadonlyArray<StoredCostLine>,
  item: TemplateItem,
): StoredCostLine | null {
  const index = costTemplate().findIndex((line) => line.item === item);
  return lines[index] ?? null;
}

type ImportedLot = { groupId: string; opportunityId: string; owner: Person; ports: Ports };
