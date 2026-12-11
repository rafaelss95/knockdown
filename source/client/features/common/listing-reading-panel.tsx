import type { ReactNode } from 'react';
import type { ListingReading } from '#source/client/listing-reading.ts';
import { copy, filledFromReadingText } from '#source/client/copy.ts';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button.tsx';
import { TextAreaField } from '#source/client/design-system/fields/text-area-field.tsx';
import { FormSection } from '#source/client/design-system/form-section.tsx';
import { Alignment, Stack } from '#source/client/design-system/layout.tsx';
import { LiveRegion } from '#source/client/design-system/live-region.tsx';
import { ReadingState } from '#source/client/listing-reading.ts';
import { ListingReadingStatus } from '#source/domain/listing-reading.ts';

const PASTE_ROW_COUNT = 3;

export function ListingReadingPanel(props: ListingReadingPanelProps): ReactNode {
  const { reading } = props;
  const note = readingText(reading);
  if (note == null) {
    return null;
  }
  return (
    <FormSection isTitleHidden title={copy.readingTitle}>
      <LiveRegion isVisible>{note}</LiveRegion>
      {reading.status() === ListingReadingStatus.READ ? null : (
        <>
          <TextAreaField
            label={copy.readingPasteLabel}
            name="listingText"
            onChange={(text) => reading.setText(text)}
            rowCount={PASTE_ROW_COUNT}
            value={reading.text()}
          />
          <Stack align={Alignment.END}>
            <Button
              isBusy={reading.state() === ReadingState.READING}
              onClick={() => reading.readText()}
              size={ButtonSize.SMALL}
              tone={ButtonTone.SECONDARY}
            >
              {copy.readText}
            </Button>
          </Stack>
        </>
      )}
    </FormSection>
  );
}

function readingText(reading: ListingReading): string | null {
  if (reading.state() === ReadingState.READING) {
    return copy.readingNow;
  }
  switch (reading.status()) {
    case ListingReadingStatus.EMPTY:
      return copy.readingEmpty;
    case ListingReadingStatus.FAILED:
      return copy.readingFailed;
    case ListingReadingStatus.READ:
      return filledFromReadingText(
        reading.suggestions().length,
        reading.isFromText() ? copy.textSourceName : copy.linkSourceName,
      );
    case null:
      return null;
  }
}

type ListingReadingPanelProps = {
  reading: ListingReading;
};
