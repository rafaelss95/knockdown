import type { Notifier } from '#source/application/ports.ts';
import { digestSubject, digestText } from '#source/adapters/email/digest-email.ts';
import { invitationSubject, invitationText } from '#source/adapters/email/invitation-email.ts';
import { DeliveryStatus } from '#source/domain/invitation.ts';

export function silentNotifier(): Notifier {
  return {
    sendDigest: async () => 0,
    sendInvitation: async () => DeliveryStatus.UNSENT,
  };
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
        return DeliveryStatus.DELIVERED;
      } catch {
        return DeliveryStatus.FAILED;
      }
    },
  };
}

export type EmailBinding = {
  send: (message: EmailMessage) => Promise<unknown>;
};

type EmailMessage = {
  from: string;
  subject: string;
  text: string;
  to: string;
};

type EmailSettings = {
  applicationUrl: string;
  sender: string;
};
