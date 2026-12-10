import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { FormSubmit } from '#source/client/forms.ts';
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
import { enumValue } from '#source/client/enums.ts';
import { centsToField } from '#source/client/format.ts';
import {
  FormError,
  formText,
  formTexts,
  optionalCents,
  submittedForm,
} from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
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

export function RecordReadingPanel(props: RecordReadingPanelProps): ReactNode {
  const action = useViewAction<LotPageView>((view) => props.onView(view));
  const reading = (): RecordReadingRequest => props.view.opportunity.recordReading;
  const formElement = useRef<HTMLFormElement | null>(null);
  const submit = async (event: FormSubmit): Promise<void> => {
    const data = submittedForm(event);
    await action.run(async () => saveRecordReading(props.view.opportunity.id, readingFrom(data)));
  };
  const markFromText = (): void => {
    const form = formElement.current;
    const textArea = form?.querySelector('textarea');
    if (form == null || !(textArea instanceof HTMLTextAreaElement)) {
      return;
    }
    const found = readRecordText(textArea.value);
    for (const input of form.querySelectorAll<HTMLInputElement>('input[name="flags"]')) {
      input.checked = found.flags.some((flag) => flag === input.value);
    }
    const attachments = form.querySelector<HTMLInputElement>('input[name="attachmentCount"]');
    if (attachments != null) {
      attachments.value = String(found.attachmentCount);
    }
  };
  return (
    <section aria-labelledby="record-title" className="panel">
      <h2 id="record-title">{copy.recordReading}</h2>
      <RiskSummary alerts={props.view.analysis.recordAlerts} />
      <AlertList alerts={props.view.analysis.recordAlerts} />
      <details>
        <summary>{copy.changeRecordReading}</summary>
        <form className="form" key={contentKey(reading())} onSubmit={submit} ref={formElement}>
          <label htmlFor="record-object">{copy.saleObject}</label>
          <select id="record-object" name="saleObject">
            {Object.values(SaleObject).map((saleObject) => (
              <option
                key={saleObject}
                selected={reading().saleObject === saleObject}
                value={saleObject}
              >
                {saleObjectLabel(saleObject)}
              </option>
            ))}
          </select>
          <label htmlFor="record-balance">{copy.contractBalance}</label>
          <input
            defaultValue={centsToField(reading().contractBalanceInCents)}
            id="record-balance"
            inputMode="decimal"
            name="contractBalance"
            type="text"
          />
          <label htmlFor="record-notice">{copy.noticeKind}</label>
          <select defaultValue={reading().noticeKind ?? ''} id="record-notice" name="noticeKind">
            <option value="">-</option>
            {Object.values(NoticeKind).map((kind) => (
              <option key={kind} value={kind}>
                {noticeKindLabel(kind)}
              </option>
            ))}
          </select>
          <label htmlFor="record-attachments">{copy.attachmentCount}</label>
          <input
            defaultValue={String(reading().attachmentCount)}
            id="record-attachments"
            inputMode="numeric"
            name="attachmentCount"
            type="text"
          />
          <fieldset className="choices">
            <legend>{copy.recordFlags}</legend>
            {recordFlags().map((flag) => (
              <label key={flag} className="check">
                <input
                  defaultChecked={reading().flags.includes(flag)}
                  name="flags"
                  type="checkbox"
                  value={flag}
                />
                {recordFlagLabel(flag)}
              </label>
            ))}
          </fieldset>
          <AnswerField
            answer={reading().isDebtorNotified}
            id="record-debtor-notified"
            label={copy.debtorNotified}
          />
          <AnswerField
            answer={reading().isDebtorToldOfDates}
            id="record-dates-notified"
            label={copy.debtorToldOfDates}
          />
          <label htmlFor="record-notified">{copy.mortgageCreditorNotified}</label>
          <select id="record-notified" name="notified">
            <option selected={reading().isMortgageCreditorNotified == null} value="">
              {copy.unknownAnswer}
            </option>
            <option selected={reading().isMortgageCreditorNotified === true} value={NOTIFIED}>
              {copy.answerFor}
            </option>
            <option selected={reading().isMortgageCreditorNotified === false} value={UNNOTIFIED}>
              {copy.answerAgainst}
            </option>
          </select>
          <label htmlFor="record-appraisal">{copy.appraisalDate}</label>
          <input
            defaultValue={reading().appraisalDate ?? ''}
            id="record-appraisal"
            name="appraisalDate"
            type="date"
          />
          <label htmlFor="record-source">{copy.source}</label>
          <input defaultValue={reading().source} id="record-source" name="source" type="text" />
          <label htmlFor="record-text">{copy.recordText}</label>
          <textarea id="record-text" name="recordText" />
          <p className="muted">{copy.recordTextHelp}</p>
          <ProblemList problems={action.problems()} />
          <div className="button-row">
            <button className="button button-quiet" onClick={markFromText} type="button">
              {copy.markFromText}
            </button>
            <button className="button" disabled={action.isSaving()} type="submit">
              {copy.save}
            </button>
          </div>
        </form>
      </details>
    </section>
  );
}

function AnswerField(props: AnswerFieldProps): ReactNode {
  return (
    <>
      <label htmlFor={props.id}>{props.label}</label>
      <select id={props.id} name={props.id}>
        <option selected={props.answer == null} value="">
          {copy.unknownAnswer}
        </option>
        <option selected={props.answer === true} value={NOTIFIED}>
          {copy.answerFor}
        </option>
        <option selected={props.answer === false} value={UNNOTIFIED}>
          {copy.answerAgainst}
        </option>
      </select>
    </>
  );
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
    case RiskLevel.HIGH: {
      return 'loss';
    }
    case RiskLevel.LOW: {
      return 'profit';
    }
    case RiskLevel.MEDIUM: {
      return 'warning';
    }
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
    case AlertWeight.BLOCKING: {
      return 'loss';
    }
    case AlertWeight.NOTE: {
      return 'quiet';
    }
    case AlertWeight.WARNING: {
      return 'warning';
    }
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

type AnswerFieldProps = {
  answer: boolean | null;
  id: string;
  label: string;
};

type RecordReadingPanelProps = {
  onView: (view: LotPageView) => void;
  view: LotPageView;
};

type RiskSummaryProps = {
  alerts: readonly AlertEntry[];
};
