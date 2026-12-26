import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api';
import type { Lot } from '#source/domain/lot';
import { copy } from '#source/client/copy';
import { RowButton } from '#source/client/design-system/button';
import { AlertIcon, LinkIcon } from '#source/client/design-system/icon';
import { DefinitionList, DefinitionLook, List, ListLook } from '#source/client/design-system/list';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { LotAnchor } from '#source/client/features/lot/lot-anchor';
import { LotPhotos } from '#source/client/features/lot/lot-photos';
import { formatArea, formatPercent, moneyOrDash } from '#source/client/format';
import { lotFieldLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import {
  floorText,
  missingDataText,
  missingLinksText,
  answerText,
} from '#source/client/texts/sentences';
import { EvidenceClass } from '#source/domain/evidence';
import { LotField } from '#source/domain/lot';

export function PropertySummary(props: PropertySummaryProps): ReactNode {
  const { lot } = props.view.opportunity;
  return (
    <Panel
      look={PanelLook.PLAIN}
      media={props.view.photos.length === 0 ? null : <LotPhotos view={props.view} />}
      title={copy.lot.summary}
    >
      <DefinitionList.Root look={DefinitionLook.GRID}>
        {propertyFacts(lot).map((fact) => (
          <DefinitionList.Item
            key={fact.label}
            term={
              <Text size={TextSize.CAPTION} tone={Emphasis.SOFT}>
                {fact.label}
              </Text>
            }
          >
            <Text isNumeric size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
              {fact.value ?? copy.common.emptyCell}
            </Text>
          </DefinitionList.Item>
        ))}
      </DefinitionList.Root>
      {lot.description.trim().length === 0 ? null : (
        <Paragraph hasLineBreaks size={TextSize.MEDIUM} tone={Emphasis.SOFT}>
          {lot.description}
        </Paragraph>
      )}
    </Panel>
  );
}

export function PendingPanel(props: PendingPanelProps): ReactNode {
  const { opportunity } = props.view;
  const missingDataCount = props.view.analysis.fields.filter(
    (entry) =>
      (entry.current?.evidence.evidenceClass ?? EvidenceClass.MISSING) === EvidenceClass.MISSING,
  ).length;
  const missingLinkCount = [
    opportunity.lot.link,
    opportunity.noticeLink,
    opportunity.propertyRecordLink,
  ].filter((link) => link.trim().length === 0).length;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.task.pendingTitle}>
      {missingDataCount === 0 && missingLinkCount === 0 ? (
        <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
          {screenCopy.task.nothingPending}
        </Paragraph>
      ) : (
        <List.Root look={ListLook.DIVIDED}>
          {missingDataCount === 0 ? null : (
            <List.Item>
              <RowButton
                icon={AlertIcon}
                label={missingDataText(missingDataCount)}
                onClick={() => {
                  props.onCheck(LotAnchor.FACTS);
                }}
              />
            </List.Item>
          )}
          {missingLinkCount === 0 ? null : (
            <List.Item>
              <RowButton
                icon={LinkIcon}
                label={missingLinksText(missingLinkCount)}
                onClick={() => {
                  props.onCheck(LotAnchor.DOCUMENTS);
                }}
              />
            </List.Item>
          )}
        </List.Root>
      )}
    </Panel>
  );
}

function countText(count: number | null): string | null {
  return count == null ? null : String(count);
}

function propertyFacts(lot: Lot): ReadonlyArray<PropertyFact> {
  const area = lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters;
  return [
    { label: lotFieldLabel(LotField.PRIVATE_AREA), value: area == null ? null : formatArea(area) },
    { label: screenCopy.filter.bedrooms, value: countText(lot.bedroomCount) },
    { label: screenCopy.filter.bathrooms, value: countText(lot.bathroomCount) },
    { label: screenCopy.property.garage, value: countText(lot.parkingSpaceCount) },
    {
      label: screenCopy.property.floor,
      value: lot.floorNumber == null ? null : floorText(lot.floorNumber),
    },
    { label: lotFieldLabel(LotField.ELEVATOR), value: answerText(lot.hasElevator) },
    { label: screenCopy.auction.minimumBid, value: moneyOrDash(lot.priceInCents) },
    { label: copy.lot.appraisal, value: moneyOrDash(lot.appraisalValueInCents) },
    {
      label: screenCopy.verdict.discount,
      value: lot.discountInBasisPoints == null ? null : formatPercent(lot.discountInBasisPoints),
    },
    {
      label: screenCopy.reading.recordNumberLabel,
      value: lot.recordNumber.length === 0 ? null : lot.recordNumber,
    },
  ];
}

type PendingPanelProps = { onCheck: (anchor: LotAnchor) => void; view: LotPageView };

type PropertySummaryProps = { view: LotPageView };

type PropertyFact = { label: string; value: string | null };
