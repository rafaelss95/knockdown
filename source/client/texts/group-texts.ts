import { countedText } from '@rafaelss95/toolkit/counted-text';
import { screenCopy } from '#source/client/texts/screen-copy';

export function inviteDescription(groupName: string): string {
  return `Envie um convite para participar do grupo ${groupName}. A pessoa só terá acesso depois de aceitar.`;
}

export function groupNamedText(name: string): string {
  return `Grupo ${name}`;
}

export function groupSummaryText(memberCount: number, adminName: string): string {
  const members = memberCountText(memberCount);
  return adminName.length === 0 ? members : `${members} · admin: ${adminName}`;
}

export function joinedToastText(groupName: string): string {
  return `Você entrou no ${groupName}.`;
}

export function pendingInvitationsText(count: number): string {
  const invitations = countedText(count, 'convite pendente', 'convites pendentes');
  return `Você tem ${invitations}. Ao aceitar, terá acesso aos lotes e decisões do grupo.`;
}

export function receivedInvitationText(
  inviterName: string,
  memberCount: number,
  date: string,
): string {
  const partners = countedText(memberCount, 'sócio', 'sócios');
  return `Convite de ${inviterName} · ${partners} · enviado em ${date}`;
}

export function pendingInvitationsTitle(count: number): string {
  return `${screenCopy.invitation.pendingTitle} · ${String(count)}`;
}

export function invitationSentText(date: string): string {
  return `convite enviado em ${date} · ainda não aceitou`;
}

export function bouncedInvitationText(email: string): string {
  return `O e-mail para ${email} voltou. Confira o endereço ou convide de novo.`;
}

export function cancelInvitationText(email: string): string {
  return `Tem certeza que deseja cancelar o convite para ${email}? O convite deixa de valer, e você pode convidar de novo depois.`;
}

export function adminLinkText(adminNames: string): string {
  const who =
    adminNames.length === 0
      ? 'à pessoa marcada como Admin no grupo'
      : `a ${adminNames} ou à pessoa marcada como Admin no grupo`;
  return `Convidar, editar grupo, remover membros, mudar premissas e mudar regras de decisão são ações de admin. Seu acesso aqui é de sócio: peça ${who}.`;
}

export function removeMemberText(name: string): string {
  return `Tem certeza que deseja remover ${name} do grupo? A pessoa perde o acesso aos lotes e às decisões do grupo, e o que já registrou continua no histórico.`;
}

export function blockEmailText(email: string): string {
  return `Tem certeza que deseja remover o acesso de ${email}? A pessoa deixa de entrar no Knockdown na hora. Ela continua como membro dos grupos até um admin removê-la, e o que já registrou continua no histórico.`;
}

export function blockingGroupsText(groupNames: ReadonlyArray<string>): string {
  return `Você é o único admin de ${groupNames.join(', ')}, e o grupo precisa de pelo menos um admin. Torne outra pessoa admin em Membros e volte aqui.`;
}

export function deletedPersonText(displayName: string): string {
  return `${displayName} (excluído)`;
}

export function soloGroupsText(groupNames: ReadonlyArray<string>): string {
  return `Também serão apagados os grupos em que só você está: ${groupNames.join(', ')}.`;
}

export function joinedGroupText(groupName: string): string {
  return `Você entrou no grupo ${groupName}`;
}

export function groupsSubtitleText(count: number): string {
  return `Você está em ${countedText(count, 'grupo', 'grupos')}.`;
}

function memberCountText(count: number): string {
  return countedText(count, 'membro', 'membros');
}

export function groupTargetChipText(target: string): string {
  return `Alvo do grupo: ${target}`;
}

export function memberTermsText(contribution: string, share: string): string {
  return `teto ${contribution} · cota ${share}`;
}

export function editMemberText(name: string): string {
  return `Alterar ${name}`;
}
