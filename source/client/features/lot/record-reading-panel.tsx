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
import { Button, ButtonTone } from '#source/client/design-system/button.tsx';
import { CheckboxField } from '#source/client/design-system/fields/checkbox-field.tsx';
import { DateField } from '#source/client/design-system/fields/date-field.tsx';
import { MoneyField } from '#source/client/design-system/fields/money-field.tsx';
import { NumberField } from '#source/client/design-system/fields/number-field.tsx';
import { SelectField } from '#source/client/design-system/fields/select-field.tsx';
import { TextAreaField } from '#source/client/design-system/fields/text-area-field.tsx';
import { TextField } from '#source/client/design-system/fields/text-field.tsx';
import { FormDialog } from '#source/client/design-system/form-dialog.tsx';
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
    <section aria-labelledby="record-title" className="panel">
      <h2 id="record-title">{copy.recordReading}</h2>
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
    </section>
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
      <div className="button-row">
        <Button onClick={markFromText} tone={ButtonTone.SECONDARY}>
          {copy.markFromText}
        </Button>
      </div>
      <SelectField
        defaultValue={props.reading.saleObject}
        label={copy.saleObject}
        name="saleObject"
        options={saleObjectOptions}
      />
      <div className="field-row">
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
      </div>
      <SelectField
        defaultValue={props.reading.noticeKind ?? ''}
        label={copy.noticeKind}
        name="noticeKind"
        options={noticeKindOptions}
      />
      <fieldset className="field-group">
        <legend className="field-label">{copy.recordFlags}</legend>
        <div className="check-list">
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
        </div>
      </fieldset>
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
      <div className="field-row">
        <DateField
          defaultValue={props.reading.appraisalDate ?? ''}
          label={copy.appraisalDate}
          name="appraisalDate"
        />
        <TextField defaultValue={props.reading.source} label={copy.source} name="source" />
      </div>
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
    <p className="record-risk" data-tone={riskTone(level())}>
      <strong>
        {copy.recordRisk}: {riskLevelLabel(level())}.
      </strong>{' '}
      {riskLevelReason(level())}
    </p>
  );
}

function riskTone(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.HIGH:
      return 'loss';
    case RiskLevel.LOW:
      return 'profit';
    case RiskLevel.MEDIUM:
      return 'warning';
  }
}

function answerOf(form: FormData, name: string): boolean | null {
  const text = formText(form, name);
  return text.length === 0 ? null : text === NOTIFIED;
}

function AlertList(props: AlertListProps): ReactNode {
  return props.alerts.length > 0 ? (
    <ul className="stack record-alerts">
      {props.alerts.map((entry) => (
        <li key={contentKey(entry)} className="record-alert" data-tone={toneOf(entry.weight)}>
          {recordAlertText(entry.alert)}
        </li>
      ))}
    </ul>
  ) : (
    <p className="muted">{copy.recordClear}</p>
  );
}

function toneOf(weight: AlertWeight): string {
  switch (weight) {
    case AlertWeight.BLOCKING:
      return 'loss';
    case AlertWeight.NOTE:
      return 'quiet';
    case AlertWeight.WARNING:
      return 'warning';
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
