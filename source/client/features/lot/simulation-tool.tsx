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
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { PageForm } from '#source/client/design-system/page-form.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { Paragraph, Text, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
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
    <Stack gap={Space.XLARGE}>
      <PageForm actions={<Button isSubmit>{copy.runSimulation}</Button>} isPlain onSubmit={submit}>
        <SelectField
          defaultValue={lot.opportunity.shareMode}
          label={copy.shareMode}
          name="shareMode"
          options={shareModeOptions}
        />
        {rows.map((row, index) => (
          <FieldRow key={row.key}>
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
    <Panel look={PanelStyle.PLAIN} title={copy.simulationResult}>
      {props.simulated.problems.length > 0 ? (
        <List gap={Space.LARGE}>
          {props.simulated.problems.map((problem) => (
            <ListItem key={problem}>
              <Text size={TextSize.BODY} tone={TextTone.HIGHLIGHT}>
                {groupProblemLabel(problem)}
              </Text>
            </ListItem>
          ))}
        </List>
      ) : null}
      {plan ? (
        <>
          <FigureList
            figures={[
              { label: copy.bidAmount, value: formatMoney(props.simulated.bidInCents) },
              { label: copy.pocketCeiling, value: formatMoney(plan.pocketCeilingInCents) },
              { label: copy.pocketBidLimit, value: formatMoney(plan.pocketBidLimitInCents) },
              { label: copy.ceiling, value: formatMoney(plan.groupBidCeilingInCents) },
            ]}
          />
          <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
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
        <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
          {copy.calculationPending}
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
