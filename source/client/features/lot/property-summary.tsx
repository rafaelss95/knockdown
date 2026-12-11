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
import { Icon, IconKind } from '#source/client/design-system/icon.tsx';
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
    <section aria-labelledby="summary-title" className="panel">
      <h2 id="summary-title">{copy.propertySummary}</h2>
      <dl className="summary-grid">
        {facts.map((fact) => (
          <div className="summary-fact" key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value ?? copy.emptyCell}</dd>
          </div>
        ))}
      </dl>
      {lot.description.trim().length === 0 ? null : (
        <p className="summary-description">{lot.description}</p>
      )}
    </section>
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
    <section aria-labelledby="pending-title" className="panel">
      <h2 id="pending-title">{copy.pendingTitle}</h2>
      {missingDataCount === 0 && missingLinkCount === 0 ? (
        <p className="muted">{copy.nothingPending}</p>
      ) : (
        <ul className="row-list">
          {missingDataCount === 0 ? null : (
            <li>
              <RowButton onClick={() => props.onCheck('facts-title')}>
                <Icon kind={IconKind.ALERT} />
                <span className="document-name">{missingDataText(missingDataCount)}</span>
                <Icon kind={IconKind.ARROW_RIGHT} />
              </RowButton>
            </li>
          )}
          {missingLinkCount === 0 ? null : (
            <li>
              <RowButton onClick={() => props.onCheck('documents-title')}>
                <Icon kind={IconKind.LINK} />
                <span className="document-name">{missingLinksText(missingLinkCount)}</span>
                <Icon kind={IconKind.ARROW_RIGHT} />
              </RowButton>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

function countText(count: number | null): string | null {
  return count == null ? null : String(count);
}

type PendingPanelProps = {
  onCheck: (headingId: string) => void;
  view: LotPageView;
};

type PropertySummaryProps = {
  view: LotPageView;
};
