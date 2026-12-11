import type { InvitationMail } from '#source/application/ports.ts';

export function invitationSubject(groupName: string): string {
  return `Knockdown · Convite para o grupo ${groupName}`;
}

export function invitationText(mail: InvitationMail, applicationUrl: string): string {
  return [
    `${mail.inviterName} convidou você para o grupo ${mail.groupName} no Knockdown.`,
    '',
    `Entre com este e-mail em ${applicationUrl}/groups e abra Entrar com convite para aceitar ou recusar.`,
    '',
    'Se você não esperava este convite, ignore este e-mail.',
  ].join('\n');
}
