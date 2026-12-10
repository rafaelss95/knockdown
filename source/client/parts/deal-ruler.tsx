import type { JSX } from '@solidjs/web';
import { createSignal, For, onSettled, Show } from 'solid-js';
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

export function DealRuler(props: DealRulerProps): JSX.Element {
  const [shown, setShown] = createSignal(() => props.analysis);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let requestCount = 0;
  const simulate = async (text: string): Promise<void> => {
    const bidInCents = parseCents(text);
    if (bidInCents == null) {
      return;
    }
    requestCount += 1;
    const requestNumber = requestCount;
    try {
      const view = await simulateBid(props.opportunityId, bidInCents);
      if (requestNumber === requestCount) {
        setShown(view.analysis);
      }
    } catch {
      setShown(() => props.analysis);
    }
  };
  const schedule = (text: string): void => {
    if (timer != null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      void simulate(text);
    }, SIMULATION_DELAY_IN_MILLISECONDS);
  };
  const step = (event: KeyboardEvent): void => {
    const direction = pageDirection(event.key);
    const hammer = event.currentTarget;
    if (direction === 0 || !(hammer instanceof HTMLInputElement)) {
      return;
    }
    event.preventDefault();
    const current = parseCents(hammer.value) ?? 0;
    const maximum = parseCents(hammer.max) ?? current;
    const next = Math.min(maximum, Math.max(0, current + direction * LARGE_STEP_IN_CENTS));
    hammer.value = centsToInput(next);
    schedule(hammer.value);
  };
  onSettled(() => () => {
    if (timer != null) {
      clearTimeout(timer);
    }
  });
  return (
    <Show
      fallback={<p class="muted">{copy.calculationPending}</p>}
      when={props.analysis.evaluation.result}
    >
      {(base) => (
        <section aria-labelledby="ruler-title" class="panel ruler-panel">
          <h2 id="ruler-title">{copy.ruler}</h2>
          <RulerDrawing analysis={shown()} />
          <p class="muted">
            {copy.pocketBidLimit}{' '}
            {formatMoney(props.analysis.groupPlan?.pocketBidLimitInCents ?? null)} ·{' '}
            {copy.plannedBid} {formatMoney(props.analysis.scenario.plannedBidInCents)} ·{' '}
            {copy.bidLimit} {formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null)} ·{' '}
            {copy.salePrice} {formatMoney(base().salePriceInCents)}
          </p>
          <form
            class="hammer-form"
            onSubmit={(event) => {
              const form = submittedForm(event);
              void simulate(String(form.get('bid') ?? ''));
            }}
          >
            <label class="label" for="hammer">
              {copy.bidAmount}
            </label>
            <input
              class="hammer"
              id="hammer"
              max={centsToInput(base().salePriceInCents)}
              min="0"
              name="bid"
              onInput={(event) => schedule(event.currentTarget.value)}
              onKeyDown={step}
              step={centsToInput(BID_STEP_IN_CENTS)}
              type="range"
              value={centsToInput(base().bidInCents)}
            />
            <p class="muted">{copy.rulerHelp}</p>
            <button class="button" type="submit">
              {copy.simulate}
            </button>
          </form>
          <RulerFigures analysis={shown()} />
        </section>
      )}
    </Show>
  );
}

function RulerDrawing(props: RulerPartProps): JSX.Element {
  return (
    <svg
      aria-hidden="true"
      class="ruler ruler-large"
      preserveAspectRatio="none"
      viewBox={`0 0 ${String(rulerWidth())} ${String(rulerHeight())}`}
    >
      <Show when={rulerGeometry(props.analysis)}>
        {(geometry) => <RulerSegments geometry={geometry()} />}
      </Show>
      <For each={tickPositions(props.analysis)}>
        {(position) => (
          <rect class="tick" height={rulerHeight()} width={tickWidth()} x={position} y="0" />
        )}
      </For>
    </svg>
  );
}

function RulerFigures(props: RulerPartProps): JSX.Element {
  return (
    <Show when={props.analysis.evaluation.result}>
      {(result) => (
        <dl class="figures">
          <div class="figure-item">
            <dt>{copy.bidAmount}</dt>
            <dd data-part="bid">{formatMoney(result().bidInCents)}</dd>
          </div>
          <div class="figure-item">
            <dt>{copy.profit}</dt>
            <dd data-part="profit" data-tone={result().profitInCents < 0 ? 'loss' : 'profit'}>
              {formatMoney(result().profitInCents)}
            </dd>
          </div>
          <div class="figure-item">
            <dt>{copy.returnOnTotalCost}</dt>
            <dd>{formatPercent(result().returnOnTotalCostInBasisPoints)}</dd>
          </div>
          <div class="figure-item">
            <dt>{copy.returnOnBid}</dt>
            <dd>{formatPercent(result().returnOnBidInBasisPoints)}</dd>
          </div>
          <div class="figure-item">
            <dt>{copy.ceiling}</dt>
            <dd>{formatMoney(props.analysis.ceilingInCents)}</dd>
          </div>
        </dl>
      )}
    </Show>
  );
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
