import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { OpportunityListItem } from "#source/contract/shared.ts";
import {
  bathroomCountText,
  bedroomCountText,
  boardColumnLabel,
  copy,
  dayCountText,
  discountBelowText,
  floorWithElevatorText,
  lotSourceLabel,
  parkingCountText,
  riskLevelLabel,
  saleTypeLabel,
  stageLabel,
  verdictLabel,
} from "#source/client/copy.ts";
import { formatArea, formatMoney, formatPercent } from "#source/client/format.ts";
import { lotTitle, mapLink } from "#source/client/lot-summary.ts";
import { Icon, IconKind } from "#source/client/parts/icon.tsx";
import { LotPhoto } from "#source/client/parts/lot-photo.tsx";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createTriageVote } from "#source/client/parts/triage-vote.ts";
import { lotPath } from "#source/client/paths.ts";
import { stageWaitSummary, verdictReason, verdictTone } from "#source/client/verdict-summary.ts";
import { VoteChoice } from "#source/domain/decision.ts";
import { recordRiskLevel, RiskLevel } from "#source/domain/record-reading.ts";
import { annualizedReturn } from "#source/domain/scenario-cases.ts";
import { Verdict } from "#source/domain/verdict.ts";

const SOON_DAY_COUNT = 2;

export function ShowcaseCard(props: ShowcaseCardProps): JSX.Element {
  const lot = (): OpportunityListItem["opportunity"]["lot"] => props.item.opportunity.lot;
  const titleId = (): string => `showcase-title-${props.item.opportunity.id}`;
  return (
    <li aria-labelledby={titleId()} class="showcase-card">
      <a
        aria-hidden="true"
        class="showcase-photo"
        href={lotPath(props.item.opportunity.id)}
        tabindex="-1"
      >
        <LotPhoto
          fallback={
            <span class="showcase-photo-empty">
              <Icon kind={IconKind.HOUSE} />
            </span>
          }
          isLarge
          lot={lot()}
        />
      </a>
      <div class="showcase-body">
        <h2 class="showcase-title" id={titleId()}>
          <a href={lotPath(props.item.opportunity.id)}>{lotTitle(lot())}</a>
        </h2>
        <StatusPills item={props.item} />
        <dl class="spec-grid">
          <For each={specsOf(props.item)}>
            {(spec) => (
              <div class="spec">
                <dt class="visually-hidden">{spec.label}</dt>
                <dd>
                  <Icon kind={spec.icon} />
                  {spec.value}
                </dd>
              </div>
            )}
          </For>
        </dl>
        <div class="seller-row">
          <span class="seller-mark" aria-hidden="true">
            {lotSourceLabel(lot().source).slice(0, 1)}
          </span>
          <p class="seller-name">
            {lotSourceLabel(lot().source)}
            <span class="muted">{placeText(props.item)}</span>
          </p>
          <a
            aria-label={copy.openMap}
            class="icon-pill"
            href={mapLink(lot())}
            rel="noreferrer"
            target="_blank"
          >
            <Icon kind={IconKind.MAP} />
          </a>
          <Show when={lot().link.length > 0}>
            <a class="pill-button" href={lot().link} rel="noreferrer" target="_blank">
              {copy.openListing}
              <Icon kind={IconKind.LINK} />
            </a>
          </Show>
        </div>
      </div>
      <VerdictBox item={props.item} onChanged={props.onChanged} />
    </li>
  );
}

function StatusPills(props: StatusPillsProps): JSX.Element {
  const stage = (): OpportunityListItem["analysis"]["upcomingStage"] =>
    props.item.analysis.upcomingStage;
  return (
    <ul aria-label={copy.lotStatus} class="pill-row">
      <Show
        fallback={
          <li class="pill" data-tone="quiet">
            {copy.auctionDatesPending}
          </li>
        }
        when={stage()}
      >
        {(next) => (
          <li class="pill" data-tone={next().dayCount <= SOON_DAY_COUNT ? "live" : undefined}>
            {stageLabel(next().stageNumber)} {dayCountText(next().dayCount)}
          </li>
        )}
      </Show>
      <Show when={props.item.opportunity.lot.saleType}>
        {(saleType) => <li class="pill">{saleTypeLabel(saleType())}</li>}
      </Show>
      <li class="pill" data-tone="brand">
        {boardColumnLabel(props.item.opportunity.boardColumn)}
      </li>
      <Show when={recordRiskLevel(props.item.analysis.recordAlerts) !== RiskLevel.LOW}>
        <li
          class="pill"
          data-tone={
            recordRiskLevel(props.item.analysis.recordAlerts) === RiskLevel.HIGH
              ? "live"
              : "warning"
          }
        >
          {copy.recordRiskPill}: {riskLevelLabel(recordRiskLevel(props.item.analysis.recordAlerts))}
        </li>
      </Show>
      <Show when={!props.item.opportunity.isInLatestList}>
        <li class="pill" data-tone="warning">
          {copy.latestListMissing}
        </li>
      </Show>
    </ul>
  );
}

function VerdictBox(props: VerdictBoxProps): JSX.Element {
  const triage = createTriageVote(
    () => props.item,
    () => props.onChanged(),
  );
  const judgment = (): OpportunityListItem["analysis"]["judgment"] => props.item.analysis.judgment;
  const tone = (): string => verdictTone(judgment().verdict);
  const salePrice = (): number | null =>
    props.item.analysis.evaluation.result?.salePriceInCents ?? null;
  const annualized = (): number | null =>
    annualizedReturn(
      judgment().returnOnTotalCostInBasisPoints,
      props.item.analysis.scenario.monthsToSale,
    );
  const minimumBid = (): number | null =>
    props.item.analysis.upcomingStage?.minimumPriceInCents ??
    props.item.opportunity.lot.priceInCents;
  return (
    <div class="showcase-verdict">
      <div class="verdict-score" data-tone={tone()}>
        <div class="verdict-score-head">
          <span class="muted">{copy.verdict}</span>
          <span class="verdict-tag" data-tone={tone()}>
            {verdictLabel(judgment().verdict)}
          </span>
        </div>
        <Show
          fallback={<p class="verdict-score-note">{verdictReason(judgment())}</p>}
          when={judgment().returnOnTotalCostInBasisPoints != null}
        >
          <p class="verdict-score-value">
            <span class="visually-hidden">{copy.verdictReturn} </span>
            {formatPercent(judgment().returnOnTotalCostInBasisPoints)}
            <span class="muted">
              {" "}
              {copy.targetShort} {formatPercent(judgment().targetReturnInBasisPoints)}
            </span>
          </p>
          <Show when={annualized()}>
            {(perYear) => (
              <p class="verdict-score-note">
                {formatPercent(perYear())} {copy.perYear}
              </p>
            )}
          </Show>
          <Show when={judgment().verdict === Verdict.AT_RISK}>
            <p class="verdict-score-note">{copy.verdictRiskReason}</p>
          </Show>
        </Show>
      </div>
      <Show when={props.item.analysis.stageWait}>
        {(wait) => <p class="stage-wait">{stageWaitSummary(wait())}</p>}
      </Show>
      <dl class="value-pair">
        <div>
          <dt>{copy.estimatedSale}</dt>
          <dd>{salePrice() == null ? copy.valuePending : formatMoney(salePrice())}</dd>
        </div>
        <div>
          <dt>{copy.minimumBid}</dt>
          <dd>{minimumBid() == null ? copy.valuePending : formatMoney(minimumBid())}</dd>
        </div>
      </dl>
      <Show when={judgment().maximumBidInCents}>
        {(maximum) => (
          <p class="verdict-score-note">
            {copy.maximumBidForTarget} {formatMoney(maximum())}
          </p>
        )}
      </Show>
      <div class="showcase-actions">
        <button
          aria-busy={triage.sending() === VoteChoice.AGAINST ? "true" : "false"}
          aria-pressed={triage.shownChoice() === VoteChoice.AGAINST ? "true" : "false"}
          class="pill-button"
          data-tone="inverse"
          onClick={() => triage.vote(VoteChoice.AGAINST)}
          type="button"
        >
          {copy.triageDiscard}
        </button>
        <button
          aria-busy={triage.sending() === VoteChoice.FOR ? "true" : "false"}
          aria-pressed={triage.shownChoice() === VoteChoice.FOR ? "true" : "false"}
          class="pill-button"
          data-tone="brand"
          onClick={() => triage.vote(VoteChoice.FOR)}
          type="button"
        >
          {copy.triageAnalyze}
        </button>
      </div>
      <ProblemList problems={triage.problems()} />
    </div>
  );
}

function specsOf(item: OpportunityListItem): Spec[] {
  const { lot } = item.opportunity;
  const specs: Spec[] = [];
  const area = lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters;
  if (area != null) {
    specs.push({ icon: IconKind.AREA, label: copy.filterArea, value: formatArea(area) });
  }
  if (lot.bedroomCount != null) {
    specs.push({
      icon: IconKind.BED,
      label: copy.filterBedrooms,
      value: bedroomCountText(lot.bedroomCount),
    });
  }
  if (lot.bathroomCount != null) {
    specs.push({
      icon: IconKind.BATH,
      label: copy.filterBathrooms,
      value: bathroomCountText(lot.bathroomCount),
    });
  }
  if (lot.parkingSpaceCount != null) {
    specs.push({
      icon: IconKind.PARKING,
      label: copy.parkingSpaces,
      value: parkingCountText(lot.parkingSpaceCount),
    });
  }
  if (lot.floorNumber != null) {
    specs.push({
      icon: IconKind.FLOOR,
      label: copy.floor,
      value: floorWithElevatorText(lot.floorNumber, lot.hasElevator),
    });
  }
  if (lot.discountInBasisPoints != null) {
    specs.push({
      icon: IconKind.DISCOUNT,
      label: copy.discount,
      value: discountBelowText(formatPercent(lot.discountInBasisPoints)),
    });
  }
  if (lot.sourceIdentifier.length > 0) {
    specs.push({ icon: IconKind.NUMBER, label: copy.propertyNumber, value: lot.sourceIdentifier });
  }
  return specs;
}

function placeText(item: OpportunityListItem): string {
  const { lot } = item.opportunity;
  const place = [lot.district, lot.city ?? copy.locationPending]
    .filter((part) => part.length > 0)
    .join(", ");
  return `${place} - ${lot.state.toUpperCase()}`;
}

type ShowcaseCardProps = {
  item: OpportunityListItem;
  onChanged: () => void;
};

type Spec = {
  icon: IconKind;
  label: string;
  value: string;
};

type StatusPillsProps = {
  item: OpportunityListItem;
};

type VerdictBoxProps = {
  item: OpportunityListItem;
  onChanged: () => void;
};
