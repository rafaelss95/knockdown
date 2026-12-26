import type { ReactNode } from 'react';
import type { SettingsView } from '#source/contract/api';
import { copy } from '#source/client/copy';
import { FigureList } from '#source/client/design-system/figure-list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { formatCalendarDate, formatPercent } from '#source/client/format';
import { screenCopy } from '#source/client/texts/screen-copy';
import { hoursText } from '#source/client/texts/sentences';

export function PilotPanel(props: PilotPanelProps): ReactNode {
  const figures = (): ReadonlyArray<PilotFigure> => {
    const { metrics } = props.view;
    return [
      {
        label: copy.funnel.quickTriage,
        value: formatPercent(metrics.quickTriageShareInBasisPoints),
      },
      { label: copy.funnel.medianDecision, value: hoursText(metrics.medianDecisionHours) },
      {
        label: screenCopy.scenario.confirmedInputs,
        value: formatPercent(metrics.confirmedInputShareInBasisPoints),
      },
      { label: copy.bid.aboveCeilingTitle, value: String(metrics.bidsAboveCeilingCount) },
    ];
  };
  return (
    <Panel look={PanelLook.PLAIN} title={copy.funnel.pilotMetrics}>
      <FigureList
        figures={figures().map((figure) => ({
          label: figure.label,
          value: figure.value.length === 0 ? screenCopy.verdict.calculationPending : figure.value,
        }))}
      />
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {copy.funnel.weeklyTriage}:{' '}
        {props.view.metrics.weeklyTriageCounts
          .map((week) => `${formatCalendarDate(week.weekStart)}: ${String(week.count)}`)
          .join(' · ')}
      </Paragraph>
    </Panel>
  );
}

type PilotFigure = { label: string; value: string };

type PilotPanelProps = { view: SettingsView };
