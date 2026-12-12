import type { ReactNode } from 'react';
import { useState } from 'react';
import type { NoteTone } from '#source/client/design-system/note';
import type { TextColor } from '#source/client/design-system/tone';
import type { LotPageView, RecordReadingRequest } from '#source/contract/api';
import type { AlertEntry } from '#source/domain/record-reading';
import { saveRecordReading } from '#source/client/api/lots';
import { copy } from '#source/client/copy';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { CheckboxField } from '#source/client/design-system/checkbox-field';
import { DateField } from '#source/client/design-system/date-field';
import { FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout';
import { List } from '#source/client/design-system/list';
import { MoneyField } from '#source/client/design-system/money-field';
import { Note } from '#source/client/design-system/note';
import { NumberField } from '#source/client/design-system/number-field';
import { Panel, PanelLook } from '#source/client/design-system/panel';
import { SelectField } from '#source/client/design-system/select-field';
import { TextAreaField } from '#source/client/design-system/text-area-field';
import { TextField } from '#source/client/design-system/text-field';
import { Emphasis, Tone } from '#source/client/design-system/tone';
import { Paragraph, Text, TextSize, TextWeight } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { useViewAction } from '#source/client/features/common/view-action';
import { centsToField } from '#source/client/format';
import { FormError, formText, formTexts, optionalCents } from '#source/client/forms';
import { contentKey } from '#source/client/keys';
import { readRecordText } from '#source/client/record-text';
import {
  noticeKindLabel,
  recordFlagLabel,
  riskLevelLabel,
  saleObjectLabel,
} from '#source/client/texts/lot-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { recordAlertText, riskLevelReason } from '#source/client/texts/sentences';
import { textLimits, TextKind } from '#source/domain/field-limits';
import {
  AlertWeight,
  NoticeKind,
  RecordFlag,
  recordFlags,
  RiskLevel,
  SaleObject,
} from '#source/domain/record-reading';

const NOTIFIED = 'true';
const UNNOTIFIED = 'false';
const saleObjectOptions = Object.values(SaleObject).map((saleObject) => ({
  label: saleObjectLabel(saleObject),
  value: saleObject,
}));
const noticeKindOptions = [
  { label: '-', value: '' },
  ...Object.values(NoticeKind).map((kind) => ({ label: noticeKindLabel(kind), value: kind })),
];
const answerOptions = [
  { label: screenCopy.decision.unknownAnswer, value: '' },
  { label: screenCopy.decision.answerFor, value: NOTIFIED },
  { label: screenCopy.decision.answerAgainst, value: UNNOTIFIED },
] as const;

export function RecordReadingPanel(props: RecordReadingPanelProps): ReactNode {
  const action = useViewAction<LotPageView>(props.onView);
  return (
    <Panel look={PanelLook.PLAIN} title={screenCopy.reading.recordTitle}>
      <RiskSummary level={props.view.analysis.recordRiskLevel} />
      <AlertList alerts={props.view.analysis.recordAlerts} />
      <FormDialog
        doneText={screenCopy.reading.saved}
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => saveRecordReading(props.view.opportunity.id, readingFrom(form)))
        }
        problems={action.problems()}
        route="record-reading"
        title={screenCopy.reading.change}
        triggerLabel={screenCopy.reading.change}
      >
        <ReadingFields reading={props.view.opportunity.recordReading} />
      </FormDialog>
    </Panel>
  );
}

function ReadingFields(props: ReadingFieldsProps): ReactNode {
  const [flags, setFlags] = useState<readonly RecordFlag[]>(props.reading.flags);
  const [attachmentText, setAttachmentText] = useState(String(props.reading.attachmentCount));
  const [recordText, setRecordText] = useState('');
  const markFromText = (): void => {
    const found = readRecordText(recordText);
    setFlags(found.flags);
    setAttachmentText(String(found.attachmentCount));
  };
  return (
    <>
      <TextAreaField
        hint={screenCopy.reading.recordTextHelp}
        label={screenCopy.reading.recordText}
        maximumLength={textLimits[TextKind.PAGE].maximumLength}
        name="recordText"
        onChange={setRecordText}
        value={recordText}
      />
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM} isWrapped>
        <Button look={ButtonLook.SECONDARY} onClick={markFromText}>
          {screenCopy.reading.markFromText}
        </Button>
      </Stack>
      <SelectField
        defaultValue={props.reading.saleObject}
        label={screenCopy.reading.saleObject}
        name="saleObject"
        options={saleObjectOptions}
      />
      <FieldRow>
        <MoneyField
          defaultValue={centsToField(props.reading.contractBalanceInCents)}
          label={screenCopy.debt.contractBalance}
          name="contractBalance"
        />
        <NumberField
          label={screenCopy.reading.attachmentCount}
          name="attachmentCount"
          onChange={setAttachmentText}
          value={attachmentText}
        />
      </FieldRow>
      <SelectField
        defaultValue={props.reading.noticeKind ?? ''}
        label={screenCopy.reading.noticeKind}
        name="noticeKind"
        options={noticeKindOptions}
      />
      <Fieldset legend={screenCopy.reading.recordFlags}>
        {recordFlags.map((flag) => (
          <CheckboxField
            isChecked={flags.includes(flag)}
            key={flag}
            label={recordFlagLabel(flag)}
            name="flags"
            onChange={(isChecked) => {
              setFlags((current) =>
                isChecked ? [...current, flag] : current.filter((one) => one !== flag),
              );
            }}
            value={flag}
          />
        ))}
      </Fieldset>
      <SelectField
        defaultValue={answerText(props.reading.isDebtorNotified)}
        label={screenCopy.checklist.debtorNotified}
        name="record-debtor-notified"
        options={answerOptions}
      />
      <SelectField
        defaultValue={answerText(props.reading.isDebtorToldOfDates)}
        label={screenCopy.checklist.debtorToldOfDates}
        name="record-dates-notified"
        options={answerOptions}
      />
      <SelectField
        defaultValue={answerText(props.reading.isMortgageCreditorNotified)}
        label={screenCopy.checklist.mortgageCreditorNotified}
        name="notified"
        options={answerOptions}
      />
      <FieldRow>
        <DateField
          defaultValue={props.reading.appraisalDate ?? ''}
          label={copy.lot.appraisalDate}
          name="appraisalDate"
        />
        <TextField
          defaultValue={props.reading.source}
          label={copy.lot.source}
          maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
          name="source"
        />
      </FieldRow>
    </>
  );
}

function answerText(answer: boolean | null): string {
  if (answer == null) {
    return '';
  }
  return answer ? NOTIFIED : UNNOTIFIED;
}

function RiskSummary(props: RiskSummaryProps): ReactNode {
  return (
    <Note tone={riskTone(props.level)}>
      <Paragraph size={TextSize.BODY}>
        <Text weight={TextWeight.SEMIBOLD}>
          {screenCopy.reading.recordRisk}: {riskLevelLabel(props.level)}.
        </Text>{' '}
        {riskLevelReason(props.level)}
      </Paragraph>
    </Note>
  );
}

function riskTone(level: RiskLevel): NoteTone {
  switch (level) {
    case RiskLevel.HIGH:
      return Tone.DANGER;
    case RiskLevel.LOW:
      return Tone.SUCCESS;
    case RiskLevel.MEDIUM:
      return Tone.WARNING;
  }
}

function answerOf(form: FormData, name: string): boolean | null {
  const text = formText(form, name);
  return text.length === 0 ? null : text === NOTIFIED;
}

function AlertList(props: AlertListProps): ReactNode {
  return props.alerts.length > 0 ? (
    <List.Root gap={Space.MEDIUM}>
      {props.alerts.map((entry) => (
        <List.Item key={contentKey(entry)}>
          <Note tone={toneOf(entry.weight)}>
            <Paragraph
              size={TextSize.BODY}
              tone={alertTextTone(entry.weight)}
              weight={alertTextWeight(entry.weight)}
            >
              {recordAlertText(entry.alert)}
            </Paragraph>
          </Note>
        </List.Item>
      ))}
    </List.Root>
  ) : (
    <Paragraph size={TextSize.BODY} tone={Emphasis.SOFT}>
      {screenCopy.reading.recordClear}
    </Paragraph>
  );
}

function alertTextTone(weight: AlertWeight): TextColor {
  switch (weight) {
    case AlertWeight.BLOCKING:
    case AlertWeight.WARNING:
      return Emphasis.DEFAULT;
    case AlertWeight.NOTE:
      return Emphasis.SOFT;
  }
}

function alertTextWeight(weight: AlertWeight): TextWeight {
  switch (weight) {
    case AlertWeight.BLOCKING:
      return TextWeight.SEMIBOLD;
    case AlertWeight.NOTE:
    case AlertWeight.WARNING:
      return TextWeight.REGULAR;
  }
}

function toneOf(weight: AlertWeight): NoteTone {
  switch (weight) {
    case AlertWeight.BLOCKING:
      return Tone.DANGER;
    case AlertWeight.NOTE:
      return Tone.NEUTRAL;
    case AlertWeight.WARNING:
      return Tone.WARNING;
  }
}

function readingFrom(form: FormData): RecordReadingRequest {
  const saleObject = enumValue(Object.values(SaleObject), formText(form, 'saleObject'));
  const attachmentText = formText(form, 'attachmentCount');
  const attachmentCount = attachmentText.length === 0 ? 0 : Number(attachmentText);
  if (saleObject == null || !Number.isSafeInteger(attachmentCount)) {
    throw new FormError(['record-reading']);
  }
  const flags: RecordFlag[] = [];
  for (const text of formTexts(form, 'flags')) {
    const flag = enumValue(Object.values(RecordFlag), text);
    if (flag == null) {
      continue;
    }
    flags.push(flag);
  }
  const appraisalDate = formText(form, 'appraisalDate');
  return {
    appraisalDate: appraisalDate.length === 0 ? null : appraisalDate,
    attachmentCount,
    contractBalanceInCents: optionalCents(form, 'contractBalance'),
    flags,
    isDebtorNotified: answerOf(form, 'record-debtor-notified'),
    isDebtorToldOfDates: answerOf(form, 'record-dates-notified'),
    isMortgageCreditorNotified: answerOf(form, 'notified'),
    noticeKind: enumValue(Object.values(NoticeKind), formText(form, 'noticeKind')),
    saleObject,
    source: formText(form, 'source'),
  };
}

type AlertListProps = { alerts: readonly AlertEntry[] };

type ReadingFieldsProps = { reading: RecordReadingRequest };

type RecordReadingPanelProps = { onView: (view: LotPageView) => void; view: LotPageView };

type RiskSummaryProps = { level: RiskLevel };
