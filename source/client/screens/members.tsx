import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { useParams } from 'react-router';
import type { FormSubmit } from '#source/client/forms.ts';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api.ts';
import type { CityPrice } from '#source/contract/shared.ts';
import {
  addMember,
  loadSettings,
  saveAssumptions,
  saveRule,
  saveSearch,
  settleBoard,
} from '#source/client/api/groups.ts';
import {
  copy,
  defaultPlaceholder,
  decisionRuleLabel,
  decisionSubjectLabel,
  hoursText,
  propertyKindLabel,
  saleTypeLabel,
} from '#source/client/copy.ts';
import { enumValue } from '#source/client/enums.ts';
import {
  basisPointsToField,
  centsToField,
  parseCents,
  formatCalendarDate,
  formatPercent,
} from '#source/client/format.ts';
import {
  clearTypedFields,
  formText,
  formTexts,
  optionalBasisPoints,
  optionalCents,
  optionalWholeNumber,
  submittedForm,
} from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { ProblemList } from '#source/client/parts/problem-list.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { defaultAssumptions } from '#source/contract/shared.ts';
import { DecisionRule } from '#source/domain/decision.ts';
import { SaleType } from '#source/domain/diligence.ts';
import { PropertyKind } from '#source/domain/lot.ts';

enum AssumptionUnit {
  MONEY = 'money',
  MONTHS = 'months',
  PERCENT = 'percent',
}

const assumptionFields: readonly AssumptionField[] = [
  { label: copy.targetReturn, name: 'targetReturnInBasisPoints', unit: AssumptionUnit.PERCENT },
  { label: copy.appraisalShare, name: 'appraisalShareInBasisPoints', unit: AssumptionUnit.PERCENT },
  { label: copy.monthsToSale, name: 'monthsToSale', unit: AssumptionUnit.MONTHS },
  {
    label: copy.assumedCommission,
    name: 'auctioneerCommissionInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  {
    label: copy.assumedTransferTax,
    name: 'propertyTransferTaxInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: copy.assumedDeed, name: 'deedAndRegistrationInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumedLegalAdvisory,
    name: 'legalAdvisoryInBasisPoints',
    unit: AssumptionUnit.PERCENT,
  },
  { label: copy.assumedDocuments, name: 'documentsInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumedRenovationPerSquareMeter,
    name: 'renovationPerSquareMeterInCents',
    unit: AssumptionUnit.MONEY,
  },
  { label: copy.assumedRenovation, name: 'renovationInCents', unit: AssumptionUnit.MONEY },
  {
    label: copy.assumedCondominiumFee,
    name: 'condominiumFeePerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  {
    label: copy.assumedPropertyTax,
    name: 'municipalPropertyTaxPerMonthInCents',
    unit: AssumptionUnit.MONEY,
  },
  { label: copy.assumedEviction, name: 'evictionInCents', unit: AssumptionUnit.MONEY },
  { label: copy.assumedEvictionFees, name: 'evictionFeesInCents', unit: AssumptionUnit.MONEY },
  { label: copy.assumedBrokerage, name: 'brokerageInBasisPoints', unit: AssumptionUnit.PERCENT },
  { label: copy.assumedIncomeTax, name: 'incomeTaxInBasisPoints', unit: AssumptionUnit.PERCENT },
];

export function MembersScreen(): ReactNode {
  const params = useParams();
  const groupId = params['groupId'] ?? '';
  const loaded = useLoadedView(async () => loadSettings(groupId), groupId);
  const handleView = loaded.show;
  usePageTitle(copy.members);
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={2} rowCount={6} variant={SkeletonVariant.FORM} />}
      loaded={loaded}
    >
      {(view) => (
        <>
          <h1>{view.details.group.name}</h1>
          <div className="stack">
            <MembersPanel groupId={groupId} onView={handleView} view={view} />
            <AssumptionsPanel groupId={groupId} onView={handleView} view={view} />
            <RulesPanel groupId={groupId} onView={handleView} view={view} />
            <SearchPanel groupId={groupId} onView={handleView} view={view} />
            <PilotPanel view={view} />
          </div>
        </>
      )}
    </Loaded>
  );
}

function MembersPanel(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (event: FormSubmit): Promise<void> => {
    const formElement = event.currentTarget;
    const email = formText(submittedForm(event), 'email');
    const isSaved = await action.run(async () => addMember(props.groupId, { email }));
    if (isSaved && formElement instanceof HTMLFormElement) {
      clearTypedFields(formElement);
    }
  };
  return (
    <section aria-labelledby="members-title" className="panel">
      <h2 id="members-title">{copy.members}</h2>
      <ul className="stack">
        {props.view.details.members.map((member) => (
          <li key={contentKey(member)}>
            {member.displayName} <span className="muted">{member.email}</span>
          </li>
        ))}
      </ul>
      <form className="form" onSubmit={submit}>
        <label htmlFor="member-email">{copy.email}</label>
        <input id="member-email" name="email" required type="email" />
        <ProblemList problems={action.problems()} />
        <button className="button" disabled={action.isSaving()} type="submit">
          {copy.addMember}
        </button>
      </form>
    </section>
  );
}

function AssumptionsPanel(props: SettingsPartProps): ReactNode {
  const saved = props.view.details.group.assumptions;
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const request: AssumptionsRequest = { ...props.view.details.group.assumptions };
    for (const field of assumptionFields) {
      request[field.name] = typedAssumption(form, field);
    }
    request.cityPrices = typedCityPrices(form);
    const isSaved = await action.run(async () => saveAssumptions(props.groupId, request));
    if (isSaved) {
      await settleBoard(props.groupId);
    }
  };
  return (
    <section aria-labelledby="assumptions-title" className="panel">
      <h2 id="assumptions-title">{copy.assumptions}</h2>
      <p className="muted">{copy.assumptionsHelp}</p>
      {saved ? (
        <form className="form" key={contentKey(saved)} onSubmit={submit}>
          {assumptionFields.map((field) => (
            <Fragment key={contentKey(field)}>
              <label htmlFor={`assumption-${field.name}`}>{field.label}</label>
              <input
                defaultValue={assumptionText(saved[field.name], field.unit)}
                id={`assumption-${field.name}`}
                inputMode={field.unit === AssumptionUnit.MONTHS ? 'numeric' : 'decimal'}
                name={field.name}
                placeholder={defaultText(field) ?? undefined}
                type="text"
              />
            </Fragment>
          ))}
          <fieldset className="choices">
            <legend>{copy.assumptionsCityPrices}</legend>
            {[...saved.cityPrices, null].map((price) => (
              <div key={contentKey(price)} className="form-inline">
                <input
                  aria-label={copy.city}
                  defaultValue={price?.city ?? ''}
                  name="pricedCity"
                  type="text"
                />
                <input
                  aria-label={copy.state}
                  defaultValue={price?.state ?? ''}
                  maxLength={2}
                  name="pricedState"
                  type="text"
                />
                <input
                  aria-label={copy.district}
                  defaultValue={price?.district ?? ''}
                  name="pricedDistrict"
                  type="text"
                />
                <input
                  aria-label={copy.pricePerSquareMeter}
                  defaultValue={centsToField(price?.pricePerSquareMeterInCents ?? null)}
                  inputMode="decimal"
                  name="cityPricePerSquareMeter"
                  type="text"
                />
              </div>
            ))}
          </fieldset>
          <ProblemList problems={action.problems()} />
          <button className="button" disabled={action.isSaving()} type="submit">
            {copy.save}
          </button>
        </form>
      ) : null}
    </section>
  );
}

function typedCityPrices(form: FormData): CityPrice[] {
  const states = formTexts(form, 'pricedState');
  const districts = formTexts(form, 'pricedDistrict');
  const prices = formTexts(form, 'cityPricePerSquareMeter');
  const cityPrices: CityPrice[] = [];
  for (const [index, city] of formTexts(form, 'pricedCity').entries()) {
    if (city.trim().length === 0) {
      continue;
    }
    cityPrices.push({
      city,
      district: districts[index] ?? '',
      pricePerSquareMeterInCents: parseCents(prices[index] ?? '') ?? -1,
      state: states[index] ?? '',
    });
  }
  return cityPrices;
}

function typedAssumption(form: FormData, field: AssumptionField): number | null {
  switch (field.unit) {
    case AssumptionUnit.MONEY: {
      return optionalCents(form, field.name);
    }
    case AssumptionUnit.MONTHS: {
      return optionalWholeNumber(form, field.name);
    }
    case AssumptionUnit.PERCENT: {
      return optionalBasisPoints(form, field.name);
    }
  }
}

function defaultText(field: AssumptionField): string | null {
  const value = defaultAssumptions()[field.name];
  return value == null ? null : defaultPlaceholder(assumptionText(value, field.unit));
}

function assumptionText(value: number | null, unit: AssumptionUnit): string {
  switch (unit) {
    case AssumptionUnit.MONEY: {
      return centsToField(value);
    }
    case AssumptionUnit.MONTHS: {
      return value == null ? '' : String(value);
    }
    case AssumptionUnit.PERCENT: {
      return basisPointsToField(value);
    }
  }
}

function RulesPanel(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  return (
    <section aria-labelledby="rules-title" className="panel">
      <h2 id="rules-title">{copy.decisionRules}</h2>
      {props.view.details.rules.map((item) => (
        <form
          key={contentKey(item)}
          className="form form-inline"
          onSubmit={async (event) => {
            const rule =
              enumValue(Object.values(DecisionRule), formText(submittedForm(event), 'rule')) ??
              item.rule;
            await action.run(async () => saveRule(props.groupId, { rule, subject: item.subject }));
          }}
        >
          <label htmlFor={`rule-${item.subject}`}>{decisionSubjectLabel(item.subject)}</label>
          <select defaultValue={item.rule} id={`rule-${item.subject}`} name="rule">
            {Object.values(DecisionRule).map((rule) => (
              <option key={rule} value={rule}>
                {decisionRuleLabel(rule)}
              </option>
            ))}
          </select>
          <button className="button" disabled={action.isSaving()} type="submit">
            {copy.save}
          </button>
        </form>
      ))}
      <ProblemList problems={action.problems()} />
    </section>
  );
}

function SearchPanel(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const search = (): SettingsView['details']['group']['savedSearch'] =>
    props.view.details.group.savedSearch;
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    await action.run(async () =>
      saveSearch(props.groupId, {
        cities: listOf(formText(form, 'cities')),
        kinds: membersOf(Object.values(PropertyKind), formTexts(form, 'kinds')),
        maximumPriceInCents: optionalCents(form, 'maximumPrice'),
        minimumDiscountInBasisPoints: optionalBasisPoints(form, 'minimumDiscount'),
        saleTypes: membersOf(Object.values(SaleType), formTexts(form, 'saleTypes')),
        states: listOf(formText(form, 'states')).map((state) => state.toUpperCase()),
      }),
    );
  };
  return (
    <section aria-labelledby="search-title" className="panel">
      <h2 id="search-title">{copy.savedSearch}</h2>
      {((saved) =>
        saved ? (
          <form className="form" key={contentKey(saved)} onSubmit={submit}>
            <label htmlFor="search-states">{copy.states}</label>
            <input
              defaultValue={saved.states.join(', ')}
              id="search-states"
              name="states"
              type="text"
            />
            <label htmlFor="search-cities">{copy.cities}</label>
            <input
              defaultValue={saved.cities.join(', ')}
              id="search-cities"
              name="cities"
              type="text"
            />
            <fieldset className="choices">
              <legend>{copy.kinds}</legend>
              {Object.values(PropertyKind).map((kind) => (
                <label key={kind}>
                  <input
                    defaultChecked={saved.kinds.includes(kind)}
                    name="kinds"
                    type="checkbox"
                    value={kind}
                  />{' '}
                  {propertyKindLabel(kind)}
                </label>
              ))}
            </fieldset>
            <fieldset className="choices">
              <legend>{copy.saleTypes}</legend>
              {Object.values(SaleType).map((saleType) => (
                <label key={saleType}>
                  <input
                    defaultChecked={saved.saleTypes.includes(saleType)}
                    name="saleTypes"
                    type="checkbox"
                    value={saleType}
                  />{' '}
                  {saleTypeLabel(saleType)}
                </label>
              ))}
            </fieldset>
            <label htmlFor="search-maximum-price">{copy.maximumPrice}</label>
            <input
              defaultValue={centsToField(saved.maximumPriceInCents)}
              id="search-maximum-price"
              inputMode="decimal"
              name="maximumPrice"
              type="text"
            />
            <label htmlFor="search-minimum-discount">{copy.minimumDiscount}</label>
            <input
              defaultValue={basisPointsToField(saved.minimumDiscountInBasisPoints)}
              id="search-minimum-discount"
              inputMode="decimal"
              name="minimumDiscount"
              type="text"
            />
            <ProblemList problems={action.problems()} />
            <button className="button" disabled={action.isSaving()} type="submit">
              {copy.save}
            </button>
          </form>
        ) : null)(search())}
    </section>
  );
}

function PilotPanel(props: PilotPanelProps): ReactNode {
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
    <section aria-labelledby="pilot-title" className="panel">
      <h2 id="pilot-title">{copy.pilotMetrics}</h2>
      <dl className="figures">
        {figures().map((figure) => (
          <div key={contentKey(figure)} className="figure-item">
            <dt>{figure.label}</dt>
            <dd>{figure.value.length === 0 ? copy.calculationPending : figure.value}</dd>
          </div>
        ))}
      </dl>
      <p className="muted">
        {copy.weeklyTriage}:{' '}
        {props.view.metrics.weeklyTriageCounts
          .map((week) => `${formatCalendarDate(week.weekStart)}: ${String(week.count)}`)
          .join(' · ')}
      </p>
    </section>
  );
}

function listOf(text: string): string[] {
  return text
    .split(',')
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

type AssumptionField = {
  label: string;
  name: NumericAssumption;
  unit: AssumptionUnit;
};

type NumericAssumption = Exclude<keyof AssumptionsRequest, 'cityPrices'>;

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
