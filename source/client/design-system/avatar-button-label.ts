export function avatarButtonLabel(avatarText: string, label: string): string {
  return avatarText.length === 0 ? label : `${avatarText} ${label}`;
}
