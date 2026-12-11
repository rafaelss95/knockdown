export enum AdminAction {
  ASSUMPTIONS = 'assumptions',
  EDIT = 'edit',
  INVITE = 'invite',
}

const ACTION_PARAMETER = 'action';

export function askedAdminAction(search: string): AdminAction | null {
  const asked = new URLSearchParams(search).get(ACTION_PARAMETER) ?? '';
  return Object.values(AdminAction).find((action) => action === asked) ?? null;
}
