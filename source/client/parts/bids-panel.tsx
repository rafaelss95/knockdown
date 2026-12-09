import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import type { Bid, LotAnalysis } from "#source/contract/shared.ts";
import type { BidTerms } from "#source/domain/bid.ts";
import { changeBidStatus, loadLotAtBid, placeBid, undoBid } from "#source/client/api/lots.ts";
import { bidStatusLabel, copy, paymentMethodLabel, stageLabel } from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { centsToField, formatMoney, parseCents, parseWholeNumber } from "#source/client/format.ts";
import { FormError, formText, submittedForm } from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import {
  BidProblem,
  BidStatus,
  isAboveCeiling,
  nextStatuses,
  PaymentMethod,
} from "#source/domain/bid.ts";

const DEFAULT_STAGE_COUNT = 2;

export function BidsPanel(props: BidsPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const [pending, setPending] = createSignal<PendingBid | null>(null);
  const opportunityId = (): string => props.view.opportunity.id;
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    await action.attempt(async () => {
      const bid = bidFrom(form);
      if (bid.status === BidStatus.PLACED) {
        const view = await loadLotAtBid(opportunityId(), bid.amountInCents);
        setPending({ ...bid, analysis: view.analysis });
        return;
      }
      props.onView(await placeBid(opportunityId(), { ...bid, isConfirmed: false }));
    });
  };
  const confirm = async (bid: PendingBid): Promise<void> => {
    const isSaved = await action.run(async () =>
      placeBid(opportunityId(), {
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
    <section aria-labelledby="bids-title" class="panel">
      <h2 id="bids-title">{copy.lotBids}</h2>
      <Show fallback={<BidForm onSubmit={submit} view={props.view} />} when={pending()}>
        {(bid) => (
          <BidConfirmation
            bid={bid()}
            isSaving={action.isSaving()}
            onCancel={() => setPending(null)}
            onConfirm={() => confirm(bid())}
          />
        )}
      </Show>
      <ProblemList problems={action.problems()} />
      <ul class="stack">
        <For each={props.view.bids}>
          {(bid) => (
            <BidItem
              bid={bid}
              onStatus={(status) =>
                action.run(async () => changeBidStatus(opportunityId(), bid.id, { status }))
              }
              onUndo={() => action.run(async () => undoBid(opportunityId(), bid.id))}
            />
          )}
        </For>
      </ul>
    </section>
  );
}

function BidForm(props: BidFormProps): JSX.Element {
  const stageNumbers = (): readonly number[] =>
    Array.from(
      { length: Math.max(props.view.saleTerms.stages.length, DEFAULT_STAGE_COUNT) },
      (_, index) => index + 1,
    );
  const upcomingStageNumber = (): number | null => {
    const upcoming = props.view.upcomingStage;
    return upcoming == null ? null : props.view.saleTerms.stages.indexOf(upcoming) + 1;
  };
  return (
    <form class="form form-inline" onSubmit={(event) => props.onSubmit(event)}>
      <label for="bid-amount">{copy.bidAmount}</label>
      <input
        defaultValue={centsToField(props.view.analysis.bidInCents)}
        id="bid-amount"
        inputmode="decimal"
        name="amount"
        required
        type="text"
      />
      <label for="bid-status">{copy.bidStatus}</label>
      <select id="bid-status" name="status">
        <option value={BidStatus.PLANNED}>{bidStatusLabel(BidStatus.PLANNED)}</option>
        <option value={BidStatus.PLACED}>{bidStatusLabel(BidStatus.PLACED)}</option>
      </select>
      <label for="bid-stage">{copy.auctionStage}</label>
      <select id="bid-stage" name="stage">
        <option value="">{copy.blankChoice}</option>
        <For each={stageNumbers()}>
          {(stageNumber) => (
            <option selected={stageNumber === upcomingStageNumber()} value={String(stageNumber)}>
              {stageLabel(stageNumber)}
            </option>
          )}
        </For>
      </select>
      <label for="bid-deposit">{copy.deposit}</label>
      <input id="bid-deposit" inputmode="decimal" name="deposit" type="text" />
      <label for="bid-payment-method">{copy.paymentMethod}</label>
      <select id="bid-payment-method" name="paymentMethod">
        <option value="">{copy.blankChoice}</option>
        <For each={Object.values(PaymentMethod)}>
          {(method) => <option value={method}>{paymentMethodLabel(method)}</option>}
        </For>
      </select>
      <button class="button" type="submit">
        {copy.recordBid}
      </button>
    </form>
  );
}

function BidConfirmation(props: BidConfirmationProps): JSX.Element {
  return (
    <div class="stack" role="group" aria-labelledby="confirm-title">
      <h3 id="confirm-title">{copy.confirmBid}</h3>
      <dl class="figures">
        <div class="figure-item">
          <dt>{copy.bidAmount}</dt>
          <dd>{formatMoney(props.bid.amountInCents)}</dd>
        </div>
        <div class="figure-item">
          <dt>{copy.profit}</dt>
          <dd>{formatMoney(props.bid.analysis.evaluation.result?.profitInCents ?? null)}</dd>
        </div>
        <div class="figure-item">
          <dt>{copy.pocketBidLimit}</dt>
          <dd>{formatMoney(props.bid.analysis.groupPlan?.pocketBidLimitInCents ?? null)}</dd>
        </div>
        <div class="figure-item">
          <dt>{copy.ceiling}</dt>
          <dd>{formatMoney(props.bid.analysis.ceilingInCents)}</dd>
        </div>
      </dl>
      <Show when={bidTermsText(props.bid.terms).length > 0}>
        <p class="muted">{bidTermsText(props.bid.terms)}</p>
      </Show>
      <div class="heading-row">
        <button
          class="button"
          disabled={props.isSaving}
          onClick={() => props.onConfirm()}
          type="button"
        >
          {copy.confirmBid}
        </button>
        <button class="button button-quiet" onClick={() => props.onCancel()} type="button">
          {copy.cancelBid}
        </button>
      </div>
    </div>
  );
}

function BidItem(props: BidItemProps): JSX.Element {
  return (
    <li>
      {formatMoney(props.bid.amountInCents)} · {bidStatusLabel(props.bid.status)} · {copy.ceiling}{" "}
      {formatMoney(props.bid.ceilingInCents)}
      {bidTermsText(props.bid).length === 0 ? "" : ` · ${bidTermsText(props.bid)}`}
      <Show when={isAboveCeiling(props.bid.amountInCents, props.bid.ceilingInCents)}>
        {" "}
        <span class="badge">{copy.bidAboveCeiling}</span>
      </Show>
      <For each={nextStatuses(props.bid.status)}>
        {(status) => (
          <>
            {" "}
            <button
              class="button button-quiet"
              onClick={() => props.onStatus(status)}
              type="button"
            >
              {bidStatusLabel(status)}
            </button>
          </>
        )}
      </For>{" "}
      <button class="button button-quiet" onClick={() => props.onUndo()} type="button">
        {copy.remove}
      </button>
    </li>
  );
}

function bidFrom(form: FormData): RequestedBid {
  const amountInCents = parseCents(formText(form, "amount"));
  const status = enumValue(Object.values(BidStatus), formText(form, "status"));
  if (amountInCents == null || status == null) {
    throw new FormError(["bid"]);
  }
  const depositText = formText(form, "deposit");
  const stageText = formText(form, "stage");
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
      paymentMethod: enumValue(Object.values(PaymentMethod), formText(form, "paymentMethod")),
      stageNumber,
    },
  };
}

function bidTermsText(terms: BidTerms): string {
  return [
    terms.stageNumber == null ? "" : stageLabel(terms.stageNumber),
    terms.depositInCents == null ? "" : `${copy.deposit} ${formatMoney(terms.depositInCents)}`,
    terms.paymentMethod == null ? "" : paymentMethodLabel(terms.paymentMethod),
  ]
    .filter((part) => part.length > 0)
    .join(" · ");
}

type BidConfirmationProps = {
  bid: PendingBid;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
};

type BidFormProps = {
  onSubmit: (event: SubmitEvent) => Promise<void>;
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
