import type { ReactNode } from 'react';
import { useState } from 'react';
import type { DataColumn } from '#source/client/design-system/data-view';
import type { FormSubmit } from '#source/client/forms';
import type {
  GroupSimulationRequest,
  GroupSimulationView,
  LotPageView,
} from '#source/contract/api';
import type { GroupPlan } from '#source/domain/group';
import { simulateGroup } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { DataView } from '#source/client/design-system/data-view';
import { FigureList } from '#source/client/design-system/figure-list';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section';
import { Space, Stack } from '#source/client/design-system/layout';
import { List } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { PageForm } from '#source/client/design-system/page-form';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { PercentField } from '#source/client/design-system/percent-field';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { shareModeOptions } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
  parseBasisPoints,
  parseCents,
} from '#source/client/format';
import { FormError, formText, formTexts, submittedForm } from '#source/client/forms';
import { bindingLabel, groupProblemLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { ShareMode } from '#source/domain/group';

const EXTRA_ROW_COUNT = 2;

export function SimulationTool(props: SimulationToolProps): ReactNode {
  const { lot } = props;
  const [simulated, setSimulated] = useState<GroupSimulationView | null>(null);
  const action = useViewAction<GroupSimulationView>(setSimulated);
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.run(() => simulateGroup(lot.opportunity.id, simulationFrom(form)));
  };
  return (
    <Stack gap={Space.XLARGE}>
      <PageForm
        actions={<Button isSubmit>{screenCopy.scenario.runSimulation}</Button>}
        onSubmit={submit}
      >
        <SelectField
          defaultValue={lot.opportunity.shareMode}
          label={screenCopy.deal.shareMode}
          name="shareMode"
          options={shareModeOptions}
        />
        {simulationRows(lot).map((row, index) => (
          <Fieldset key={row.key} legend={`${screenCopy.member.title} ${String(index + 1)}`}>
            <FieldRow>
              <MoneyField
                defaultValue={row.contribution}
                label={screenCopy.deal.maximumContribution}
                name="contribution"
              />
              <PercentField
                defaultValue={row.share}
                label={screenCopy.deal.typedShare}
                name="share"
              />
            </FieldRow>
          </Fieldset>
        ))}
        <ProblemList problems={action.problems()} />
      </PageForm>
      {simulated == null ? null : <SimulationResult simulated={simulated} />}
    </Stack>
  );
}

function SimulationResult(props: SimulationResultProps): ReactNode {
  const { bidInCents, plan, problems } = props.simulated;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.scenario.simulationResult}>
      {problems.length > 0 ? (
        <List.Root gap={Space.LARGE}>
          {problems.map((problem) => (
            <List.Item key={problem}>
              <Text size={TextSize.BODY} tone={Tone.WARNING}>
                {groupProblemLabel(problem)}
              </Text>
            </List.Item>
          ))}
        </List.Root>
      ) : null}
      <PlanResult bidInCents={bidInCents} plan={plan} />
    </Panel>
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

function memberLines(plan: GroupPlan): ReadonlyArray<MemberLine> {
  const lines: MemberLine[] = [];
  for (const [index, member] of plan.members.entries()) {
    lines.push({ member, number: index + 1 });
  }
  return lines;
}

function memberColumns(shares: ReadonlyArray<number>): ReadonlyArray<DataColumn<MemberLine>> {
  return [
    {
      label: screenCopy.member.title,
      value: (line) => `${screenCopy.member.title} ${String(line.number)}`,
    },
    {
      isNumeric: true,
      label: screenCopy.deal.shareMode,
      value: (line) => formatPercent(shares[line.number - 1] ?? null),
    },
    {
      isNumeric: true,
      label: copy.bid.amount,
      value: (line) => formatMoney(line.member.bidShareInCents),
    },
    {
      isNumeric: true,
      label: screenCopy.scenario.cashBeforeSale,
      value: (line) => formatMoney(line.member.cashBeforeSaleInCents),
    },
    {
      isNumeric: true,
      label: screenCopy.deal.profitShare,
      value: (line) => formatMoney(line.member.profitShareInCents),
    },
    {
      isNumeric: true,
      label: screenCopy.verdict.shortfall,
      value: (line) => formatMoney(line.member.shortfallInCents),
    },
  ];
}

function simulationRows(lot: LotPageView): ReadonlyArray<SimulationRow> {
  return [
    ...lot.analysis.members.map((member) => ({
      contribution: centsToField(member.maximumContributionInCents),
      key: member.personId,
      share: basisPointsToField(member.typedShareInBasisPoints),
    })),
    ...Array.from({ length: EXTRA_ROW_COUNT }, (_item, index) => ({
      contribution: '',
      key: `extra-${String(index)}`,
      share: '',
    })),
  ];
}

function PlanResult({ bidInCents, plan }: PlanResultProps): ReactNode {
  if (plan == null) {
    return (
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {screenCopy.verdict.calculationPending}
      </Paragraph>
    );
  }
  return (
    <>
      <FigureList
        figures={[
          { label: copy.bid.amount, value: formatMoney(bidInCents) },
          {
            label: screenCopy.verdict.pocketCeiling,
            value: formatMoney(plan.pocketCeilingInCents),
          },
          {
            label: screenCopy.verdict.pocketBidLimit,
            value: formatMoney(plan.pocketBidLimitInCents),
          },
          { label: screenCopy.verdict.ceiling, value: formatMoney(plan.groupBidCeilingInCents) },
        ]}
      />
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {bindingLabel(plan.bindingLimit)}
      </Paragraph>
      <DataView
        columns={memberColumns(plan.sharesInBasisPoints)}
        name="simulation"
        rowKey={(line) => String(line.number)}
        rows={memberLines(plan)}
      />
    </>
  );
}

type SimulationResultProps = { simulated: GroupSimulationView };

type MemberLine = { member: MemberPlan; number: number };

type MemberPlan = GroupPlan['members'][number];

type SimulationRow = { contribution: string; key: string; share: string };

type SimulationToolProps = { lot: LotPageView };

type PlanResultProps = {
  bidInCents: GroupSimulationView['bidInCents'];
  plan: GroupSimulationView['plan'];
};
