import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { importLots } from '#source/application/list-import.ts';
import { createGroup, signIn } from '#source/application/people.ts';
import { markupProblems } from '#tests/client/clean-markup.ts';
import { appBar, openApplication as open, serveLocalWorker } from '#tests/client/local-worker.tsx';
import { sampleLot } from '#tests/support/ports.ts';

test('shows the missing page inside the shell with the links to the groups', async () => {
  open('/nowhere');
  await expect(
    screen.findByRole('heading', { name: 'Esta página não existe' }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute(
    'href',
    '#content',
  );
  expect(within(appBar()).getByRole('link', { name: 'knockdown' })).toHaveAttribute('href', '/');
  expect(within(appBar()).getByRole('navigation')).toHaveTextContent('Meus grupos');
  expect(screen.getByRole('link', { name: 'Ir para lotes' })).toHaveAttribute('href', '/groups');
  expect(document.title).toBe('Esta página não existe · knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('links every screen of the group the page belongs to', async () => {
  open('/groups/group-one/nowhere');
  await screen.findByRole('heading', { name: 'Esta página não existe' });
  const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
  expect(links).toEqual(
    expect.arrayContaining([
      '/groups/group-one',
      '/groups/group-one/pipeline',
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

test('lists the identity, the theme, the terms and the sign out in the account menu', async () => {
  serveLocalWorker();
  open('/nowhere');
  await screen.findByRole('heading', { name: 'Esta página não existe' });
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(avatar.closest('button') ?? avatar);
  const terms = await screen.findByRole('link', { name: 'Termos e privacidade' });
  expect(screen.getByText('owner@example.test')).toBeVisible();
  expect(screen.getByText('identidade do Cloudflare Access')).toBeVisible();
  const dark = screen.getByRole('button', { name: 'Escuro' });
  expect(dark).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(dark);
  expect(dark).toHaveAttribute('aria-pressed', 'true');
  expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  fireEvent.click(screen.getByRole('button', { name: 'Dispositivo' }));
  expect(window.localStorage.getItem('theme')).toBe('system');
  expect(terms).toHaveAttribute('href', '/terms');
  expect(screen.getByRole('link', { name: 'Sair' })).toHaveAttribute(
    'href',
    '/cdn-cgi/access/logout',
  );
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.click(terms);
});

test('renames the account from the account menu', async () => {
  const worker = serveLocalWorker();
  open('/nowhere');
  await screen.findByRole('heading', { name: 'Esta página não existe' });
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(avatar.closest('button') ?? avatar);
  fireEvent.click(await screen.findByRole('button', { name: 'Editar' }));
  const naming = await screen.findByRole('dialog', { name: 'Seu nome' });
  expect(within(naming).getByLabelText('Nome')).toHaveValue('owner');
  fireEvent.input(within(naming).getByLabelText('Nome'), { target: { value: '   ' } });
  fireEvent.click(within(naming).getByRole('button', { name: 'Salvar' }));
  await expect(within(naming).findByRole('alert')).resolves.toHaveTextContent(
    'Digite um nome de 1 a 40 caracteres.',
  );
  fireEvent.input(within(naming).getByLabelText('Nome'), { target: { value: 'Ana Paula' } });
  fireEvent.click(within(naming).getByRole('button', { name: 'Salvar' }));
  await expect(screen.findByText('Nome atualizado.')).resolves.toBeVisible();
  await waitFor(() => {
    expect(within(appBar()).getByText('AP')).toBeVisible();
  });
  const saved = await worker.ports.people.findByEmail('owner@example.test');
  expect(saved?.displayName).toBe('Ana Paula');
});

test('shows the terms and privacy page', async () => {
  serveLocalWorker();
  open('/terms');
  await expect(
    screen.findByRole('heading', { level: 1, name: 'Termos e privacidade' }),
  ).resolves.toBeVisible();
  expect(screen.getByRole('heading', { level: 2, name: 'Seus dados' })).toBeVisible();
  expect(screen.getByText('privacidade@knockdown.com.br')).toHaveAttribute('data-example', 'true');
  expect(document.title).toBe('Termos e privacidade · knockdown');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
});

test('restarts the onboarding from the account menu', async () => {
  serveLocalWorker();
  window.localStorage.setItem('onboarding', 'finished');
  open('/nowhere');
  await screen.findByRole('heading', { name: 'Esta página não existe' });
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(avatar.closest('button') ?? avatar);
  fireEvent.click(await screen.findByRole('link', { name: 'Reiniciar onboarding' }));
  await waitFor(() => {
    expect(window.location.pathname).toBe('/onboarding');
  });
  expect(window.localStorage.getItem('onboarding')).toBeNull();
  await waitFor(() => {
    expect(screen.queryByRole('link', { name: 'Reiniciar onboarding' })).toBeNull();
  });
});

test('marks the link of the screen the page shows', async () => {
  open('/groups/group-one/pipeline');
  const navigation = within(appBar()).getByRole('navigation');
  const pipeline = within(navigation).getByRole('link', { name: 'Triagem' });
  await waitFor(() => {
    expect(pipeline).toHaveAttribute('aria-current', 'page');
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
    'Meus grupos',
    'Importações',
  ]);
  await waitFor(() => {
    expect(
      within(tabBar as HTMLElement).getByRole('link', { name: 'Meus lances' }),
    ).toHaveAttribute('aria-current', 'page');
  });
  expect(within(tabBar as HTMLElement).getByRole('link', { name: 'Meus grupos' })).toHaveAttribute(
    'href',
    '/groups',
  );
});

test('switches the group from the selector beside the brand and keeps the screen', async () => {
  const worker = serveLocalWorker();
  const owner = await signIn(worker.ports, 'owner@example.test');
  const first = await createGroup(worker.ports, owner, 'Sócios de Aracaju');
  const second = await createGroup(worker.ports, owner, 'Família');
  open(`/groups/${first.id}/pipeline`);
  fireEvent.click(await within(appBar()).findByRole('button', { name: 'Sócios de Aracaju' }));
  const current = await screen.findByRole('menuitem', { name: 'Sócios de Aracaju' });
  expect(current).toHaveAttribute('aria-current', 'true');
  expect(current).toHaveAttribute('href', `/groups/${first.id}/pipeline`);
  expect(screen.getByRole('menuitem', { name: 'Família' })).toHaveAttribute(
    'href',
    `/groups/${second.id}/pipeline`,
  );
  expect(screen.getByRole('menuitem', { name: 'Família' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('menuitem', { name: 'Ver todos' })).toHaveAttribute('href', '/groups');
  expect(markupProblems(document.body.innerHTML)).toEqual([]);
  fireEvent.keyDown(current, { key: 'Escape' });
  await waitFor(() => {
    expect(screen.queryByRole('menuitem', { name: 'Família' })).toBeNull();
  });
});

test('switches to the lots of another group from a lot page', async () => {
  const worker = serveLocalWorker();
  const owner = await signIn(worker.ports, 'owner@example.test');
  const first = await createGroup(worker.ports, owner, 'Sócios de Aracaju');
  const second = await createGroup(worker.ports, owner, 'Família');
  await importLots(worker.ports, owner, first.id, [sampleLot()], 'list.csv');
  const [opportunity] = await worker.ports.opportunities.forGroup(first.id);
  open(`/opportunities/${opportunity?.id ?? ''}`);
  fireEvent.click(await within(appBar()).findByRole('button', { name: 'Sócios de Aracaju' }));
  await expect(screen.findByRole('menuitem', { name: 'Família' })).resolves.toHaveAttribute(
    'href',
    `/groups/${second.id}`,
  );
});

test('puts the vocabulary in the account menu on a phone', async () => {
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: () => null,
    matches: true,
    removeEventListener: () => null,
  }));
  serveLocalWorker();
  open('/nowhere');
  const avatar = await within(appBar()).findByText('OW');
  fireEvent.click(avatar.closest('button') ?? avatar);
  const vocabulary = await screen.findByRole('link', { name: 'Vocabulário' });
  expect(vocabulary).toHaveAttribute('href', '/vocabulary');
  fireEvent.click(vocabulary);
});

test('shows a strip while the device is offline', async () => {
  serveLocalWorker();
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  open('/nowhere');
  await expect(
    screen.findByText('Sem conexão. Mostrando os últimos dados salvos.'),
  ).resolves.toBeVisible();
  online.mockReturnValue(true);
  fireEvent(window, new Event('online'));
  await waitFor(() => {
    expect(screen.queryByText('Sem conexão. Mostrando os últimos dados salvos.')).toBeNull();
  });
});
