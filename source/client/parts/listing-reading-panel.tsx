import type { ReactNode } from 'react';
import type { ListingReading } from '#source/client/listing-reading.ts';
import type { ListingSuggestion } from '#source/domain/listing-reading.ts';
import {
  copy,
  floorText,
  listingFieldLabel,
  propertyKindLabel,
  saleTypeLabel,
  suggestionSourceText,
  suggestionsTitle,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formatArea, formatMoney } from '#source/client/format.ts';
import { ReadingState } from '#source/client/listing-reading.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { TextAreaField } from '#source/client/parts/fields.tsx';
import { SaleType } from '#source/domain/diligence.ts';
import { ListingField, ListingReadingStatus } from '#source/domain/listing-reading.ts';
import { PropertyKind } from '#source/domain/lot.ts';

const PASTE_ROW_COUNT = 3;

export function ListingReadingPanel(props: ListingReadingPanelProps): ReactNode {
  const { reading } = props;
  const suggestions = reading.suggestions();
  const origin = reading.isFromText() ? copy.textOrigin : copy.linkOrigin;
  return (
    <section aria-label={copy.readingTitle} className="dialog-section">
      <h3 className="section-label">{copy.readingTitle}</h3>
      <p aria-live="polite" className="panel-note">
        {readingText(reading)}
      </p>
      <TextAreaField
        label={copy.readingPasteLabel}
        name="listingText"
        onChange={(text) => reading.setText(text)}
        rowCount={PASTE_ROW_COUNT}
        value={reading.text()}
      />
      <div className="reading-actions">
        <Button
          isBusy={reading.state() === ReadingState.READING}
          onClick={() => reading.readText()}
          size={ButtonSize.SMALL}
          tone={ButtonTone.SECONDARY}
        >
          {copy.readText}
        </Button>
      </div>
      {suggestions.length === 0 ? null : (
        <>
          <h4 className="section-label">
            {suggestionsTitle(suggestions.length, reading.isFromText())}
          </h4>
          <ul className="suggestion-list">
            {suggestions.map((suggestion) => (
              <li className="suggestion-row" key={`${suggestion.field}:${suggestion.quote}`}>
                <span className="suggestion-text">
                  <strong>
                    {listingFieldLabel(suggestion.field)}: {suggestionValueText(suggestion)}
                  </strong>
                  <span className="row-trigger-note">
                    {suggestionSourceText(origin, suggestion.quote)}
                  </span>
                </span>
                <Button
                  onClick={() => props.onAccept(suggestion)}
                  size={ButtonSize.SMALL}
                  tone={ButtonTone.SECONDARY}
                >
                  {copy.accept}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="panel-note">{copy.readingNote}</p>
    </section>
  );
}

function readingText(reading: ListingReading): string {
  if (reading.state() === ReadingState.READING) {
    return copy.readingNow;
  }
  switch (reading.status()) {
    case ListingReadingStatus.EMPTY:
      return copy.readingEmpty;
    case ListingReadingStatus.FAILED:
      return copy.readingFailed;
    case ListingReadingStatus.READ:
      return copy.readingDone;
    case null:
      return copy.lotLinkHint;
  }
}

function suggestionValueText(suggestion: ListingSuggestion): string {
  const { value } = suggestion;
  switch (suggestion.field) {
    case ListingField.APPRAISAL:
    case ListingField.PRICE:
      return formatMoney(Number(value));
    case ListingField.FLOOR:
      return floorText(Number(value));
    case ListingField.KIND: {
      const kind = enumValue(Object.values(PropertyKind), String(value));
      return kind == null ? String(value) : propertyKindLabel(kind);
    }
    case ListingField.PRIVATE_AREA:
    case ListingField.TOTAL_AREA:
      return formatArea(Number(value));
    case ListingField.SALE_TYPE: {
      const saleType = enumValue(Object.values(SaleType), String(value));
      return saleType == null ? String(value) : saleTypeLabel(saleType);
    }
    case ListingField.ADDRESS:
    case ListingField.BATHROOMS:
    case ListingField.BEDROOMS:
    case ListingField.CITY:
    case ListingField.DISTRICT:
    case ListingField.PARKING:
    case ListingField.STATE:
      return String(value);
  }
}

type ListingReadingPanelProps = {
  onAccept: (suggestion: ListingSuggestion) => void;
  reading: ListingReading;
};
