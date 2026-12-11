import type { ReactNode } from 'react';
import { Slider } from '@base-ui/react/slider';
import { useEffect, useRef, useState } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import type { LotAnalysis } from '#source/contract/shared.ts';
import { saveScenario, simulateBid } from '#source/client/api/lots.ts';
import { copy } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { useNotify } from '#source/client/design-system/toast.tsx';
import { RulerSegments } from '#source/client/features/common/ruler-segments.tsx';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formatMoney, formatPercent } from '#source/client/format.ts';
import {
  rulerGeometry,
  rulerHeight,
  rulerWidth,
  tickPositions,
  tickWidth,
} from '#source/client/ruler-geometry.ts';

const SIMULATION_DELAY_IN_MILLISECONDS = 120;
const CENTS_PER_REAL = 100;
const BID_STEP_IN_REAIS = 100;
const LARGE_STEP_IN_REAIS = 1000;

export function DealRuler(props: DealRulerProps): ReactNode {
  const [base, setBase] = useState(props.analysis);
  const [shown, setShown] = useState(props.analysis);
  const [bidInReais, setBidInReais] = useState(
    (props.analysis.evaluation.result?.bidInCents ?? 0) / CENTS_PER_REAL,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestCount = useRef(0);
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const notify = useNotify();
  if (base !== props.analysis) {
    setBase(props.analysis);
    setShown(props.analysis);
    setBidInReais((props.analysis.evaluation.result?.bidInCents ?? 0) / CENTS_PER_REAL);
  }
  const simulate = async (reais: number): Promise<void> => {
    const bidInCents = Math.round(reais * CENTS_PER_REAL);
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
  const applyToScenario = async (): Promise<void> => {
    const { scenario } = props.analysis;
    const isSaved = await action.run(async () =>
      saveScenario(props.opportunityId, {
        monthsToSale: scenario.monthsToSale,
        plannedBidInCents: Math.round(bidInReais * CENTS_PER_REAL),
        salePriceEvidence: scenario.salePriceEvidence,
        salePriceInCents: scenario.salePriceInCents,
        targetProfitInCents: scenario.targetProfitInCents,
      }),
    );
    if (isSaved) {
      notify(copy.bidUsedInScenario);
    }
  };
  const schedule = (reais: number): void => {
    setBidInReais(reais);
    if (timer.current != null) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      void simulate(reais);
    }, SIMULATION_DELAY_IN_MILLISECONDS);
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
      <div className="ruler-head">
        <h2 id="ruler-title">{copy.ruler}</h2>
        <p className="panel-note">{copy.rulerHelp}</p>
      </div>
      <RulerDrawing analysis={shown} />
      <p className="ruler-legend">
        {copy.pocketBidLimit} {formatMoney(props.analysis.groupPlan?.pocketBidLimitInCents ?? null)}{' '}
        · {copy.plannedBid} {formatMoney(props.analysis.scenario.plannedBidInCents)} ·{' '}
        {copy.bidLimit} {formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null)} ·{' '}
        {copy.salePrice} {formatMoney(props.analysis.evaluation.result.salePriceInCents)}
      </p>
      <RulerFigures analysis={shown} />
      <form
        className="hammer-form"
        onSubmit={(event) => {
          event.preventDefault();
          void applyToScenario();
        }}
      >
        <output className="hammer-value">
          {formatMoney(Math.round(bidInReais * CENTS_PER_REAL))}
        </output>
        <Slider.Root
          className="slider hammer"
          largeStep={LARGE_STEP_IN_REAIS}
          max={props.analysis.evaluation.result.salePriceInCents / CENTS_PER_REAL}
          min={0}
          onValueChange={(value) => {
            if (typeof value === 'number') {
              schedule(value);
            }
          }}
          step={BID_STEP_IN_REAIS}
          value={bidInReais}
        >
          <Slider.Control className="slider-control">
            <Slider.Track className="slider-track">
              <Slider.Indicator className="slider-indicator" />
              <Slider.Thumb aria-label={copy.bidAmount} className="slider-thumb hammer-thumb" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <Button
          isBusy={action.isSaving()}
          isDisabled={action.isSaving()}
          isSubmit
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.applyBidToScenario}
        </Button>
      </form>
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

type DealRulerProps = {
  analysis: LotAnalysis;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type RulerPartProps = {
  analysis: LotAnalysis;
};

type RulerGeometryProps = {
  geometry: ReturnType<typeof rulerGeometry>;
};
