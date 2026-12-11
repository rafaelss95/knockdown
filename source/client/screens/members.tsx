import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import type { DataColumn } from '#source/client/parts/data-table.tsx';
import type { AssumptionsRequest, SettingsView } from '#source/contract/api.ts';
import type { CityPrice } from '#source/contract/shared.ts';
import { initialsOf } from '#source/client/account.ts';
import {
  addMember,
  loadSettings,
  saveAssumptions,
  settleBoard,
} from '#source/client/api/groups.ts';
import { copy, defaultPlaceholder, hoursText, memberCountText } from '#source/client/copy.ts';
import {
  basisPointsToField,
  centsToField,
  formatCalendarDate,
  formatPercent,
  parseCents,
} from '#source/client/format.ts';
import {
  formText,
  formTexts,
  optionalBasisPoints,
  optionalCents,
  optionalWholeNumber,
} from '#source/client/forms.ts';
import { contentKey } from '#source/client/keys.ts';
import { useLoadedView } from '#source/client/loaded-view.ts';
import { usePageTitle } from '#source/client/page-title.ts';
import { ButtonSize, ButtonTone } from '#source/client/parts/button.tsx';
import { DataTable } from '#source/client/parts/data-table.tsx';
import { DecimalField } from '#source/client/parts/fields/decimal-field.tsx';
import { EmailField } from '#source/client/parts/fields/email-field.tsx';
import { MoneyField } from '#source/client/parts/fields/money-field.tsx';
import { NumberField } from '#source/client/parts/fields/number-field.tsx';
import { TextField } from '#source/client/parts/fields/text-field.tsx';
import { FigureList } from '#source/client/parts/figure-list.tsx';
import { FormDialog } from '#source/client/parts/form-dialog.tsx';
import { Icon, IconKind } from '#source/client/parts/icon.tsx';
import { Loaded } from '#source/client/parts/loaded.tsx';
import { PageHeader } from '#source/client/parts/page-header.tsx';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/parts/skeleton.tsx';
import { useViewAction } from '#source/client/parts/view-action.ts';
import { groupsPath } from '#source/client/paths.ts';
import { defaultAssumptions } from '#source/contract/shared.ts';

enum AssumptionUnit {
  MONEY = 'money',
  MONTHS = 'months',
  PERCENT = 'percent',
}

function memberColumns(adminEmail: string | null): readonly DataColumn<GroupMember>[] {
  return [
    { label: copy.partners, value: (member) => <MemberName name={member.displayName} /> },
    { label: copy.email, value: (member) => member.email },
    {
      isCardBadge: true,
      label: copy.role,
      value: (member) =>
        member.email === adminEmail ? (
          <span className="badge" data-example="true" data-tone="admin">
            {copy.adminRole}
          </span>
        ) : (
          <span className="badge" data-example="true" data-tone="role">
            {copy.partnerRole}
          </span>
        ),
    },
  ];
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
          <PageHeader
            actions={<InviteDialog groupId={groupId} onView={handleView} view={view} />}
            breadcrumb={
              <>
                <a href={groupsPath()}>{copy.myGroups}</a>
                <Icon kind={IconKind.CHEVRON_RIGHT} />
                <span>{view.details.group.name}</span>
              </>
            }
            subtitle={memberCountText(view.details.members.length)}
            title={view.details.group.name}
          />
          <div className="lot-columns">
            <div className="lot-main">
              <section aria-labelledby="members-title" className="panel">
                <h2 id="members-title">{copy.partners}</h2>
                <DataTable
                  columns={memberColumns(view.details.members[0]?.email ?? null)}
                  name="members"
                  rowKey={(member) => member.email}
                  rows={view.details.members}
                />
                <p className="panel-note">
                  {copy.adminRule} · {copy.exampleShort}
                </p>
              </section>
              <PilotPanel view={view} />
            </div>
            <aside aria-label={copy.assumptions} className="lot-side">
              <AssumptionsPanel groupId={groupId} onView={handleView} view={view} />
            </aside>
          </div>
        </>
      )}
    </Loaded>
  );
}

function InviteDialog(props: SettingsPartProps): ReactNode {
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (form: FormData): Promise<boolean> =>
    action.run(async () => addMember(props.groupId, { email: formText(form, 'email') }));
  return (
    <FormDialog
      doneText={copy.memberAdded}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      submitLabel={copy.save}
      title={copy.inviteByEmail}
      triggerIcon={IconKind.MAIL_PLUS}
      triggerLabel={copy.inviteByEmail}
      triggerSize={ButtonSize.SMALL}
      triggerTone={ButtonTone.PRIMARY}
    >
      <EmailField isRequired label={copy.email} name="email" />
    </FormDialog>
  );
}

function MemberName(props: MemberNameProps): ReactNode {
  return (
    <span className="member-cell">
      <span className="person-mark">{initialsOf(props.name)}</span>
      {props.name}
    </span>
  );
}

function AssumptionsPanel(props: SettingsPartProps): ReactNode {
  const saved = props.view.details.group.assumptions;
  const action = useViewAction<SettingsView>((view) => props.onView(view));
  const submit = async (form: FormData): Promise<boolean> => {
    const request: AssumptionsRequest = { ...saved };
    for (const field of assumptionFields) {
      request[field.name] = typedAssumption(form, field);
    }
    request.cityPrices = typedCityPrices(form);
    const isSaved = await action.run(async () => saveAssumptions(props.groupId, request));
    if (isSaved) {
      await settleBoard(props.groupId);
    }
    return isSaved;
  };
  return (
    <section aria-labelledby="assumptions-title" className="panel">
      <div className="panel-head">
        <h2 id="assumptions-title">{copy.assumptions}</h2>
        <FormDialog
          doneText={copy.assumptionsSaved}
          isSaving={action.isSaving()}
          onSubmit={submit}
          problems={action.problems()}
          submitLabel={copy.save}
          title={copy.editAssumptions}
          triggerIcon={IconKind.PEN}
          triggerLabel={copy.editAssumptions}
          triggerSize={ButtonSize.SMALL}
        >
          <div className="field-row">
            {assumptionFields.map((field) => (
              <AssumptionInput
                defaultValue={assumptionText(saved[field.name], field.unit)}
                key={field.name}
                label={field.label}
                name={field.name}
                placeholder={defaultText(field) ?? undefined}
                unit={field.unit}
              />
            ))}
          </div>
          <fieldset className="field-group">
            <legend className="field-label">{copy.assumptionsCityPrices}</legend>
            {[...saved.cityPrices, null].map((price) => (
              <div className="field-row" key={contentKey(price)}>
                <TextField defaultValue={price?.city ?? ''} label={copy.city} name="pricedCity" />
                <TextField
                  defaultValue={price?.state ?? ''}
                  label={copy.state}
                  name="pricedState"
                />
                <TextField
                  defaultValue={price?.neighborhood ?? ''}
                  label={copy.neighborhood}
                  name="pricedNeighborhood"
                />
                <MoneyField
                  defaultValue={centsToField(price?.pricePerSquareMeterInCents ?? null)}
                  label={copy.pricePerSquareMeter}
                  name="cityPricePerSquareMeter"
                />
              </div>
            ))}
          </fieldset>
        </FormDialog>
      </div>
      <p className="panel-note">{copy.assumptionsHelp}</p>
      <FigureList
        figures={assumptionFields
          .filter((field) => saved[field.name] != null)
          .map((field) => ({
            label: field.label,
            value: assumptionText(saved[field.name], field.unit),
          }))}
      />
    </section>
  );
}

function typedCityPrices(form: FormData): CityPrice[] {
  const states = formTexts(form, 'pricedState');
  const neighborhoods = formTexts(form, 'pricedNeighborhood');
  const prices = formTexts(form, 'cityPricePerSquareMeter');
  const cityPrices: CityPrice[] = [];
  for (const [index, city] of formTexts(form, 'pricedCity').entries()) {
    if (city.trim().length === 0) {
      continue;
    }
    cityPrices.push({
      city,
      neighborhood: neighborhoods[index] ?? '',
      pricePerSquareMeterInCents: parseCents(prices[index] ?? '') ?? -1,
      state: states[index] ?? '',
    });
  }
  return cityPrices;
}

function typedAssumption(form: FormData, field: AssumptionField): number | null {
  switch (field.unit) {
    case AssumptionUnit.MONEY:
      return optionalCents(form, field.name);
    case AssumptionUnit.MONTHS:
      return optionalWholeNumber(form, field.name);
    case AssumptionUnit.PERCENT:
      return optionalBasisPoints(form, field.name);
  }
}

function defaultText(field: AssumptionField): string | null {
  const value = defaultAssumptions()[field.name];
  return value == null ? null : defaultPlaceholder(assumptionText(value, field.unit));
}

function assumptionText(value: number | null, unit: AssumptionUnit): string {
  switch (unit) {
    case AssumptionUnit.MONEY:
      return centsToField(value);
    case AssumptionUnit.MONTHS:
      return value == null ? '' : String(value);
    case AssumptionUnit.PERCENT:
      return basisPointsToField(value);
  }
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

function AssumptionInput(props: AssumptionInputProps): ReactNode {
  switch (props.unit) {
    case AssumptionUnit.MONEY:
      return (
        <MoneyField
          defaultValue={props.defaultValue}
          label={props.label}
          name={props.name}
          placeholder={props.placeholder}
        />
      );
    case AssumptionUnit.MONTHS:
      return (
        <NumberField
          defaultValue={props.defaultValue}
          label={props.label}
          name={props.name}
          placeholder={props.placeholder}
        />
      );
    case AssumptionUnit.PERCENT:
      return (
        <DecimalField
          defaultValue={props.defaultValue}
          label={props.label}
          name={props.name}
          placeholder={props.placeholder}
        />
      );
  }
}

type AssumptionInputProps = {
  defaultValue: string;
  label: string;
  name: string;
  placeholder: string | undefined;
  unit: AssumptionUnit;
};

type GroupMember = SettingsView['details']['members'][number];

type MemberNameProps = {
  name: string;
};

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
