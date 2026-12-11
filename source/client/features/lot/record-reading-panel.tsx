import type { ReactNode } from 'react';
import { useState } from 'react';
import type { LotPageView, RecordReadingRequest } from '#source/contract/api.ts';
import type { AlertEntry } from '#source/domain/record-reading.ts';
import { saveRecordReading } from '#source/client/api/lots.ts';
import {
  copy,
  noticeKindLabel,
  recordAlertText,
  recordFlagLabel,
  riskLevelLabel,
  riskLevelReason,
  saleObjectLabel,
} from '#source/client/copy.ts';
import { AccentBlock, AccentTone } from '#source/client/design-system/accent-block.tsx';
import { Button, ButtonTone } from '#source/client/design-system/button.tsx';
import { CheckboxField } from '#source/client/design-system/fields/checkbox-field.tsx';
import { DateField } from '#source/client/design-system/fields/date-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextAreaField } from '#source/client/design-system/fields/text-area-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
import { FieldRow, Fieldset } from '#source/client/design-system/form-section.tsx';
import { Alignment, Direction, Space, Stack } from '#source/client/design-system/layout.tsx';
import { List, ListItem } from '#source/client/design-system/list.tsx';
import { Panel, PanelStyle } from '#source/client/design-system/panel.tsx';
import {
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography.tsx';
import { enumValue } from '#source/client/enums.ts';
import { useViewAction } from '#source/client/features/common/view-action.ts';
import { centsToField } from '#source/client/format.ts';
import { FormError, formText, formTexts, optionalCents } from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { readRecordText } from '#source/client/record-text.ts';
import {
  AlertWeight,
  NoticeKind,
  RecordFlag,
  recordFlags,
  recordRiskLevel,
  RiskLevel,
  SaleObject,
} from '#source/domain/record-reading.ts';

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
  { label: copy.unknownAnswer, value: '' },
  { label: copy.answerFor, value: NOTIFIED },
  { label: copy.answerAgainst, value: UNNOTIFIED },
] as const;

export function RecordReadingPanel(props: RecordReadingPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  return (
    <Panel look={PanelStyle.PLAIN} title={copy.recordReading}>
      <RiskSummary alerts={props.view.analysis.recordAlerts} />
      <AlertList alerts={props.view.analysis.recordAlerts} />
      <FormDialog
        isSaving={action.isSaving()}
        onSubmit={async (form) =>
          action.run(async () => saveRecordReading(props.view.opportunity.id, readingFrom(form)))
        }
        problems={action.problems()}
        submitLabel={copy.save}
        title={copy.changeRecordReading}
        triggerLabel={copy.changeRecordReading}
      >
        <ReadingFields reading={props.view.opportunity.recordReading} />
      </FormDialog>
    </Panel>
  );
}

function ReadingFields(props: ReadingFieldsProps): ReactNode {
  const [flags, setFlags] = useState<readonly string[]>(props.reading.flags);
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
        hint={copy.recordTextHelp}
        label={copy.recordText}
        name="recordText"
        onChange={setRecordText}
        value={recordText}
      />
      <Stack align={Alignment.CENTER} direction={Direction.ROW} gap={Space.MEDIUM} isWrapped>
        <Button onClick={markFromText} tone={ButtonTone.SECONDARY}>
          {copy.markFromText}
        </Button>
      </Stack>
      <SelectField
        defaultValue={props.reading.saleObject}
        label={copy.saleObject}
        name="saleObject"
        options={saleObjectOptions}
      />
      <FieldRow>
        <MoneyField
          defaultValue={centsToField(props.reading.contractBalanceInCents)}
          label={copy.contractBalance}
          name="contractBalance"
        />
        <NumberField
          label={copy.attachmentCount}
          name="attachmentCount"
          onChange={setAttachmentText}
          value={attachmentText}
        />
      </FieldRow>
      <SelectField
        defaultValue={props.reading.noticeKind ?? ''}
        label={copy.noticeKind}
        name="noticeKind"
        options={noticeKindOptions}
      />
      <Fieldset legend={copy.recordFlags}>
        {recordFlags().map((flag) => (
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
        label={copy.debtorNotified}
        name="record-debtor-notified"
        options={answerOptions}
      />
      <SelectField
        defaultValue={answerText(props.reading.isDebtorToldOfDates)}
        label={copy.debtorToldOfDates}
        name="record-dates-notified"
        options={answerOptions}
      />
      <SelectField
        defaultValue={answerText(props.reading.isMortgageCreditorNotified)}
        label={copy.mortgageCreditorNotified}
        name="notified"
        options={answerOptions}
      />
      <FieldRow>
        <DateField
          defaultValue={props.reading.appraisalDate ?? ''}
          label={copy.appraisalDate}
          name="appraisalDate"
        />
        <TextField defaultValue={props.reading.source} label={copy.source} name="source" />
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
  const level = (): RiskLevel => recordRiskLevel(props.alerts);
  return (
    <AccentBlock tone={riskTone(level())}>
      <Paragraph size={TextSize.BODY}>
        <Text weight={TextWeight.SEMIBOLD}>
          {copy.recordRisk}: {riskLevelLabel(level())}.
        </Text>{' '}
        {riskLevelReason(level())}
      </Paragraph>
    </AccentBlock>
  );
}

function riskTone(level: RiskLevel): AccentTone {
  switch (level) {
    case RiskLevel.HIGH:
      return AccentTone.DANGER;
    case RiskLevel.LOW:
      return AccentTone.SUCCESS;
    case RiskLevel.MEDIUM:
      return AccentTone.WARNING;
  }
}

function answerOf(form: FormData, name: string): boolean | null {
  const text = formText(form, name);
  return text.length === 0 ? null : text === NOTIFIED;
}

function AlertList(props: AlertListProps): ReactNode {
  return props.alerts.length > 0 ? (
    <List gap={Space.MEDIUM}>
      {props.alerts.map((entry) => (
        <ListItem key={contentKey(entry)}>
          <AccentBlock tone={toneOf(entry.weight)}>
            <Paragraph
              size={TextSize.BODY}
              tone={entry.weight === AlertWeight.NOTE ? TextTone.SOFT : TextTone.DEFAULT}
              weight={
                entry.weight === AlertWeight.BLOCKING ? TextWeight.SEMIBOLD : TextWeight.REGULAR
              }
            >
              {recordAlertText(entry.alert)}
            </Paragraph>
          </AccentBlock>
        </ListItem>
      ))}
    </List>
  ) : (
    <Paragraph size={TextSize.BODY} tone={TextTone.SOFT}>
      {copy.recordClear}
    </Paragraph>
  );
}

function toneOf(weight: AlertWeight): AccentTone {
  switch (weight) {
    case AlertWeight.BLOCKING:
      return AccentTone.DANGER;
    case AlertWeight.NOTE:
      return AccentTone.NEUTRAL;
    case AlertWeight.WARNING:
      return AccentTone.WARNING;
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

type AlertListProps = {
  alerts: readonly AlertEntry[];
};

type ReadingFieldsProps = {
  reading: RecordReadingRequest;
};

type RecordReadingPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type RiskSummaryProps = {
  alerts: readonly AlertEntry[];
};
