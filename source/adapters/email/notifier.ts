import type { Notifier } from '#source/application/ports';
import { digestSubject, digestText } from '#source/adapters/email/digest-email';
import { invitationSubject, invitationText } from '#source/adapters/email/invitation-email';
import { logFailureEvent } from '#source/adapters/failure-log';
import { InvitationDeliveryStatus } from '#source/domain/invitation';

export function silentNotifier(): Notifier {
  return {
    sendDigest: () => Promise.resolve(0),
    sendInvitation: () => Promise.resolve(InvitationDeliveryStatus.UNSENT),
  };
}

export function emailNotifier(binding: EmailBinding, settings: EmailSettings): Notifier {
  return {
    sendDigest: async (mail): Promise<number> => {
      const subject = digestSubject(mail.groupName, mail.digest);
      const text = digestText(mail.digest, settings.applicationUrl);
      let sentCount = 0;
      for (const recipient of mail.recipients) {
        try {
          await binding.send({ from: settings.sender, subject, text, to: recipient });
          sentCount += 1;
        } catch (error) {
          logFailureEvent('digest-email-failed', { message: messageOf(error) });
          continue;
        }
      }
      return sentCount;
    },
    sendInvitation: async (mail): Promise<InvitationDeliveryStatus> => {
      try {
        await binding.send({
          from: settings.sender,
          subject: invitationSubject(mail.groupName),
          text: invitationText(mail, settings.applicationUrl),
          to: mail.recipient,
        });
        return InvitationDeliveryStatus.DELIVERED;
      } catch (error) {
        logFailureEvent('invitation-email-failed', { message: messageOf(error) });
        return InvitationDeliveryStatus.FAILED;
      }
    },
  };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export type EmailBinding = { send: (message: EmailMessage) => Promise<unknown> };

type EmailMessage = { from: string; subject: string; text: string; to: string };

type EmailSettings = { applicationUrl: string; sender: string };
