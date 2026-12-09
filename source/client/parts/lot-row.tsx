import type { JSX } from "@solidjs/web";
import { createSignal, Show } from "solid-js";
import type { OpportunityListItem } from "#source/contract/shared.ts";
import { castVote } from "#source/client/api/lots.ts";
import { problemsOf } from "#source/client/api/transport.ts";
import { boardColumnLabel, copy, outcomeLabel, verdictLabel } from "#source/client/copy.ts";
import { formatMoney, formatPercent } from "#source/client/format.ts";
import { lotFactsText, lotTitle } from "#source/client/lot-summary.ts";
import { LotPhoto } from "#source/client/parts/lot-photo.tsx";
import { MiniRuler } from "#source/client/parts/mini-ruler.tsx";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { StageDeadline } from "#source/client/parts/stage-deadline.tsx";
import { lotPath } from "#source/client/paths.ts";
import { verdictReason, verdictTone } from "#source/client/verdict-summary.ts";
import { DecisionOutcome, DecisionSubject, VoteChoice } from "#source/domain/decision.ts";

export function LotRow(props: LotRowProps): JSX.Element {
  const [problems, setProblems] = createSignal<readonly string[]>([]);
  const [chosen, setChosen] = createSignal<VoteChoice | null>(null);
  const [sending, setSending] = createSignal<VoteChoice | null>(null);
  const shownChoice = (): VoteChoice | null => chosen() ?? props.item.myTriageChoice;
  const vote = async (choice: VoteChoice): Promise<void> => {
    setChosen(choice);
    setSending(choice);
    try {
      await castVote(props.item.opportunity.id, { choice, subject: DecisionSubject.TRIAGE });
      setProblems([]);
      props.onChanged();
    } catch (error) {
      setChosen(null);
      setProblems(problemsOf(error));
    } finally {
      setSending(null);
    }
  };
  return (
    <li class="lot">
      <div class="lot-main">
        <div class="lot-heading">
          <LotPhoto isLarge={false} lot={props.item.opportunity.lot} />
          <div>
            <a class="lot-title" href={lotPath(props.item.opportunity.id)}>
              {lotTitle(props.item.opportunity.lot)}
            </a>
            <p class="muted">{lotFactsText(props.item.opportunity.lot)}</p>
          </div>
        </div>
        <LotPrice item={props.item} />
        <StageDeadline
          showsMissing={false}
          showsPrice={false}
          stage={props.item.analysis.upcomingStage}
        />
        <MiniRuler analysis={props.item.analysis} />
      </div>
      <div class="lot-verdict" data-tone={verdictTone(props.item.analysis.judgment.verdict)}>
        <p class="verdict-label" data-tone={verdictTone(props.item.analysis.judgment.verdict)}>
          {verdictLabel(props.item.analysis.judgment.verdict)}
        </p>
        <p class="lot-verdict-reason">{verdictReason(props.item.analysis.judgment)}</p>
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
            aria-busy={sending() === VoteChoice.FOR ? "true" : "false"}
            aria-pressed={shownChoice() === VoteChoice.FOR ? "true" : "false"}
            class="button"
            onClick={() => vote(VoteChoice.FOR)}
            type="button"
          >
            {copy.triageAnalyze}
          </button>
          <button
            aria-busy={sending() === VoteChoice.AGAINST ? "true" : "false"}
            aria-pressed={shownChoice() === VoteChoice.AGAINST ? "true" : "false"}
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
