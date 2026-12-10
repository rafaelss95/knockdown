import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import type { LotAnalysis } from "#source/contract/shared.ts";
import type { BidTerms } from "#source/domain/bid.ts";
import { loadLotAtBid, placeBid } from "#source/client/api/lots.ts";
import { Button, ButtonTone } from "#source/client/components/button.tsx";
import { Field } from "#source/client/components/field.tsx";
import { bidStatusLabel, copy, paymentMethodLabel, stageLabel } from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { centsToField, formatMoney, parseCents, parseWholeNumber } from "#source/client/format.ts";
import { FormError, formText, submittedForm } from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { BidStatus, PaymentMethod } from "#source/domain/bid.ts";

const DEFAULT_STAGE_COUNT = 2;

export function BidForm(props: BidFormProps): JSX.Element {
  const action = createViewAction<LotPageView>(() => {
    props.onSaved();
  });
  const [pending, setPending] = createSignal<PendingBid | null>(null);
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    let hasSaved = false;
    const isDone = await action.attempt(async () => {
      const bid = bidFrom(form);
      if (bid.status === BidStatus.PLACED) {
        const view = await loadLotAtBid(props.opportunityId, bid.amountInCents);
        setPending({ ...bid, analysis: view.analysis });
        return;
      }
      await placeBid(props.opportunityId, { ...bid, isConfirmed: false });
      hasSaved = true;
    });
    if (isDone && hasSaved) {
      props.onSaved();
    }
  };
  const confirm = async (bid: PendingBid): Promise<void> => {
    await action.run(async () =>
      placeBid(props.opportunityId, {
        amountInCents: bid.amountInCents,
        isConfirmed: true,
        status: BidStatus.PLACED,
        terms: bid.terms,
      }),
    );
  };
  return (
    <>
      <ProblemList problems={action.problems()} />
      <Show fallback={<BidFormFields onSubmit={submit} view={props.view} />} when={pending()}>
        {(bid) => (
          <BidConfirmation
            bid={bid()}
            isSaving={action.isSaving()}
            onCancel={() => setPending(null)}
            onConfirm={() => confirm(bid())}
          />
        )}
      </Show>
    </>
  );
}

function BidFormFields(props: BidFormFieldsProps): JSX.Element {
  const stageNumbers = (): readonly number[] =>
    Array.from(
      { length: Math.max(props.view.saleTerms.stages.length, DEFAULT_STAGE_COUNT) },
      (_, index) => index + 1,
    );
  const upcomingStageNumber = (): number | null =>
    props.view.analysis.upcomingStage?.stageNumber ?? null;
  return (
    <form class="stack" onSubmit={(event) => props.onSubmit(event)}>
      <Field label={copy.bidAmount}>
        <input
          defaultValue={centsToField(props.view.analysis.bidInCents)}
          inputmode="decimal"
          name="amount"
          required
          type="text"
        />
      </Field>
      <Field label={copy.bidStatus}>
        <select name="status">
          <option value={BidStatus.PLANNED}>{bidStatusLabel(BidStatus.PLANNED)}</option>
          <option value={BidStatus.PLACED}>{bidStatusLabel(BidStatus.PLACED)}</option>
        </select>
      </Field>
      <Field label={copy.auctionStage}>
        <select name="stage">
          <option value="">{copy.blankChoice}</option>
          <For each={stageNumbers()}>
            {(stageNumber) => (
              <option selected={stageNumber === upcomingStageNumber()} value={String(stageNumber)}>
                {stageLabel(stageNumber)}
              </option>
            )}
          </For>
        </select>
      </Field>
      <Field label={copy.deposit}>
        <input inputmode="decimal" name="deposit" type="text" />
      </Field>
      <Field label={copy.paymentMethod}>
        <select name="paymentMethod">
          <option value="">{copy.blankChoice}</option>
          <For each={Object.values(PaymentMethod)}>
            {(method) => <option value={method}>{paymentMethodLabel(method)}</option>}
          </For>
        </select>
      </Field>
      <div class="dialog-actions">
        <Button isSubmit>{copy.recordBid}</Button>
      </div>
    </form>
  );
}

function BidConfirmation(props: BidConfirmationProps): JSX.Element {
  return (
    <div class="stack" role="group" aria-labelledby="bid-confirm-title">
      <h2 id="bid-confirm-title">{copy.confirmBid}</h2>
      <p class="metric-row">
        <span class="label">{copy.bidAmount}</span>
        <span class="number">{formatMoney(props.bid.amountInCents)}</span>
      </p>
      <p class="metric-row">
        <span class="label">{copy.profit}</span>
        <span class="number">
          {formatMoney(props.bid.analysis.evaluation.result?.profitInCents ?? null)}
        </span>
      </p>
      <p class="metric-row">
        <span class="label">{copy.pocketBidLimit}</span>
        <span class="number">
          {formatMoney(props.bid.analysis.groupPlan?.pocketBidLimitInCents ?? null)}
        </span>
      </p>
      <p class="metric-row">
        <span class="label">{copy.ceiling}</span>
        <span class="number">{formatMoney(props.bid.analysis.ceilingInCents)}</span>
      </p>
      <Show when={bidTermsText(props.bid.terms).length > 0}>
        <p class="muted">{bidTermsText(props.bid.terms)}</p>
      </Show>
      <div class="dialog-actions">
        <Button disabled={props.isSaving} onClick={() => void props.onConfirm()}>
          {copy.confirmBid}
        </Button>
        <Button onClick={() => props.onCancel()} tone={ButtonTone.SECONDARY}>
          {copy.cancelBid}
        </Button>
      </div>
    </div>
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
    throw new FormError(["bid-deposit"]);
  }
  if (stageText.length > 0 && stageNumber == null) {
    throw new FormError(["bid-stage"]);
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

type BidFormFieldsProps = {
  onSubmit: (event: SubmitEvent) => Promise<void>;
  view: LotPageView;
};

type BidFormProps = {
  onSaved: () => void;
  opportunityId: string;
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
