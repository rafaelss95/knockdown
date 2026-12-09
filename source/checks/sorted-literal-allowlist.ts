export type SemanticLiteralOrderBinding = {
  binding: string;
  path: string;
  reason: string;
};

export const SEMANTIC_LITERAL_ORDER_ALLOWLIST = [
  {
    binding: "commitLogCommand",
    path: "source/checks/commit-range.ts",
    reason: "git argv must stay in execution order",
  },
] as const satisfies readonly SemanticLiteralOrderBinding[];

export function isSemanticLiteralOrderBinding(
  relativePath: string,
  binding: string,
): SemanticLiteralOrderBinding | undefined {
  return SEMANTIC_LITERAL_ORDER_ALLOWLIST.find(
    (entry) => entry.binding === binding && entry.path === relativePath,
  );
}
