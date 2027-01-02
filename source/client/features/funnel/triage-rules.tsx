import type { ReactNode } from 'react';
import type { FormSubmit } from '#source/client/forms';
import type { SettingsView } from '#source/contract/api';
import type { SavedSearch } from '#source/domain/lot';
import { loadSettings, saveRule, saveSearch } from '#source/client/api/groups';
import { copy } from '#source/client/copy';
import { Accordion } from '#source/client/design-system/accordion';
import { Button, ButtonSize, ButtonLook } from '#source/client/design-system/button';
import { CheckboxGroupField } from '#source/client/design-system/checkbox-group-field';
import { Dialog } from '#source/client/design-system/dialog';
import { DialogForm } from '#source/client/design-system/dialog-form';
import { useDiscardQuestion } from '#source/client/design-system/discard-question';
import { FigureList } from '#source/client/design-system/figure-list';
import { DiscardDialog, FormDialog } from '#source/client/design-system/form-dialog';
import { FieldRow, FormSection } from '#source/client/design-system/form-section';
import { ListChecksIcon } from '#source/client/design-system/icon';
import { MoneyField } from '#source/client/design-system/money-field';
import { PercentField } from '#source/client/design-system/percent-field';
import { ProblemList } from '#source/client/design-system/problem-list';
import { SelectField } from '#source/client/design-system/select-field';
import { ScreenSkeleton, SkeletonVariant } from '#source/client/design-system/skeleton';
import { TextField } from '#source/client/design-system/text-field';
import { useNotify } from '#source/client/design-system/toast';
import { Emphasis } from '#source/client/design-system/tone';
import { Paragraph, TextSize } from '#source/client/design-system/typography';
import { enumValue } from '#source/client/enums';
import { Loaded } from '#source/client/features/common/loaded';
import {
  kindOptions,
  optionsOf,
  saleTypeOptions,
} from '#source/client/features/common/select-options';
import { useViewAction } from '#source/client/features/common/view-action';
import { basisPointsToField, centsToField } from '#source/client/format';
import {
  formText,
  formTexts,
  optionalBasisPoints,
  optionalCents,
  submittedForm,
} from '#source/client/forms';
import { useLoadedView } from '#source/client/loaded-view';
import {
  funnelColumnLabel,
  funnelRuleLabel,
  decisionRuleLabel,
  decisionSubjectLabel,
} from '#source/client/texts/group-labels';
import { screenCopy } from '#source/client/texts/screen-copy';
import { WindowName } from '#source/contract/app-addresses';
import { DecisionRule } from '#source/domain/decision';
import { SaleType } from '#source/domain/diligence';
import { textLimits, TextKind } from '#source/domain/field-limits';
import { FunnelColumn, funnelColumns } from '#source/domain/funnel';
import { PropertyKind } from '#source/domain/lot';

const ruleOptions = optionsOf(Object.values(DecisionRule), decisionRuleLabel);

export function TriageRules(props: TriageRulesProps): ReactNode {
  const question = useDiscardQuestion();
  return (
    <Dialog
      isCloseBlocked={question.isEdited}
      isCloseShown={false}
      onBlockedClose={question.handleAsk}
      onClose={question.handleClosed}
      route={WindowName.TRIAGE_RULES}
      title={copy.funnel.rulesAndAutomation}
      triggerIcon={ListChecksIcon}
      triggerLabel={copy.funnel.rulesAndAutomation}
      triggerLook={ButtonLook.SECONDARY}
      triggerSize={ButtonSize.SMALL}
    >
      {(close) => (
        <>
          <RulesContent
            groupId={props.groupId}
            onCancel={question.isEdited ? question.handleAsk : close}
            onClose={close}
            onEdit={question.handleEdit}
          />
          <DiscardDialog onDiscard={close} question={question} />
        </>
      )}
    </Dialog>
  );
}

function RulesContent(props: RulesContentProps): ReactNode {
  const loaded = useLoadedView(() => loadSettings(props.groupId), props.groupId);
  const handleView = loaded.show;
  return (
    <Loaded
      fallback={<ScreenSkeleton columnCount={1} rowCount={4} variant={SkeletonVariant.FORM} />}
      loaded={loaded}
    >
      {(view) => (
        <RulesSections
          groupId={props.groupId}
          onCancel={props.onCancel}
          onClose={props.onClose}
          onEdit={props.onEdit}
          onView={handleView}
          view={view}
        />
      )}
    </Loaded>
  );
}

function RulesSections(props: RulesSectionsProps): ReactNode {
  const action = useViewAction<SettingsView>(props.onView);
  const notify = useNotify();
  const submit = async (event: FormSubmit): Promise<void> => {
    const form = submittedForm(event);
    const changed = props.view.details.rules.flatMap((item) => {
      const rule = enumValue(Object.values(DecisionRule), formText(form, item.subject));
      return rule == null || rule === item.rule ? [] : [{ rule, subject: item.subject }];
    });
    const isSaved = await action.run(async () => {
      let view: SettingsView | null = null;
      for (const request of changed) {
        view = await saveRule(props.groupId, request);
      }
      return view ?? props.view;
    });
    if (isSaved) {
      props.onClose();
      notify(copy.funnel.rulesSaved);
    }
  };
  return (
    <DialogForm.Root
      actions={
        <>
          <DialogForm.Cancel onClick={props.onCancel} />
          <Button isBusy={action.isSaving()} isSubmit>
            {copy.action.save}
          </Button>
        </>
      }
      onEdit={props.onEdit}
      onSubmit={submit}
    >
      <ColumnRules groupId={props.groupId} onView={props.onView} view={props.view} />
      <VoteRules view={props.view} />
      <ProblemList problems={action.problems()} />
    </DialogForm.Root>
  );
}

function ColumnRules(props: ColumnRulesProps): ReactNode {
  return (
    <FormSection title={copy.funnel.columnRules}>
      <Accordion
        entries={funnelColumns.map((column) => ({
          content: (
            <ColumnRule
              column={column}
              groupId={props.groupId}
              onView={props.onView}
              search={props.view.details.group.savedSearch}
            />
          ),
          label: funnelColumnLabel(column),
          value: column,
        }))}
      />
    </FormSection>
  );
}

function VoteRules(props: VoteRulesProps): ReactNode {
  return (
    <FormSection title={screenCopy.decision.groupVote}>
      {props.view.isAdmin ? (
        props.view.details.rules.map((item) => (
          <SelectField
            defaultValue={item.rule}
            key={item.subject}
            label={decisionSubjectLabel(item.subject)}
            name={item.subject}
            options={ruleOptions}
          />
        ))
      ) : (
        <>
          <FigureList
            figures={props.view.details.rules.map((item) => ({
              label: decisionSubjectLabel(item.subject),
              value: decisionRuleLabel(item.rule),
            }))}
          />
          <Paragraph size={TextSize.CAPTION} tone={Emphasis.SOFT}>
            {screenCopy.decision.adminOnlyRules}
          </Paragraph>
        </>
      )}
    </FormSection>
  );
}

function ColumnRule(props: ColumnRuleProps): ReactNode {
  const rule = (
    <Paragraph size={TextSize.CAPTION} tone={Emphasis.SOFT}>
      {funnelRuleLabel(props.column)}
    </Paragraph>
  );
  switch (props.column) {
    case FunnelColumn.BID_PLACED:
    case FunnelColumn.DILIGENCE:
    case FunnelColumn.DISCARDED:
      return rule;
    case FunnelColumn.DISCOVERED:
      return <SearchDialog groupId={props.groupId} onView={props.onView} search={props.search} />;
    case FunnelColumn.IN_ANALYSIS:
    case FunnelColumn.READY_TO_BID:
    case FunnelColumn.WON:
      return rule;
  }
}

function SearchDialog(props: SearchDialogProps): ReactNode {
  const action = useViewAction<SettingsView>(props.onView);
  const { search } = props;
  const places = [search.states, search.cities].flat();
  const submit = (form: FormData): Promise<boolean> =>
    action.run(() => saveSearch(props.groupId, searchRequest(form)));
  return (
    <FormDialog
      doneText={screenCopy.search.updated}
      isSaving={action.isSaving()}
      onSubmit={submit}
      problems={action.problems()}
      route={WindowName.SAVED_SEARCH}
      title={screenCopy.search.edit}
      triggerLabel={screenCopy.search.edit}
      triggerRow={{
        note: funnelRuleLabel(FunnelColumn.DISCOVERED),
        title: screenCopy.search.label,
        value: places.length === 0 ? '-' : places.join(', '),
      }}
    >
      <SearchFields search={search} />
    </FormDialog>
  );
}

function searchRequest(form: FormData): SavedSearch {
  return {
    cities: listOf(formText(form, 'cities')),
    kinds: membersOf(Object.values(PropertyKind), formTexts(form, 'kinds')),
    maximumPriceInCents: optionalCents(form, 'maximumPrice'),
    minimumDiscountInBasisPoints: optionalBasisPoints(form, 'minimumDiscount'),
    saleTypes: membersOf(Object.values(SaleType), formTexts(form, 'saleTypes')),
    states: listOf(formText(form, 'states')).map((state) => state.toUpperCase()),
  };
}

function SearchFields({ search }: SearchFieldsProps): ReactNode {
  return (
    <>
      <FieldRow>
        <TextField
          defaultValue={search.states.join(', ')}
          label={screenCopy.address.states}
          maximumLength={textLimits[TextKind.LINE].maximumLength}
          name="states"
        />
        <TextField
          defaultValue={search.cities.join(', ')}
          label={screenCopy.address.cities}
          maximumLength={textLimits[TextKind.DESCRIPTION].maximumLength}
          name="cities"
        />
      </FieldRow>
      <CheckboxGroupField
        defaultValues={search.kinds}
        label={screenCopy.property.kinds}
        name="kinds"
        options={kindOptions}
      />
      <CheckboxGroupField
        defaultValues={search.saleTypes}
        label={screenCopy.saleTerms.types}
        name="saleTypes"
        options={saleTypeOptions}
      />
      <FieldRow>
        <MoneyField
          defaultValue={centsToField(search.maximumPriceInCents)}
          label={screenCopy.filter.maximumPrice}
          name="maximumPrice"
        />
        <PercentField
          defaultValue={basisPointsToField(search.minimumDiscountInBasisPoints)}
          label={screenCopy.filter.minimumDiscount}
          name="minimumDiscount"
        />
      </FieldRow>
    </>
  );
}

function listOf(text: string): ReadonlyArray<string> {
  return text.split(',').flatMap((part) => {
    const item = part.trim();
    return item.length > 0 ? [item] : [];
  });
}

function membersOf<T extends string>(
  members: ReadonlyArray<T>,
  texts: ReadonlyArray<string>,
): ReadonlyArray<T> {
  const found: T[] = [];
  for (const text of texts) {
    const member = enumValue(members, text);
    if (member != null) {
      found.push(member);
    }
  }
  return found;
}

type ColumnRuleProps = {
  column: FunnelColumn;
  groupId: string;
  onView: (view: SettingsView) => void;
  search: SavedSearch;
};

type ColumnRulesProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};

type RulesContentProps = {
  groupId: string;
  onCancel: () => void;
  onClose: () => void;
  onEdit: () => void;
};

type RulesSectionsProps = {
  groupId: string;
  onCancel: () => void;
  onClose: () => void;
  onEdit: () => void;
  onView: (view: SettingsView) => void;
  view: SettingsView;
};

type SearchDialogProps = {
  groupId: string;
  onView: (view: SettingsView) => void;
  search: SavedSearch;
};

type SearchFieldsProps = { search: SavedSearch };

type TriageRulesProps = { groupId: string };

type VoteRulesProps = { view: SettingsView };
