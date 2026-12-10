import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import type { LotPageView } from '#source/contract/api.ts';
import {
  afterAuctionStepLabel,
  afterAuctionStepText,
  copy,
  resaleDocumentLabel,
} from '#source/client/copy.ts';
import { formatCalendarDate } from '#source/client/format.ts';
import { resaleChecklist } from '#source/domain/after-auction.ts';

export function AfterAuctionPanel(props: AfterAuctionPanelProps): JSX.Element {
  return (
    <Show when={props.view.afterAuction}>
      {(steps) => (
        <section aria-labelledby="after-auction-title" class="panel">
          <h2 id="after-auction-title">{copy.afterAuction}</h2>
          <ol class="stack">
            <For each={steps()}>
              {(entry) => (
                <li>
                  <p class="step-title">
                    {afterAuctionStepLabel(entry.step)}
                    <Show when={entry.dueOn}>
                      {(dueOn) => (
                        <>
                          {' '}
                          <span class="badge">
                            {copy.dueOn} {formatCalendarDate(dueOn())}
                          </span>
                        </>
                      )}
                    </Show>
                  </p>
                  <p class="muted">{afterAuctionStepText(entry.step)}</p>
                </li>
              )}
            </For>
          </ol>
          <h3>{copy.resaleChecklist}</h3>
          <ul class="stack">
            <For each={resaleChecklist()}>
              {(document) => <li>{resaleDocumentLabel(document)}</li>}
            </For>
          </ul>
          <p class="muted">{copy.afterAuctionNote}</p>
        </section>
      )}
    </Show>
  );
}

type AfterAuctionPanelProps = {
  view: LotPageView;
};
