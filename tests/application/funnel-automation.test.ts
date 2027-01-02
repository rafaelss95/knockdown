import { expect, test } from 'vitest';
import type { DigestMail, ListProbe, Notifier, Ports } from '#source/application/ports';
import type { Opportunity } from '#source/application/stored-records';
import { emptyAssumptions } from '#source/application/assumptions';
import { runDailyJob, settleTriage } from '#source/application/funnel-automation';
import { undoAutomaticMove } from '#source/application/funnel-moves';
import {
  createGroup,
  openSearch,
  saveAssumptions,
  saveSearch,
  signIn,
} from '#source/application/people';
import { ActivityKind } from '#source/domain/activity';
import { FunnelColumn, MoveReason } from '#source/domain/funnel';
import { Verdict } from '#source/domain/verdict';
import { LOW_TARGET_IN_BASIS_POINTS, importedLot, lotWithStages } from '#tests/support/assumed-lot';
import { groupAssumptions } from '#tests/support/assumption-setup';
import { SAMPLE_GROUP_NAME } from '#tests/support/fake';
import { recentActivities, detailsOf } from '#tests/support/recent-activities';

const FAILURE_MESSAGE = 'database unavailable';
const OTHER_GROUP_NAME = 'Outro grupo';
const OTHER_OWNER_EMAIL = 'other@example.test';
const LOSING_SHARE_IN_BASIS_POINTS = 5000;
const LIST_CHECK_COUNT = 2;
const OK_STATUS = 200;
const SECOND_STAGE_PRICE_IN_CENTS = 7_000_000;

test('the daily job discards a lot that loses money and a member can undo it', async () => {
  const { opportunityId, owner, ports } = await importedLot(
    groupAssumptions({ appraisalShareInBasisPoints: LOSING_SHARE_IN_BASIS_POINTS }),
  );
  await expect(runDailyJob(ports)).resolves.toStrictEqual({ failures: [] });
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCARDED,
  });
  await expect(
    ports.activities.latest(opportunityId, ActivityKind.CARD_MOVED),
  ).resolves.toMatchObject({ detail: { reason: MoveReason.VERDICT_LOSS } });
  await expect(undoAutomaticMove(ports, owner, opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
    isHeld: true,
  });
  await runDailyJob(ports);
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.DISCOVERED,
  });
});

test('brings a lot the verdict discarded back and moves a worthwhile lot to analysis', async () => {
  const { groupId, opportunityId, owner, ports } = await importedLot(
    groupAssumptions({ appraisalShareInBasisPoints: LOSING_SHARE_IN_BASIS_POINTS }),
  );
  await runDailyJob(ports);
  await saveAssumptions(
    ports,
    owner,
    groupId,
    groupAssumptions({ targetReturnInBasisPoints: LOW_TARGET_IN_BASIS_POINTS }),
  );
  await expect(settleTriage(ports, owner, groupId)).resolves.toBe(1);
  await expect(ports.opportunities.find(opportunityId)).resolves.toMatchObject({
    funnelColumn: FunnelColumn.IN_ANALYSIS,
  });
  const moves = await ports.activities.forOpportunity(opportunityId);
  expect(detailsOf(moves, ActivityKind.CARD_MOVED).map((detail) => detail.reason)).toStrictEqual([
    MoveReason.VERDICT_WORTHWHILE,
    MoveReason.VERDICT_RECOVERED,
    MoveReason.VERDICT_LOSS,
  ]);
  await expect(settleTriage(ports, owner, groupId)).resolves.toBe(0);
});

test('the daily job counts the worthwhile lots and e-mails the summary to every member', async () => {
  const { groupId, opportunityId, ports } = await lotWithStages([
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' },
  ]);
  const { mails, notifier } = recordingNotifier(ports);
  await runDailyJob({ ...ports, notifier });
  await expect(recentActivities(ports, groupId, 1)).resolves.toMatchObject([
    { detail: { emailed: 1, worthwhile: 1 }, kind: ActivityKind.DAILY_RUN },
  ]);
  expect(mails).toMatchObject([
    {
      digest: {
        auctions: [{ opportunityId, startsOn: '2026-12-12', verdict: Verdict.WORTHWHILE }],
        belowTargetCount: 0,
        worthwhileLots: [{ opportunityId }],
      },
      groupName: SAMPLE_GROUP_NAME,
      recipients: ['owner@example.test'],
    },
  ]);
});

test('the daily job sends the summary once a day, even when it runs again', async () => {
  const { ports } = await lotWithStages([
    { minimumPriceInCents: SECOND_STAGE_PRICE_IN_CENTS, startsAt: null, startsOn: '2026-12-12' },
  ]);
  const { mails, notifier } = recordingNotifier(ports);
  await runDailyJob({ ...ports, notifier });
  await runDailyJob({ ...ports, notifier });
  expect(mails).toHaveLength(1);
});

test('the daily job goes on to the next group when one group fails', async () => {
  const { groupId, ports } = await importedLot(emptyAssumptions());
  const failing = await createGroup(
    ports,
    await signIn(ports, OTHER_OWNER_EMAIL),
    OTHER_GROUP_NAME,
  );
  const result = await runDailyJob(portsFailingFor(ports, failing.id));
  expect(result.failures).toStrictEqual([{ groupId: failing.id, message: FAILURE_MESSAGE }]);
  await expect(recentActivities(ports, groupId, 1)).resolves.toMatchObject([
    { kind: ActivityKind.DAILY_RUN },
  ]);
});

test('the daily job sends nothing when no lot is worth buying', async () => {
  const { groupId, ports } = await importedLot(emptyAssumptions());
  const { mails, notifier } = recordingNotifier(ports);
  await runDailyJob({ ...ports, notifier });
  expect(mails).toStrictEqual([]);
  await expect(recentActivities(ports, groupId, 1)).resolves.toMatchObject([
    { detail: { emailed: 0, worthwhile: 0 } },
  ]);
});

test('the daily job checks the CAIXA list of every state in the saved search', async () => {
  const { groupId, owner, ports } = await importedLot(emptyAssumptions());
  await saveSearch(ports, owner, groupId, { ...openSearch(), states: ['TO', 'PI'] });
  const checked: string[] = [];
  const listProbe: ListProbe = {
    check: (state) => {
      checked.push(state);
      return Promise.resolve({ httpStatus: OK_STATUS, isAvailable: state === 'TO' });
    },
  };
  await runDailyJob({ ...ports, listProbe });
  expect(checked).toStrictEqual(['TO', 'PI']);
  const feedEntries = await ports.activities.feed(
    groupId,
    [ActivityKind.LIST_CHECKED],
    LIST_CHECK_COUNT,
  );
  expect(feedEntries.map((activity) => activity.detail)).toStrictEqual([
    { httpStatus: OK_STATUS, isAvailable: 0, state: 'PI' },
    { httpStatus: OK_STATUS, isAvailable: 1, state: 'TO' },
  ]);
});

function recordingNotifier(ports: Ports): RecordingNotifier {
  const mails: DigestMail[] = [];
  const notifier: Notifier = {
    ...ports.notifier,
    sendDigest: (mail) => {
      mails.push(mail);
      return Promise.resolve(mail.recipients.length);
    },
  };
  return { mails, notifier };
}

function portsFailingFor(ports: Ports, groupId: string): Ports {
  return {
    ...ports,
    opportunities: {
      ...ports.opportunities,
      forGroup: (id): Promise<ReadonlyArray<Opportunity>> => {
        if (id === groupId) {
          return Promise.reject(new TypeError(FAILURE_MESSAGE));
        }
        return ports.opportunities.forGroup(id);
      },
    },
  };
}

type RecordingNotifier = { mails: ReadonlyArray<DigestMail>; notifier: Notifier };
