import type { TestSpecification } from 'vitest/node';
import { statSync } from 'node:fs';
import { BaseSequencer } from 'vitest/node';
import { required } from '#tests/support/required';

const SCREEN_PROJECT = 'client';
const SCREEN_WEIGHT = 5;

export class SizeSequencer extends BaseSequencer {
  override shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { shard } = this.ctx.config;
    if (shard == null) {
      return Promise.resolve(files);
    }
    const sizedFiles = files.map((file) => ({
      file,
      path: file.moduleId,
      size: weightedSize(file.project.name, statSync(file.moduleId).size),
    }));
    const share = evenShares(sizedFiles, shard.count)[shard.index - 1] ?? [];
    return Promise.resolve(share.map(({ file }) => file));
  }
}

export function evenShares<T extends SizedFile>(
  files: ReadonlyArray<T>,
  shareCount: number,
): ReadonlyArray<ReadonlyArray<T>> {
  const shares = Array.from({ length: shareCount }, () => ({ files: [] as T[], size: 0 }));
  const largestFirst = files.toSorted(
    (left, right) => right.size - left.size || left.path.localeCompare(right.path),
  );
  for (const file of largestFirst) {
    const smallest = required(shares.toSorted((left, right) => left.size - right.size)[0]);
    smallest.files.push(file);
    smallest.size += file.size;
  }
  return shares.map((share) => share.files);
}

export function weightedSize(project: string, size: number): number {
  return project === SCREEN_PROJECT ? size * SCREEN_WEIGHT : size;
}

type SizedFile = { path: string; size: number };
