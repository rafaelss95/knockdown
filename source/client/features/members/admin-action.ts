import { openWindowRoutes } from '#source/client/window-routing';
import { WindowName } from '#source/contract/app-addresses';

const adminWindows = [
  WindowName.ASSUMPTIONS,
  WindowName.EDIT_GROUP,
  WindowName.INVITE_MEMBER,
] as const;

export function isAdminWindowAsked(search: string): boolean {
  const asked = openWindowRoutes(search);
  return adminWindows.some((name) => asked.includes(name));
}
