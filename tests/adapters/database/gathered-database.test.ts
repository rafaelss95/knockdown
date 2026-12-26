import { expect, test } from 'vitest';
import type { PreparedStatement } from '#source/adapters/database/database';
import { gatheredDatabase } from '#source/adapters/database/gathered-database';
import { countedDatabase, queriesOf } from '#tests/support/counted-database';
import { sqliteDatabase } from '#tests/support/sqlite-database';

const TEXT_QUERY = 'SELECT ? AS text';

test('sends the reads one step asks for together in one round trip', async () => {
  const { counter, database } = countedDatabase(sqliteDatabase());
  const gathered = gatheredDatabase(database);
  const read = (text: string): PreparedStatement => gathered.prepare(TEXT_QUERY).bind(text);
  const queryCount = await queriesOf(counter, async () => {
    await expect(
      Promise.all([
        read('first').all(),
        read('second').first(),
        gathered.prepare('SELECT id FROM people').first(),
      ]),
    ).resolves.toStrictEqual([{ results: [{ text: 'first' }] }, { text: 'second' }, null]);
  });
  expect(queryCount).toBe(1);
  await expect(read('later').first()).resolves.toStrictEqual({ text: 'later' });
  expect(counter.queryCount).toBe(queryCount + 1);
});

test('refuses only the read that fails among the ones sent together', async () => {
  const gathered = gatheredDatabase(sqliteDatabase());
  const [failed, answered] = await Promise.allSettled([
    gathered.prepare('SELECT * FROM missing_table').all(),
    gathered.prepare(TEXT_QUERY).bind('kept').first(),
  ]);
  expect(failed.status).toBe('rejected');
  expect(answered).toStrictEqual({ status: 'fulfilled', value: { text: 'kept' } });
});

test('writes in the order of a batch, also with statements it prepared', async () => {
  const gathered = gatheredDatabase(sqliteDatabase());
  await gathered.batch([
    gathered.prepare('CREATE TEMP TABLE notes (text TEXT)'),
    gathered.prepare('INSERT INTO notes (text) VALUES (?)').bind('one'),
    gathered.prepare('UPDATE notes SET text = ?').bind('two'),
  ]);
  await expect(gathered.prepare('SELECT text FROM notes').all()).resolves.toStrictEqual({
    results: [{ text: 'two' }],
  });
});
