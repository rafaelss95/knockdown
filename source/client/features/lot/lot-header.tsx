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
import { clashingAuctionText, clashingAuctionTitle } from '#source/client/texts/selection-texts';
import {
  archivedLotText,
  confirmedFieldsText,
  lotNumberText,
  sourceText,
} from '#source/client/texts/sentences';

export function LotHeader(props: LotHeaderProps): ReactNode {
  const { lot } = props.view.opportunity;
  const bidButton = (
    <Button icon={PenIcon} onClick={props.onRegisterBid} size={ButtonSize.SMALL}>
      {copy.bid.record}
    </Button>
  );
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
          {bidButton}
        </>
      }
      barAction={bidButton}
      breadcrumb={{
        current: lotNumberText(lot.sourceIdentifier),
        steps: [{ href: groupLotsPath(props.view.opportunity.groupId), label: copy.lot.title }],
      }}
      details={
        <Stack gap={Space.SMALL}>
          <LotPills view={props.view} />
          <LotLinks view={props.view} />
          <LotNotices onView={props.onView} view={props.view} />
          <ClashNotice view={props.view} />
        </Stack>
      }
      title={`${lotHeadline(lot)} · ${lotPlace(lot)}`}
    />
  );
}

function SaleTypePill(props: SaleTypePillProps): ReactNode {
  return props.saleType == null ? null : <Pill>{saleTypeLabel(props.saleType)}</Pill>;
}

function LotNotices({ onView, view }: LotNoticesProps): ReactNode {
  const action = useViewAction<LotPageView>(onView);
  const { archive, groupId, id, isHeld } = view.opportunity;
  const isSaving = action.isSaving();
  return (
    <>
      {isHeld ? (
        <LotNotice
          isSaving={isSaving}
          label={copy.funnel.resumeMoves}
          onClick={() => action.run(() => resumeMoves(id))}
          text={copy.funnel.heldNote}
        />
      ) : null}
      {archive == null ? null : (
        <LotNotice
          isSaving={isSaving}
          label={copy.action.restore}
          onClick={() =>
            action.run(async () => {
              await restoreLots(groupId, [id]);
              return loadLot(id);
            })
          }
          text={archivedLotText(formatLocalDay(archive.archivedAt))}
        />
      )}
      <ProblemList problems={action.problems()} />
    </>
  );
}

function LotNotice({ isSaving, label, onClick, text }: LotNoticeProps): ReactNode {
  return (
    <Callout
      action={
        <Button
          disabledReason={isSaving ? copy.action.wait : undefined}
          look={ButtonLook.SECONDARY}
          onClick={onClick}
          size={ButtonSize.SMALL}
        >
          {label}
        </Button>
      }
      tone={Tone.WARNING}
    >
      {text}
    </Callout>
  );
}

function ClashNotice({ view }: ClashNoticeProps): ReactNode {
  const { clashingLots } = view;
  return clashingLots.length === 0 ? null : (
    <Callout icon={AlertIcon} title={clashingAuctionTitle(clashingLots.length)} tone={Tone.WARNING}>
      {clashingAuctionText(clashingLots.length)}{' '}
      {clashingLots.map((clash, index) => (
        <Fragment key={contentKey(clash)}>
          {index > 0 ? ', ' : ''}
          <TextLink href={lotPath(clash.opportunityId)}>{clash.address}</TextLink>
        </Fragment>
      ))}
    </Callout>
  );
}

function LotPills({ view }: LotPillsProps): ReactNode {
  const { lot } = view.opportunity;
  return (
    <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.SMALL} isWrapped>
      {view.analysis.upcomingStage ? (
        <Pill tone={Tone.WARNING}>{stageLine(view.analysis.upcomingStage)}</Pill>
      ) : (
        <Pill>{screenCopy.auction.datesPending}</Pill>
      )}
      <Pill>{funnelColumnLabel(view.opportunity.funnelColumn)}</Pill>
      <Pill look={PillLook.QUIET}>
        {sourceText(lotSourceLabel(lot.source))}
        {lot.link.length > 0 ? (
          <>
            {' '}
            <TextLink href={lot.link} isExternal>
              {copy.lot.openOriginal} →
            </TextLink>
          </>
        ) : null}
      </Pill>
      <SaleTypePill saleType={lot.saleType} />
      <Pill>
        {confirmedFieldsText(confirmedFieldCount(view.analysis), view.analysis.fields.length)}
      </Pill>
    </Stack>
  );
}

function LotLinks({ view }: LotLinksProps): ReactNode {
  const { id, lot } = view.opportunity;
  return (
    <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.XLARGE} isWrapped>
      <TextLink href={mapLink(lot)} icon={MapIcon} isExternal size={TextSize.SMALL}>
        {lot.address}
      </TextLink>
      <TextLink href={costsCsvPath(id)} size={TextSize.SMALL} tone={Emphasis.FAINT}>
        {screenCopy.cost.download}
      </TextLink>
    </Stack>
  );
}

type ClashNoticeProps = { view: LotPageView };

type LotHeaderProps = {
  onRegisterBid: () => void;
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type LotLinksProps = { view: LotPageView };

type LotNoticeProps = {
  isSaving: boolean;
  label: string;
  onClick: () => Promise<boolean>;
  text: string;
};

type LotNoticesProps = { onView: (view: LotPageView) => void; view: LotPageView };

type LotPillsProps = { view: LotPageView };

type SaleTypePillProps = { saleType: SaleType | null };
