import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
import type { ComparableRequest, LotPageView } from '#source/contract/api.ts';
import {
  adoptComparablePrice,
  recordComparable,
  removeComparable,
} from '#source/client/api/lots.ts';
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
import { useViewAction } from '#source/client/parts/view-action.ts';
import { auctionDateOf } from '#source/domain/calendar.ts';
import { ComparableReach, pricePerSquareMeter } from '#source/domain/comparable.ts';

const reachOrder = [
  ComparableReach.BUILDING,
  ComparableReach.STREET,
  ComparableReach.DISTRICT,
] as const;

export function ComparablesPanel(props: ComparablesPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const opportunityId: string = props.view.opportunity.id;
  const submit = async (event: FormSubmit): Promise<void> => {
    const formElement = event.currentTarget;
    const isSaved = await action.run(async () =>
      recordComparable(opportunityId, comparableFrom(submittedForm(event))),
    );
    if (isSaved && formElement instanceof HTMLFormElement) {
      formElement.reset();
    }
  };
  return (
    <section aria-labelledby="comparables-title" className="panel">
      <h2 id="comparables-title">{copy.comparables}</h2>
      {props.view.comparableSummary ? (
        <>
          <p>
            {comparableSummaryText(
              props.view.comparableSummary.count,
              formatMoney(props.view.comparableSummary.medianPerSquareMeterInCents),
              formatMoney(props.view.comparableSummary.lowestPerSquareMeterInCents),
              formatMoney(props.view.comparableSummary.highestPerSquareMeterInCents),
            )}
          </p>
          {!props.view.comparableSummary.isStrong ? (
            <p className="warning">{copy.comparablesWeak}</p>
          ) : null}
          {props.view.comparableSummary.suggestedSalePriceInCents ? (
            <div className="button-row">
              <p>
                {copy.suggestedSale}:{' '}
                <strong>
                  {formatMoney(props.view.comparableSummary.suggestedSalePriceInCents)}
                </strong>
                <br />
                <span className="muted">
                  {suggestedSaleNote(props.view.comparableSummary.negotiationDiscountInBasisPoints)}
                </span>
              </p>
              <button
                className="button button-quiet"
                disabled={action.isSaving()}
                onClick={() => action.run(async () => adoptComparablePrice(opportunityId))}
                type="button"
              >
                {copy.adoptComparablePrice}
              </button>
            </div>
          ) : (
            <p className="muted">{copy.comparablesNeedArea}</p>
          )}
        </>
      ) : (
        <p className="muted">{copy.comparablesEmpty}</p>
      )}
      {props.view.comparables.length > 0 ? (
        <ul className="stack">
          {props.view.comparables.map((entry) => (
            <li key={entry.id}>
              <p>
                <strong>{comparableReachLabel(entry.comparable.reach)}</strong> ·{' '}
                {formatMoney(entry.comparable.priceInCents)} ·{' '}
                {formatArea(entry.comparable.areaInSquareDecimeters)} ·{' '}
                {formatMoney(pricePerSquareMeter(entry.comparable))}
                {copy.perSquareMeter}
              </p>
              <p className="muted">
                {formatCalendarDate(entry.comparable.observedOn)} ·{' '}
                <a href={entry.comparable.link} rel="noreferrer" target="_blank">
                  {copy.openListing}
                </a>
              </p>
              <button
                className="button button-quiet"
                onClick={() => action.run(async () => removeComparable(opportunityId, entry.id))}
                type="button"
              >
                {copy.remove}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <details>
        <summary>{copy.comparablesNew}</summary>
        <form className="form form-inline" onSubmit={submit}>
          <label htmlFor="comparable-link">{copy.comparableLink}</label>
          <input id="comparable-link" name="link" required type="url" />
          <label htmlFor="comparable-price">{copy.comparablePrice}</label>
          <input id="comparable-price" inputMode="decimal" name="price" required type="text" />
          <label htmlFor="comparable-area">{copy.comparableArea}</label>
          <input id="comparable-area" inputMode="decimal" name="area" required type="text" />
          <label htmlFor="comparable-reach">{copy.comparableReach}</label>
          <select id="comparable-reach" name="reach">
            {reachOrder.map((reach) => (
              <option key={reach} value={reach}>
                {comparableReachLabel(reach)}
              </option>
            ))}
          </select>
          <label htmlFor="comparable-observed">{copy.comparableObservedOn}</label>
          <input
            defaultValue={todayDate()}
            id="comparable-observed"
            name="observedOn"
            required
            type="date"
          />
          <ProblemList problems={action.problems()} />
          <button className="button" disabled={action.isSaving()} type="submit">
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

function todayDate(): string {
  return auctionDateOf(new Date().toISOString());
}
