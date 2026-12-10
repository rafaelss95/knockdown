const { join } = process.getBuiltinModule('node:path');

export function repositoryRoot(): string {
  return join(import.meta.dirname, '..');
}
