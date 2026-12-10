import { describe, expect, test, vi } from 'vitest';
import { reportProblems } from '#source/checks/report.ts';

describe('report', () => {
  test('stays quiet when there is nothing to report', () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    expect(reportProblems([])).toBe(0);
    expect(write).not.toHaveBeenCalled();
    write.mockRestore();
  });
  test('writes each problem', () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    expect(reportProblems(['one', 'two'])).toBe(1);
    expect(write).toHaveBeenCalledWith('one\ntwo\n');
    write.mockRestore();
  });
});
