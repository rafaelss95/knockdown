import type { ReactNode } from 'react';
import { Fragment, useState } from 'react';
import { useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type {
  GroupSimulationRequest,
  GroupSimulationView,
  LotPageView,
} from '#source/contract/api.ts';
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
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { lotPath } from '#source/client/paths.ts';
import { ShareMode } from '#source/domain/group.ts';

const EXTRA_ROW_COUNT = 2;

export function GroupSimulationScreen(): ReactNode {
  const params = useParams();
  const opportunityId = params['opportunityId'] ?? '';
  const loaded = useLoadedView(async () => loadLot(opportunityId), opportunityId);
  usePageTitle(copy.simulateGroup);
  useCurrentGroup(loaded.view?.opportunity.groupId ?? null);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={2} rowCount={4} variant={SkeletonVariant.FORM} />}
      loaded={loaded}
    >
      {(lot) => <SimulationContent lot={lot} opportunityId={opportunityId} />}
    </Loaded>
  );
}

function SimulationContent(props: SimulationContentProps): ReactNode {
  const { lot, opportunityId } = props;
  const [simulated, setSimulated] = useState<GroupSimulationView | null>(null);
  const [problems, setProblems] = useState<readonly string[]>([]);
  const rows: readonly SimulationRow[] = [
    ...lot.analysis.members.map((member) => ({
      contribution: centsToField(member.maximumContributionInCents),
      share: basisPointsToField(member.typedShareInBasisPoints),
    })),
    ...Array.from({ length: EXTRA_ROW_COUNT }, () => ({ contribution: '', share: '' })),
  ];
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    try {
      setSimulated(await simulateGroup(opportunityId, simulationFrom(form)));
      setProblems([]);
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  return (
    <>
      <h1>{copy.simulateGroup}</h1>
      <p className="muted">
        {lot.opportunity.lot.address} · {copy.simulationNote}
      </p>
      <div className="split split-wide-end">
        <form className="panel form" onSubmit={submit}>
          <label htmlFor="simulation-share-mode">{copy.shareMode}</label>
          <select
            defaultValue={lot.opportunity.shareMode}
            id="simulation-share-mode"
            name="shareMode"
          >
            {Object.values(ShareMode).map((mode) => (
              <option key={mode} value={mode}>
                {shareModeLabel(mode)}
              </option>
            ))}
          </select>
          {rows.map((row, index) => (
            <Fragment key={contentKey(row)}>
              <label htmlFor={`contribution-${String(index)}`}>
                {copy.member} {index + 1} · {copy.maximumContribution}
              </label>
              <input
                defaultValue={row.contribution}
                id={`contribution-${String(index)}`}
                inputMode="decimal"
                name="contribution"
                type="text"
              />
              <label htmlFor={`share-${String(index)}`}>
                {copy.member} {index + 1} · {copy.typedShare}
              </label>
              <input
                defaultValue={row.share}
                id={`share-${String(index)}`}
                inputMode="decimal"
                name="share"
                type="text"
              />
            </Fragment>
          ))}
          <ProblemList problems={problems} />
          <button className="button" type="submit">
            {copy.runSimulation}
          </button>
          <a className="button button-quiet" href={lotPath(opportunityId)}>
            {copy.lotPage}
          </a>
        </form>
        {simulated == null ? null : <SimulationResult simulated={simulated} />}
      </div>
    </>
  );
}

function SimulationResult(props: SimulationResultProps): ReactNode {
  const { plan } = props.simulated;
  return (
    <section aria-labelledby="simulation-title" className="panel">
      <h2 id="simulation-title">{copy.simulationResult}</h2>
      {props.simulated.problems.length > 0 ? (
        <ul className="stack">
          {props.simulated.problems.map((problem) => (
            <li key={problem} className="warning">
              {groupProblemLabel(problem)}
            </li>
          ))}
        </ul>
      ) : null}
      {plan ? (
        <>
          <dl className="figures">
            <div className="figure-item">
              <dt>{copy.bidAmount}</dt>
              <dd>{formatMoney(props.simulated.bidInCents)}</dd>
            </div>
            <div className="figure-item">
              <dt>{copy.pocketCeiling}</dt>
              <dd>{formatMoney(plan.pocketCeilingInCents)}</dd>
            </div>
            <div className="figure-item">
              <dt>{copy.pocketBidLimit}</dt>
              <dd>{formatMoney(plan.pocketBidLimitInCents)}</dd>
            </div>
            <div className="figure-item">
              <dt>{copy.ceiling}</dt>
              <dd>{formatMoney(plan.groupBidCeilingInCents)}</dd>
            </div>
          </dl>
          <p className="muted">{bindingLabel(plan.bindingLimit)}</p>
          <table className="sheet">
            <thead>
              <tr>
                <th scope="col">{copy.member}</th>
                <th className="number" scope="col">
                  {copy.shareMode}
                </th>
                <th className="number" scope="col">
                  {copy.bidAmount}
                </th>
                <th className="number" scope="col">
                  {copy.cashBeforeSale}
                </th>
                <th className="number" scope="col">
                  {copy.profitShare}
                </th>
                <th className="number" scope="col">
                  {copy.shortfall}
                </th>
              </tr>
            </thead>
            <tbody>
              {plan.members.map((member, index) => (
                <tr key={contentKey(member)}>
                  <th scope="row">
                    {copy.member} {index + 1}
                  </th>
                  <td className="number" data-label={copy.shareMode}>
                    {formatPercent(plan.sharesInBasisPoints[index] ?? null)}
                  </td>
                  <td className="number" data-label={copy.bidAmount}>
                    {formatMoney(member.bidShareInCents)}
                  </td>
                  <td className="number" data-label={copy.cashBeforeSale}>
                    {formatMoney(member.cashBeforeSaleInCents)}
                  </td>
                  <td className="number" data-label={copy.profitShare}>
                    {formatMoney(member.profitShareInCents)}
                  </td>
                  <td className="number" data-label={copy.shortfall}>
                    {formatMoney(member.shortfallInCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p className="muted">{copy.calculationPending}</p>
      )}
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

type SimulationContentProps = {
  lot: LotPageView;
  opportunityId: string;
};
