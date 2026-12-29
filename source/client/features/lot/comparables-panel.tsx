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
import { DialogName } from '#source/contract/app-addresses';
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
      <ComparableSummary
        isSaving={action.isSaving()}
        onAdopt={() => action.run(() => adoptComparablePrice(opportunityId))}
        summary={props.view.comparableSummary}
      />
      {props.view.comparables.length > 0 ? (
        <List.Root gap={Space.LARGE}>
          {props.view.comparables.map((entry) => (
            <ComparableItem
              entry={entry}
              key={entry.id}
              onRemove={() => action.run(() => removeComparable(opportunityId, entry.id))}
            />
          ))}
        </List.Root>
      ) : null}
      <ProblemList problems={action.problems()} />
      <FormDialog
        doneText={screenCopy.comparable.added}
        isSaving={formAction.isSaving()}
        onSubmit={(form) =>
          formAction.run(() => recordComparable(opportunityId, comparableFrom(form)))
        }
        problems={formAction.problems()}
        route={DialogName.NEW_COMPARABLE}
        title={screenCopy.comparable.add}
        triggerLabel={screenCopy.comparable.add}
      >
        <ComparableFields today={props.view.today} />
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

function ComparableSummary({ isSaving, onAdopt, summary }: ComparableSummaryProps): ReactNode {
  if (summary == null) {
    return (
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {screenCopy.comparable.empty}
      </Paragraph>
    );
  }
  return (
    <>
      <Paragraph size={TextSize.BODY}>
        {comparableSummaryText(
          summary.count,
          formatMoney(summary.medianPerSquareMeterInCents),
          formatMoney(summary.lowestPerSquareMeterInCents),
          formatMoney(summary.highestPerSquareMeterInCents),
        )}
      </Paragraph>
      {summary.isStrong ? null : (
        <Paragraph size={TextSize.BODY} tone={Tone.WARNING}>
          {screenCopy.comparable.weak}
        </Paragraph>
      )}
      <SuggestedSale isSaving={isSaving} onAdopt={onAdopt} summary={summary} />
    </>
  );
}

function SuggestedSale({ isSaving, onAdopt, summary }: SuggestedSaleProps): ReactNode {
  const price = summary.suggestedSalePriceInCents ?? 0;
  if (price === 0) {
    return (
      <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
        {screenCopy.comparable.needArea}
      </Paragraph>
    );
  }
  return (
    <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM} isWrapped>
      <Stack gap={Space.XXSMALL}>
        <Paragraph size={TextSize.BODY}>
          {screenCopy.scenario.suggestedSale}:{' '}
          <Text weight={TextWeight.SEMIBOLD}>{formatMoney(price)}</Text>
        </Paragraph>
        <Paragraph size={TextSize.TINY} tone={Emphasis.SOFT}>
          {suggestedSaleNote(summary.negotiationDiscountInBasisPoints)}
        </Paragraph>
      </Stack>
      <Button
        disabledReason={isSaving ? copy.action.wait : undefined}
        look={ButtonLook.SECONDARY}
        onClick={onAdopt}
      >
        {screenCopy.comparable.adoptPrice}
      </Button>
    </Stack>
  );
}

function ComparableItem({ entry, onRemove }: ComparableItemProps): ReactNode {
  return (
    <List.Item>
      <Paragraph size={TextSize.BODY}>
        <Text weight={TextWeight.SEMIBOLD}>{comparableReachLabel(entry.comparable.reach)}</Text> ·{' '}
        {formatMoney(entry.comparable.priceInCents)} ·{' '}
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
      <Button look={ButtonLook.SECONDARY} onClick={onRemove}>
        {copy.action.remove}
      </Button>
    </List.Item>
  );
}

function ComparableFields({ today }: ComparableFieldsProps): ReactNode {
  return (
    <>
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
          defaultValue={today}
          isRequired
          label={screenCopy.comparable.observedOn}
          name="observedOn"
        />
      </FieldRow>
    </>
  );
}

type ComparableFieldsProps = { today: string };

type ComparableItemProps = {
  entry: LotPageView['comparables'][number];
  onRemove: () => Promise<boolean>;
};

type ComparableSummaryProps = {
  isSaving: boolean;
  onAdopt: () => Promise<boolean>;
  summary: LotPageView['comparableSummary'];
};

type ComparablesPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type SaleSummary = Exclude<LotPageView['comparableSummary'], null>;

type SuggestedSaleProps = {
  isSaving: boolean;
  onAdopt: () => Promise<boolean>;
  summary: SaleSummary;
};
