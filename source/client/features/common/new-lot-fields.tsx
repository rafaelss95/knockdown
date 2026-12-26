import type { ReactNode } from 'react';
import { useState } from 'react';
import type { ListingReading } from '#source/client/listing-reading';
import type { Lot } from '#source/domain/lot';
import type { LotLock } from '#source/domain/lot-edit';
import { copy } from '#source/client/copy';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { ArrowRightIcon } from '#source/client/design-system/icon';
import { Alignment, Stack } from '#source/client/design-system/layout';
import { LinkField } from '#source/client/design-system/link-field';
import { ListingReadingPanel } from '#source/client/features/common/listing-reading-panel';
import { LotDetailFields } from '#source/client/features/common/lot-detail-fields';
import { useLotFieldEntry } from '#source/client/features/common/lot-field-entry';
import { useListingReading } from '#source/client/listing-reading';
import { textLimits, TextKind } from '#source/domain/field-limits';

enum LotEntry {
  LINK = 'link',
  MANUAL = 'manual',
  READ = 'read',
}

function isLinkShown(entry: LotEntry): boolean {
  switch (entry) {
    case LotEntry.LINK:
      return true;
    case LotEntry.MANUAL:
      return false;
    case LotEntry.READ:
      return true;
  }
}

function areFieldsHidden(entry: LotEntry): boolean {
  switch (entry) {
    case LotEntry.LINK:
      return true;
    case LotEntry.MANUAL:
    case LotEntry.READ:
      return false;
  }
}

export function NewLotFields(props: NewLotFieldsProps): ReactNode {
  const { groupId, lock, saved = null } = props;
  const [entry, setEntry] = useState(saved == null ? LotEntry.LINK : LotEntry.READ);
  const fields = useLotFieldEntry({ groupId, lockedFields: lock?.fields ?? [], saved });
  const chooseEntry = (next: LotEntry): void => {
    setEntry(next);
    props.onLinkEntryChange?.(next === LotEntry.LINK);
  };
  const reading = useListingReading(groupId, (suggestions, isFromText) => {
    if (suggestions.length > 0) {
      fields.fill(suggestions, isFromText);
      chooseEntry(LotEntry.READ);
    }
  });
  return (
    <>
      {isLinkShown(entry) ? (
        <LinkEntry isLocked={lock?.isLinkLocked === true} link={saved?.link} reading={reading} />
      ) : null}
      {areFieldsHidden(entry) ? (
        <Stack align={Alignment.START}>
          <Button
            look={ButtonLook.TEXT}
            onClick={() => {
              chooseEntry(LotEntry.MANUAL);
            }}
            size={ButtonSize.SMALL}
            trailingIcon={ArrowRightIcon}
          >
            {copy.import.manualEntry}
          </Button>
        </Stack>
      ) : (
        <LotDetailFields entry={fields} />
      )}
    </>
  );
}

function LinkEntry({ isLocked, link, reading }: LinkEntryProps): ReactNode {
  return (
    <>
      <LinkField
        defaultValue={link}
        disabledReason={isLocked ? copy.lot.lockedByImport : null}
        hint={copy.lot.linkHint}
        label={copy.lot.link}
        maximumLength={textLimits[TextKind.LINK].maximumLength}
        name="link"
        onChange={(typed) => {
          reading.readLink(typed);
        }}
      />
      <ListingReadingPanel reading={reading} />
    </>
  );
}

type LinkEntryProps = { isLocked: boolean; link: string | undefined; reading: ListingReading };

type NewLotFieldsProps = {
  groupId: string;
  lock?: LotLock | undefined;
  onLinkEntryChange?: ((isLinkEntry: boolean) => void) | undefined;
  saved?: Lot | null | undefined;
};
