import { clientStyleText } from '#source/checks/client-styles';

const NAMED_AFTER_TOKEN_PATTERN = /--[a-z0-9-]*token[a-z0-9-]*\s*:/iu;
const RADIUS_WITHOUT_PREFIX_PATTERN = /--(?!radius-)[a-z0-9-]*radius[a-z0-9-]*\s*:/iu;

export function customPropertyNameProblems(root: string): ReadonlyArray<string> {
  const style = clientStyleText(root);
  if (NAMED_AFTER_TOKEN_PATTERN.test(style)) {
    return ["The style sheets must not declare custom properties whose names contain 'token'"];
  }
  if (RADIUS_WITHOUT_PREFIX_PATTERN.test(style)) {
    return ['The style sheets must prefix border-radius custom properties with --radius-'];
  }
  return [];
}
