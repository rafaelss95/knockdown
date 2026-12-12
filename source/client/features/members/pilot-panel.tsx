import type { ReactNode } from 'react';
import type { SettingsView } from '#source/contract/api';
import { copy, hoursText } from '#source/client/copy';
import { FigureList } from '#source/client/design-system/figure-list';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { formatCalendarDate, formatPercent } from '#source/client/format';

export function PilotPanel(props: PilotPanelProps): ReactNode {
  const figures = (): readonly PilotFigure[] => {
    const { metrics } = props.view;
    return [
      {
        label: copy.pipeline.quickTriage,
        value: formatPercent(metrics.quickTriageShareInBasisPoints),
      },
      { label: copy.pipeline.medianDecision, value: hoursText(metrics.medianDecisionHours) },
      {
        label: copy.scenario.confirmedInputs,
        value: formatPercent(metrics.confirmedInputShareInBasisPoints),
      },
      { label: copy.bid.aboveCeilingTitle, value: String(metrics.bidsAboveCeilingCount) },
    ];
  };
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.pipeline.pilotMetrics}>
      <FigureList
        figures={figures().map((figure) => ({
          label: figure.label,
          value: figure.value.length === 0 ? copy.verdict.calculationPending : figure.value,
        }))}
      />
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
        {copy.pipeline.weeklyTriage}:{' '}
        {props.view.metrics.weeklyTriageCounts
          .map((week) => `${formatCalendarDate(week.weekStart)}: ${String(week.count)}`)
          .join(' · ')}
      </Paragraph>
    </Panel>
  );
}

type PilotFigure = { readonly label: string; readonly value: string };

type PilotPanelProps = { readonly view: SettingsView };
