import type { Notifier } from "#source/application/ports.ts";
import { digestSubject, digestText } from "#source/adapters/email/digest-email.ts";

export function silentNotifier(): Notifier {
  return { sendDigest: async () => 0 };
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
