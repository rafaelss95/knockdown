import type { ReactNode } from 'react';
import type { SettingsView } from '#source/contract/api.ts';
import { copy, hoursText } from '#source/client/copy.ts';
import { formatCalendarDate, formatPercent } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';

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
    <section aria-labelledby="pilot-title" className="panel">
      <h2 id="pilot-title">{copy.pilotMetrics}</h2>
      <dl className="figures">
        {figures().map((figure) => (
          <div key={contentKey(figure)} className="figure-item">
            <dt>{figure.label}</dt>
            <dd>{figure.value.length === 0 ? copy.calculationPending : figure.value}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">
        {copy.weeklyTriage}:{' '}
        {props.view.metrics.weeklyTriageCounts
          .map((week) => `${formatCalendarDate(week.weekStart)}: ${String(week.count)}`)
          .join(' · ')}
      </p>
    </section>
  );
}

type PilotFigure = {
  label: string;
  value: string;
};

type PilotPanelProps = {
  view: SettingsView;
};
