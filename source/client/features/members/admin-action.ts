import { openDialogRoutes } from '#source/client/dialog-routing';

export enum AdminAction {
  ASSUMPTIONS = 'assumptions',
  EDIT = 'edit-group',
  INVITE = 'invite-member',
}

export function askedAdminAction(search: string): AdminAction | null {
  const asked = openDialogRoutes(search);
  return Object.values(AdminAction).find((action) => asked.includes(action)) ?? null;
}
