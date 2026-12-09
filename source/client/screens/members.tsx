import type { JSX } from "@solidjs/web";
import { useParams } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import type { SettingsView } from "#source/contract/api.ts";
import { addMember, loadSettings, saveRule, saveSearch } from "#source/client/api/groups.ts";
import {
  copy,
  decisionRuleLabel,
  decisionSubjectLabel,
  hoursText,
  propertyKindLabel,
  saleTypeLabel,
} from "#source/client/copy.ts";
import { enumValue } from "#source/client/enums.ts";
import {
  basisPointsToField,
  centsToField,
  formatCalendarDate,
  formatPercent,
} from "#source/client/format.ts";
import {
  clearTypedFields,
  formText,
  formTexts,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from "#source/client/forms.ts";
import { usePageTitle } from "#source/client/page-title.ts";
import { ProblemList } from "#source/client/parts/problem-list.tsx";
import { createViewAction } from "#source/client/parts/view-action.ts";
import { DecisionRule } from "#source/domain/decision.ts";
import { SaleType } from "#source/domain/diligence.ts";
import { PropertyKind } from "#source/domain/lot.ts";

export function MembersScreen(): JSX.Element {
  const params = useParams();
  const groupId = createMemo(() => params["groupId"] ?? "");
  const [view, setView] = createSignal(async () => loadSettings(groupId()));
  const show = (next: SettingsView): void => {
    setView(next);
  };
  usePageTitle(() => copy.members);
  return (
    <>
      <h1>{view().details.group.name}</h1>
      <div class="stack">
        <MembersPanel groupId={groupId()} onView={show} view={view()} />
        <RulesPanel groupId={groupId()} onView={show} view={view()} />
        <SearchPanel groupId={groupId()} onView={show} view={view()} />
        <PilotPanel view={view()} />
      </div>
    </>
  );
}

function MembersPanel(props: SettingsPartProps): JSX.Element {
  const action = createViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (event: SubmitEvent): Promise<void> => {
    const formElement = event.currentTarget;
    const email = formText(submittedForm(event), "email");
    const isSaved = await action.run(async () => addMember(props.groupId, { email }));
    if (isSaved && formElement instanceof HTMLFormElement) {
      clearTypedFields(formElement);
    }
  };
  return (
    <section aria-labelledby="members-title" class="panel">
      <h2 id="members-title">{copy.members}</h2>
      <ul class="stack">
        <For each={props.view.details.members}>
          {(member) => (
            <li>
              {member.displayName} <span class="muted">{member.email}</span>
            </li>
          )}
        </For>
      </ul>
      <form class="form" onSubmit={submit}>
        <label for="member-email">{copy.email}</label>
        <input id="member-email" name="email" required type="email" />
        <ProblemList problems={action.problems()} />
        <button class="button" disabled={action.isSaving()} type="submit">
          {copy.addMember}
        </button>
      </form>
    </section>
  );
}

function RulesPanel(props: SettingsPartProps): JSX.Element {
  const action = createViewAction<SettingsView>((view) => props.onView(view));
  return (
    <section aria-labelledby="rules-title" class="panel">
      <h2 id="rules-title">{copy.decisionRules}</h2>
      <For each={props.view.details.rules}>
        {(item) => (
          <form
            class="form form-inline"
            onSubmit={async (event) => {
              const rule =
                enumValue(Object.values(DecisionRule), formText(submittedForm(event), "rule")) ??
                item.rule;
              await action.run(async () =>
                saveRule(props.groupId, { rule, subject: item.subject }),
              );
            }}
          >
            <label for={`rule-${item.subject}`}>{decisionSubjectLabel(item.subject)}</label>
            <select id={`rule-${item.subject}`} name="rule">
              <For each={Object.values(DecisionRule)}>
                {(rule) => (
                  <option selected={item.rule === rule} value={rule}>
                    {decisionRuleLabel(rule)}
                  </option>
                )}
              </For>
            </select>
            <button class="button" disabled={action.isSaving()} type="submit">
              {copy.save}
            </button>
          </form>
        )}
      </For>
      <ProblemList problems={action.problems()} />
    </section>
  );
}

function SearchPanel(props: SettingsPartProps): JSX.Element {
  const action = createViewAction<SettingsView>((view) => props.onView(view));
  const search = (): SettingsView["details"]["group"]["savedSearch"] =>
    props.view.details.group.savedSearch;
  const submit = async (event: SubmitEvent): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      saveSearch(props.groupId, {
        cities: listOf(formText(form, "cities")),
        kinds: membersOf(Object.values(PropertyKind), formTexts(form, "kinds")),
        maximumPriceInCents: optionalCents(form, "maximumPrice"),
        minimumDiscountInBasisPoints: optionalBasisPoints(form, "minimumDiscount"),
        saleTypes: membersOf(Object.values(SaleType), formTexts(form, "saleTypes")),
        states: listOf(formText(form, "states")).map((state) => state.toUpperCase()),
      }),
    );
  };
  return (
    <section aria-labelledby="search-title" class="panel">
      <h2 id="search-title">{copy.savedSearch}</h2>
      <Show keyed when={search()}>
        {(saved) => (
          <form class="form" onSubmit={submit}>
            <label for="search-states">{copy.states}</label>
            <input
              defaultValue={saved.states.join(", ")}
              id="search-states"
              name="states"
              type="text"
            />
            <label for="search-cities">{copy.cities}</label>
            <input
              defaultValue={saved.cities.join(", ")}
              id="search-cities"
              name="cities"
              type="text"
            />
            <fieldset class="choices">
              <legend>{copy.kinds}</legend>
              <For each={Object.values(PropertyKind)}>
                {(kind) => (
                  <label>
                    <input
                      defaultChecked={saved.kinds.includes(kind)}
                      name="kinds"
                      type="checkbox"
                      value={kind}
                    />{" "}
                    {propertyKindLabel(kind)}
                  </label>
                )}
              </For>
            </fieldset>
            <fieldset class="choices">
              <legend>{copy.saleTypes}</legend>
              <For each={Object.values(SaleType)}>
                {(saleType) => (
                  <label>
                    <input
                      defaultChecked={saved.saleTypes.includes(saleType)}
                      name="saleTypes"
                      type="checkbox"
                      value={saleType}
                    />{" "}
                    {saleTypeLabel(saleType)}
                  </label>
                )}
              </For>
            </fieldset>
            <label for="search-maximum-price">{copy.maximumPrice}</label>
            <input
              defaultValue={centsToField(saved.maximumPriceInCents)}
              id="search-maximum-price"
              inputmode="decimal"
              name="maximumPrice"
              type="text"
            />
            <label for="search-minimum-discount">{copy.minimumDiscount}</label>
            <input
              defaultValue={basisPointsToField(saved.minimumDiscountInBasisPoints)}
              id="search-minimum-discount"
              inputmode="decimal"
              name="minimumDiscount"
              type="text"
            />
            <ProblemList problems={action.problems()} />
            <button class="button" disabled={action.isSaving()} type="submit">
              {copy.save}
            </button>
          </form>
        )}
      </Show>
    </section>
  );
}

function PilotPanel(props: PilotPanelProps): JSX.Element {
  const figures = (): readonly PilotFigure[] => {
    const { metrics } = props.view;
    return [
      { label: copy.quickTriage, value: formatPercent(metrics.quickTriageShareInBasisPoints) },
      { label: copy.medianDecision, value: hoursText(metrics.medianDecisionHours) },
      {
        label: copy.confirmedInputs,
        value: formatPercent(metrics.confirmedInputShareInBasisPoints),
      },
      { label: copy.bidsAboveCeiling, value: String(metrics.bidsAboveCeilingCount) },
    ];
  };
  return (
    <section aria-labelledby="pilot-title" class="panel">
      <h2 id="pilot-title">{copy.pilotMetrics}</h2>
      <dl class="figures">
        <For each={figures()}>
          {(figure) => (
            <div class="figure-item">
              <dt>{figure.label}</dt>
              <dd>{figure.value.length === 0 ? copy.calculationPending : figure.value}</dd>
            </div>
          )}
        </For>
      </dl>
      <p class="muted">
        {copy.weeklyTriage}:{" "}
        {props.view.metrics.weeklyTriageCounts
          .map((week) => `${formatCalendarDate(week.weekStart)}: ${String(week.count)}`)
          .join(" · ")}
      </p>
    </section>
  );
}

function listOf(text: string): string[] {
  return text
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function membersOf<T extends string>(members: readonly T[], texts: readonly string[]): T[] {
  const found: T[] = [];
  for (const text of texts) {
    const member = enumValue(members, text);
    if (member != null) {
      found.push(member);
    }
  }
  return found;
}

type PilotFigure = {
  label: string;
  value: string;
};

type PilotPanelProps = {
  view: SettingsView;
};

type SettingsPartProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};
