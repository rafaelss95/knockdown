import { expect, test } from 'vitest';
import { activityRepository } from '#source/adapters/database/activity-repository';
import { ActivityKind } from '#source/domain/activity';
import { plannedDatabase } from '#tests/support/sqlite-database';

const GROUP_ID = 'group';
const OPPORTUNITY_ID = 'opportunity';
const PAGE_LIMIT = 30;
const PERSON_ID = 'person';

test('reads every activity through an index, newest first, without sorting the table', async () => {
  const { database, plans } = plannedDatabase();
  const activities = activityRepository(database);
  await activities.byOthers([GROUP_ID, 'other'], [ActivityKind.CARD_MOVED], PERSON_ID, {
    beforeNumber: null,
    limit: PAGE_LIMIT,
  });
  await activities.feed(GROUP_ID, [ActivityKind.CARD_MOVED], PAGE_LIMIT);
  await activities.forOpportunity(OPPORTUNITY_ID);
  await activities.latest(OPPORTUNITY_ID, ActivityKind.CARD_MOVED);
  await activities.latestForGroup(GROUP_ID, ActivityKind.CARD_MOVED);
  await activities.recent(GROUP_ID, PAGE_LIMIT);
  expect(plans.length).toBeGreaterThan(0);
  for (const plan of plans) {
    expect({ query: plan.query, steps: plan.steps.filter((step) => isCostly(step)) }).toEqual({
      query: plan.query,
      steps: [],
    });
  }
});

function isCostly(step: string): boolean {
  return step.startsWith('SCAN activities') || step.includes('TEMP B-TREE');
}
