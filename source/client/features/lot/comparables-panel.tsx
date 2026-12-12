import type { ReactNode } from 'react';
import type { ComparableRequest, LotPageView } from '#source/contract/api';
import { adoptComparablePrice, recordComparable, removeComparable } from '#source/client/api/lots';
import {
  comparableReachLabel,
  comparableSummaryText,
  copy,
  suggestedSaleNote,
} from '#source/client/copy';
import { Button, ButtonTone } from '#source/client/design-system/button';
import { DateField } from '#source/client/design-system/date-field';
import { DecimalField } from '#source/client/design-system/decimal-field';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow } from '#source/client/design-system/form-section';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { LinkField } from '#source/client/design-system/link-field';
import { List, ListItem } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { Panel, PanelStyle } from '#source/client/design-system/panel';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { TextLink } from '#source/client/design-system/text-link';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { formatArea, formatCalendarDate, formatMoney } from '#source/client/format';
import { formText, optionalCents } from '#source/client/forms';
import { auctionDateOf } from '#source/domain/calendar';
import { ComparableReach, pricePerSquareMeter } from '#source/domain/comparable';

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
    <Panel look={PanelStyle.PLAIN} title={copy.comparable.title}>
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
              {copy.comparable.weak}
            </Paragraph>
          ) : null}
          {props.view.comparableSummary.suggestedSalePriceInCents ? (
            <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM} isWrapped>
              <Stack gap={Space.XXSMALL}>
                <Paragraph size={TextSize.BODY}>
                  {copy.scenario.suggestedSale}:{' '}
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
                {copy.comparable.adoptPrice}
              </Button>
            </Stack>
          ) : (
            <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
              {copy.comparable.needArea}
            </Paragraph>
          )}
        </>
      ) : (
        <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
          {copy.comparable.empty}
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
                {copy.common.perSquareMeter}
              </Paragraph>
              <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
                {formatCalendarDate(entry.comparable.observedOn)} ·{' '}
                <TextLink href={entry.comparable.link} isExternal>
                  {copy.comparable.open}
                </TextLink>
              </Paragraph>
              <Button
                onClick={() => action.run(async () => removeComparable(opportunityId, entry.id))}
                tone={ButtonTone.SECONDARY}
              >
                {copy.action.remove}
              </Button>
            </ListItem>
          ))}
        </List>
      ) : null}
      <ProblemList problems={action.problems()} />
      <FormDialog
        doneText={copy.comparable.added}
        isSaving={formAction.isSaving()}
        onSubmit={async (form) =>
          formAction.run(async () => recordComparable(opportunityId, comparableFrom(form)))
        }
        problems={formAction.problems()}
        route="new-comparable"
        submitLabel={copy.action.save}
        title={copy.comparable.add}
        triggerLabel={copy.comparable.add}
      >
        <LinkField
          hint={copy.comparable.linkHint}
          isRequired
          label={copy.comparable.link}
          name="link"
        />
        <FieldRow>
          <MoneyField isRequired label={copy.comparable.price} name="price" />
          <DecimalField isRequired label={copy.comparable.area} name="area" />
        </FieldRow>
        <FieldRow>
          <SelectField
            defaultValue={ComparableReach.BUILDING}
            label={copy.comparable.reach}
            name="reach"
            options={reachOptions}
          />
          <DateField
            defaultValue={todayDate()}
            isRequired
            label={copy.comparable.observedOn}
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
