import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import { restoreLot } from '#source/client/api/groups.ts';
import { costsCsvPath, loadLot, resumeMoves } from '#source/client/api/lots.ts';
import {
  archivedLotText,
  clashingAuctionText,
  clashingAuctionTitle,
  confirmedFieldsText,
  copy,
  lotNumberText,
  lotSourceLabel,
  pipelineColumnLabel,
  saleTypeLabel,
  sourceText,
} from '#source/client/copy.ts';
import {
  Button,
  ButtonLink,
  ButtonSize,
  ButtonTone,
} from '#source/client/design-system/button.tsx';
import { Callout, CalloutTone } from '#source/client/design-system/callout.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { PageHeader } from '#source/client/design-system/page-header.tsx';
import { Pill, PillTone } from '#source/client/design-system/pill.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import { TextSize, TextTone } from '#source/client/design-system/typography.tsx';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formatLocalDay } from '#source/client/format.ts';
import { contentKey } from '#source/client/keys.ts';
import {
  confirmedFieldCount,
  lotHeadline,
  lotPlace,
  stageLine,
} from '#source/client/lot-facts-text.ts';
import { mapLink } from '#source/client/lot-summary.ts';
import { dossierPath, editLotPath, groupLotsPath, lotPath } from '#source/client/paths.ts';

export function LotHeader(props: LotHeaderProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const lot = (): LotPageView['opportunity']['lot'] => props.view.opportunity.lot;
  return (
    <PageHeader
      actions={
        <>
          <ButtonLink
            href={editLotPath(props.view.opportunity.id)}
            icon={IconKind.PEN}
            size={ButtonSize.SMALL}
            tone={ButtonTone.SECONDARY}
          >
            {copy.editLot}
          </ButtonLink>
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
      breadcrumb={{
        current: lotNumberText(lot().sourceIdentifier),
        steps: [{ href: groupLotsPath(props.view.opportunity.groupId), label: copy.lots }],
      }}
      details={
        <Stack gap={Space.SMALL}>
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
            {props.view.analysis.upcomingStage ? (
              <Pill tone={PillTone.WARNING}>{stageLine(props.view.analysis.upcomingStage)}</Pill>
            ) : (
              <Pill tone={PillTone.DEFAULT}>{copy.auctionDatesPending}</Pill>
            )}
            <Pill tone={PillTone.DEFAULT}>
              {pipelineColumnLabel(props.view.opportunity.pipelineColumn)}
            </Pill>
            <Pill tone={PillTone.QUIET}>
              {sourceText(lotSourceLabel(lot().source))}
              {lot().link.length > 0 ? (
                <>
                  {' '}
                  <TextLink href={lot().link} isExternal>
                    {copy.openOriginal} →
                  </TextLink>
                </>
              ) : null}
            </Pill>
            {((saleType) =>
              saleType ? <Pill tone={PillTone.DEFAULT}>{saleTypeLabel(saleType)}</Pill> : null)(
              lot().saleType,
            )}
            <Pill tone={PillTone.DEFAULT}>
              {confirmedFieldsText(
                confirmedFieldCount(props.view.analysis),
                props.view.analysis.fields.length,
              )}
            </Pill>
          </Stack>
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.XLARGE} isWrapped>
            <TextLink href={mapLink(lot())} icon={IconKind.MAP} isExternal size={TextSize.SMALL}>
              {lot().address}
            </TextLink>
            <TextLink
              href={costsCsvPath(props.view.opportunity.id)}
              size={TextSize.SMALL}
              tone={TextTone.FAINT}
            >
              {copy.downloadCosts}
            </TextLink>
          </Stack>
          {props.view.opportunity.isHeld ? (
            <>
              <Callout
                action={
                  <Button
                    isDisabled={action.isSaving()}
                    onClick={() => action.run(async () => resumeMoves(props.view.opportunity.id))}
                    size={ButtonSize.SMALL}
                    tone={ButtonTone.SECONDARY}
                  >
                    {copy.resumeMoves}
                  </Button>
                }
                tone={CalloutTone.WARNING}
              >
                {copy.heldNote}
              </Callout>
              <ProblemList problems={action.problems()} />
            </>
          ) : null}
          {props.view.opportunity.archive == null ? null : (
            <>
              <Callout
                action={
                  <Button
                    isDisabled={action.isSaving()}
                    onClick={() =>
                      action.run(async () => {
                        await restoreLot(props.view.opportunity.id);
                        return loadLot(props.view.opportunity.id);
                      })
                    }
                    size={ButtonSize.SMALL}
                    tone={ButtonTone.SECONDARY}
                  >
                    {copy.restore}
                  </Button>
                }
                tone={CalloutTone.WARNING}
              >
                {archivedLotText(formatLocalDay(props.view.opportunity.archive.archivedAt))}
              </Callout>
              <ProblemList problems={action.problems()} />
            </>
          )}
          {props.view.clashingLots.length > 0 ? (
            <Callout
              icon={IconKind.ALERT}
              title={clashingAuctionTitle(props.view.clashingLots.length)}
              tone={CalloutTone.WARNING}
            >
              {clashingAuctionText(props.view.clashingLots.length)}{' '}
              {props.view.clashingLots.map((clash, index) => (
                <Fragment key={contentKey(clash)}>
                  {index > 0 ? ', ' : ''}
                  <TextLink href={lotPath(clash.opportunityId)}>{clash.address}</TextLink>
                </Fragment>
              ))}
            </Callout>
          ) : null}
        </Stack>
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
