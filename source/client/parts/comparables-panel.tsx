import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import type { ComparableRequest, LotPageView } from '#source/contract/api.ts';
import { recordComparable, removeComparable, useComparablePrice } from '#source/client/api/lots.ts';
import {
  comparableReachLabel,
  comparableSummaryText,
  copy,
  suggestedSaleNote,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import { formatArea, formatCalendarDate, formatMoney } from '#source/client/format.ts';
import { formText, optionalCents, submittedForm } from '#source/client/forms.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { createViewAction } from '#source/client/parts/view-action.ts';
import { auctionDateOf } from '#source/domain/calendar.ts';
import { ComparableReach, pricePerSquareMeter } from '#source/domain/comparable.ts';

const reachOrder = [
  ComparableReach.BUILDING,
  ComparableReach.STREET,
  ComparableReach.DISTRICT,
] as const;

export function ComparablesPanel(props: ComparablesPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const opportunityId = (): string => props.view.opportunity.id;
  const submit = async (event: SubmitEvent): Promise<void> => {
    const formElement = event.currentTarget;
    const isSaved = await action.run(async () =>
      recordComparable(opportunityId(), comparableFrom(submittedForm(event))),
    );
    if (isSaved && formElement instanceof HTMLFormElement) {
      formElement.reset();
    }
  };
  return (
    <section aria-labelledby="comparables-title" class="panel">
      <h2 id="comparables-title">{copy.comparables}</h2>
      <Show
        fallback={<p class="muted">{copy.comparablesEmpty}</p>}
        when={props.view.comparableSummary}
      >
        {(summary) => (
          <>
            <p>
              {comparableSummaryText(
                summary().count,
                formatMoney(summary().medianPerSquareMeterInCents),
                formatMoney(summary().lowestPerSquareMeterInCents),
                formatMoney(summary().highestPerSquareMeterInCents),
              )}
            </p>
            <Show when={!summary().isStrong}>
              <p class="warning">{copy.comparablesWeak}</p>
            </Show>
            <Show
              fallback={<p class="muted">{copy.comparablesNeedArea}</p>}
              when={summary().suggestedSalePriceInCents}
            >
              {(suggested) => (
                <div class="button-row">
                  <p>
                    {copy.suggestedSale}: <strong>{formatMoney(suggested())}</strong>
                    <br />
                    <span class="muted">
                      {suggestedSaleNote(summary().negotiationDiscountInBasisPoints)}
                    </span>
                  </p>
                  <button
                    class="button button-quiet"
                    disabled={action.isSaving()}
                    onClick={() => action.run(async () => useComparablePrice(opportunityId()))}
                    type="button"
                  >
                    {copy.useComparablePrice}
                  </button>
                </div>
              )}
            </Show>
          </>
        )}
      </Show>
      <Show when={props.view.comparables.length > 0}>
        <ul class="stack">
          <For each={props.view.comparables}>
            {(entry) => (
              <li>
                <p>
                  <strong>{comparableReachLabel(entry.comparable.reach)}</strong> ·{' '}
                  {formatMoney(entry.comparable.priceInCents)} ·{' '}
                  {formatArea(entry.comparable.areaInSquareDecimeters)} ·{' '}
                  {formatMoney(pricePerSquareMeter(entry.comparable))}
                  {copy.perSquareMeter}
                </p>
                <p class="muted">
                  {formatCalendarDate(entry.comparable.observedOn)} ·{' '}
                  <a href={entry.comparable.link} rel="noreferrer" target="_blank">
                    {copy.openListing}
                  </a>
                </p>
                <button
                  class="button button-quiet"
                  onClick={() =>
                    action.run(async () => removeComparable(opportunityId(), entry.id))
                  }
                  type="button"
                >
                  {copy.remove}
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <details>
        <summary>{copy.comparablesNew}</summary>
        <form class="form form-inline" onSubmit={submit}>
          <label for="comparable-link">{copy.comparableLink}</label>
          <input id="comparable-link" name="link" required type="url" />
          <label for="comparable-price">{copy.comparablePrice}</label>
          <input id="comparable-price" inputmode="decimal" name="price" required type="text" />
          <label for="comparable-area">{copy.comparableArea}</label>
          <input id="comparable-area" inputmode="decimal" name="area" required type="text" />
          <label for="comparable-reach">{copy.comparableReach}</label>
          <select id="comparable-reach" name="reach">
            <For each={reachOrder}>
              {(reach) => <option value={reach}>{comparableReachLabel(reach)}</option>}
            </For>
          </select>
          <label for="comparable-observed">{copy.comparableObservedOn}</label>
          <input
            defaultValue={auctionDateOf(new Date().toISOString())}
            id="comparable-observed"
            name="observedOn"
            required
            type="date"
          />
          <ProblemList problems={action.problems()} />
          <button class="button" disabled={action.isSaving()} type="submit">
            {copy.addComparable}
          </button>
        </form>
      </details>
    </section>
  );
}

function comparableFrom(form: FormData): ComparableRequest {
  return {
    areaInSquareDecimeters: optionalCents(form, 'area') ?? 0,
    link: formText(form, 'link'),
    observedOn: formText(form, 'observedOn'),
    priceInCents: optionalCents(form, 'price') ?? 0,
    reach:
      enumValue(Object.values(ComparableReach), formText(form, 'reach')) ??
      ComparableReach.DISTRICT,
  };
}

type ComparablesPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};
