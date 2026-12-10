import type { JSX } from '@solidjs/web';
import { useParams } from '@solidjs/router';
import { createMemo, createSignal, For, Show } from 'solid-js';
import type { GroupSimulationRequest, GroupSimulationView } from '#source/contract/api.ts';
import { loadLot, simulateGroup } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { bindingLabel, copy, groupProblemLabel, shareModeLabel } from '#source/client/copy.ts';
import { useCurrentGroup } from '#source/client/current-group.ts';
import { enumValue } from '#source/client/enums.ts';
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
  parseBasisPoints,
  parseCents,
} from '#source/client/format.ts';
import { FormError, formText, formTexts, submittedForm } from '#source/client/forms.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { lotPath } from '#source/client/paths.ts';
import { ShareMode } from '#source/domain/group.ts';

const EXTRA_ROW_COUNT = 2;

export function GroupSimulationScreen(): JSX.Element {
  const params = useParams();
  const opportunityId = createMemo(() => params['opportunityId'] ?? '');
  const lot = createMemo(async () => loadLot(opportunityId()));
  const [simulated, setSimulated] = createSignal<GroupSimulationView | null>(null);
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  usePageTitle(() => copy.simulateGroup);
  useCurrentGroup(() => lot().opportunity.groupId);
  const rows = (): readonly SimulationRow[] => [
    ...lot().analysis.members.map((member) => ({
      contribution: centsToField(member.maximumContributionInCents),
      share: basisPointsToField(member.typedShareInBasisPoints),
    })),
    ...Array.from({ length: EXTRA_ROW_COUNT }, () => ({ contribution: '', share: '' })),
  ];
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    try {
      setSimulated(await simulateGroup(opportunityId(), simulationFrom(form)));
      setProblems([]);
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  return (
    <>
      <h1>{copy.simulateGroup}</h1>
      <p class="muted">
        {lot().opportunity.lot.address} · {copy.simulationNote}
      </p>
      <div class="split split-wide-end">
        <form class="panel form" onSubmit={submit}>
          <label for="simulation-share-mode">{copy.shareMode}</label>
          <select id="simulation-share-mode" name="shareMode">
            <For each={Object.values(ShareMode)}>
              {(mode) => (
                <option selected={lot().opportunity.shareMode === mode} value={mode}>
                  {shareModeLabel(mode)}
                </option>
              )}
            </For>
          </select>
          <For each={rows()}>
            {(row, index) => (
              <>
                <label for={`contribution-${String(index())}`}>
                  {copy.member} {index() + 1} · {copy.maximumContribution}
                </label>
                <input
                  defaultValue={row.contribution}
                  id={`contribution-${String(index())}`}
                  inputmode="decimal"
                  name="contribution"
                  type="text"
                />
                <label for={`share-${String(index())}`}>
                  {copy.member} {index() + 1} · {copy.typedShare}
                </label>
                <input
                  defaultValue={row.share}
                  id={`share-${String(index())}`}
                  inputmode="decimal"
                  name="share"
                  type="text"
                />
              </>
            )}
          </For>
          <ProblemList problems={problems()} />
          <button class="button" type="submit">
            {copy.runSimulation}
          </button>
          <a class="button button-quiet" href={lotPath(opportunityId())}>
            {copy.lotPage}
          </a>
        </form>
        <Show when={simulated()}>{(result) => <SimulationResult simulated={result()} />}</Show>
      </div>
    </>
  );
}

function SimulationResult(props: SimulationResultProps): JSX.Element {
  return (
    <section aria-labelledby="simulation-title" class="panel">
      <h2 id="simulation-title">{copy.simulationResult}</h2>
      <Show when={props.simulated.problems.length > 0}>
        <ul class="stack">
          <For each={props.simulated.problems}>
            {(problem) => <li class="warning">{groupProblemLabel(problem)}</li>}
          </For>
        </ul>
      </Show>
      <Show fallback={<p class="muted">{copy.calculationPending}</p>} when={props.simulated.plan}>
        {(plan) => (
          <>
            <dl class="figures">
              <div class="figure-item">
                <dt>{copy.bidAmount}</dt>
                <dd>{formatMoney(props.simulated.bidInCents)}</dd>
              </div>
              <div class="figure-item">
                <dt>{copy.pocketCeiling}</dt>
                <dd>{formatMoney(plan().pocketCeilingInCents)}</dd>
              </div>
              <div class="figure-item">
                <dt>{copy.pocketBidLimit}</dt>
                <dd>{formatMoney(plan().pocketBidLimitInCents)}</dd>
              </div>
              <div class="figure-item">
                <dt>{copy.ceiling}</dt>
                <dd>{formatMoney(plan().groupBidCeilingInCents)}</dd>
              </div>
            </dl>
            <p class="muted">{bindingLabel(plan().bindingLimit)}</p>
            <table class="sheet">
              <thead>
                <tr>
                  <th scope="col">{copy.member}</th>
                  <th class="number" scope="col">
                    {copy.shareMode}
                  </th>
                  <th class="number" scope="col">
                    {copy.bidAmount}
                  </th>
                  <th class="number" scope="col">
                    {copy.cashBeforeSale}
                  </th>
                  <th class="number" scope="col">
                    {copy.profitShare}
                  </th>
                  <th class="number" scope="col">
                    {copy.shortfall}
                  </th>
                </tr>
              </thead>
              <tbody>
                <For each={plan().members}>
                  {(member, index) => (
                    <tr>
                      <th scope="row">
                        {copy.member} {index() + 1}
                      </th>
                      <td class="number" data-label={copy.shareMode}>
                        {formatPercent(plan().sharesInBasisPoints[index()] ?? null)}
                      </td>
                      <td class="number" data-label={copy.bidAmount}>
                        {formatMoney(member.bidShareInCents)}
                      </td>
                      <td class="number" data-label={copy.cashBeforeSale}>
                        {formatMoney(member.cashBeforeSaleInCents)}
                      </td>
                      <td class="number" data-label={copy.profitShare}>
                        {formatMoney(member.profitShareInCents)}
                      </td>
                      <td class="number" data-label={copy.shortfall}>
                        {formatMoney(member.shortfallInCents)}
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </>
        )}
      </Show>
    </section>
  );
}

function simulationFrom(form: FormData): GroupSimulationRequest {
  const shareMode = enumValue(Object.values(ShareMode), formText(form, 'shareMode'));
  if (shareMode == null) {
    throw new FormError(['share-mode']);
  }
  const shares = formTexts(form, 'share');
  const contributionsInCents: number[] = [];
  const typedSharesInBasisPoints: (number | null)[] = [];
  for (const [index, contribution] of formTexts(form, 'contribution').entries()) {
    if (contribution.trim().length === 0) {
      continue;
    }
    const amountInCents = parseCents(contribution);
    if (amountInCents == null) {
      throw new FormError(['contributions']);
    }
    const share = (shares[index] ?? '').trim();
    contributionsInCents.push(amountInCents);
    typedSharesInBasisPoints.push(share.length === 0 ? null : parseBasisPoints(share));
  }
  return { contributionsInCents, shareMode, typedSharesInBasisPoints };
}

type SimulationResultProps = {
  simulated: GroupSimulationView;
};

type SimulationRow = {
  contribution: string;
  share: string;
};
