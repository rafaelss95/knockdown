import type { Database, Row } from '#source/adapters/database/database';
import type { CheckedSaleTerms, SaleTermsRepository } from '#source/application/ports';
import type { AuctionStage, SaleTerms } from '#source/domain/sale-terms';
import {
  enumMember,
  GROUP_OPPORTUNITIES,
  nullableIntegerColumn,
  nullableTextColumn,
  parseObject,
  textColumn,
} from '#source/adapters/database/rows';
import { Acceptance, Occupancy } from '#source/domain/sale-terms';

const CHECKED_TERMS =
  'SELECT sale_terms.*, (SELECT MAX(created_at) FROM sale_terms_versions WHERE sale_terms_versions.opportunity_id = sale_terms.opportunity_id) AS checked_at FROM sale_terms';

export function saleTermsRepository(database: Database): SaleTermsRepository {
  return {
    checked: async (opportunityId) => {
      const row = await database
        .prepare(`${CHECKED_TERMS} WHERE opportunity_id = ?`)
        .bind(opportunityId)
        .first();
      return row == null ? null : checkedFrom(row);
    },
    checkedForGroup: async (groupId) => {
      const { results } = await database
        .prepare(`${CHECKED_TERMS} WHERE opportunity_id IN (${GROUP_OPPORTUNITIES})`)
        .bind(groupId)
        .all();
      return new Map(
        results.map((row) => [textColumn(row, 'opportunity_id'), checkedFrom(row)] as const),
      );
    },
    find: async (opportunityId) => {
      const row = await database
        .prepare('SELECT * FROM sale_terms WHERE opportunity_id = ?')
        .bind(opportunityId)
        .first();
      return row == null ? null : termsFrom(row);
    },
    history: async (opportunityId) => {
      const { results } = await database
        .prepare(
          'SELECT sale_terms_versions.*, people.display_name FROM sale_terms_versions JOIN people ON people.id = sale_terms_versions.created_by WHERE opportunity_id = ? ORDER BY sale_terms_versions.id',
        )
        .bind(opportunityId)
        .all();
      return results.map((row) => ({
        authorName: textColumn(row, 'display_name'),
        createdAt: textColumn(row, 'created_at'),
        terms: termsFrom(row),
      }));
    },
    save: async (opportunityId, terms, stamp) => {
      const current = database
        .prepare(
          'INSERT INTO sale_terms (opportunity_id, auctioneer, stages, commission_rule, payment_rules, financing_acceptance, fgts_acceptance, occupancy, declared_debts, source, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (opportunity_id) DO UPDATE SET auctioneer = excluded.auctioneer, stages = excluded.stages, commission_rule = excluded.commission_rule, payment_rules = excluded.payment_rules, financing_acceptance = excluded.financing_acceptance, fgts_acceptance = excluded.fgts_acceptance, occupancy = excluded.occupancy, declared_debts = excluded.declared_debts, source = excluded.source, updated_at = excluded.updated_at, updated_by = excluded.updated_by',
        )
        .bind(
          opportunityId,
          terms.auctioneer,
          JSON.stringify(terms.stages),
          terms.commissionRule,
          terms.paymentRules,
          terms.financingAcceptance,
          terms.fgtsAcceptance,
          terms.occupancy,
          terms.declaredDebts,
          terms.source,
          stamp.at,
          stamp.by,
          stamp.at,
          stamp.by,
        );
      const version = database
        .prepare(
          'INSERT INTO sale_terms_versions (opportunity_id, auctioneer, stages, commission_rule, payment_rules, financing_acceptance, fgts_acceptance, occupancy, declared_debts, source, created_at, created_by, updated_at, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          opportunityId,
          terms.auctioneer,
          JSON.stringify(terms.stages),
          terms.commissionRule,
          terms.paymentRules,
          terms.financingAcceptance,
          terms.fgtsAcceptance,
          terms.occupancy,
          terms.declaredDebts,
          terms.source,
          stamp.at,
          stamp.by,
          stamp.at,
          stamp.by,
        );
      await database.batch([current, version]);
    },
  };
}

function checkedFrom(row: Row): CheckedSaleTerms {
  return {
    checkedAt: nullableTextColumn(row, 'checked_at') ?? textColumn(row, 'updated_at'),
    terms: termsFrom(row),
  };
}

function termsFrom(row: Row): SaleTerms {
  return {
    auctioneer: textColumn(row, 'auctioneer'),
    commissionRule: textColumn(row, 'commission_rule'),
    declaredDebts: textColumn(row, 'declared_debts'),
    fgtsAcceptance: enumMember(Object.values(Acceptance), textColumn(row, 'fgts_acceptance')),
    financingAcceptance: enumMember(
      Object.values(Acceptance),
      textColumn(row, 'financing_acceptance'),
    ),
    occupancy: enumMember(Object.values(Occupancy), textColumn(row, 'occupancy')),
    paymentRules: textColumn(row, 'payment_rules'),
    source: textColumn(row, 'source'),
    stages: stagesFrom(textColumn(row, 'stages')),
  };
}

function stagesFrom(text: string): AuctionStage[] {
  const parsed: unknown = JSON.parse(text);
  if (!Array.isArray(parsed)) {
    throw new TypeError('the stored stages are not a list');
  }
  return parsed.map((item: unknown) => {
    const stage = parseObject(JSON.stringify(item));
    return {
      minimumPriceInCents: nullableIntegerColumn(stage, 'minimumPriceInCents'),
      startsAt: nullableTextColumn(stage, 'startsAt'),
      startsOn: textColumn(stage, 'startsOn'),
    };
  });
}
