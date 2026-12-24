import type { TestSpecification } from 'vitest/node';
import { statSync } from 'node:fs';
import { BaseSequencer } from 'vitest/node';

export class SizeSequencer extends BaseSequencer {
  override shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { shard } = this.ctx.config;
    if (shard == null) {
      return Promise.resolve(files);
    }
    const sizedFiles = files.map((file) => ({
      file,
      path: file.moduleId,
      size: statSync(file.moduleId).size,
    }));
    const share = evenShares(sizedFiles, shard.count)[shard.index - 1] ?? [];
    return Promise.resolve(share.map(({ file }) => file));
  }
}

export function evenShares<T extends SizedFile>(
  files: readonly T[],
  shareCount: number,
): readonly (readonly T[])[] {
  const shares = Array.from({ length: shareCount }, () => ({ files: [] as T[], size: 0 }));
  const largestFirst = files.toSorted(
    (left, right) => right.size - left.size || left.path.localeCompare(right.path),
  );
  for (const file of largestFirst) {
    const smallest = shares.reduce((best, share) => (share.size < best.size ? share : best));
    smallest.files.push(file);
    smallest.size += file.size;
  }
  return shares.map((share) => share.files);
}

type SizedFile = { path: string; size: number };
