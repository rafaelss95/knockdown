import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { LotAnalysis } from '#source/contract/shared';
import { saveScenario, simulateBid } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { FigureList, FigureTone } from '#source/client/design-system/figure-list';
import { InlineForm, ValueBox } from '#source/client/design-system/inline-form';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ScrubSlider } from '#source/client/design-system/scrub-slider';
import { SegmentBar, SegmentBarSize } from '#source/client/design-system/segment-bar';
import { useNotify } from '#source/client/design-system/toast';
import { Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { hammerMark, rulerSegments } from '#source/client/features/common/ruler-parts';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatMoney, formatPercent } from '#source/client/format';
import {
  rulerGeometry,
  rulerHeight,
  rulerWidth,
  tickPositions,
  tickWidth,
} from '#source/client/ruler-geometry';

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
    <Panel look={PanelStyle.PLAIN} note={copy.verdict.rulerHelp} title={copy.verdict.ruler}>
      <RulerDrawing analysis={shown} />
      <Paragraph size={TextSize.SMALL} tone={TextTone.SOFT}>
        {copy.verdict.pocketBidLimit}{' '}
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
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.bid.applyToScenario}
        </Button>
      </InlineForm>
    </Panel>
  ) : (
    <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
      {copy.verdict.calculationPending}
    </Paragraph>
  );
}

function RulerDrawing(props: RulerPartProps): ReactNode {
  const geometry = rulerGeometry(props.analysis);
  return (
    <SegmentBar
      height={rulerHeight()}
      marks={[
        ...(geometry == null ? [] : [hammerMark(geometry)]),
        ...tickPositions(props.analysis).map((position) => ({
          isStrong: false,
          position,
          width: tickWidth(),
        })),
      ]}
      segments={geometry == null ? [] : rulerSegments(geometry)}
      size={SegmentBarSize.LARGE}
      width={rulerWidth()}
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
          label: copy.verdict.profit,
          tone: result.profitInCents < 0 ? FigureTone.DANGER : FigureTone.SUCCESS,
          value: formatMoney(result.profitInCents),
        },
        {
          label: copy.verdict.returnOnTotalCost,
          value: formatPercent(result.returnOnTotalCostInBasisPoints),
        },
        { label: copy.verdict.returnOnBid, value: formatPercent(result.returnOnBidInBasisPoints) },
        { label: copy.verdict.ceiling, value: formatMoney(props.analysis.ceilingInCents) },
      ]}
    />
  ) : null;
}

type DealRulerProps = {
  readonly analysis: LotAnalysis;
  readonly onView: (view: LotPageView) => void;
  readonly opportunityId: string;
};

type RulerPartProps = { readonly analysis: LotAnalysis };
