import type { ReactNode } from 'react';
import type { ListingReading } from '#source/client/listing-reading';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { FormSection } from '#source/client/design-system/form-section';
import { Alignment, Stack } from '#source/client/design-system/layout';
import { LiveRegion } from '#source/client/design-system/live-region';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { ReadingState } from '#source/client/listing-reading';
import { screenCopy } from '#source/client/texts/screen-copy';
import { filledFromReadingText } from '#source/client/texts/sentences';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { ListingReadingResultStatus } from '#source/domain/listing-reading';

const PASTE_ROW_COUNT = 3;

export function ListingReadingPanel(props: ListingReadingPanelProps): ReactNode {
  const { reading } = props;
  const note = readingText(reading);
  if (note == null) {
    return null;
  }
  return (
    <FormSection isTitleHidden title={screenCopy.reading.title}>
      <LiveRegion isVisible>{note}</LiveRegion>
      {isPasteShown(reading.resultStatus()) ? (
        <>
          <TextAreaField
            label={screenCopy.reading.pasteLabel}
            maximumLength={textLimits[TextKind.PAGE].maximumLength}
            name="listingText"
            onChange={(text) => {
              reading.setText(text);
            }}
            rowCount={PASTE_ROW_COUNT}
            value={reading.text()}
          />
          <Stack align={Alignment.END}>
            <Button
              isBusy={isReading(reading.state())}
              look={ButtonLook.SECONDARY}
              onClick={() => {
                reading.readText();
              }}
              size={ButtonSize.SMALL}
            >
              {screenCopy.reading.readText}
            </Button>
          </Stack>
        </>
      ) : null}
    </FormSection>
  );
}

function isPasteShown(resultStatus: ListingReadingResultStatus | null): boolean {
  switch (resultStatus) {
    case ListingReadingResultStatus.EMPTY:
    case ListingReadingResultStatus.FAILED:
    case null:
      return true;
    case ListingReadingResultStatus.READ:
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
    return screenCopy.reading.now;
  }
  switch (reading.resultStatus()) {
    case ListingReadingResultStatus.EMPTY:
      return screenCopy.reading.empty;
    case ListingReadingResultStatus.FAILED:
      return screenCopy.reading.failed;
    case ListingReadingResultStatus.READ:
      return filledFromReadingText(
        reading.suggestions().length,
        reading.isFromText()
          ? screenCopy.reading.textSourceName
          : screenCopy.reading.linkSourceName,
      );
    case null:
      return null;
  }
}

type ListingReadingPanelProps = { reading: ListingReading };
