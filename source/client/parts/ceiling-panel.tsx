import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { bindingLabel, copy } from '#source/client/copy.ts';
import { formatMoney } from '#source/client/format.ts';

export function CeilingPanel(props: CeilingPanelProps): ReactNode {
  const { analysis } = props.view;
  const plan = analysis.groupPlan;
  return (
    <section aria-labelledby="ceiling-title" className="panel">
      <h2 id="ceiling-title">{copy.ceiling}</h2>
      <ul className="ceiling-list">
        <CeilingRow
          label={copy.ceiling}
          note={plan == null ? copy.calculationPending : bindingLabel(plan.bindingLimit)}
          value={formatMoney(analysis.ceilingInCents)}
        />
        {plan == null ? null : (
          <>
            <CeilingRow
              label={copy.pocketCeiling}
              note={null}
              value={formatMoney(plan.pocketCeilingInCents)}
            />
            <CeilingRow
              label={copy.pocketBidLimit}
              note={null}
              value={formatMoney(plan.pocketBidLimitInCents)}
            />
          </>
        )}
      </ul>
    </section>
  );
}

function CeilingRow(props: CeilingRowProps): ReactNode {
  return (
    <li className="ceiling-row">
      <span className="ceiling-text">
        <span className="ceiling-label">{props.label}</span>
        {props.note == null ? null : <span className="panel-note">{props.note}</span>}
      </span>
      <span className="ceiling-value">{props.value}</span>
    </li>
  );
}

type CeilingPanelProps = {
  view: LotPageView;
};

type CeilingRowProps = {
  label: string;
  note: string | null;
  value: string;
};
