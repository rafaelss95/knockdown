import type { JSX } from '@solidjs/web';
import { createSignal, Show } from 'solid-js';
import type { Lot } from '#source/domain/lot.ts';
import { copy } from '#source/client/copy.ts';
import { lotTitle } from '#source/client/lot-summary.ts';

export function LotPhoto(props: LotPhotoProps): JSX.Element {
  const [isBroken, setBroken] = createSignal(false);
  const link = (): string | null => (isBroken() ? null : props.lot.photoLink);
  return (
    <Show fallback={props.fallback} when={link()}>
      {(source) => (
        <img
          alt={`${copy.lotPhoto} ${lotTitle(props.lot)}`}
          class="lot-photo"
          data-large={props.isLarge ? 'true' : undefined}
          loading="lazy"
          onError={() => setBroken(true)}
          referrerpolicy="no-referrer"
          src={source()}
        />
      )}
    </Show>
  );
}

type LotPhotoProps = {
  fallback?: JSX.Element;
  isLarge: boolean;
  lot: Lot;
};
