export const DIALOG_PARAMETER = 'dialog';
export const JOIN_GROUP_ROUTE = 'join-group';
export const LOT_TAB_PARAMETER = 'tab';

export function invitationsAddress(): string {
  return `/groups?${DIALOG_PARAMETER}=${JOIN_GROUP_ROUTE}`;
}
