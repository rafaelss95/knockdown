import type { ReactNode } from 'react';
import type { ComparableRequest, LotPageView } from '#source/contract/api';
import { adoptComparablePrice, recordComparable, removeComparable } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { DateField } from '#source/client/design-system/date-field';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { LinkField } from '#source/client/design-system/link-field';
import { List } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { TextLink } from '#source/client/design-system/text-link';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { optionsOf } from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatArea, formatCalendarDate, formatMoney } from '#source/client/format';
import { formText, optionalCents } from '#source/client/forms';
import { comparableReachLabel } from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { comparableSummaryText, suggestedSaleNote } from '#source/client/texts/sentences';
import { ComparableReach } from '#source/domain/comparable';
import { textLimits, TextKind } from '#source/domain/field-limits';

const reachOptions = optionsOf(
  [ComparableReach.BUILDING, ComparableReach.STREET, ComparableReach.NEIGHBORHOOD],
  comparableReachLabel,
);

export function ComparablesPanel(props: ComparablesPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  const formAction = useViewAction<LotPageView>(props.onView);
  const opportunityId: string = props.view.opportunity.id;
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.comparable.title}>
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
            <Paragraph size={TextSize.BODY} tone={Tone.WARNING}>
              {screenCopy.comparable.weak}
            </Paragraph>
          ) : null}
          {props.view.comparableSummary.suggestedSalePriceInCents != null &&
          props.view.comparableSummary.suggestedSalePriceInCents !== 0 ? (
            <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM} isWrapped>
              <Stack gap={Space.XXSMALL}>
                <Paragraph size={TextSize.BODY}>
                  {screenCopy.scenario.suggestedSale}:{' '}
                  <Text weight={TextWeight.SEMIBOLD}>
                    {formatMoney(props.view.comparableSummary.suggestedSalePriceInCents)}
                  </Text>
                </Paragraph>
                <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
                  {suggestedSaleNote(props.view.comparableSummary.negotiationDiscountInBasisPoints)}
                </Paragraph>
              </Stack>
              <Button
                disabledReason={action.isSaving() ? copy.action.wait : undefined}
                look={ButtonLook.SECONDARY}
                onClick={() => action.run(async () => adoptComparablePrice(opportunityId))}
              >
                {screenCopy.comparable.adoptPrice}
              </Button>
            </Stack>
          ) : (
            <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
              {screenCopy.comparable.needArea}
            </Paragraph>
          )}
        </>
      ) : (
        <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
          {screenCopy.comparable.empty}
        </Paragraph>
      )}
      {props.view.comparables.length > 0 ? (
        <List.Root gap={Space.LARGE}>
          {props.view.comparables.map((entry) => (
            <List.Item key={entry.id}>
              <Paragraph size={TextSize.BODY}>
                <Text weight={TextWeight.SEMIBOLD}>
                  {comparableReachLabel(entry.comparable.reach)}
                </Text>{' '}
                · {formatMoney(entry.comparable.priceInCents)} ·{' '}
                {formatArea(entry.comparable.areaInSquareDecimeters)} ·{' '}
                {formatMoney(entry.pricePerSquareMeterInCents)}
                {copy.common.perSquareMeter}
              </Paragraph>
              <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
                {formatCalendarDate(entry.comparable.observedOn)} ·{' '}
                <TextLink href={entry.comparable.link} isExternal>
                  {screenCopy.comparable.open}
                </TextLink>
              </Paragraph>
              <Button
                look={ButtonLook.SECONDARY}
                onClick={() => action.run(async () => removeComparable(opportunityId, entry.id))}
              >
                {copy.action.remove}
              </Button>
            </List.Item>
          ))}
        </List.Root>
      ) : null}
      <ProblemList problems={action.problems()} />
      <FormDialog
        doneText={screenCopy.comparable.added}
        isSaving={formAction.isSaving()}
        onSubmit={async (form) =>
          formAction.run(async () => recordComparable(opportunityId, comparableFrom(form)))
        }
        problems={formAction.problems()}
        route="new-comparable"
        title={screenCopy.comparable.add}
        triggerLabel={screenCopy.comparable.add}
      >
        <LinkField
          hint={screenCopy.comparable.linkHint}
          isRequired
          label={screenCopy.comparable.link}
          maximumLength={textLimits[TextKind.LINK].maximumLength}
          name="link"
        />
        <FieldRow>
          <MoneyField isRequired label={screenCopy.comparable.price} name="price" />
          <DecimalField isRequired label={screenCopy.comparable.area} name="area" />
        </FieldRow>
        <FieldRow>
          <SelectField
            defaultValue={ComparableReach.BUILDING}
            label={screenCopy.comparable.reach}
            name="reach"
            options={reachOptions}
          />
          <DateField
            defaultValue={props.view.today}
            isRequired
            label={screenCopy.comparable.observedOn}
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

type ComparablesPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };
