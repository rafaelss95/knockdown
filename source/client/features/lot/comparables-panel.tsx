import type { ReactNode } from 'react';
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
import { Button, ButtonTone } from '#source/client/design-system/button.tsx';
import { DateField } from '#source/client/design-system/fields/date-field.tsx';
import { DecimalField } from '#source/client/design-system/fields/decimal-field.tsx';
import { LinkField } from '#source/client/design-system/fields/link-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { formatArea, formatCalendarDate, formatMoney } from '#source/client/format.ts';
import { formText, optionalCents } from '#source/client/forms.ts';
import { auctionDateOf } from '#source/domain/calendar.ts';
import { ComparableReach, pricePerSquareMeter } from '#source/domain/comparable.ts';

const reachOptions = [
  ComparableReach.BUILDING,
  ComparableReach.STREET,
  ComparableReach.NEIGHBORHOOD,
].map((reach) => ({ label: comparableReachLabel(reach), value: reach }));

export function ComparablesPanel(props: ComparablesPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const formAction = useViewAction<LotPageView>((view) => props.onView(view));
  const opportunityId: string = props.view.opportunity.id;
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
              <div className="suggested-sale">
                <p className="suggested-sale-value">
                  {copy.suggestedSale}:{' '}
                  <strong>
                    {formatMoney(props.view.comparableSummary.suggestedSalePriceInCents)}
                  </strong>
                </p>
                <p className="panel-note">
                  {suggestedSaleNote(props.view.comparableSummary.negotiationDiscountInBasisPoints)}
                </p>
              </div>
              <Button
                isDisabled={action.isSaving()}
                onClick={() => action.run(async () => adoptComparablePrice(opportunityId))}
                tone={ButtonTone.SECONDARY}
              >
                {copy.adoptComparablePrice}
              </Button>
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
              <Button
                onClick={() => action.run(async () => removeComparable(opportunityId, entry.id))}
                tone={ButtonTone.SECONDARY}
              >
                {copy.remove}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <ProblemList problems={action.problems()} />
      <FormDialog
        isSaving={formAction.isSaving()}
        onSubmit={async (form) =>
          formAction.run(async () => recordComparable(opportunityId, comparableFrom(form)))
        }
        problems={formAction.problems()}
        submitLabel={copy.save}
        title={copy.comparablesNew}
        triggerLabel={copy.comparablesNew}
      >
        <LinkField
          hint={copy.comparableLinkHint}
          isRequired
          label={copy.comparableLink}
          name="link"
        />
        <div className="field-row">
          <MoneyField isRequired label={copy.comparablePrice} name="price" />
          <DecimalField isRequired label={copy.comparableArea} name="area" />
        </div>
        <div className="field-row">
          <SelectField
            defaultValue={ComparableReach.BUILDING}
            label={copy.comparableReach}
            name="reach"
            options={reachOptions}
          />
          <DateField
            defaultValue={todayDate()}
            isRequired
            label={copy.comparableObservedOn}
            name="observedOn"
          />
        </div>
      </FormDialog>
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
      ComparableReach.NEIGHBORHOOD,
  };
}

type ComparablesPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

function todayDate(): string {
  return auctionDateOf(new Date().toISOString());
}
