import type { ReactNode } from 'react';
import type { SettingsView } from '#source/contract/api.ts';
import { copy, hoursText } from '#source/client/copy.ts';
import { FigureList } from '#source/client/design-system/figure-list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { formatCalendarDate, formatPercent } from '#source/client/format.ts';

export function PilotPanel(props: PilotPanelProps): ReactNode {
  const figures = (): readonly PilotFigure[] => {
    const { metrics } = props.view;
    return [
      { label: copy.quickTriage, value: formatPercent(metrics.quickTriageShareInBasisPoints) },
      { label: copy.medianDecision, value: hoursText(metrics.medianDecisionHours) },
      {
        label: copy.confirmedInputs,
        value: formatPercent(metrics.confirmedInputShareInBasisPoints),
      },
      { label: copy.bidsAboveCeiling, value: String(metrics.bidsAboveCeilingCount) },
    ];
  };
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.pilotMetrics}>
      <FigureList
        figures={figures().map((figure) => ({
          label: figure.label,
          value: figure.value.length === 0 ? copy.calculationPending : figure.value,
        }))}
      />
      <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
        {copy.weeklyTriage}:{' '}
        {props.view.metrics.weeklyTriageCounts
          .map((week) => `${formatCalendarDate(week.weekStart)}: ${String(week.count)}`)
          .join(' · ')}
      </Paragraph>
    </Panel>
  );
}

type PilotFigure = {
  label: string;
  value: string;
};

type PilotPanelProps = {
  view: SettingsView;
};
