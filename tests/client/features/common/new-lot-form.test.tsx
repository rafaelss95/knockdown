import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { createOpportunity } from '#source/application/opportunities';
import { signIn } from '#source/application/people';
import { copy } from '#source/client/copy';
import { propertyKindLabel } from '#source/client/texts/lot-labels';
import { problemTexts } from '#source/client/texts/problem-texts';
import { screenCopy } from '#source/client/texts/screen-copy';
import { addressWithPostalCode, stateNameOf } from '#source/client/texts/sentences';
import { PropertyKind } from '#source/domain/lot';
import { markupProblems } from '#tests/client/clean-markup';
import {
  chooseOption,
  chooseSuggestion,
  moneyLabel,
  startingWith,
  typeInto,
} from '#tests/client/controls';
import { openApplication } from '#tests/client/local-worker';
import { formAround } from '#tests/client/parts';
import { workerGroup } from '#tests/client/worker-lots';
import { sampleLot, testPorts } from '#tests/support/ports';
import { required } from '#tests/support/required';

const PRICE_IN_CENTS = 12_000_000;
const FIRST_STAGE_PRICE_LABEL = moneyLabel(screenCopy.auction.firstStagePrice);
const KNOWN_NEIGHBORHOOD = 'Taiçoca de Fora';
const FLOOR_NUMBER = 3;
const FOUND_CITY = 'Cidade Exemplo';
const OTHER_FOUND_CITY = 'Cidade Farol';
const FOUND_COMPLEMENT = 'Apto 302';
const FOUND_STREET = 'Rua Nova';
function type(label: string, value: string): void {
  typeInto(screen.getByLabelText(label), value);
}

async function openManualEntry(path: string): Promise<void> {
  openApplication(path);
  fireEvent.click(await screen.findByRole('button', { name: copy.import.manualEntry }));
}

test('adds a lot by hand and opens it', async () => {
  const { groupId, worker } = await workerGroup();
  openApplication(`/groups/${groupId}?dialog=new-lot`);
  await screen.findByLabelText(copy.lot.link);
  expect(screen.getByText(copy.lot.addHelp)).toBeVisible();
  expect(screen.getByRole('heading', { name: copy.lot.add })).toBeVisible();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  expect(screen.queryByLabelText(screenCopy.address.street)).toBeNull();
  expect(screen.getByRole('button', { name: copy.action.save })).toBeEnabled();
  type(copy.lot.link, 'https://example.test/lote/1');
  fireEvent.click(screen.getByRole('button', { name: copy.import.manualEntry }));
  expect(screen.queryByLabelText(copy.lot.link)).toBeNull();
  expect(screen.queryByRole('button', { name: copy.import.manualEntry })).toBeNull();
  type(screenCopy.address.postalCode, '49000000');
  type(screenCopy.address.street, FOUND_STREET);
  type(screenCopy.address.number, '9');
  fireEvent.submit(formAround(screen.getByLabelText(screenCopy.address.street)));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(required(problemTexts.state));
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, 'Cidade Exemplo');
  type(FIRST_STAGE_PRICE_LABEL, '120.000,00');
  const landLabel = propertyKindLabel(PropertyKind.LAND);
  await chooseOption(screen.getByLabelText(screenCopy.property.kind), landLabel);
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: startingWith(`${landLabel} · `) }),
  ).resolves.toBeVisible();
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  await waitFor(() => {
    expect(location.pathname).toBe(`/opportunities/${required(opportunity?.id)}`);
  });
  expect(opportunity?.lot.priceInCents).toBe(PRICE_IN_CENTS);
  expect(opportunity?.lot.link).toBe('');
  expect(opportunity?.lot.address).toBe(addressWithPostalCode(`${FOUND_STREET}, 9`, '49000-000'));
});

test('asks for the link when save is pressed before the lot has data', async () => {
  const { groupId, worker } = await workerGroup();
  openApplication(`/groups/${groupId}?dialog=new-lot`);
  await screen.findByLabelText(copy.lot.link);
  expect(screen.queryByLabelText(screenCopy.address.street)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(screen.findByRole('alert')).resolves.toHaveTextContent(
    required(problemTexts['link-missing']),
  );
  expect(screen.queryByLabelText(screenCopy.address.street)).toBeNull();
  expect(screen.getByRole('button', { name: copy.action.save })).toBeEnabled();
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  await expect(worker.ports.opportunities.forGroup(groupId)).resolves.toStrictEqual([]);
});

test('registers a parking space and a lot whose kind is not identified', async () => {
  const { groupId, worker } = await workerGroup();
  await openManualEntry(`/groups/${groupId}?dialog=new-lot`);
  type(screenCopy.address.street, 'Rua da Garagem');
  type(screenCopy.address.number, '1');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, 'Cidade Exemplo');
  type(FIRST_STAGE_PRICE_LABEL, '20.000,00');
  const parkingSpaceLabel = propertyKindLabel(PropertyKind.PARKING_SPACE);
  await chooseOption(screen.getByLabelText(screenCopy.property.kind), parkingSpaceLabel);
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: startingWith(`${parkingSpaceLabel} · `) }),
  ).resolves.toBeVisible();
  const [parking] = await worker.ports.opportunities.forGroup(groupId);
  expect(parking?.lot.kind).toBe(PropertyKind.PARKING_SPACE);
  await openManualEntry(`/groups/${groupId}?dialog=new-lot`);
  type(screenCopy.address.street, 'Rua Sem Nome');
  type(screenCopy.address.number, '2');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, 'Cidade Exemplo');
  type(FIRST_STAGE_PRICE_LABEL, '30.000,00');
  const unidentifiedLabel = propertyKindLabel(PropertyKind.UNIDENTIFIED);
  await chooseOption(screen.getByLabelText(screenCopy.property.kind), unidentifiedLabel);
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: startingWith(`${unidentifiedLabel} · `) }),
  ).resolves.toBeVisible();
});

test('suggests the neighborhoods the group already knows in the chosen city', async () => {
  const { groupId, worker } = await workerGroup();
  const owner = await signIn(worker.ports, 'owner@example.test');
  const city = 'Cidade Vizinha';
  await createOpportunity(
    worker.ports,
    owner,
    groupId,
    sampleLot({ city, neighborhood: KNOWN_NEIGHBORHOOD }),
  );
  await openManualEntry(`/groups/${groupId}?dialog=new-lot`);
  type(screenCopy.address.street, 'Rua Nova');
  type(screenCopy.address.number, '9');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('TO'));
  type(screenCopy.address.city, city);
  type(FIRST_STAGE_PRICE_LABEL, '90.000,00');
  const houseLabel = propertyKindLabel(PropertyKind.HOUSE);
  await chooseOption(screen.getByLabelText(screenCopy.property.kind), houseLabel);
  type(screenCopy.address.neighborhood, 'taico');
  await chooseSuggestion(
    screen.getByLabelText(screenCopy.address.neighborhood),
    KNOWN_NEIGHBORHOOD,
  );
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue(KNOWN_NEIGHBORHOOD);
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  await expect(
    screen.findByRole('heading', { level: 1, name: startingWith(`${houseLabel} · `) }),
  ).resolves.toBeVisible();
  const opportunities = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunities.map((opportunity) => opportunity.lot.neighborhood).toSorted()).toStrictEqual(
    [KNOWN_NEIGHBORHOOD, KNOWN_NEIGHBORHOOD],
  );
});

test('fills the address from the postal code and locks what it brought', async () => {
  const { groupId, worker } = await workerGroup({
    ...testPorts(),
    places: {
      address: () =>
        Promise.resolve({ city: FOUND_CITY, neighborhood: '', state: 'TO', street: FOUND_STREET }),
      cities: () => Promise.resolve([FOUND_CITY, OTHER_FOUND_CITY]),
    },
  });
  await openManualEntry(`/groups/${groupId}?dialog=new-lot`);
  expect(screen.getByLabelText(screenCopy.address.city)).toBeDisabled();
  type(screenCopy.address.neighborhood, 'Siqueira Campos');
  type(screenCopy.address.postalCode, '4900');
  type(screenCopy.address.postalCode, '49000-000');
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.street)).toHaveValue(FOUND_STREET);
  });
  expect(screen.getByLabelText(screenCopy.address.street)).toBeDisabled();
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toBeEnabled();
  expect(screen.getByLabelText(screenCopy.address.state)).toHaveTextContent(stateNameOf('TO'));
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.city)).toHaveTextContent(FOUND_CITY);
  });
  expect(markupProblems(document.body.innerHTML)).toStrictEqual([]);
  type(screenCopy.address.neighborhood, 'Centro');
  type(screenCopy.address.number, '9');
  type(screenCopy.address.complement, FOUND_COMPLEMENT);
  type(screenCopy.property.floor, '3');
  fireEvent.click(screen.getByRole('button', { name: copy.action.save }));
  const apartmentLabel = propertyKindLabel(PropertyKind.APARTMENT);
  await screen.findByRole('heading', { level: 1, name: startingWith(apartmentLabel) });
  const [opportunity] = await worker.ports.opportunities.forGroup(groupId);
  expect(opportunity?.lot.address).toBe(
    addressWithPostalCode(`${FOUND_STREET}, 9, ${FOUND_COMPLEMENT}`, '49000-000'),
  );
  expect(opportunity?.lot.city).toBe(FOUND_CITY);
  expect(opportunity?.lot.neighborhood).toBe('Centro');
  expect(opportunity?.lot.floorNumber).toBe(FLOOR_NUMBER);
});

test('clears the city and the neighborhood when the state changes and unlocks on a new postal code', async () => {
  const { groupId } = await workerGroup({
    ...testPorts(),
    places: {
      address: () =>
        Promise.resolve({
          city: FOUND_CITY,
          neighborhood: 'Centro',
          state: 'TO',
          street: FOUND_STREET,
        }),
      cities: () => Promise.resolve([]),
    },
  });
  await openManualEntry(`/groups/${groupId}?dialog=new-lot`);
  type(screenCopy.address.postalCode, '49000000');
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.neighborhood)).toBeDisabled();
  });
  type(screenCopy.address.postalCode, '4900000');
  await waitFor(() => {
    expect(screen.getByLabelText(screenCopy.address.neighborhood)).toBeEnabled();
  });
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('Centro');
  await chooseOption(screen.getByLabelText(screenCopy.address.state), stateNameOf('PI'));
  expect(screen.getByLabelText(screenCopy.address.neighborhood)).toHaveValue('');
  expect(screen.getByLabelText(screenCopy.address.city)).toHaveValue('');
  expect(screen.getByLabelText(screenCopy.address.city)).toBeEnabled();
  const houseLabel = propertyKindLabel(PropertyKind.HOUSE);
  await chooseOption(screen.getByLabelText(screenCopy.property.kind), houseLabel);
  expect(screen.queryByLabelText(screenCopy.property.floor)).toBeNull();
});

test('keeps only digits in number fields and shapes the postal code as it is typed', async () => {
  const { groupId } = await workerGroup();
  await openManualEntry(`/groups/${groupId}?dialog=new-lot`);
  type(screenCopy.property.floor, '1a2º');
  expect(screen.getByLabelText(screenCopy.property.floor)).toHaveValue('12');
  type(screenCopy.property.floor, '123');
  expect(screen.getByLabelText(screenCopy.property.floor)).toHaveValue('12');
  type(screenCopy.address.number, 'S/N');
  expect(screen.getByLabelText(screenCopy.address.number)).toHaveValue('');
  type(FIRST_STAGE_PRICE_LABEL, 'R$ 1.200,50x');
  expect(screen.getByLabelText(FIRST_STAGE_PRICE_LABEL)).toHaveValue('1.200,50');
  type(screenCopy.address.postalCode, '490001234');
  expect(screen.getByLabelText(screenCopy.address.postalCode)).toHaveValue('49000-123');
});
