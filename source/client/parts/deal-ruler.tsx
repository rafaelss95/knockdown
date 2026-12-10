import type { KeyboardEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { simulateBid } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { centsToInput, formatMoney, formatPercent, parseCents } from '#source/client/format.ts';
import { submittedForm } from '#source/client/forms.ts';
import { RulerSegments } from '#source/client/parts/ruler-segments.tsx';
import {
  rulerGeometry,
  rulerHeight,
  rulerWidth,
  tickPositions,
  tickWidth,
} from '#source/client/ruler-geometry.ts';

const SIMULATION_DELAY_IN_MILLISECONDS = 120;
const BID_STEP_IN_CENTS = 10_000;
const LARGE_STEP_IN_CENTS = 100_000;

export function DealRuler(props: DealRulerProps): ReactNode {
  const [base, setBase] = useState(props.analysis);
  const [shown, setShown] = useState(props.analysis);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestCount = useRef(0);
  if (base !== props.analysis) {
    setBase(props.analysis);
    setShown(props.analysis);
  }
  const simulate = async (text: string): Promise<void> => {
    const bidInCents = parseCents(text);
    if (bidInCents == null) {
      return;
    }
    requestCount.current += 1;
    const requestNumber = requestCount.current;
    try {
      const view = await simulateBid(props.opportunityId, bidInCents);
      if (requestNumber === requestCount.current) {
        setShown(view.analysis);
      }
    } catch {
      setShown(props.analysis);
    }
  };
  const schedule = (text: string): void => {
    if (timer.current != null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      void simulate(text);
    }, SIMULATION_DELAY_IN_MILLISECONDS);
  };
  const step = (event: KeyboardEvent<HTMLInputElement>): void => {
    const direction = pageDirection(event.key);
    const hammer = event.currentTarget;
    if (direction === 0) {
      return;
    }
    event.preventDefault();
    const current = parseCents(hammer.value) ?? 0;
    const maximum = parseCents(hammer.max) ?? current;
    const next = Math.min(maximum, Math.max(0, current + direction * LARGE_STEP_IN_CENTS));
    hammer.value = centsToInput(next);
    schedule(hammer.value);
  };
  useEffect(
    () => () => {
      if (timer.current != null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );
  return props.analysis.evaluation.result ? (
    <section aria-labelledby="ruler-title" className="panel ruler-panel">
      <h2 id="ruler-title">{copy.ruler}</h2>
      <RulerDrawing analysis={shown} />
      <p className="muted">
        {copy.pocketBidLimit} {formatMoney(props.analysis.groupPlan?.pocketBidLimitInCents ?? null)}{' '}
        · {copy.plannedBid} {formatMoney(props.analysis.scenario.plannedBidInCents)} ·{' '}
        {copy.bidLimit} {formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null)} ·{' '}
        {copy.salePrice} {formatMoney(props.analysis.evaluation.result.salePriceInCents)}
      </p>
      <form
        className="hammer-form"
        onSubmit={(event) => {
          const form = submittedForm(event);
          void simulate(String(form.get('bid') ?? ''));
        }}
      >
        <label className="label" htmlFor="hammer">
          {copy.bidAmount}
        </label>
        <input
          className="hammer"
          id="hammer"
          max={centsToInput(props.analysis.evaluation.result.salePriceInCents)}
          min="0"
          name="bid"
          onChange={(event) => schedule(event.currentTarget.value)}
          onKeyDown={step}
          step={centsToInput(BID_STEP_IN_CENTS)}
          type="range"
          defaultValue={centsToInput(props.analysis.evaluation.result.bidInCents)}
        />
        <p className="muted">{copy.rulerHelp}</p>
        <button className="button" type="submit">
          {copy.simulate}
        </button>
      </form>
      <RulerFigures analysis={shown} />
    </section>
  ) : (
    <p className="muted">{copy.calculationPending}</p>
  );
}

function RulerGeometry(props: RulerGeometryProps): ReactNode {
  return props.geometry == null ? null : <RulerSegments geometry={props.geometry} />;
}

function RulerDrawing(props: RulerPartProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="ruler ruler-large"
      preserveAspectRatio="none"
      viewBox={`0 0 ${String(rulerWidth())} ${String(rulerHeight())}`}
    >
      <RulerGeometry geometry={rulerGeometry(props.analysis)} />
      {tickPositions(props.analysis).map((position) => (
        <rect
          key={position}
          className="tick"
          height={rulerHeight()}
          width={tickWidth()}
          x={position}
          y="0"
        />
      ))}
    </svg>
  );
}

function RulerFigures(props: RulerPartProps): ReactNode {
  return props.analysis.evaluation.result ? (
    <dl className="figures">
      <div className="figure-item">
        <dt>{copy.bidAmount}</dt>
        <dd data-part="bid">{formatMoney(props.analysis.evaluation.result.bidInCents)}</dd>
      </div>
      <div className="figure-item">
        <dt>{copy.profit}</dt>
        <dd
          data-part="profit"
          data-tone={props.analysis.evaluation.result.profitInCents < 0 ? 'loss' : 'profit'}
        >
          {formatMoney(props.analysis.evaluation.result.profitInCents)}
        </dd>
      </div>
      <div className="figure-item">
        <dt>{copy.returnOnTotalCost}</dt>
        <dd>{formatPercent(props.analysis.evaluation.result.returnOnTotalCostInBasisPoints)}</dd>
      </div>
      <div className="figure-item">
        <dt>{copy.returnOnBid}</dt>
        <dd>{formatPercent(props.analysis.evaluation.result.returnOnBidInBasisPoints)}</dd>
      </div>
      <div className="figure-item">
        <dt>{copy.ceiling}</dt>
        <dd>{formatMoney(props.analysis.ceilingInCents)}</dd>
      </div>
    </dl>
  ) : null;
}

function pageDirection(key: string): number {
  switch (key) {
    case 'PageDown': {
      return -1;
    }
    case 'PageUp': {
      return 1;
    }
    default: {
      return 0;
    }
  }
}

type DealRulerProps = {
  analysis: LotAnalysis;
  opportunityId: string;
};

type RulerPartProps = {
  analysis: LotAnalysis;
};

type RulerGeometryProps = {
  geometry: ReturnType<typeof rulerGeometry>;
};
