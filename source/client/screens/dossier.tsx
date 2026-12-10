import type { JSX } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { createMemo, For, Show } from "solid-js";
import type { DossierView } from "#source/contract/api.ts";
import type { AuctionStage } from "#source/domain/sale-terms.ts";
import { loadGroups } from "#source/client/api/groups.ts";
import { loadDossier } from "#source/client/api/lots.ts";
import {
  acceptanceLabel,
  copy,
  costKindLabel,
  dossierVerdictPhrase,
  lotCode,
  occupancyLabel,
  propertyKindLabel,
  saleTypeLabel,
  taskLine,
  verdictLabel,
} from "#source/client/copy.ts";
import {
  formatArea,
  formatDateTime,
  formatMoney,
  formatPercent,
  formatShortDate,
} from "#source/client/format.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { verdictWordTone } from "#source/client/parts/tone.ts";
import { ShareMode } from "#source/domain/group.ts";

const EXAMPLE_PENDING = [
  copy.dossierExamplePendingRecord,
  copy.dossierExamplePendingTax,
  copy.dossierExamplePendingLawyer,
  copy.dossierExamplePendingTaxRate,
] as const;

export function DossierScreen(): JSX.Element {
  const params = useParams();
  usePageTitle(() => copy.dossier);
  const view = createMemo(async () => loadDossier(params["loteId"] ?? ""));
  const groups = createMemo(async () =>
    loadGroups().then(
      (loaded) => loaded.groups,
      () => [],
    ),
  );
  return (
    <Show when={hasAddress(view())} fallback={<EmptyDossier />}>
      <DossierBody groups={groups()} view={view()} />
    </Show>
  );
}

function EmptyDossier(): JSX.Element {
  return (
    <article class="page dossier">
      <h1 class="page-title">{copy.dossier}</h1>
      <p class="empty">{copy.dossierEmpty}</p>
    </article>
  );
}

function DossierBody(props: BodyProps): JSX.Element {
  const lot = () => props.view.lot.opportunity.lot;
  const groupName = () =>
    props.groups.find((group) => group.id === props.view.lot.opportunity.groupId)?.name ?? "";
  const title = () =>
    [
      propertyKindLabel(lot().kind),
      formatArea(lot().privateAreaInSquareDecimeters),
      lot().district ?? "",
    ]
      .filter((part) => part.length > 0)
      .join(", ");
  const place = () =>
    [lot().city ?? "", lot().state ?? ""].filter((part) => part.length > 0).join(" · ");
  return (
    <article class="page dossier">
      <header class="dossier-header">
        <p class="muted">
          {copy.dossierGroupWord}{" "}
          <Show
            when={groupName().length > 0}
            fallback={<span class="example">{copy.dossierExampleGroupName}</span>}
          >
            {groupName()}
          </Show>
          {` › ${copy.lots} › ${lotCode(lot().sourceIdentifier ?? "")} › ${copy.dossier}`}
        </p>
        <h1 class="page-title">
          {title().length > 0 ? title() : lot().address}
          <Show when={place().length > 0}>
            <span class="dossier-wide">, {place()}</span>
          </Show>
        </h1>
        <p class="muted">
          {lot().address}
          {" · "}
          <span class="example">{copy.dossierExampleRecord}</span>
          <span class="dossier-narrow">
            {" · "}
            {versionLabel(props.view)}
            {" · "}
            {copy.dossierGeneratedBy} {formatDateTime(props.view.generatedAt)}
          </span>
        </p>
        <p class="muted dossier-wide">
          {copy.dossierGeneratedBy} {formatDateTime(props.view.generatedAt)} {copy.dossierBy}{" "}
          {props.view.generatedBy}
        </p>
        <p class="muted dossier-wide">
          {versionLabel(props.view)} · {copy.dossierHypothesis}
        </p>
        <p class="muted dossier-wide">{copy.dossierPrint}</p>
      </header>
      <div class="dossier-stack">
        <VerdictBlock view={props.view} />
        <IdentityBlock view={props.view} />
        <Fold later note={copy.dossierPremisesNote} title={copy.dossierPremises}>
          <PremiseRows view={props.view} />
        </Fold>
        <Fold later note={copy.dossierSheetNote} title={copy.costSheet}>
          <CostRows view={props.view} />
        </Fold>
        <Fold later note={copy.dossierResultsNote} title={copy.dossierResults}>
          <ResultRows view={props.view} />
        </Fold>
        <div class="dossier-bottom dossier-later">
          <GroupBlock view={props.view} />
          <PendingBlock view={props.view} />
        </div>
        <Fold later note="" title={copy.dossierHistory}>
          <HistoryRows view={props.view} />
        </Fold>
      </div>
      <p class="muted dossier-foot">{copy.dossierDisclaimer}</p>
      <p class="muted dossier-wide">{copy.dossierPrintNote}</p>
    </article>
  );
}

function VerdictBlock(props: ViewProps): JSX.Element {
  const judgment = () => props.view.lot.analysis.judgment;
  const result = () => props.view.lot.analysis.evaluation.result;
  const cost = () => formatMoney(result()?.totalCostInCents ?? null);
  const returned = () => formatPercent(judgment().returnOnTotalCostInBasisPoints);
  const target = () => formatPercent(judgment().targetReturnInBasisPoints);
  const above = () =>
    (judgment().returnOnTotalCostInBasisPoints ?? 0) >= (judgment().targetReturnInBasisPoints ?? 0);
  return (
    <section class="card dossier-verdict">
      <h2>{copy.verdict}</h2>
      <p class="dossier-word" data-tone={verdictWordTone(judgment().verdict)}>
        {verdictLabel(judgment().verdict)}
      </p>
      <Show when={cost().length > 0 && returned().length > 0 && target().length > 0}>
        <p class="muted">{dossierVerdictPhrase(cost(), returned(), target(), above())}</p>
      </Show>
      <Metric label={copy.dossierReturn} value={returned()} />
      <Metric label={copy.dossierTarget} value={target()} />
      <Metric label={copy.dossierMaximumBid} value={formatMoney(judgment().maximumBidInCents)} />
      <Metric label={copy.totalCost} value={cost()} />
      <Metric label={copy.profit} value={formatMoney(result()?.profitInCents ?? null)} />
    </section>
  );
}

function IdentityBlock(props: ViewProps): JSX.Element {
  const lot = () => props.view.lot.opportunity.lot;
  const terms = () => props.view.lot.saleTerms;
  const kind = propertyKindLabel(lot().kind);
  const bedrooms = lot().bedroomCount;
  const saleType = lot().saleType;
  return (
    <section class="card dossier-identity">
      <h2>{copy.identification}</h2>
      <div class="dossier-id-grid">
        <Metric
          example={bedrooms == null}
          label={copy.dossierKind}
          value={
            bedrooms == null ? `${kind}, ${copy.dossierExampleType}` : `${kind}, ${bedrooms} dorm.`
          }
        />
        <Metric label={copy.area} value={formatArea(lot().privateAreaInSquareDecimeters)} />
        <Metric
          example={lot().parkingSpaceCount == null}
          label={copy.parkingSpaces}
          value={
            lot().parkingSpaceCount == null
              ? copy.dossierExampleParking
              : `${lot().parkingSpaceCount} vaga`
          }
        />
        <Metric label={copy.dossierMode} value={saleType == null ? "" : saleTypeLabel(saleType)} />
        <Metric
          example={(terms()?.stages ?? []).length === 0}
          label={copy.dossierDates}
          value={stageLine(terms()?.stages ?? [])}
        />
        <Metric
          example={(terms()?.commissionRule ?? "").length === 0}
          label={copy.dossierCommission}
          value={
            (terms()?.commissionRule ?? "").length > 0
              ? terms().commissionRule
              : copy.dossierExampleCommission
          }
        />
        <Metric
          example={terms()?.financingAcceptance == null}
          label={copy.dossierFinancing}
          value={
            terms()?.financingAcceptance == null
              ? copy.dossierExampleFinancing
              : acceptanceLabel(terms().financingAcceptance)
          }
        />
        <Metric
          example={terms()?.occupancy == null}
          label={copy.dossierOccupancy}
          value={
            terms()?.occupancy == null
              ? copy.dossierExampleOccupancy
              : occupancyLabel(terms().occupancy)
          }
        />
      </div>
    </section>
  );
}

function PremiseRows(props: ViewProps): JSX.Element {
  const scenario = () => props.view.lot.analysis.scenario;
  return (
    <>
      <Metric
        label={copy.monthsToSale}
        value={scenario().monthsToSale == null ? "" : String(scenario().monthsToSale)}
      />
      <Metric label={copy.estimatedSale} value={formatMoney(scenario().salePriceInCents)} />
      <Metric label={copy.targetProfit} value={formatMoney(scenario().targetProfitInCents)} />
    </>
  );
}

function CostRows(props: ViewProps): JSX.Element {
  return (
    <ul class="stack">
      <For each={props.view.lot.analysis.scenario.costLines}>
        {(line) => (
          <li class="metric-row">
            <span>{line.label.length > 0 ? line.label : costKindLabel(line.kind)}</span>
            <span class="number">
              {line.amountInCents != null
                ? formatMoney(line.amountInCents)
                : formatPercent(line.rateInBasisPoints)}
            </span>
          </li>
        )}
      </For>
    </ul>
  );
}

function ResultRows(props: ViewProps): JSX.Element {
  const points = () => props.view.lot.analysis.breakEven;
  return (
    <>
      <Metric label={copy.maximumBid} value={formatMoney(points()?.bidLimitInCents ?? null)} />
      <Metric
        label={copy.costRise}
        value={formatPercent(points()?.costRiseInBasisPoints ?? null)}
      />
      <Metric
        label={copy.saleDrop}
        value={formatPercent(points()?.saleDropInBasisPoints ?? null)}
      />
    </>
  );
}

function GroupBlock(props: ViewProps): JSX.Element {
  const members = () => props.view.lot.analysis.members ?? [];
  const plan = () => props.view.lot.analysis.groupPlan;
  const amounts = () =>
    members()
      .map((member) => formatMoney(member.maximumContributionInCents))
      .filter((amount) => amount.length > 0);
  const mode = () =>
    props.view.lot.opportunity.shareMode === ShareMode.EQUAL ? "cotas iguais" : "cotas informadas";
  const text = () =>
    members().length === 0
      ? copy.dossierExampleGroup
      : `${members().length} sócios em ${mode()} · aportes máximos ${amounts().join(", ")} · teto do bolso ${formatMoney(plan()?.pocketBidLimitInCents ?? null)}`;
  return (
    <section class="card">
      <h2>{copy.dossierGroupTitle}</h2>
      <p class={members().length === 0 ? "example" : ""}>{text()}</p>
      <p class="muted">{copy.dossierGroupNote}</p>
    </section>
  );
}

function PendingBlock(props: ViewProps): JSX.Element {
  const tasks = () => props.view.lot.analysis.tasks ?? [];
  return (
    <section class="card">
      <h2>{copy.dossierPending}</h2>
      <ul class="stack">
        <Show
          when={tasks().length > 0}
          fallback={<For each={EXAMPLE_PENDING}>{(line) => <li class="example">{line}</li>}</For>}
        >
          <For each={tasks()}>{(task) => <li>{taskLine(task)}</li>}</For>
        </Show>
      </ul>
    </section>
  );
}

function HistoryRows(props: ViewProps): JSX.Element {
  const versions = () => props.view.lot.versions ?? [];
  return (
    <Show
      when={versions().length > 0}
      fallback={<p class="example">{copy.dossierExampleVersion}</p>}
    >
      <ul class="stack">
        <For each={versions()}>
          {(version, index) => (
            <li>
              {`versão ${versions().length - index()}`} · {version.authorName} ·{" "}
              {formatDateTime(version.createdAt)}
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

function Fold(props: FoldProps): JSX.Element {
  return (
    <details class={props.later === true ? "card dossier-fold dossier-later" : "card dossier-fold"}>
      <summary>
        <span>{props.title}</span>
        <Show when={props.note.length > 0}>
          <span class="muted">{props.note}</span>
        </Show>
      </summary>
      {props.children}
    </details>
  );
}

function Metric(props: MetricProps): JSX.Element {
  return (
    <p class="metric-row">
      <span class="muted">{props.label}</span>
      <span class={props.example === true ? "number example" : "number"}>{props.value}</span>
    </p>
  );
}

function versionLabel(view: DossierView): string {
  const count = view.lot.versions?.length ?? 0;
  return count > 0 ? `versão ${count}` : copy.dossierExampleVersion;
}

function stageLine(stages: readonly AuctionStage[]): string {
  if (stages.length === 0) {
    return copy.dossierExampleDates;
  }
  return stages
    .map((stage, index) => `${index + 1}ª ${formatShortDate(stage.startsOn)}`)
    .join(" · ");
}

function hasAddress(view: DossierView): boolean {
  return view.lot.opportunity.lot.address.trim().length > 0;
}

type BodyProps = {
  groups: readonly NamedGroup[];
  view: DossierView;
};

type FoldProps = {
  children: JSX.Element;
  later?: boolean;
  note: string;
  title: string;
};

type NamedGroup = {
  id: string;
  name: string;
};

type MetricProps = {
  example?: boolean;
  label: string;
  value: string;
};

type ViewProps = {
  view: DossierView;
};
