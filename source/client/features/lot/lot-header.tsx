import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { SaleType } from '#source/domain/diligence';
import { restoreLots } from '#source/client/api/groups';
import { costsCsvPath, loadLot, resumeMoves } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button, ButtonLink, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { Callout } from '#source/client/design-system/callout';
import { AlertIcon, FileIcon, MapIcon, PenIcon } from '#source/client/design-system/icon';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { PageHeader } from '#source/client/design-system/page-header';
import { Pill, PillLook } from '#source/client/design-system/pill';
import { ProblemList } from '#source/client/design-system/problem-list';
import { TextLink } from '#source/client/design-system/text-link';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { TextSize } from '#source/client/design-system/typography';
import { useViewAction } from '#source/client/features/common/view-action';
import { EditLotDialog } from '#source/client/features/lot/edit-lot-dialog';
import { formatLocalDay } from '#source/client/format';
import { contentKey } from '#source/client/keys';
import {
  confirmedFieldCount,
  lotHeadline,
  lotPlace,
  stageLine,
} from '#source/client/lot-facts-text';
import { mapLink } from '#source/client/lot-summary';
import { dossierPath, groupLotsPath, lotPath } from '#source/client/paths';
import { lotSourceLabel, funnelColumnLabel } from '#source/client/texts/group-labels';
import { saleTypeLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  archivedLotText,
  clashingAuctionText,
  clashingAuctionTitle,
  confirmedFieldsText,
  lotNumberText,
  sourceText,
} from '#source/client/texts/sentences';

export function LotHeader(props: LotHeaderProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const lot = (): LotPageView['opportunity']['lot'] => props.view.opportunity.lot;
  return (
    <PageHeader
      actions={
        <>
          <EditLotDialog onView={props.onView} view={props.view} />
          <ButtonLink
            href={dossierPath(props.view.opportunity.id)}
            icon={FileIcon}
            look={ButtonLook.SECONDARY}
            size={ButtonSize.SMALL}
          >
            {screenCopy.dossier.title}
          </ButtonLink>
          <Button icon={PenIcon} onClick={props.onRegisterBid} size={ButtonSize.SMALL}>
            {copy.bid.register}
          </Button>
        </>
      }
      breadcrumb={{
        current: lotNumberText(lot().sourceIdentifier),
        steps: [{ href: groupLotsPath(props.view.opportunity.groupId), label: copy.lot.title }],
      }}
      details={
        <Stack gap={Space.SMALL}>
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
            {props.view.analysis.upcomingStage ? (
              <Pill tone={Tone.WARNING}>{stageLine(props.view.analysis.upcomingStage)}</Pill>
            ) : (
              <Pill>{screenCopy.auction.datesPending}</Pill>
            )}
            <Pill>{funnelColumnLabel(props.view.opportunity.funnelColumn)}</Pill>
            <Pill look={PillLook.QUIET}>
              {sourceText(lotSourceLabel(lot().source))}
              {lot().link.length > 0 ? (
                <>
                  {' '}
                  <TextLink href={lot().link} isExternal>
                    {copy.lot.openOriginal} →
                  </TextLink>
                </>
              ) : null}
            </Pill>
            <SaleTypePill saleType={lot().saleType} />
            <Pill>
              {confirmedFieldsText(
                confirmedFieldCount(props.view.analysis),
                props.view.analysis.fields.length,
              )}
            </Pill>
          </Stack>
          <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.XLARGE} isWrapped>
            <TextLink href={mapLink(lot())} icon={MapIcon} isExternal size={TextSize.SMALL}>
              {lot().address}
            </TextLink>
            <TextLink
              href={costsCsvPath(props.view.opportunity.id)}
              size={TextSize.SMALL}
              tone={Emphasis.FAINT}
            >
              {screenCopy.cost.download}
            </TextLink>
          </Stack>
          {props.view.opportunity.isHeld ? (
            <>
              <Callout
                action={
                  <Button
                    disabledReason={action.isSaving() ? copy.action.wait : undefined}
                    look={ButtonLook.SECONDARY}
                    onClick={() => action.run(async () => resumeMoves(props.view.opportunity.id))}
                    size={ButtonSize.SMALL}
                  >
                    {copy.funnel.resumeMoves}
                  </Button>
                }
                tone={Tone.WARNING}
              >
                {copy.funnel.heldNote}
              </Callout>
              <ProblemList problems={action.problems()} />
            </>
          ) : null}
          {props.view.opportunity.archive == null ? null : (
            <>
              <Callout
                action={
                  <Button
                    disabledReason={action.isSaving() ? copy.action.wait : undefined}
                    look={ButtonLook.SECONDARY}
                    onClick={() =>
                      action.run(async () => {
                        await restoreLots(props.view.opportunity.groupId, [
                          props.view.opportunity.id,
                        ]);
                        return loadLot(props.view.opportunity.id);
                      })
                    }
                    size={ButtonSize.SMALL}
                  >
                    {copy.action.restore}
                  </Button>
                }
                tone={Tone.WARNING}
              >
                {archivedLotText(formatLocalDay(props.view.opportunity.archive.archivedAt))}
              </Callout>
              <ProblemList problems={action.problems()} />
            </>
          )}
          {props.view.clashingLots.length > 0 ? (
            <Callout
              icon={AlertIcon}
              title={clashingAuctionTitle(props.view.clashingLots.length)}
              tone={Tone.WARNING}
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

function SaleTypePill(props: SaleTypePillProps): ReactNode {
  return props.saleType == null ? null : <Pill>{saleTypeLabel(props.saleType)}</Pill>;
}

type LotHeaderProps = {
  onRegisterBid: () => void;
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type SaleTypePillProps = { saleType: SaleType | null };
