import type { ReactNode } from 'react';
import type { ListingReading } from '#source/client/listing-reading';
import { copy, filledFromReadingText } from '#source/client/copy';
import { Button, ButtonSize, ButtonTone } from '#source/client/design-system/button';
import { FormSection } from '#source/client/design-system/form-section';
import { Alignment, Stack } from '#source/client/design-system/layout';
import { LiveRegion } from '#source/client/design-system/live-region';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { ReadingState } from '#source/client/listing-reading';
import { ListingReadingStatus } from '#source/domain/listing-reading';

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
      {isPasteShown(reading.status()) ? (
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
              isBusy={isReading(reading.state())}
              onClick={() => reading.readText()}
              size={ButtonSize.SMALL}
              tone={ButtonTone.SECONDARY}
            >
              {copy.readText}
            </Button>
          </Stack>
        </>
      ) : null}
    </FormSection>
  );
}

function isPasteShown(status: ListingReadingStatus | null): boolean {
  switch (status) {
    case ListingReadingStatus.EMPTY:
    case ListingReadingStatus.FAILED:
    case null:
      return true;
    case ListingReadingStatus.READ:
      return false;
  }
}

function isReading(state: ReadingState): boolean {
  switch (state) {
    case ReadingState.IDLE:
      return false;
    case ReadingState.READING:
      return true;
  }
}

function readingText(reading: ListingReading): string | null {
  if (isReading(reading.state())) {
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
