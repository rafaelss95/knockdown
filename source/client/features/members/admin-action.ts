import { openDialogRoutes } from '#source/client/dialog-routing';
import { DialogName } from '#source/contract/app-addresses';

const adminDialogs = [
  DialogName.ASSUMPTIONS,
  DialogName.EDIT_GROUP,
  DialogName.INVITE_MEMBER,
] as const;

export function isAdminDialogAsked(search: string): boolean {
  const asked = openDialogRoutes(search);
  return adminDialogs.some((name) => asked.includes(name));
}
