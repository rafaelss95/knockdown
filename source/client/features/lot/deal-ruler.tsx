import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { LotAnalysis } from '#source/contract/shared';
import { saveScenario, simulateBid } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { FigureList } from '#source/client/design-system/figure-list';
import { InlineForm, ValueBox } from '#source/client/design-system/inline-form';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { ScrubSlider } from '#source/client/design-system/scrub-slider';
import { SegmentBar, SegmentBarSize } from '#source/client/design-system/segment-bar';
import { useNotify } from '#source/client/design-system/toast';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { hammerMark, rulerSegments } from '#source/client/features/common/ruler-parts';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatMoney, formatPercent } from '#source/client/format';
import {
  rulerGeometry,
  RULER_HEIGHT_IN_PIXELS,
  RULER_WIDTH_IN_PIXELS,
  TICK_WIDTH_IN_PIXELS,
  tickPositions,
} from '#source/client/ruler-geometry';
import { screenCopy } from '#source/client/texts/screen-copy';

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
  const action = useViewAction<LotPageView>(props.onView);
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
      notify(copy.bid.usedInScenario);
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
    <Panel
      look={PanelLook.PLAIN}
      note={screenCopy.verdict.rulerHelp}
      title={screenCopy.verdict.ruler}
    >
      <RulerDrawing analysis={shown} />
      <Paragraph size={TextSize.SMALL} tone={Emphasis.SOFT}>
        {screenCopy.verdict.pocketBidLimit}{' '}
        {formatMoney(props.analysis.groupPlan?.pocketBidLimitInCents ?? null)} · {copy.bid.planned}{' '}
        {formatMoney(props.analysis.scenario.plannedBidInCents)} · {copy.bid.limit}{' '}
        {formatMoney(props.analysis.breakEven?.bidLimitInCents ?? null)} · {copy.lot.salePrice}{' '}
        {formatMoney(props.analysis.evaluation.result.salePriceInCents)}
      </Paragraph>
      <RulerFigures analysis={shown} />
      <InlineForm
        onSubmit={(event) => {
          event.preventDefault();
          void applyToScenario();
        }}
      >
        <ValueBox>{formatMoney(Math.round(bidInReais * CENTS_PER_REAL))}</ValueBox>
        <ScrubSlider
          label={copy.bid.amount}
          largeStep={LARGE_STEP_IN_REAIS}
          maximum={props.analysis.evaluation.result.salePriceInCents / CENTS_PER_REAL}
          minimum={0}
          onChange={schedule}
          step={BID_STEP_IN_REAIS}
          value={bidInReais}
        />
        <Button
          isBusy={action.isSaving()}
          isSubmit
          look={ButtonLook.SECONDARY}
          size={ButtonSize.SMALL}
        >
          {copy.bid.applyToScenario}
        </Button>
      </InlineForm>
    </Panel>
  ) : (
    <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
      {screenCopy.verdict.calculationPending}
    </Paragraph>
  );
}

function RulerDrawing(props: RulerPartProps): ReactNode {
  const geometry = rulerGeometry(props.analysis);
  return (
    <SegmentBar
      height={RULER_HEIGHT_IN_PIXELS}
      marks={[
        ...(geometry == null ? [] : [hammerMark(geometry)]),
        ...tickPositions(props.analysis).map((position) => ({
          isStrong: false,
          position,
          width: TICK_WIDTH_IN_PIXELS,
        })),
      ]}
      segments={geometry == null ? [] : rulerSegments(geometry)}
      size={SegmentBarSize.LARGE}
      width={RULER_WIDTH_IN_PIXELS}
    />
  );
}

function RulerFigures(props: RulerPartProps): ReactNode {
  const { result } = props.analysis.evaluation;
  return result ? (
    <FigureList
      figures={[
        { label: copy.bid.amount, value: formatMoney(result.bidInCents) },
        {
          label: screenCopy.verdict.profit,
          tone: result.profitInCents < 0 ? Tone.DANGER : Tone.SUCCESS,
          value: formatMoney(result.profitInCents),
        },
        {
          label: screenCopy.verdict.returnOnTotalCost,
          value: formatPercent(result.returnOnTotalCostInBasisPoints),
        },
        {
          label: screenCopy.verdict.returnOnBid,
          value: formatPercent(result.returnOnBidInBasisPoints),
        },
        { label: screenCopy.verdict.ceiling, value: formatMoney(props.analysis.ceilingInCents) },
      ]}
    />
  ) : null;
}

type DealRulerProps = {
  analysis: LotAnalysis;
  onView: (view: LotPageView) => void;
  opportunityId: string;
};

type RulerPartProps = { analysis: LotAnalysis };
