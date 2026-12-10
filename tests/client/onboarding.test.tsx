import { fireEvent, screen, waitFor } from '@solidjs/testing-library';
import { expect, test, vi } from 'vitest';
import { createGroup, signIn } from '#source/application/people.ts';
import { initialsOf } from '#source/client/account.ts';
import { loadFonts } from '#source/client/fonts.ts';
import { finishOnboarding, hasFinishedOnboarding } from '#source/client/onboarding.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { openApplication, serveLocalWorker } from '#tests/client/local-worker.tsx';

const OWNER_EMAIL = 'owner@example.test';
const FONT_FILE_COUNT = 2;

async function groupOfOwner(): Promise<string> {
  const { ports } = serveLocalWorker();
  const owner = await signIn(ports, OWNER_EMAIL);
  const group = await createGroup(ports, owner, 'Aracaju');
  return group.id;
}

test('opens the onboarding from the start page on the first visit', async () => {
  await groupOfOwner();
  openApplication('/');
  await expect(
    screen.findByRole('heading', { name: 'Você entrou no grupo Aracaju' }),
  ).resolves.toBeVisible();
  expect(window.location.pathname).toBe('/onboarding');
  expect(screen.getByText('Passo 1 de 4 · Identidade')).toBeVisible();
  expect(screen.getByText('Ana Ribeiro te convidou por e-mail em 12/03.')).toHaveAttribute(
    'data-example',
    'true',
  );
  expect(screen.getByRole('link', { name: 'Sair' })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  );
  expect(document.querySelector('.app-bar')).toBeNull();
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('walks the four steps and ends on the assumptions of the group', async () => {
  const groupId = await groupOfOwner();
  openApplication('/onboarding');
  await screen.findByRole('heading', { name: 'Você entrou no grupo Aracaju' });
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  await expect(
    screen.findByRole('heading', { level: 1, name: 'Você só vê os seus grupos' }),
  ).resolves.toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  await screen.findByRole('heading', { level: 1, name: 'Cada número tem classe' });
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  await screen.findByRole('heading', { level: 1, name: 'O primeiro passo destrava tudo' });
  expect(screen.getByText('Passo 4 de 4 · O primeiro passo')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Ajustar as premissas' }));
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/groups/${groupId}/settings`);
  });
  expect(hasFinishedOnboarding()).toBe(true);
});

test('skips to the lots of the group and does not open the onboarding again', async () => {
  const groupId = await groupOfOwner();
  openApplication('/onboarding');
  fireEvent.click(await screen.findByRole('button', { name: 'ver o grupo primeiro' }));
  await waitFor(() => {
    expect(window.location.pathname).toBe(`/groups/${groupId}`);
  });
  expect(hasFinishedOnboarding()).toBe(true);
});

test('offers to create a group when the person is in none', async () => {
  serveLocalWorker();
  openApplication('/onboarding');
  await expect(
    screen.findByRole('heading', { name: 'Você ainda não está em nenhum grupo' }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('link', { name: 'Criar grupo' })).toHaveAttribute('href', '/groups');
  expect(screen.getByRole('button', { name: 'Entrar com convite' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('keeps the onboarding finished only while the browser allows storage', () => {
  expect(hasFinishedOnboarding()).toBe(false);
  expect(finishOnboarding()).toBe(true);
  expect(hasFinishedOnboarding()).toBe(true);
  const refuse = (): never => {
    throw new DOMException('refused', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
  expect(hasFinishedOnboarding()).toBe(true);
  expect(finishOnboarding()).toBe(false);
});

test('writes the initials of the person for the avatar', () => {
  expect(initialsOf('Marina Rocha')).toBe('MR');
  expect(initialsOf('  Rafael  ')).toBe('RA');
  expect(initialsOf('Ana de Souza Lima')).toBe('AL');
});

test('loads the two files of the font when the browser can', () => {
  expect(loadFonts()).toBe(0);
  const added: unknown[] = [];
  vi.stubGlobal(
    'FontFace',
    class {
      readonly family: string;
      constructor(family: string) {
        this.family = family;
      }
    },
  );
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { add: (face: unknown) => added.push(face) },
  });
  expect(loadFonts()).toBe(FONT_FILE_COUNT);
  expect(added).toHaveLength(FONT_FILE_COUNT);
});
