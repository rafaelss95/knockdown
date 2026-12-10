import type { JSX } from '@solidjs/web';
import { createSignal, For, Show } from 'solid-js';
import type { OpportunityListItem } from '#source/contract/shared.ts';
import {
  boardColumnLabel,
  confirmedCountText,
  copy,
  lotNumberText,
  outcomeLabel,
  verdictLabel,
} from '#source/client/copy.ts';
import { formatMoney } from '#source/client/format.ts';
import {
  confirmedFieldCount,
  lotHeadline,
  lotPlace,
  stageLine,
} from '#source/client/lot-facts-text.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { IconButton, IconButtonShape } from '#source/client/parts/button.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { MiniRuler } from '#source/client/parts/mini-ruler.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { createTriageVote } from '#source/client/parts/triage-vote.ts';
import { VerdictBadge, verdictIcon } from '#source/client/parts/verdict-badge.tsx';
import { lotPath } from '#source/client/paths.ts';
import { stageWaitSummary, verdictReason, verdictTone } from '#source/client/verdict-summary.ts';
import { VoteChoice } from '#source/domain/decision.ts';

export function LotTable(props: LotListProps): JSX.Element {
  return (
    <div class="lots-table-frame">
      <table class="lots-table">
        <thead>
          <tr>
            <th class="cell-lot" scope="col">
              {copy.columnLot}
            </th>
            <th class="cell-verdict" scope="col">
              {copy.columnVerdict}
            </th>
            <th class="cell-notes" scope="col">
              {copy.columnNotes}
            </th>
            <th class="cell-money" scope="col">
              {copy.columnBid}
            </th>
            <th class="cell-money" scope="col">
              {copy.columnMinimum}
            </th>
            <th class="cell-stage" scope="col">
              {copy.columnStage}
            </th>
            <th class="cell-ruler" scope="col">
              {copy.columnRuler}
            </th>
            <th class="cell-action" scope="col">
              <span class="visually-hidden">{copy.triage}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <For each={props.items}>
            {(item) => <LotTableRow item={item} onChanged={props.onChanged} />}
          </For>
        </tbody>
      </table>
    </div>
  );
}

function LotTableRow(props: LotItemProps): JSX.Element {
  const analysis = (): OpportunityListItem['analysis'] => props.item.analysis;
  return (
    <tr>
      <td class="cell-lot">
        <div class="lot-identity">
          <LotThumb item={props.item} />
          <div class="lot-identity-text">
            <p class="lot-name-line">
              <span class="lot-number">
                {lotNumberText(props.item.opportunity.lot.sourceIdentifier)}
              </span>{' '}
              <a class="lot-name" href={lotPath(props.item.opportunity.id)}>
                {lotHeadline(props.item.opportunity.lot)}
              </a>
            </p>
            <p class="lot-place">{lotPlace(props.item.opportunity.lot)}</p>
            <Confidence item={props.item} />
          </div>
        </div>
      </td>
      <td class="cell-verdict">
        <p class="verdict-line" data-tone={verdictTone(analysis().judgment.verdict)}>
          <Icon kind={verdictIcon(analysis().judgment.verdict)} />
          <span class="verdict-word">{verdictWord(props.item)}</span>
        </p>
        <p class="verdict-reason">{verdictReason(analysis().judgment)}</p>
        <Show when={analysis().stageWait}>
          {(wait) => <span class="stage-chip">{stageWaitSummary(wait())}</span>}
        </Show>
      </td>
      <td class="cell-notes">{notesText(props.item)}</td>
      <td class="cell-money" data-weight="strong">
        {moneyOrDash(analysis().judgment.maximumBidInCents)}
      </td>
      <td class="cell-money">{moneyOrDash(props.item.opportunity.lot.priceInCents)}</td>
      <td class="cell-stage">
        <Show
          fallback={<span class="muted">{copy.auctionDatesPending}</span>}
          when={analysis().upcomingStage}
        >
          {(stage) => <span class="stage-text">{stageLine(stage())}</span>}
        </Show>
      </td>
      <td class="cell-ruler">
        <MiniRuler analysis={analysis()} />
      </td>
      <td class="cell-action">
        <TriageButtons item={props.item} onChanged={props.onChanged} />
      </td>
    </tr>
  );
}

export function LotCards(props: LotListProps): JSX.Element {
  return (
    <ul class="lot-cards">
      <For each={props.items}>{(item) => <LotCard item={item} onChanged={props.onChanged} />}</For>
    </ul>
  );
}

function LotCard(props: LotItemProps): JSX.Element {
  const analysis = (): OpportunityListItem['analysis'] => props.item.analysis;
  return (
    <li class="lot-card">
      <div class="lot-card-top">
        <span class="lot-number">{lotNumberText(props.item.opportunity.lot.sourceIdentifier)}</span>
        <VerdictBadge verdict={analysis().judgment.verdict} />
      </div>
      <a class="lot-card-title" href={lotPath(props.item.opportunity.id)}>
        {lotHeadline(props.item.opportunity.lot)}
      </a>
      <p class="lot-card-place">
        {lotPlace(props.item.opportunity.lot)} ·{' '}
        {confirmedCountText(confirmedFieldCount(analysis()), analysis().fields.length)}
      </p>
      <dl class="lot-card-figures">
        <div>
          <dt>{copy.columnBid}</dt>
          <dd>{moneyOrDash(analysis().judgment.maximumBidInCents)}</dd>
        </div>
        <div>
          <dt>{copy.columnMinimum}</dt>
          <dd>{moneyOrDash(props.item.opportunity.lot.priceInCents)}</dd>
        </div>
      </dl>
      <Show when={analysis().upcomingStage}>
        {(stage) => <p class="lot-card-line">{stageLine(stage())}</p>}
      </Show>
      <p class="lot-card-note">{verdictReason(analysis().judgment)}</p>
      <Show when={analysis().stageWait}>
        {(wait) => (
          <p class="lot-card-note" data-tone="warning">
            {stageWaitSummary(wait())}
          </p>
        )}
      </Show>
      <p class="lot-card-note">
        {copy.notesPrefix} {notesText(props.item)}
      </p>
      <TriageButtons item={props.item} onChanged={props.onChanged} />
    </li>
  );
}

function TriageButtons(props: LotItemProps): JSX.Element {
  const triage = createTriageVote(
    () => props.item,
    () => props.onChanged(),
  );
  return (
    <div class="triage-buttons">
      <IconButton
        icon={IconKind.CHECK}
        isBusy={triage.sending() === VoteChoice.FOR}
        isPressed={triage.shownChoice() === VoteChoice.FOR}
        label={`${copy.triageAnalyze} ${lotTitle(props.item.opportunity.lot)}`}
        onClick={() => triage.vote(VoteChoice.FOR)}
        shape={IconButtonShape.PILL}
        title={copy.triageAnalyze}
      />
      <IconButton
        icon={IconKind.CLOSE}
        isBusy={triage.sending() === VoteChoice.AGAINST}
        isPressed={triage.shownChoice() === VoteChoice.AGAINST}
        label={`${copy.triageDiscard} ${lotTitle(props.item.opportunity.lot)}`}
        onClick={() => triage.vote(VoteChoice.AGAINST)}
        shape={IconButtonShape.PILL}
        title={copy.triageDiscard}
      />
      <ProblemList problems={triage.problems()} />
    </div>
  );
}

function LotThumb(props: LotThumbProps): JSX.Element {
  const [isBroken, setBroken] = createSignal(false);
  return (
    <Show
      fallback={
        <span class="lot-thumb" data-state={isBroken() ? 'broken' : 'empty'}>
          <Icon kind={IconKind.IMAGE_OFF} />
        </span>
      }
      when={isBroken() ? null : props.item.opportunity.lot.photoLink}
    >
      {(source) => (
        <img
          alt={`${copy.lotPhoto} ${lotTitle(props.item.opportunity.lot)}`}
          class="lot-thumb"
          loading="lazy"
          onError={() => setBroken(true)}
          referrerpolicy="no-referrer"
          src={source()}
        />
      )}
    </Show>
  );
}

function Confidence(props: LotThumbProps): JSX.Element {
  const confirmed = (): number => confirmedFieldCount(props.item.analysis);
  const cells = (): readonly boolean[] =>
    props.item.analysis.fields.map((_, index) => index < confirmed());
  return (
    <p class="confidence">
      <span aria-hidden="true" class="confidence-cells">
        <For each={cells()}>
          {(isConfirmed) => (
            <span class="confidence-cell" data-confirmed={isConfirmed ? 'true' : undefined} />
          )}
        </For>
      </span>
      {confirmedCountText(confirmed(), props.item.analysis.fields.length)}
    </p>
  );
}

function verdictWord(item: OpportunityListItem): string {
  return verdictLabel(item.analysis.judgment.verdict).toLocaleLowerCase('pt-BR');
}

function notesText(item: OpportunityListItem): string {
  return `${outcomeLabel(item.triage.outcome)} · ${boardColumnLabel(item.opportunity.boardColumn)}`;
}

function moneyOrDash(amountInCents: number | null): string {
  return amountInCents == null ? '-' : formatMoney(amountInCents);
}

type LotListProps = {
  items: readonly OpportunityListItem[];
  onChanged: () => void;
};

type LotItemProps = {
  item: OpportunityListItem;
  onChanged: () => void;
};

type LotThumbProps = {
  item: OpportunityListItem;
};
