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
import { FieldRow } from '#source/client/design-system/form-section.tsx';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import { ProblemList } from '#source/client/design-system/problem-list.tsx';
import { TextLink } from '#source/client/design-system/text-link.tsx';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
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
    <Panel look={PanelStyle.PLAIN} title={copy.comparables}>
      {props.view.comparableSummary ? (
        <>
          <Paragraph size={TextSize.BODY}>
            {comparableSummaryText(
              props.view.comparableSummary.count,
              formatMoney(props.view.comparableSummary.medianPerSquareMeterInCents),
              formatMoney(props.view.comparableSummary.lowestPerSquareMeterInCents),
              formatMoney(props.view.comparableSummary.highestPerSquareMeterInCents),
            )}
          </Paragraph>
          {!props.view.comparableSummary.isStrong ? (
            <Paragraph size={TextSize.BODY} tone={TextTone.HIGHLIGHT}>
              {copy.comparablesWeak}
            </Paragraph>
          ) : null}
          {props.view.comparableSummary.suggestedSalePriceInCents ? (
            <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM} isWrapped>
              <Stack gap={Space.XXSMALL}>
                <Paragraph size={TextSize.BODY}>
                  {copy.suggestedSale}:{' '}
                  <Text weight={TextWeight.SEMIBOLD}>
                    {formatMoney(props.view.comparableSummary.suggestedSalePriceInCents)}
                  </Text>
                </Paragraph>
                <Paragraph size={TextSize.TINY} tone={TextTone.SOFT}>
                  {suggestedSaleNote(props.view.comparableSummary.negotiationDiscountInBasisPoints)}
                </Paragraph>
              </Stack>
              <Button
                isDisabled={action.isSaving()}
                onClick={() => action.run(async () => adoptComparablePrice(opportunityId))}
                tone={ButtonTone.SECONDARY}
              >
                {copy.adoptComparablePrice}
              </Button>
            </Stack>
          ) : (
            <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
              {copy.comparablesNeedArea}
            </Paragraph>
          )}
        </>
      ) : (
        <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
          {copy.comparablesEmpty}
        </Paragraph>
      )}
      {props.view.comparables.length > 0 ? (
        <List gap={Space.LARGE}>
          {props.view.comparables.map((entry) => (
            <ListItem key={entry.id}>
              <Paragraph size={TextSize.BODY}>
                <Text weight={TextWeight.SEMIBOLD}>
                  {comparableReachLabel(entry.comparable.reach)}
                </Text>{' '}
                · {formatMoney(entry.comparable.priceInCents)} ·{' '}
                {formatArea(entry.comparable.areaInSquareDecimeters)} ·{' '}
                {formatMoney(pricePerSquareMeter(entry.comparable))}
                {copy.perSquareMeter}
              </Paragraph>
              <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
                {formatCalendarDate(entry.comparable.observedOn)} ·{' '}
                <TextLink href={entry.comparable.link} isExternal>
                  {copy.openListing}
                </TextLink>
              </Paragraph>
              <Button
                onClick={() => action.run(async () => removeComparable(opportunityId, entry.id))}
                tone={ButtonTone.SECONDARY}
              >
                {copy.remove}
              </Button>
            </ListItem>
          ))}
        </List>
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
        <FieldRow>
          <MoneyField isRequired label={copy.comparablePrice} name="price" />
          <DecimalField isRequired label={copy.comparableArea} name="area" />
        </FieldRow>
        <FieldRow>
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
        </FieldRow>
      </FormDialog>
    </Panel>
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
