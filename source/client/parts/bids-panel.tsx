import type { ReactNode } from 'react';
import { Fragment, useState } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { LotPageView } from '#source/contract/api.ts';
import type { Bid, LotAnalysis } from '#source/contract/shared.ts';
import type { BidTerms } from '#source/domain/bid.ts';
import { changeBidStatus, loadLotAtBid, placeBid, undoBid } from '#source/client/api/lots.ts';
import { bidStatusLabel, copy, paymentMethodLabel, stageLabel } from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { centsToField, formatMoney, parseCents, parseWholeNumber } from '#source/client/format.ts';
import { FormError, formText, submittedForm } from '#source/client/forms.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import {
  BidProblem,
  BidStatus,
  isAboveCeiling,
  nextStatuses,
  PaymentMethod,
} from '#source/domain/bid.ts';

const DEFAULT_STAGE_COUNT = 2;

export function BidsPanel(props: BidsPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const [pending, setPending] = useState<PendingBid | null>(null);
  const opportunityId: string = props.view.opportunity.id;
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.attempt(async () => {
      const bid = bidFrom(form);
      if (bid.status === BidStatus.PLACED) {
        const view = await loadLotAtBid(opportunityId, bid.amountInCents);
        setPending({ ...bid, analysis: view.analysis });
        return;
      }
      props.onView(await placeBid(opportunityId, { ...bid, isConfirmed: false }));
    });
  };
  const confirm = async (bid: PendingBid): Promise<void> => {
    const isSaved = await action.run(async () =>
      placeBid(opportunityId, {
        amountInCents: bid.amountInCents,
        isConfirmed: true,
        status: BidStatus.PLACED,
        terms: bid.terms,
      }),
    );
    if (isSaved) {
      setPending(null);
    }
  };
  return (
    <section aria-labelledby="bids-title" className="panel" data-part="bids">
      <h2 id="bids-title">{copy.lotBids}</h2>
      {pending ? (
        <BidConfirmation
          bid={pending}
          isSaving={action.isSaving()}
          onCancel={() => setPending(null)}
          onConfirm={() => confirm(pending)}
        />
      ) : (
        <BidForm onSubmit={submit} view={props.view} />
      )}
      <ProblemList problems={action.problems()} />
      <ul className="stack">
        {props.view.bids.map((bid) => (
          <BidItem
            key={bid.id}
            bid={bid}
            onStatus={(status) =>
              action.run(async () => changeBidStatus(opportunityId, bid.id, { status }))
            }
            onUndo={() => action.run(async () => undoBid(opportunityId, bid.id))}
          />
        ))}
      </ul>
    </section>
  );
}

function BidForm(props: BidFormProps): ReactNode {
  const stageNumbers: readonly number[] = Array.from(
    { length: Math.max(props.view.saleTerms.stages.length, DEFAULT_STAGE_COUNT) },
    (_, index) => index + 1,
  );
  const upcomingStageNumber = (): number | null =>
    props.view.analysis.upcomingStage?.stageNumber ?? null;
  return (
    <form className="form form-inline" onSubmit={(event) => props.onSubmit(event)}>
      <label htmlFor="bid-amount">{copy.bidAmount}</label>
      <input
        defaultValue={centsToField(props.view.analysis.bidInCents)}
        id="bid-amount"
        inputMode="decimal"
        name="amount"
        required
        type="text"
      />
      <label htmlFor="bid-status">{copy.bidStatus}</label>
      <select id="bid-status" name="status">
        <option value={BidStatus.PLANNED}>{bidStatusLabel(BidStatus.PLANNED)}</option>
        <option value={BidStatus.PLACED}>{bidStatusLabel(BidStatus.PLACED)}</option>
      </select>
      <label htmlFor="bid-stage">{copy.auctionStage}</label>
      <select id="bid-stage" name="stage">
        <option value="">{copy.blankChoice}</option>
        {stageNumbers.map((stageNumber) => (
          <option
            key={stageNumber}
            selected={stageNumber === upcomingStageNumber()}
            value={String(stageNumber)}
          >
            {stageLabel(stageNumber)}
          </option>
        ))}
      </select>
      <label htmlFor="bid-deposit">{copy.deposit}</label>
      <input id="bid-deposit" inputMode="decimal" name="deposit" type="text" />
      <label htmlFor="bid-payment-method">{copy.paymentMethod}</label>
      <select id="bid-payment-method" name="paymentMethod">
        <option value="">{copy.blankChoice}</option>
        {Object.values(PaymentMethod).map((method) => (
          <option key={method} value={method}>
            {paymentMethodLabel(method)}
          </option>
        ))}
      </select>
      <button className="button" type="submit">
        {copy.recordBid}
      </button>
    </form>
  );
}

function BidConfirmation(props: BidConfirmationProps): ReactNode {
  return (
    <fieldset aria-labelledby="confirm-title" className="stack">
      <h3 id="confirm-title">{copy.confirmBid}</h3>
      <dl className="figures">
        <div className="figure-item">
          <dt>{copy.bidAmount}</dt>
          <dd>{formatMoney(props.bid.amountInCents)}</dd>
        </div>
        <div className="figure-item">
          <dt>{copy.profit}</dt>
          <dd>{formatMoney(props.bid.analysis.evaluation.result?.profitInCents ?? null)}</dd>
        </div>
        <div className="figure-item">
          <dt>{copy.pocketBidLimit}</dt>
          <dd>{formatMoney(props.bid.analysis.groupPlan?.pocketBidLimitInCents ?? null)}</dd>
        </div>
        <div className="figure-item">
          <dt>{copy.ceiling}</dt>
          <dd>{formatMoney(props.bid.analysis.ceilingInCents)}</dd>
        </div>
      </dl>
      {bidTermsText(props.bid.terms).length > 0 ? (
        <p className="muted">{bidTermsText(props.bid.terms)}</p>
      ) : null}
      <div className="heading-row">
        <button
          className="button"
          disabled={props.isSaving}
          onClick={() => props.onConfirm()}
          type="button"
        >
          {copy.confirmBid}
        </button>
        <button className="button button-quiet" onClick={() => props.onCancel()} type="button">
          {copy.cancelBid}
        </button>
      </div>
    </fieldset>
  );
}

function BidItem(props: BidItemProps): ReactNode {
  return (
    <li>
      {formatMoney(props.bid.amountInCents)} · {bidStatusLabel(props.bid.status)} · {copy.ceiling}{' '}
      {formatMoney(props.bid.ceilingInCents)}
      {bidTermsText(props.bid).length === 0 ? '' : ` · ${bidTermsText(props.bid)}`}
      {isAboveCeiling(props.bid.amountInCents, props.bid.ceilingInCents) ? (
        <>
          {' '}
          <span className="badge">{copy.bidAboveCeiling}</span>
        </>
      ) : null}
      {nextStatuses(props.bid.status).map((status) => (
        <Fragment key={status}>
          {' '}
          <button
            className="button button-quiet"
            onClick={() => props.onStatus(status)}
            type="button"
          >
            {bidStatusLabel(status)}
          </button>
        </Fragment>
      ))}{' '}
      <button className="button button-quiet" onClick={() => props.onUndo()} type="button">
        {copy.remove}
      </button>
    </li>
  );
}

function bidFrom(form: FormData): RequestedBid {
  const amountInCents = parseCents(formText(form, 'amount'));
  const status = enumValue(Object.values(BidStatus), formText(form, 'status'));
  if (amountInCents == null || status == null) {
    throw new FormError(['bid']);
  }
  const depositText = formText(form, 'deposit');
  const stageText = formText(form, 'stage');
  const depositInCents = depositText.length === 0 ? null : parseCents(depositText);
  const stageNumber = stageText.length === 0 ? null : parseWholeNumber(stageText);
  if (depositText.length > 0 && depositInCents == null) {
    throw new FormError([BidProblem.DEPOSIT]);
  }
  if (stageText.length > 0 && stageNumber == null) {
    throw new FormError([BidProblem.STAGE]);
  }
  return {
    amountInCents,
    status,
    terms: {
      depositInCents,
      paymentMethod: enumValue(Object.values(PaymentMethod), formText(form, 'paymentMethod')),
      stageNumber,
    },
  };
}

function bidTermsText(terms: BidTerms): string {
  return [
    terms.stageNumber == null ? '' : stageLabel(terms.stageNumber),
    terms.depositInCents == null ? '' : `${copy.deposit} ${formatMoney(terms.depositInCents)}`,
    terms.paymentMethod == null ? '' : paymentMethodLabel(terms.paymentMethod),
  ]
    .filter((part) => part.length > 0)
    .join(' · ');
}

type BidConfirmationProps = {
  bid: PendingBid;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
};

type BidFormProps = {
  onSubmit: (event: FormSubmit) => Promise<void>;
  view: LotPageView;
};

type BidItemProps = {
  bid: Bid;
  onStatus: (status: BidStatus) => Promise<boolean>;
  onUndo: () => Promise<boolean>;
};

type BidsPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type PendingBid = RequestedBid & SimulatedBid;

type RequestedBid = {
  amountInCents: number;
  status: BidStatus;
  terms: BidTerms;
};

type SimulatedBid = {
  analysis: LotAnalysis;
};
