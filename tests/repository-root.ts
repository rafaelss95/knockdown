const nodePath = process.getBuiltinModule('node:path');

export function repositoryRoot(): string {
  return nodePath.join(import.meta.dirname, '..');
}
