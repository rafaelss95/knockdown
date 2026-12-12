import type { Notifier } from '#source/application/ports';
import { digestSubject, digestText } from '#source/adapters/email/digest-email';
import { invitationSubject, invitationText } from '#source/adapters/email/invitation-email';
import { InvitationDeliveryStatus } from '#source/domain/invitation';

export function silentNotifier(): Notifier {
  return { sendDigest: async () => 0, sendInvitation: async () => InvitationDeliveryStatus.UNSENT };
}

export function emailNotifier(binding: EmailBinding, settings: EmailSettings): Notifier {
  return {
    sendDigest: async (mail) => {
      const subject = digestSubject(mail.groupName, mail.digest);
      const text = digestText(mail.digest, settings.applicationUrl);
      let sentCount = 0;
      for (const recipient of mail.recipients) {
        try {
          await binding.send({ from: settings.sender, subject, text, to: recipient });
          sentCount += 1;
        } catch {
          continue;
        }
      }
      return sentCount;
    },
    sendInvitation: async (mail) => {
      try {
        await binding.send({
          from: settings.sender,
          subject: invitationSubject(mail.groupName),
          text: invitationText(mail, settings.applicationUrl),
          to: mail.recipient,
        });
        return InvitationDeliveryStatus.DELIVERED;
      } catch {
        return InvitationDeliveryStatus.FAILED;
      }
    },
  };
}

export type EmailBinding = { readonly send: (message: EmailMessage) => Promise<unknown> };

type EmailMessage = {
  readonly from: string;
  readonly subject: string;
  readonly text: string;
  readonly to: string;
};

type EmailSettings = { readonly applicationUrl: string; readonly sender: string };
