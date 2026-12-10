import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { LotPageView, RecordReadingRequest } from "#source/contract/api.ts";
import type { AlertEntry } from "#source/domain/record-reading.ts";
import { saveRecordReading } from "#source/client/api/lots.ts";
import {
  copy,
  noticeKindLabel,
  recordAlertText,
  recordFlagLabel,
  riskLevelLabel,
  riskLevelReason,
  saleObjectLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import { centsToField } from "#source/client/format.ts";
import {
  FormError,
  formText,
  formTexts,
  optionalCents,
  submittedForm,
} from "#source/client/forms.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { readRecordText } from "#source/client/record-text.ts";
import {
  AlertWeight,
  NoticeKind,
  RecordFlag,
  recordFlags,
  recordRiskLevel,
  RiskLevel,
  SaleObject,
} from "#source/domain/record-reading.ts";

const NOTIFIED = "true";
const UNNOTIFIED = "false";

export function RecordReadingPanel(props: RecordReadingPanelProps): JSX.Element {
  const action = createViewAction<LotPageView>((view) => props.onView(view));
  const reading = (): RecordReadingRequest => props.view.opportunity.recordReading;
  const alerts = (): readonly AlertEntry[] => props.view.analysis.recordAlerts ?? [];
  let form: HTMLFormElement | null = null;
  const submit = async (event: SubmitEvent): Promise<void> => {
    const data = submittedForm(event);
    await action.run(async () => saveRecordReading(props.view.opportunity.id, readingFrom(data)));
  };
  const markFromText = (): void => {
    const textArea = form?.querySelector("textarea");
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
    <section aria-labelledby="record-title" class="panel">
      <h2 id="record-title">{copy.recordReading}</h2>
      <RiskSummary alerts={alerts()} />
      <AlertList alerts={alerts()} />
      <details>
        <summary>{copy.changeRecordReading}</summary>
        <form
          class="form"
          onSubmit={submit}
          ref={(element) => {
            form = element;
          }}
        >
          <label for="record-object">{copy.saleObject}</label>
          <select id="record-object" name="saleObject">
            <For each={Object.values(SaleObject)}>
              {(saleObject) => (
                <option selected={reading().saleObject === saleObject} value={saleObject}>
                  {saleObjectLabel(saleObject)}
                </option>
              )}
            </For>
          </select>
          <label for="record-balance">{copy.contractBalance}</label>
          <input
            defaultValue={centsToField(reading().contractBalanceInCents)}
            id="record-balance"
            inputmode="decimal"
            name="contractBalance"
            type="text"
          />
          <label for="record-notice">{copy.noticeKind}</label>
          <select id="record-notice" name="noticeKind">
            <option value="">-</option>
            <For each={Object.values(NoticeKind)}>
              {(kind) => (
                <option selected={reading().noticeKind === kind} value={kind}>
                  {noticeKindLabel(kind)}
                </option>
              )}
            </For>
          </select>
          <label for="record-attachments">{copy.attachmentCount}</label>
          <input
            defaultValue={String(reading().attachmentCount ?? 0)}
            id="record-attachments"
            inputmode="numeric"
            name="attachmentCount"
            type="text"
          />
          <fieldset class="choices">
            <legend>{copy.recordFlags}</legend>
            <For each={recordFlags()}>
              {(flag) => (
                <label class="check">
                  <input
                    defaultChecked={(reading().flags ?? []).includes(flag)}
                    name="flags"
                    type="checkbox"
                    value={flag}
                  />
                  {recordFlagLabel(flag)}
                </label>
              )}
            </For>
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
          <label for="record-notified">{copy.mortgageCreditorNotified}</label>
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
          <label for="record-appraisal">{copy.appraisalDate}</label>
          <input
            defaultValue={reading().appraisalDate ?? ""}
            id="record-appraisal"
            name="appraisalDate"
            type="date"
          />
          <label for="record-source">{copy.source}</label>
          <input defaultValue={reading().source} id="record-source" name="source" type="text" />
          <label for="record-text">{copy.recordText}</label>
          <textarea id="record-text" name="recordText" />
          <p class="muted">{copy.recordTextHelp}</p>
          <ProblemList problems={action.problems()} />
          <div class="button-row">
            <button class="button" data-tone="secondary" onClick={markFromText} type="button">
              {copy.markFromText}
            </button>
            <button class="button" disabled={action.isSaving()} type="submit">
              {copy.save}
            </button>
          </div>
        </form>
      </details>
    </section>
  );
}

function AnswerField(props: AnswerFieldProps): JSX.Element {
  return (
    <>
      <label for={props.id}>{props.label}</label>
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

function RiskSummary(props: RiskSummaryProps): JSX.Element {
  const level = (): RiskLevel => recordRiskLevel(props.alerts);
  return (
    <p class="record-risk" data-tone={riskTone(level())}>
      <strong>
        {copy.recordRisk}: {riskLevelLabel(level())}.
      </strong>{" "}
      {riskLevelReason(level())}
    </p>
  );
}

function riskTone(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.HIGH: {
      return "loss";
    }
    case RiskLevel.LOW: {
      return "profit";
    }
    case RiskLevel.MEDIUM: {
      return "warning";
    }
  }
}

function answerOf(form: FormData, name: string): boolean | null {
  const text = formText(form, name);
  return text.length === 0 ? null : text === NOTIFIED;
}

function AlertList(props: AlertListProps): JSX.Element {
  return (
    <Show fallback={<p class="muted">{copy.recordClear}</p>} when={props.alerts.length > 0}>
      <ul class="stack record-alerts">
        <For each={props.alerts}>
          {(entry) => (
            <li class="record-alert" data-tone={toneOf(entry.weight)}>
              {recordAlertText(entry.alert)}
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

function toneOf(weight: AlertWeight): string {
  switch (weight) {
    case AlertWeight.BLOCKING: {
      return "loss";
    }
    case AlertWeight.NOTE: {
      return "quiet";
    }
    case AlertWeight.WARNING: {
      return "warning";
    }
  }
}

function readingFrom(form: FormData): RecordReadingRequest {
  const saleObject = enumValue(Object.values(SaleObject), formText(form, "saleObject"));
  const attachmentText = formText(form, "attachmentCount");
  const attachmentCount = attachmentText.length === 0 ? 0 : Number(attachmentText);
  if (saleObject == null || !Number.isSafeInteger(attachmentCount)) {
    throw new FormError(["record-reading"]);
  }
  const flags: RecordFlag[] = [];
  for (const text of formTexts(form, "flags")) {
    const flag = enumValue(Object.values(RecordFlag), text);
    if (flag == null) {
      continue;
    }
    flags.push(flag);
  }
  const appraisalDate = formText(form, "appraisalDate");
  return {
    appraisalDate: appraisalDate.length === 0 ? null : appraisalDate,
    attachmentCount,
    contractBalanceInCents: optionalCents(form, "contractBalance"),
    flags,
    isDebtorNotified: answerOf(form, "record-debtor-notified"),
    isDebtorToldOfDates: answerOf(form, "record-dates-notified"),
    isMortgageCreditorNotified: answerOf(form, "notified"),
    noticeKind: enumValue(Object.values(NoticeKind), formText(form, "noticeKind")),
    saleObject,
    source: formText(form, "source"),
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
