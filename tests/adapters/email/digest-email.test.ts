import { expect, test, vi } from 'vitest';
import type { EmailBinding } from '#source/adapters/email/notifier';
import type { Digest, DigestAuction } from '#source/application/stored-records';
import { digestSubject, digestText } from '#source/adapters/email/digest-email';
import { emailNotifier, silentNotifier } from '#source/adapters/email/notifier';
import { InvitationDeliveryStatus } from '#source/domain/invitation';
import { Verdict } from '#source/domain/verdict';
import {
  OTHER_STREET_ADDRESS,
  SAMPLE_CITY,
  SAMPLE_FIRST_NAME,
  SAMPLE_GROUP_NAME,
  SAMPLE_STREET_ADDRESS,
} from '#tests/support/fake';

const BID_IN_CENTS = 7_855_678;
const APPLICATION_URL = 'https://knockdown.example.test';
const auction: DigestAuction = {
  address: OTHER_STREET_ADDRESS,
  bidInCents: BID_IN_CENTS,
  opportunityId: 'lot-2',
  startsAt: '10:00',
  startsOn: '2026-12-12',
  verdict: Verdict.BELOW_TARGET,
};

function digest(overrides: Partial<Digest> = {}): Digest {
  return {
    auctions: [auction],
    belowTargetCount: 1,
    worthwhileLots: [
      {
        address: SAMPLE_STREET_ADDRESS,
        bidInCents: BID_IN_CENTS,
        city: SAMPLE_CITY,
        laterStageNumber: null,
        maximumBidInCents: 7_893_057,
        opportunityId: 'lot-1',
        returnOnTotalCostInBasisPoints: 2040,
      },
    ],
    ...overrides,
  };
}

test('writes the subject and the text of the daily summary', () => {
  expect(
    digestSubject(SAMPLE_GROUP_NAME, digest()).startsWith(`Knockdown · ${SAMPLE_GROUP_NAME}: 1 `),
  ).toBe(true);
  expect(digestSubject(SAMPLE_GROUP_NAME, digest({ worthwhileLots: [] }))).toMatch(/: 0 /u);
  const text = digestText(digest(), APPLICATION_URL);
  expect(text).toContain(`${SAMPLE_STREET_ADDRESS}, ${SAMPLE_CITY}`);
  expect(text).toContain('20,40%');
  expect(text).toMatch(/R\$\s78\.930,57/u);
  expect(text).toContain(`${APPLICATION_URL}/opportunities/lot-1`);
  expect(text).toContain(`às 10:00: ${OTHER_STREET_ADDRESS}`);
  expect(
    digestText(digest({ auctions: [{ ...auction, startsAt: null }] }), APPLICATION_URL),
  ).toContain(`2026: ${OTHER_STREET_ADDRESS}`);
  const sparse = digestText(
    digest({
      auctions: [],
      belowTargetCount: 0,
      worthwhileLots: [
        {
          address: 'Rua C, 3',
          bidInCents: null,
          city: null,
          laterStageNumber: 2,
          maximumBidInCents: null,
          opportunityId: 'lot-3',
          returnOnTotalCostInBasisPoints: null,
        },
      ],
    }),
    APPLICATION_URL,
  );
  expect(sparse).toContain('Rua C, 3:');
  expect(sparse).toContain('(só na praça 2)');
  expect(text).not.toContain('só na praça');
  expect(sparse).not.toContain(OTHER_STREET_ADDRESS);
});

test('builds the number formats only when it writes a summary, not when the Worker starts', async () => {
  vi.resetModules();
  const format = vi.spyOn(Intl, 'NumberFormat');
  const email = await import('#source/adapters/email/digest-email');
  expect(format).not.toHaveBeenCalled();
  email.digestText(digest(), APPLICATION_URL);
  expect(format).toHaveBeenCalledWith('pt-BR', { currency: 'BRL', style: 'currency' });
  format.mockRestore();
});

test('names every verdict of an auction in the text', () => {
  const texts = Object.values(Verdict).map((verdict) =>
    digestText(digest({ auctions: [{ ...auction, verdict }] }), APPLICATION_URL),
  );
  expect(new Set(texts).size).toBe(Object.values(Verdict).length);
});

test('counts the e-mails the binding accepted and skips the refused ones', async () => {
  const sent: string[] = [];
  const notifier = emailNotifier(
    refusingBinding((message) => {
      sent.push(`${message.from} ${message.to}`);
    }),
    { applicationUrl: APPLICATION_URL, sender: 'knockdown@example.test' },
  );
  await expect(
    notifier.sendDigest({
      digest: digest(),
      groupName: SAMPLE_GROUP_NAME,
      recipients: ['owner@example.test', 'refused@example.test'],
    }),
  ).resolves.toBe(1);
  expect(sent).toStrictEqual(['knockdown@example.test owner@example.test']);
  await expect(
    silentNotifier().sendDigest({ digest: digest(), groupName: SAMPLE_GROUP_NAME, recipients: [] }),
  ).resolves.toBe(0);
});

test('sends an invitation by e-mail and says whether it was delivered', async () => {
  const sent: EmailCopy[] = [];
  const notifier = emailNotifier(
    refusingBinding((message) => {
      sent.push({ subject: message.subject, text: message.text, to: message.to });
    }),
    { applicationUrl: APPLICATION_URL, sender: 'knockdown@example.test' },
  );
  const mail = {
    groupName: 'Exemplo',
    inviterName: SAMPLE_FIRST_NAME,
    recipient: 'ana@example.test',
  };
  await expect(notifier.sendInvitation(mail)).resolves.toBe(InvitationDeliveryStatus.DELIVERED);
  await expect(
    notifier.sendInvitation({ ...mail, recipient: 'refused@example.test' }),
  ).resolves.toBe(InvitationDeliveryStatus.FAILED);
  await expect(silentNotifier().sendInvitation(mail)).resolves.toBe(
    InvitationDeliveryStatus.UNSENT,
  );
  expect(sent).toStrictEqual([
    {
      subject: 'Knockdown · Convite para o grupo Exemplo',
      text: [
        `${SAMPLE_FIRST_NAME} convidou você para o grupo Exemplo no Knockdown.`,
        '',
        `Entre com este e-mail em ${APPLICATION_URL}/groups?dialog=join-group para aceitar ou recusar.`,
        '',
        'Se você não esperava este convite, ignore este e-mail.',
      ].join('\n'),
      to: 'ana@example.test',
    },
  ]);
});

function refusingBinding(onSent: (message: SentMessage) => void): EmailBinding {
  return {
    send: (message): Promise<null> => {
      if (message.to === 'refused@example.test') {
        return Promise.reject(new TypeError('E_RECIPIENT_NOT_ALLOWED.'));
      }
      onSent(message);
      return Promise.resolve(null);
    },
  };
}

type EmailCopy = { subject: string; text: string; to: string };

type SentMessage = Parameters<EmailBinding['send']>[0];
