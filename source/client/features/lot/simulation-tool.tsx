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
import { problemsOf } from '#source/client/api/transport';
import { copy } from '#source/client/copy';
import { Button } from '#source/client/design-system/button';
import { DataView } from '#source/client/design-system/data-view';
import { FigureList } from '#source/client/design-system/figure-list';
import { FieldRow } from '#source/client/design-system/form-section';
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
import {
  basisPointsToField,
  centsToField,
  formatMoney,
  formatPercent,
  parseBasisPoints,
  parseCents,
} from '#source/client/format';
import { FormError, formText, formTexts, submittedForm } from '#source/client/forms';
import { bindingLabel, groupProblemLabel, shareModeLabel } from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { ShareMode } from '#source/domain/group';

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
    <Stack gap={Space.XLARGE}>
      <PageForm
        actions={<Button isSubmit>{screenCopy.scenario.runSimulation}</Button>}
        isPlain
        onSubmit={submit}
      >
        <SelectField
          defaultValue={lot.opportunity.shareMode}
          label={screenCopy.deal.shareMode}
          name="shareMode"
          options={shareModeOptions}
        />
        {rows.map((row, index) => (
          <FieldRow key={row.key}>
            <MoneyField
              defaultValue={row.contribution}
              label={`${screenCopy.member.title} ${String(index + 1)} · ${screenCopy.deal.maximumContribution}`}
              name="contribution"
            />
            <PercentField
              defaultValue={row.share}
              label={`${screenCopy.member.title} ${String(index + 1)} · ${screenCopy.deal.typedShare}`}
              name="share"
            />
          </FieldRow>
        ))}
        <ProblemList problems={problems} />
      </PageForm>
      {simulated == null ? null : <SimulationResult simulated={simulated} />}
    </Stack>
  );
}

function SimulationResult(props: SimulationResultProps): ReactNode {
  const { plan } = props.simulated;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.scenario.simulationResult}>
      {props.simulated.problems.length > 0 ? (
        <List.Root gap={Space.LARGE}>
          {props.simulated.problems.map((problem) => (
            <List.Item key={problem}>
              <Text size={TextSize.BODY} tone={Tone.WARNING}>
                {groupProblemLabel(problem)}
              </Text>
            </List.Item>
          ))}
        </List.Root>
      ) : null}
      {plan ? (
        <>
          <FigureList
            figures={[
              { label: copy.bid.amount, value: formatMoney(props.simulated.bidInCents) },
              {
                label: screenCopy.verdict.pocketCeiling,
                value: formatMoney(plan.pocketCeilingInCents),
              },
              {
                label: screenCopy.verdict.pocketBidLimit,
                value: formatMoney(plan.pocketBidLimitInCents),
              },
              {
                label: screenCopy.verdict.ceiling,
                value: formatMoney(plan.groupBidCeilingInCents),
              },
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
      ) : (
        <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
          {screenCopy.verdict.calculationPending}
        </Paragraph>
      )}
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

function memberLines(plan: GroupPlan): readonly MemberLine[] {
  const lines: MemberLine[] = [];
  for (const [index, member] of plan.members.entries()) {
    lines.push({ member, number: index + 1 });
  }
  return lines;
}

function memberColumns(shares: readonly number[]): readonly DataColumn<MemberLine>[] {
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

type SimulationResultProps = { simulated: GroupSimulationView };

type MemberLine = { member: MemberPlan; number: number };

type MemberPlan = GroupPlan['members'][number];

type SimulationRow = { contribution: string; key: string; share: string };

type SimulationToolProps = { lot: LotPageView; opportunityId: string };
