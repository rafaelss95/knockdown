import { expect, test } from 'vitest';
import {
  AfterAuctionStep,
  afterAuctionSteps,
  businessDayAfter,
  resaleChecklist,
  ResaleDocument,
} from '#source/domain/after-auction.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { Occupancy } from '#source/domain/sale-terms.ts';

const WORK_WEEK_DAY_COUNT = 5;
const RESALE_DOCUMENT_COUNT = 5;

test('lists every step of a judicial sale of an occupied, leased home', () => {
  const steps = afterAuctionSteps({
    hasLease: true,
    occupancy: Occupancy.OCCUPIED,
    saleType: SaleType.JUDICIAL,
    wonAt: '2027-03-05T17:00:00.000Z',
  });
  expect(steps).toStrictEqual([
    { dueOn: '2027-03-06', step: AfterAuctionStep.PAY_BID },
    { dueOn: '2027-03-06', step: AfterAuctionStep.PAY_COMMISSION },
    { dueOn: '2027-03-19', step: AfterAuctionStep.WAIT_CHALLENGE },
    { dueOn: '2027-03-19', step: AfterAuctionStep.REQUEST_TITLE },
    { dueOn: null, step: AfterAuctionStep.PAY_TRANSFER_TAX },
    { dueOn: null, step: AfterAuctionStep.REGISTER },
    { dueOn: null, step: AfterAuctionStep.END_LEASE },
    { dueOn: null, step: AfterAuctionStep.EVICT },
  ]);
});

test('skips the commission, the challenge and the eviction of a vacant direct sale', () => {
  const steps = afterAuctionSteps({
    hasLease: false,
    occupancy: Occupancy.VACANT,
    saleType: SaleType.DIRECT_SALE,
    wonAt: '2027-03-05T17:00:00.000Z',
  });
  expect(steps.map((entry) => entry.step)).toStrictEqual([
    AfterAuctionStep.PAY_BID,
    AfterAuctionStep.REQUEST_TITLE,
    AfterAuctionStep.PAY_TRANSFER_TAX,
    AfterAuctionStep.REGISTER,
  ]);
});

test('dates the win in Brazilian official time', () => {
  const [payment] = afterAuctionSteps({
    hasLease: false,
    occupancy: Occupancy.VACANT,
    saleType: SaleType.EXTRAJUDICIAL,
    wonAt: '2027-03-06T01:00:00.000Z',
  });
  expect(payment?.dueOn).toBe('2027-03-06');
});

test('counts business days across weekends', () => {
  expect(businessDayAfter('2027-03-05', 1)).toBe('2027-03-08');
  expect(businessDayAfter('2027-03-08', WORK_WEEK_DAY_COUNT)).toBe('2027-03-15');
});

test('lists the documents a resale buyer asks for', () => {
  expect(resaleChecklist()).toContain(ResaleDocument.PROPERTY_RECORD);
  expect(resaleChecklist()).toHaveLength(RESALE_DOCUMENT_COUNT);
});
