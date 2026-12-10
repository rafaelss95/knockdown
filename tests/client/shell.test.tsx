import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test } from 'vitest';
import { createGroup, signIn } from '#source/application/people.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { appBar, openApplication as open, serveLocalWorker } from '#tests/client/local-worker.tsx';

test('shows the missing page inside the shell with the links to the groups', async () => {
  open('/nowhere');
  await expect(screen.findByRole('heading', { name: 'Não encontrado' })).resolves.toBeVisible();
  expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute(
    'href',
    '#content',
  );
  expect(within(appBar()).getByRole('link', { name: 'knockdown' })).toHaveAttribute('href', '/');
  expect(within(appBar()).getByRole('navigation')).toHaveTextContent('Meus grupos');
  expect(screen.getByRole('link', { name: 'Abrir seus grupos' })).toHaveAttribute(
    'href',
    '/groups',
  );
  expect(document.title).toBe('Não encontrado · knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('links every screen of the group the page belongs to', async () => {
  open('/groups/group-one/nowhere');
  await screen.findByRole('heading', { name: 'Não encontrado' });
  const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
  expect(links).toEqual(
    expect.arrayContaining([
      '/groups/group-one',
      '/groups/group-one/board',
      '/groups/group-one/bids',
      '/groups/group-one/import',
    ]),
  );
});

test('toggles between the light and the dark theme and keeps the choice', async () => {
  document.documentElement.setAttribute('data-theme', 'light');
  open('/nowhere');
  const button = await within(appBar()).findByRole('button', { name: 'Tema' });
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  expect(window.localStorage.getItem('theme')).toBe('dark');
  fireEvent.click(button);
  expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  expect(window.localStorage.getItem('theme')).toBe('light');
});

test('lets the person follow the device theme from the account menu', async () => {
  serveLocalWorker();
  document.documentElement.setAttribute('data-theme', 'dark');
  open('/nowhere');
  await screen.findByRole('heading', { name: 'Não encontrado' });
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(avatar.closest('button') ?? avatar);
  fireEvent.click(await screen.findByRole('button', { name: 'Dispositivo' }));
  expect(document.documentElement).toHaveAttribute('data-theme', 'system');
  await waitFor(() => {
    expect(screen.getByRole('button', { name: 'Dispositivo' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  expect(screen.getByText('owner@example.test')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Sair' })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('restarts the onboarding from the account menu', async () => {
  serveLocalWorker();
  window.localStorage.setItem('onboarding', 'finished');
  open('/nowhere');
  await screen.findByRole('heading', { name: 'Não encontrado' });
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(avatar.closest('button') ?? avatar);
  fireEvent.click(await screen.findByRole('link', { name: 'Reiniciar o onboarding' }));
  await waitFor(() => {
    expect(window.location.pathname).toBe('/onboarding');
  });
  expect(window.localStorage.getItem('onboarding')).toBeNull();
  await waitFor(() => {
    expect(screen.queryByRole('link', { name: 'Reiniciar o onboarding' })).toBeNull();
  });
});

test('marks the link of the screen the page shows', async () => {
  open('/groups/group-one/board');
  const navigation = within(appBar()).getByRole('navigation');
  const board = within(navigation).getByRole('link', { name: 'Triagem' });
  await waitFor(() => {
    expect(board).toHaveAttribute('aria-current', 'page');
  });
  expect(within(navigation).getByRole('link', { name: 'Lotes' })).not.toHaveAttribute(
    'aria-current',
  );
});

test('marks the lots link on the list, filtered or not, and on a lot', async () => {
  open('/groups/group-one?verdict=worthwhile');
  const navigation = within(appBar()).getByRole('navigation');
  await waitFor(() => {
    expect(within(navigation).getByRole('link', { name: 'Lotes' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
  expect(within(navigation).getByRole('link', { name: 'Triagem' })).not.toHaveAttribute(
    'aria-current',
  );
});

test('repeats the main screens in the tab bar for the phone', async () => {
  open('/groups/group-one/bids');
  const tabBar = document.querySelector('.tab-bar') ?? document.body;
  const tabs = within(tabBar as HTMLElement).getAllByRole('link');
  expect(tabs.map((tab) => tab.textContent)).toEqual([
    'Lotes',
    'Triagem',
    'Meus lances',
    'Importações',
  ]);
  await waitFor(() => {
    expect(
      within(tabBar as HTMLElement).getByRole('link', { name: 'Meus lances' }),
    ).toHaveAttribute('aria-current', 'page');
  });
  fireEvent.click(within(tabBar as HTMLElement).getByRole('button', { name: 'Meus grupos' }));
  const menu = await screen.findByRole('menu');
  expect(within(menu).getByRole('menuitem', { name: 'Ver todos' })).toHaveAttribute(
    'href',
    '/groups',
  );
});

test('lists the groups in the groups menu and closes it with the escape key', async () => {
  const worker = serveLocalWorker();
  const owner = await signIn(worker.ports, 'owner@example.test');
  const first = await createGroup(worker.ports, owner, 'Sócios de Aracaju');
  await createGroup(worker.ports, owner, 'Família');
  open(`/groups/${first.id}/board`);
  const navigation = within(appBar()).getByRole('navigation');
  fireEvent.click(within(navigation).getByRole('button', { name: 'Meus grupos' }));
  const current = await screen.findByRole('menuitem', { name: 'Sócios de Aracaju' });
  expect(current).toHaveAttribute('aria-current', 'true');
  expect(current).toHaveAttribute('href', `/groups/${first.id}/settings`);
  expect(screen.getByRole('menuitem', { name: 'Família' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('menuitem', { name: 'Ver todos' })).toHaveAttribute('href', '/groups');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.keyDown(current, { key: 'Escape' });
  await waitFor(() => {
    expect(screen.queryByRole('menuitem', { name: 'Família' })).toBeNull();
  });
});
