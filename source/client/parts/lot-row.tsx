import type { JSX } from "@solidjs/web";
import { createSignal, Show } from "solid-js";
import type { OpportunityListItem } from "#source/contract/shared.ts";
import { castVote } from "#source/client/api/lots.ts";
import { problemsOf } from "#source/client/api/transport.ts";
import { boardColumnLabel, copy, outcomeLabel, verdictLabel } from "#source/client/copy.ts";
import { formatMoney, formatPercent } from "#source/client/format.ts";
import { lotFactsText, lotTitle } from "#source/client/lot-summary.ts";
import { MiniRuler } from "#source/client/parts/mini-ruler.tsx";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { lotPath } from "#source/client/paths.ts";
import { verdictReason, verdictTone } from "#source/client/verdict-summary.ts";
import { DecisionOutcome, DecisionSubject, VoteChoice } from "#source/domain/decision.ts";

export function LotRow(props: LotRowProps): JSX.Element {
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const vote = async (choice: VoteChoice): Promise<void> => {
    try {
      await castVote(props.item.opportunity.id, { choice, subject: DecisionSubject.TRIAGE });
      setProblems([]);
      props.onChanged();
    } catch (error) {
      setProblems(problemsOf(error));
    }
  };
  return (
    <li class="lot">
      <div class="lot-main">
        <a class="lot-title" href={lotPath(props.item.opportunity.id)}>
          {lotTitle(props.item.opportunity.lot)}
        </a>
        <p class="muted">{lotFactsText(props.item.opportunity.lot)}</p>
        <LotPrice item={props.item} />
        <p class="verdict-line">
          <span class="badge" data-tone={verdictTone(props.item.analysis.judgment.verdict)}>
            {verdictLabel(props.item.analysis.judgment.verdict)}
          </span>{" "}
          <span class="muted">{verdictReason(props.item.analysis.judgment)}</span>
        </p>
        <MiniRuler analysis={props.item.analysis} />
      </div>
      <div class="lot-side">
        <p class="label">
          {copy.triage}: {outcomeLabel(props.item.triage.outcome)} ·{" "}
          {boardColumnLabel(props.item.opportunity.boardColumn)}
        </p>
        <Show
          when={
            props.item.triage.outcome === DecisionOutcome.OPEN && props.item.waitingNames.length > 0
          }
        >
          <p class="label">
            {copy.waitingFor}: {props.item.waitingNames.join(", ")}
          </p>
        </Show>
        <div class="vote-form">
          <button
            aria-pressed={props.item.myTriageChoice === VoteChoice.FOR ? "true" : "false"}
            class="button"
            onClick={() => vote(VoteChoice.FOR)}
            type="button"
          >
            {copy.triageAnalyze}
          </button>
          <button
            aria-pressed={props.item.myTriageChoice === VoteChoice.AGAINST ? "true" : "false"}
            class="button button-quiet"
            onClick={() => vote(VoteChoice.AGAINST)}
            type="button"
          >
            {copy.triageDiscard}
          </button>
        </div>
        <ProblemList problems={problems()} />
      </div>
    </li>
  );
}

function LotPrice(props: LotPriceProps): JSX.Element {
  return (
    <p>
      {props.item.opportunity.lot.priceInCents == null
        ? copy.pricePending
        : formatMoney(props.item.opportunity.lot.priceInCents)}
      <Show when={props.item.opportunity.lot.discountInBasisPoints}>
        {(discount) => (
          <>
            {" "}
            <span class="muted">
              {copy.discount} {formatPercent(discount())}
            </span>
          </>
        )}
      </Show>
      <Show when={!props.item.opportunity.isInLatestList}>
        {" "}
        <span class="badge">{copy.latestListMissing}</span>
      </Show>
    </p>
  );
}

type LotPriceProps = {
  item: OpportunityListItem;
};

type LotRowProps = {
  item: OpportunityListItem;
  onChanged: () => void;
};
