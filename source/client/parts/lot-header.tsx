import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import type { LotPageView } from '#source/contract/api.ts';
import { costsCsvPath, resumeMoves } from '#source/client/api/lots.ts';
import {
  boardColumnLabel,
  confirmedFieldsText,
  copy,
  lotNumberText,
  lotSourceLabel,
  saleTypeLabel,
  sourceText,
} from '#source/client/copy.ts';
import {
  confirmedFieldCount,
  lotHeadline,
  lotPlace,
  stageLine,
} from '#source/client/lot-facts-text.ts';
import { mapLink } from '#source/client/lot-summary.ts';
import { Button, ButtonLink, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { createViewAction } from '#source/client/parts/view-action.ts';
import { dossierPath, groupLotsPath, lotPath } from '#source/client/paths.ts';

export function LotHeader(props: LotHeaderProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const lot = (): LotPageView['opportunity']['lot'] => props.view.opportunity.lot;
  return (
    <PageHeader
      actions={
        <>
          <ButtonLink
            href={dossierPath(props.view.opportunity.id)}
            icon={IconKind.FILE}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.dossier}
          </ButtonLink>
          <Button icon={IconKind.PEN} onClick={props.onRegisterBid} size={ButtonSize.SMALL}>
            {copy.registerBid}
          </Button>
        </>
      }
      breadcrumb={
        <>
          <a href={groupLotsPath(props.view.opportunity.groupId)}>{copy.lots}</a>
          <Icon kind={IconKind.CHEVRON_RIGHT} />
          <span>{lotNumberText(lot().sourceIdentifier)}</span>
        </>
      }
      details={
        <div class="lot-details">
          <p class="lot-tags">
            <Show
              fallback={<span class="pill">{copy.auctionDatesPending}</span>}
              when={props.view.analysis.upcomingStage}
            >
              {(stage) => (
                <span class="pill" data-tone="warning">
                  {stageLine(stage())}
                </span>
              )}
            </Show>
            <span class="pill" data-part="board-column">
              {boardColumnLabel(props.view.opportunity.boardColumn)}
            </span>
            <span class="pill" data-tone="quiet">
              {sourceText(lotSourceLabel(lot().source))}
              <Show when={lot().link.length > 0}>
                {' '}
                <a href={lot().link} rel="noreferrer" target="_blank">
                  {copy.openOriginal} →
                </a>
              </Show>
            </span>
            <Show when={lot().saleType}>
              {(saleType) => <span class="pill">{saleTypeLabel(saleType())}</span>}
            </Show>
            <span class="pill">
              {confirmedFieldsText(
                confirmedFieldCount(props.view.analysis),
                props.view.analysis.fields.length,
              )}
            </span>
          </p>
          <p class="lot-address">
            <Icon kind={IconKind.MAP} />
            <a href={mapLink(lot())} rel="noreferrer" target="_blank">
              {lot().address}
            </a>
            <Icon kind={IconKind.LINK} />
            <span class="lot-links">
              <a href={mapLink(lot())} rel="noreferrer" target="_blank">
                {copy.openMap}
              </a>{' '}
              · <a href={costsCsvPath(props.view.opportunity.id)}>{copy.downloadCosts}</a>
            </span>
          </p>
          <Show when={props.view.opportunity.isHeld}>
            <p class="notice">
              {copy.heldNote}{' '}
              <Button
                isDisabled={action.isSaving()}
                onClick={() => action.run(async () => resumeMoves(props.view.opportunity.id))}
                size={ButtonSize.SMALL}
                tone={ButtonTone.SECONDARY}
              >
                {copy.resumeMoves}
              </Button>
            </p>
            <ProblemList problems={action.problems()} />
          </Show>
          <Show when={props.view.clashingLots.length > 0}>
            <p class="notice">
              {copy.clashingLots}{' '}
              <For each={props.view.clashingLots}>
                {(clash, index) => (
                  <>
                    {index() > 0 ? ', ' : ''}
                    <a href={lotPath(clash.opportunityId)}>{clash.address}</a>
                  </>
                )}
              </For>
            </p>
          </Show>
        </div>
      }
      isCompact
      title={`${lotHeadline(lot())} · ${lotPlace(lot())}`}
    />
  );
}

type LotHeaderProps = {
  onRegisterBid: () => void;
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
