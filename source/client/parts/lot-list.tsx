import type { ReactNode } from 'react';
import { useState } from 'react';
import type { OpportunityListItem } from '#source/contract/shared.ts';
import type { Lot } from '#source/domain/lot.ts';
import {
  boardColumnLabel,
  confirmedCountText,
  copy,
  lotNumberText,
  outcomeLabel,
  stageLabel,
  verdictLabel,
} from '#source/client/copy.ts';
import { moneyOrDash } from '#source/client/format.ts';
import {
  confirmedFieldCount,
  lotHeadline,
  lotPlace,
  stageLine,
} from '#source/client/lot-facts-text.ts';
import { lotTitle } from '#source/client/lot-summary.ts';
import { IconButton, IconButtonShape } from '#source/client/parts/button.tsx';
import { CoverLink } from '#source/client/parts/cover-link.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { MiniRuler } from '#source/client/parts/mini-ruler.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useTriageVote } from '#source/client/parts/triage-vote.ts';
import { VerdictBadge, verdictIcon } from '#source/client/parts/verdict-badge.tsx';
import { lotPath } from '#source/client/paths.ts';
import { stageWaitSummary, verdictReason, verdictTone } from '#source/client/verdict-summary.ts';
import { VoteChoice } from '#source/domain/decision.ts';

export function LotTable(props: LotListProps): ReactNode {
  return (
    <div className="lots-table-frame">
      <table className="lots-table">
        <thead>
          <tr>
            <th className="cell-lot" scope="col">
              {copy.columnLot}
            </th>
            <th className="cell-verdict" scope="col">
              {copy.columnVerdict}
            </th>
            <th className="cell-notes" scope="col">
              {copy.columnNotes}
            </th>
            <th className="cell-money" scope="col">
              {copy.columnBid}
            </th>
            <th className="cell-money" scope="col">
              {copy.columnMinimum}
            </th>
            <th className="cell-stage" scope="col">
              {copy.columnStage}
            </th>
            <th className="cell-ruler" scope="col">
              {copy.columnRuler}
            </th>
            <th className="cell-action" scope="col">
              <span className="visually-hidden">{copy.triage}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {props.items.map((item) => (
            <LotTableRow key={item.opportunity.id} item={item} onChanged={props.onChanged} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LotTableRow(props: LotItemProps): ReactNode {
  const { analysis } = props.item;
  return (
    <tr>
      <td className="cell-lot">
        <CoverLink
          href={lotPath(props.item.opportunity.id)}
          label={lotHeadline(props.item.opportunity.lot)}
        />
        <div className="lot-identity">
          <LotThumb lot={props.item.opportunity.lot} />
          <div className="lot-identity-text">
            <p className="lot-name-line">
              <span className="lot-number">
                {lotNumberText(props.item.opportunity.lot.sourceIdentifier)}
              </span>{' '}
              <span className="lot-name">{lotHeadline(props.item.opportunity.lot)}</span>
            </p>
            <p className="lot-place">{lotPlace(props.item.opportunity.lot)}</p>
            <Confidence item={props.item} />
          </div>
        </div>
      </td>
      <td className="cell-verdict">
        <p className="verdict-line" data-tone={verdictTone(analysis.judgment.verdict)}>
          <Icon kind={verdictIcon(analysis.judgment.verdict)} />
          <span className="verdict-word">{verdictWord(props.item)}</span>
        </p>
        <p className="verdict-reason">{verdictReason(analysis.judgment, false)}</p>
        {analysis.stageWait == null ? null : (
          <span className="stage-chip">{stageWaitSummary(analysis.stageWait)}</span>
        )}
      </td>
      <td className="cell-notes">{notesText(props.item)}</td>
      <td className="cell-money" data-weight="strong">
        {moneyOrDash(analysis.judgment.maximumBidInCents)}
      </td>
      <td className="cell-money">{moneyOrDash(props.item.opportunity.lot.priceInCents)}</td>
      <td className="cell-stage">
        {analysis.upcomingStage == null ? (
          <span className="muted">{copy.auctionDatesPending}</span>
        ) : (
          <span className="stage-text">{stageLine(analysis.upcomingStage)}</span>
        )}
      </td>
      <td className="cell-ruler">
        <MiniRuler analysis={analysis} />
      </td>
      <td className="cell-action">
        <TriageButtons item={props.item} onChanged={props.onChanged} />
      </td>
    </tr>
  );
}

export function LotCards(props: LotListProps): ReactNode {
  return (
    <ul className="lot-cards">
      {props.items.map((item) => (
        <LotCard key={item.opportunity.id} item={item} onChanged={props.onChanged} />
      ))}
    </ul>
  );
}

function LotCard(props: LotItemProps): ReactNode {
  const { analysis } = props.item;
  return (
    <li className="lot-card">
      <CoverLink
        href={lotPath(props.item.opportunity.id)}
        label={lotHeadline(props.item.opportunity.lot)}
      />
      <CardPhoto item={props.item} />
      <div className="lot-card-body">
        <div className="lot-card-top">
          <span className="lot-number">
            {lotNumberText(props.item.opportunity.lot.sourceIdentifier)}
          </span>
          <VerdictBadge verdict={analysis.judgment.verdict} />
        </div>
        <p className="lot-card-title">{lotHeadline(props.item.opportunity.lot)}</p>
        <p className="lot-card-place">
          {lotPlace(props.item.opportunity.lot)} ·{' '}
          {confirmedCountText(confirmedFieldCount(analysis), analysis.fields.length)}
        </p>
        <dl className="lot-card-figures">
          <div>
            <dt>{copy.columnBid}</dt>
            <dd>{moneyOrDash(analysis.judgment.maximumBidInCents)}</dd>
          </div>
          <div>
            <dt>{copy.columnMinimum}</dt>
            <dd>{moneyOrDash(props.item.opportunity.lot.priceInCents)}</dd>
          </div>
        </dl>
        {analysis.upcomingStage == null ? null : (
          <p className="lot-card-line">{stageLine(analysis.upcomingStage)}</p>
        )}
        <p className="lot-card-note">{verdictReason(analysis.judgment, false)}</p>
        {analysis.stageWait == null ? null : (
          <p className="lot-card-note" data-tone="warning">
            {stageWaitSummary(analysis.stageWait)}
          </p>
        )}
        <div className="lot-card-foot">
          <p className="lot-card-note">
            {copy.notesPrefix} {notesText(props.item)}
          </p>
          <TriageButtons item={props.item} onChanged={props.onChanged} />
        </div>
      </div>
    </li>
  );
}

function CardPhoto(props: LotThumbProps): ReactNode {
  const [isBroken, setIsBroken] = useState(false);
  const { lot } = props.item.opportunity;
  const source = isBroken ? null : lot.photoLink;
  const stage = props.item.analysis.upcomingStage;
  return (
    <div className="lot-card-photo" data-state={source == null ? 'empty' : 'shown'}>
      {source == null ? (
        <span className="photo-missing">
          <Icon kind={IconKind.IMAGE_OFF} />
          {copy.photoMissing}
        </span>
      ) : (
        <img
          alt={`${copy.lotPhoto} ${lotTitle(lot)}`}
          className="lot-card-image"
          loading="lazy"
          onError={() => setIsBroken(true)}
          referrerPolicy="no-referrer"
          src={source}
        />
      )}
      {stage == null ? null : <span className="photo-chip">{stageLabel(stage.stageNumber)}</span>}
    </div>
  );
}

function TriageButtons(props: LotItemProps): ReactNode {
  const triage = useTriageVote(
    () => props.item,
    () => props.onChanged(),
  );
  return (
    <div className="triage-buttons">
      <IconButton
        icon={IconKind.CLOSE}
        isBusy={triage.sending() === VoteChoice.AGAINST}
        isDanger
        isPressed={triage.shownChoice() === VoteChoice.AGAINST}
        label={`${copy.triageDiscard} ${lotTitle(props.item.opportunity.lot)}`}
        onClick={() => triage.vote(VoteChoice.AGAINST)}
        shape={IconButtonShape.PILL}
        tooltip={copy.triageDiscard}
      />
      <IconButton
        icon={IconKind.CHECK}
        isBusy={triage.sending() === VoteChoice.FOR}
        isPressed={triage.shownChoice() === VoteChoice.FOR}
        label={`${copy.triageAnalyze} ${lotTitle(props.item.opportunity.lot)}`}
        onClick={() => triage.vote(VoteChoice.FOR)}
        shape={IconButtonShape.PILL}
        tooltip={copy.triageAnalyze}
      />
      <ProblemList problems={triage.problems()} />
    </div>
  );
}

export function LotThumb(props: LotPhotoProps): ReactNode {
  const [isBroken, setIsBroken] = useState(false);
  const source = isBroken ? null : props.lot.photoLink;
  return source ? (
    <img
      alt={`${copy.lotPhoto} ${lotTitle(props.lot)}`}
      className="lot-thumb"
      loading="lazy"
      onError={() => setIsBroken(true)}
      referrerPolicy="no-referrer"
      src={source}
    />
  ) : (
    <span className="lot-thumb" data-state={isBroken ? 'broken' : 'empty'}>
      <Icon kind={IconKind.IMAGE_OFF} />
    </span>
  );
}

function Confidence(props: LotThumbProps): ReactNode {
  const confirmed = confirmedFieldCount(props.item.analysis);
  return (
    <p className="confidence">
      <span aria-hidden="true" className="confidence-cells">
        {props.item.analysis.fields.map((entry, position) => (
          <span
            className="confidence-cell"
            data-confirmed={position < confirmed ? 'true' : undefined}
            key={entry.field}
          />
        ))}
      </span>
      {confirmedCountText(confirmed, props.item.analysis.fields.length)}
    </p>
  );
}

function verdictWord(item: OpportunityListItem): string {
  return verdictLabel(item.analysis.judgment.verdict).toLocaleLowerCase('pt-BR');
}

function notesText(item: OpportunityListItem): string {
  return `${outcomeLabel(item.triage.outcome)} · ${boardColumnLabel(item.opportunity.boardColumn)}`;
}

type LotListProps = {
  items: readonly OpportunityListItem[];
  onChanged: () => void;
};

type LotItemProps = {
  item: OpportunityListItem;
  onChanged: () => void;
};

type LotPhotoProps = {
  lot: Lot;
};

type LotThumbProps = {
  item: OpportunityListItem;
};
