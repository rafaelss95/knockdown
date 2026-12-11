import type { ReactNode } from 'react';
import { useState } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view.tsx';
import type { FormSubmit } from '#source/client/forms.ts';
import type {
  GroupSimulationRequest,
  GroupSimulationView,
  LotPageView,
} from '#source/contract/api.ts';
import type { GroupPlan } from '#source/domain/group.ts';
import { simulateGroup } from '#source/client/api/lots.ts';
import { problemsOf } from '#source/client/api/transport.ts';
import { bindingLabel, copy, groupProblemLabel, shareModeLabel } from '#source/client/copy.ts';
import { Button } from '#source/client/design-system/button.tsx';
import { DataView } from '#source/client/design-system/data-view.tsx';
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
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
import { ShareMode } from '#source/domain/group.ts';

const EXTRA_ROW_COUNT = 2;
const shareModeOptions = Object.values(ShareMode).map((mode) => ({
  label: shareModeLabel(mode),
  value: mode,
}));

export function SimulationTool(props: SimulationToolProps): ReactNode {
  const { lot, opportunityId } = props;
  const [simulated, setSimulated] = useState<GroupSimulationView | null>(null);
  const [problems, setProblems] = useState<readonly string[]>([]);
  const rows: readonly SimulationRow[] = [
    ...lot.analysis.members.map((member) => ({
      contribution: centsToField(member.maximumContributionInCents),
      key: member.personId,
      share: basisPointsToField(member.typedShareInBasisPoints),
    })),
    ...Array.from({ length: EXTRA_ROW_COUNT }, (_, index) => ({
      contribution: '',
      key: `extra-${String(index)}`,
      share: '',
    })),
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
    <div className="simulation">
      <form className="form-page" onSubmit={submit}>
        <SelectField
          defaultValue={lot.opportunity.shareMode}
          label={copy.shareMode}
          name="shareMode"
          options={shareModeOptions}
        />
        {rows.map((row, index) => (
          <div className="field-row" key={row.key}>
            <MoneyField
              defaultValue={row.contribution}
              label={`${copy.member} ${String(index + 1)} · ${copy.maximumContribution}`}
              name="contribution"
            />
            <DecimalField
              defaultValue={row.share}
              label={`${copy.member} ${String(index + 1)} · ${copy.typedShare}`}
              name="share"
            />
          </div>
        ))}
        <ProblemList problems={problems} />
        <div className="dialog-actions">
          <Button isSubmit>{copy.runSimulation}</Button>
        </div>
      </form>
      {simulated == null ? null : <SimulationResult simulated={simulated} />}
    </div>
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
          <DataView
            columns={memberColumns(plan.sharesInBasisPoints)}
            name="simulation"
            rowKey={(line) => String(line.number)}
            rows={memberLines(plan)}
          />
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

function memberLines(plan: GroupPlan): readonly MemberLine[] {
  const lines: MemberLine[] = [];
  for (const [index, member] of plan.members.entries()) {
    lines.push({ member, number: index + 1 });
  }
  return lines;
}

function memberColumns(shares: readonly number[]): readonly DataColumn<MemberLine>[] {
  return [
    { label: copy.member, value: (line) => `${copy.member} ${String(line.number)}` },
    {
      isNumeric: true,
      label: copy.shareMode,
      value: (line) => formatPercent(shares[line.number - 1] ?? null),
    },
    {
      isNumeric: true,
      label: copy.bidAmount,
      value: (line) => formatMoney(line.member.bidShareInCents),
    },
    {
      isNumeric: true,
      label: copy.cashBeforeSale,
      value: (line) => formatMoney(line.member.cashBeforeSaleInCents),
    },
    {
      isNumeric: true,
      label: copy.profitShare,
      value: (line) => formatMoney(line.member.profitShareInCents),
    },
    {
      isNumeric: true,
      label: copy.shortfall,
      value: (line) => formatMoney(line.member.shortfallInCents),
    },
  ];
}

type SimulationResultProps = {
  simulated: GroupSimulationView;
};

type MemberLine = {
  member: MemberPlan;
  number: number;
};

type MemberPlan = GroupPlan['members'][number];

type SimulationRow = {
  contribution: string;
  key: string;
  share: string;
};

type SimulationToolProps = {
  lot: LotPageView;
  opportunityId: string;
};
