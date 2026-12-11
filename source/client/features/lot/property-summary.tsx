import type { ReactNode } from 'react';
import type { LotPageView } from '#source/contract/api.ts';
import {
  copy,
  floorText,
  lotFieldLabel,
  missingDataText,
  missingLinksText,
  answerText,
} from '#source/client/copy.ts';
import { RowButton } from '#source/client/design-system/button.tsx';
import { IconKind } from '#source/client/design-system/icon.tsx';
import {
  Definition,
  DefinitionList,
  DefinitionLook,
  List,
  ListItem,
  ListLook,
} from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import { LotAnchor } from '#source/client/features/lot/lot-anchor.ts';
import { formatArea, formatPercent, moneyOrDash } from '#source/client/format.ts';
import { EvidenceClass } from '#source/domain/evidence.ts';
import { LotField } from '#source/domain/lot.ts';

export function PropertySummary(props: PropertySummaryProps): ReactNode {
  const { lot } = props.view.opportunity;
  const area = lot.privateAreaInSquareDecimeters ?? lot.totalAreaInSquareDecimeters;
  const facts = [
    { label: lotFieldLabel(LotField.PRIVATE_AREA), value: area == null ? null : formatArea(area) },
    { label: copy.filterBedrooms, value: countText(lot.bedroomCount) },
    { label: copy.filterBathrooms, value: countText(lot.bathroomCount) },
    { label: copy.garage, value: countText(lot.parkingSpaceCount) },
    { label: copy.floor, value: lot.floorNumber == null ? null : floorText(lot.floorNumber) },
    { label: lotFieldLabel(LotField.ELEVATOR), value: answerText(lot.hasElevator) },
    { label: copy.minimumBid, value: moneyOrDash(lot.priceInCents) },
    { label: copy.appraisal, value: moneyOrDash(lot.appraisalValueInCents) },
    {
      label: copy.discount,
      value: lot.discountInBasisPoints == null ? null : formatPercent(lot.discountInBasisPoints),
    },
    {
      label: copy.recordNumberLabel,
      value: lot.recordNumber.length === 0 ? null : lot.recordNumber,
    },
  ];
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.propertySummary}>
      <DefinitionList look={DefinitionLook.GRID}>
        {facts.map((fact) => (
          <Definition
            key={fact.label}
            term={
              <Text size={TextSize.CAPTION} tone={TextTone.SOFT}>
                {fact.label}
              </Text>
            }
          >
            <Text isNumeric size={TextSize.MEDIUM} weight={TextWeight.SEMIBOLD}>
              {fact.value ?? copy.emptyCell}
            </Text>
          </Definition>
        ))}
      </DefinitionList>
      {lot.description.trim().length === 0 ? null : (
        <Paragraph hasLineBreaks size={TextSize.MEDIUM} tone={TextTone.SOFT}>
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
    <Panel look={PanelStyle.PLAIN} title={copy.pendingTitle}>
      {missingDataCount === 0 && missingLinkCount === 0 ? (
        <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
          {copy.nothingPending}
        </Paragraph>
      ) : (
        <List look={ListLook.DIVIDED}>
          {missingDataCount === 0 ? null : (
            <ListItem>
              <RowButton
                icon={IconKind.ALERT}
                label={missingDataText(missingDataCount)}
                onClick={() => props.onCheck(LotAnchor.FACTS)}
              />
            </ListItem>
          )}
          {missingLinkCount === 0 ? null : (
            <ListItem>
              <RowButton
                icon={IconKind.LINK}
                label={missingLinksText(missingLinkCount)}
                onClick={() => props.onCheck(LotAnchor.DOCUMENTS)}
              />
            </ListItem>
          )}
        </List>
      )}
    </Panel>
  );
}

function countText(count: number | null): string | null {
  return count == null ? null : String(count);
}

type PendingPanelProps = {
  onCheck: (anchor: LotAnchor) => void;
  view: LotPageView;
};

type PropertySummaryProps = {
  view: LotPageView;
};
