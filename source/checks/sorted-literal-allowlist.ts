export type SemanticLiteralOrderBinding = {
  binding: string;
  path: string;
  reason: string;
};

const SEMANTIC_LITERAL_ORDER_ALLOWLIST: readonly SemanticLiteralOrderBinding[] = [];

export function isSemanticLiteralOrderBinding(
  relativePath: string,
  binding: string,
): SemanticLiteralOrderBinding | undefined {
  return SEMANTIC_LITERAL_ORDER_ALLOWLIST.find(
    (entry) => entry.binding === binding && entry.path === relativePath,
  );
}
