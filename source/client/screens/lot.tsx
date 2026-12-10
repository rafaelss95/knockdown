import type { JSX } from "@solidjs/web";
import { useLocation, useParams } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { LotPageView } from "#source/contract/api.ts";
import { loadLot } from "#source/client/api/lots.ts";
import { Badge, BadgeTone } from "#source/client/components/badge.tsx";
import { Dialog } from "#source/client/components/dialog.tsx";
import {
  copy,
  daysLeft,
  lotCode,
  lotVerdictPhrase,
  propertyKindLabel,
  recordFlagLabel,
  saleTypeLabel,
  scenarioCaseLabel,
  stagePhrase,
  verdictLabel,
} from "#source/client/copy.ts";
import { formatArea, formatMoney, formatPercent, formatShortDate } from "#source/client/format.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { BidForm } from "#source/client/parts/bid-form.tsx";
import { DebtsPanel } from "#source/client/parts/debts.tsx";
import { RecordReadingPanel } from "#source/client/parts/record-reading.tsx";
import { verdictWordTone } from "#source/client/parts/tone.ts";
import { dossierPath, lotPath, lotsPath } from "#source/client/paths.ts";
import { recordFlags } from "#source/domain/record-reading.ts";

export function LotScreen(): JSX.Element {
  const params = useParams();
  usePageTitle(() => copy.lotPage);
  const [version, setVersion] = createSignal(0);
  const view = createMemo(async () => {
    version();
    return loadLot(params["loteId"] ?? "");
  });
  const refresh = (): void => {
    setVersion((current) => current + 1);
  };
  return (
    <Show when={hasAddress(view())} fallback={<EmptyLot />}>
      <LotFrame onRefresh={refresh} view={view()} />
    </Show>
  );
}

function LotFrame(props: ViewProps): JSX.Element {
  const location = useLocation();
  const checking = () => location.search.includes("conferir");
  const [showBid, setShowBid] = createSignal(false);
  const [showRecord, setShowRecord] = createSignal(false);
  const [showDebts, setShowDebts] = createSignal(false);
  const saved = (): void => {
    setShowRecord(false);
    setShowDebts(false);
    props.onRefresh();
  };
  return (
    <article class="page lot">
      <LotHeader onRegisterBid={() => setShowBid(true)} view={props.view} />
      <div class="lot-tabs" role="tablist">
        <a
          aria-selected={checking() ? "false" : "true"}
          class="lot-tab"
          href={lotPath(props.view.opportunity.id)}
        >
          {copy.decideTab}
        </a>
        <a
          aria-selected={checking() ? "true" : "false"}
          class="lot-tab"
          href={`${lotPath(props.view.opportunity.id)}?conferir=1`}
        >
          {copy.checkTab}
        </a>
      </div>
      <Show
        when={checking()}
        fallback={
          <DecidePanel
            onOpenDebts={() => setShowDebts(true)}
            onOpenRecord={() => setShowRecord(true)}
            view={props.view}
          />
        }
      >
        <CheckPanel view={props.view} />
      </Show>
      <Dialog
        closeLabel={copy.close}
        onClose={() => setShowBid(false)}
        open={showBid()}
        title={copy.lotRegisterBid}
      >
        <BidForm
          onSaved={() => {
            setShowBid(false);
            props.onRefresh();
          }}
          opportunityId={props.view.opportunity.id}
          view={props.view}
        />
      </Dialog>
      <Dialog
        closeLabel={copy.close}
        onClose={() => setShowRecord(false)}
        open={showRecord()}
        title={copy.lotCheckRecord}
      >
        <RecordReadingPanel onView={saved} view={props.view} />
      </Dialog>
      <Dialog
        closeLabel={copy.close}
        onClose={() => setShowDebts(false)}
        open={showDebts()}
        title={copy.lotCheckDebts}
      >
        <DebtsPanel onView={saved} view={props.view} />
      </Dialog>
    </article>
  );
}

function EmptyLot(): JSX.Element {
  return (
    <article class="page lot">
      <h1 class="page-title">{copy.lotPage}</h1>
      <p class="empty">{copy.lotEmpty}</p>
    </article>
  );
}

function LotHeader(props: LotHeaderProps): JSX.Element {
  const lot = () => props.view.opportunity.lot;
  const stage = () => props.view.analysis.upcomingStage;
  const place = () =>
    [
      propertyKindLabel(lot().kind),
      formatArea(lot().privateAreaInSquareDecimeters ?? null),
      lot().district ?? "",
      lot().city ?? "",
      lot().state ?? "",
    ]
      .filter((part) => part != null && part.length > 0)
      .join(" · ");
  return (
    <header class="lot-header">
      <p class="lot-trail">
        <a href={lotsPath()}>{copy.lots}</a>
        <span>{lotCode(lot().sourceIdentifier ?? "")}</span>
      </p>
      <div class="lot-title-row">
        <h1 class="page-title">{heading(lot().sourceIdentifier ?? "", lot().address)}</h1>
        <div class="lot-actions">
          <a class="button" href={dossierPath(props.view.opportunity.id)}>
            {copy.dossier}
          </a>
          <button class="button" onClick={props.onRegisterBid} type="button">
            {copy.lotRegisterBid}
          </button>
        </div>
      </div>
      <p class="muted">{place().length > 0 ? place() : lot().address}</p>
      <div class="lot-tags">
        <Show when={stage()}>
          {(current) => (
            <span class="chip">
              {stagePhrase(
                current().stageNumber,
                formatShortDate(current().startsOn),
                daysLeft(current().dayCount),
              )}
            </span>
          )}
        </Show>
        <Show when={lot().saleType}>
          {(saleType) => <Badge tone={BadgeTone.NEUTRAL}>{saleTypeLabel(saleType())}</Badge>}
        </Show>
        <span class="chip">{copy.lotSourceCaixa}</span>
        <span class="chip example">{copy.lotExampleConfirmed}</span>
        <Show when={(lot().link ?? "").length > 0}>
          <a href={lot().link}>{copy.lotOpenOriginal}</a>
        </Show>
      </div>
    </header>
  );
}

function DecidePanel(props: DecidePanelProps): JSX.Element {
  const judgment = () => props.view.analysis.judgment;
  const result = () => props.view.analysis.evaluation.result;
  const members = () => props.view.analysis.members ?? [];
  const cases = () => props.view.analysis.scenarioCases ?? [];
  const tasks = () => props.view.analysis.tasks ?? [];
  const debts = () => props.view.analysis.debts ?? [];
  const answers = () => props.view.analysis.checklistAnswers ?? [];
  const summary = () => props.view.comparableSummary;
  const clashes = () => props.view.clashingLots ?? [];
  return (
    <div class="lot-stack">
      <section class="card example">
        <p class="label">{copy.lotBusinessTitle}</p>
        <Show
          when={members().length > 0}
          fallback={
            <>
              <p>{copy.lotExampleMemberRafael}</p>
              <p class="muted">{copy.lotExampleMemberRafaelDetail}</p>
              <p>{copy.lotExampleMemberAna}</p>
              <p class="muted">{copy.lotExampleMemberAnaDetail}</p>
              <p>{copy.lotExampleMemberOut}</p>
              <p class="muted">{copy.lotExampleMemberOutDetail}</p>
            </>
          }
        >
          <For each={members()}>
            {(member) => (
              <p>
                {member.displayName}
                {member.maximumContributionInCents == null
                  ? ""
                  : ` · ${formatMoney(member.maximumContributionInCents)}`}
              </p>
            )}
          </For>
        </Show>
        <p class="muted">{copy.lotBusinessNote}</p>
      </section>
      <section class="card lot-verdict">
        <p class="label">{copy.lotVerdictHeading}</p>
        <p class="lot-verdict-word" data-tone={verdictWordTone(judgment().verdict)}>
          {verdictLabel(judgment().verdict)}
        </p>
        <p>
          {lotVerdictPhrase(
            formatMoney(result()?.totalCostInCents ?? null),
            formatPercent(judgment().returnOnTotalCostInBasisPoints),
            formatPercent(judgment().targetReturnInBasisPoints),
          )}
        </p>
        <p class="lot-warning example">{copy.lotWarningExample}</p>
        <p class="muted example">{copy.lotExampleState}</p>
      </section>
      <section>
        <p class="label">{copy.lotManualChecks}</p>
        <div class="lot-actions">
          <button class="button" data-tone="secondary" onClick={props.onOpenRecord} type="button">
            {copy.lotCheckRecord}
          </button>
          <button class="button" data-tone="secondary" onClick={props.onOpenDebts} type="button">
            {copy.lotCheckDebts}
          </button>
        </div>
      </section>
      <section class="card">
        <h2>{copy.checklist}</h2>
        <Show
          when={answers().length > 0}
          fallback={
            <ul class="example">
              <li>{copy.lotExampleCheck1}</li>
              <li>{copy.lotExampleCheck2}</li>
              <li>{copy.lotExampleCheck3}</li>
              <li>{copy.lotExampleCheck4}</li>
            </ul>
          }
        >
          <ul>
            <For each={answers()}>
              {(answer) => <li>{answer.note.length > 0 ? answer.note : answer.source}</li>}
            </For>
          </ul>
        </Show>
      </section>
      <section class="metrics">
        <p class="metric-row">
          <span class="label">{copy.returnOnBid}</span>
          <span class="number">{formatPercent(judgment().returnOnTotalCostInBasisPoints)}</span>
        </p>
        <p class="metric-row">
          <span class="label">{copy.verdictTarget}</span>
          <span class="number">{formatPercent(judgment().targetReturnInBasisPoints)}</span>
        </p>
        <p class="metric-row">
          <span class="label">{copy.verdictMaximumBid}</span>
          <span class="number">{formatMoney(judgment().maximumBidInCents)}</span>
        </p>
        <p class="metric-row">
          <span class="label">{copy.totalCost}</span>
          <span class="number">{formatMoney(result()?.totalCostInCents ?? null)}</span>
        </p>
      </section>
      <section class="card">
        <p class="label">{copy.scenarioCases}</p>
        <Show
          when={cases().length > 0}
          fallback={<p class="example muted">{copy.lotExampleValues}</p>}
        >
          <ul>
            <For each={cases()}>
              {(row) => (
                <li>
                  {scenarioCaseLabel(row.scenarioCase)} {formatMoney(row.profitInCents)}{" "}
                  {formatPercent(row.returnOnTotalCostInBasisPoints)}{" "}
                  {formatPercent(row.annualizedReturnInBasisPoints)}
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>
      <section class="card example">
        <h2>{copy.lotRulerTitle}</h2>
        <p class="muted">{copy.lotRulerNote}</p>
        <p class="metric-row">
          <span class="label">{copy.lotSimulatedBid}</span>
          <span class="number">{copy.lotSimulatedBidValue}</span>
        </p>
        <p class="metric-row">
          <span class="label">{copy.lotPocketCheck}</span>
          <span>{copy.lotPocketCheckValue}</span>
        </p>
        <p class="muted">{copy.lotSimulated}</p>
      </section>
      <section class="card">
        <h2>{copy.ceiling}</h2>
        <p class="number">{formatMoney(props.view.analysis.ceilingInCents)}</p>
        <p class="metric-row example">
          <span class="label">{copy.lotCeilingToday}</span>
          <span>{copy.lotCeilingTodayNote}</span>
        </p>
        <button class="button example" data-tone="secondary" type="button">
          {copy.lotApproveCeiling}
        </button>
      </section>
      <section class="card">
        <h2>{copy.tasks}</h2>
        <Show when={tasks().length > 0} fallback={<p class="muted">{copy.checkedAgain}</p>}>
          <ul>
            <For each={tasks()}>
              {(task) => (
                <li data-critical={task.isCritical ? "true" : undefined}>{task.subject}</li>
              )}
            </For>
          </ul>
        </Show>
        <p class="example">
          <strong>{copy.lotRecheckTerms}</strong>
        </p>
        <p class="example">
          <span>{copy.lotOpenTask}</span>
        </p>
      </section>
      <section class="card">
        <h2>{copy.lotDocuments}</h2>
        <p class="metric-row example">
          <span class="label">{copy.lotNoticeDocument}</span>
          <span class="muted">{copy.lotNoticeSource}</span>
        </p>
        <Show when={(props.view.opportunity.lot.link ?? "").length > 0}>
          <a href={props.view.opportunity.lot.link}>{copy.lotOpenOriginal}</a>
        </Show>
        <ul>
          <For each={recordFlags()}>
            {(flag) => (
              <li
                data-on={
                  props.view.opportunity.recordReading.flags.includes(flag) ? "true" : undefined
                }
              >
                {recordFlagLabel(flag)}
              </li>
            )}
          </For>
        </ul>
        <p class="muted">{copy.lotDocumentNote}</p>
      </section>
      <section class="card">
        <p class="label">{copy.lotDebtsLabel}</p>
        <Show
          when={debts().length > 0}
          fallback={
            <div class="example">
              <p class="metric-row">
                <span class="label">{copy.lotCondoArrears}</span>
                <Badge tone={BadgeTone.GOLD}>{copy.chanceMedium}</Badge>
              </p>
              <p class="metric-row">
                <span class="label">{copy.lotPropertyTaxDebt}</span>
                <Badge tone={BadgeTone.GREEN}>{copy.chanceLow}</Badge>
              </p>
            </div>
          }
        >
          <ul>
            <For each={debts()}>{(stored) => <li>{stored.debt.description}</li>}</For>
          </ul>
        </Show>
      </section>
      <section class="card">
        <p class="label">{copy.lotComparablesLabel}</p>
        <Show when={summary()} fallback={<p class="example muted">{copy.lotExampleValues}</p>}>
          {(current) => (
            <p>
              {current().count} · {formatMoney(current().medianPerSquareMeterInCents)} ·{" "}
              {formatMoney(current().suggestedSalePriceInCents)}
            </p>
          )}
        </Show>
      </section>
      <section class="card">
        <h2>{copy.lotSimultaneousTitle}</h2>
        <Show
          when={clashes().length > 0}
          fallback={<p class="example">{copy.lotSimultaneousText}</p>}
        >
          <ul>
            <For each={clashes()}>
              {(clash) => (
                <li>
                  <a href={lotPath(clash.opportunityId)}>{clash.address}</a>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </section>
    </div>
  );
}

function CheckPanel(props: CheckPanelProps): JSX.Element {
  const fields = () => props.view.fields ?? props.view.analysis.fields ?? [];
  const history = () => props.view.saleTermsHistory ?? [];
  const activities = () => props.view.activities ?? [];
  return (
    <div class="lot-columns">
      <section class="card">
        <p class="label">{copy.lotCheckEvidence}</p>
        <Show
          when={fields().length > 0}
          fallback={<p class="example muted">{copy.lotExampleValues}</p>}
        >
          <ul>
            <For each={fields()}>
              {(field) => <li>{String(field.current?.value ?? copy.calculationPending)}</li>}
            </For>
          </ul>
        </Show>
        <h2>{copy.lotDocuments}</h2>
        <p class="muted">{copy.lotDocumentNote}</p>
      </section>
      <section class="card">
        <p class="label">{copy.lotCheckHistory}</p>
        <Show
          when={activities().length > 0}
          fallback={<p class="example muted">{copy.lotExampleValues}</p>}
        >
          <ul>
            <For each={activities()}>{(activity) => <li>{activity.kind}</li>}</For>
          </ul>
        </Show>
        <p class="label">{copy.lotCheckVersions}</p>
        <Show
          when={history().length > 0}
          fallback={<p class="example muted">{copy.lotExampleValues}</p>}
        >
          <ul>
            <For each={history()}>{(version) => <li>{version.createdAt}</li>}</For>
          </ul>
        </Show>
        <p class="label">{copy.lotCheckMembers}</p>
        <p class="example muted">{copy.lotExampleValues}</p>
        <p class="example muted">{copy.lotExampleConfirmed}</p>
      </section>
    </div>
  );
}

function hasAddress(view: LotPageView): boolean {
  return view.opportunity.lot.address.length > 0;
}

function heading(identifier: string, address: string): string {
  return identifier.length > 0 ? lotCode(identifier) : address;
}

type CheckPanelProps = {
  view: LotPageView;
};

type DecidePanelProps = {
  onOpenDebts: () => void;
  onOpenRecord: () => void;
  view: LotPageView;
};

type LotHeaderProps = {
  onRegisterBid: () => void;
  view: LotPageView;
};

type ViewProps = {
  onRefresh: () => void;
  view: LotPageView;
};
